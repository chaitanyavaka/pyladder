"""PyLadder test harness.

Runs a learner's code against a question's test cases and returns a JSON
report. The same file runs in the browser (inside Pyodide) and locally
(tools/build_content.py uses it to validate every reference solution), so
both always judge answers the same way.
"""

import copy
import io
import json
import linecache
import math
import sys
import time
import traceback
from contextlib import nullcontext

try:
    import tracemalloc
except ImportError:
    tracemalloc = None

FILENAME = "<your code>"
MAX_TEXT = 20_000


# ---------------------------------------------------------------- helpers

def _clip(text):
    if text is None:
        return None
    if len(text) > MAX_TEXT:
        return text[:MAX_TEXT] + "\n... (output truncated)"
    return text


def _format_error(exc):
    """A short traceback that only shows the learner's own lines."""
    if isinstance(exc, SyntaxError):
        return "".join(traceback.format_exception_only(type(exc), exc)).rstrip()
    frames = [f for f in traceback.extract_tb(exc.__traceback__) if f.filename == FILENAME]
    lines = []
    if frames:
        lines.append("Traceback (most recent call last):\n")
        lines.extend(traceback.format_list(frames))
    lines.extend(traceback.format_exception_only(type(exc), exc))
    return "".join(lines).rstrip()


def _normalize(value):
    """Turn numpy / pandas / tuples / sets into plain comparable Python."""
    if hasattr(value, "tolist") and not isinstance(value, (str, bytes)):
        try:
            return _normalize(value.tolist())
        except Exception:
            pass
    if hasattr(value, "item") and type(value).__module__.startswith("numpy"):
        try:
            return value.item()
        except Exception:
            pass
    if isinstance(value, (list, tuple)):
        return [_normalize(v) for v in value]
    if isinstance(value, (set, frozenset)):
        items = [_normalize(v) for v in value]
        try:
            return sorted(items)
        except TypeError:
            return sorted(items, key=repr)
    if isinstance(value, dict):
        return {k: _normalize(v) for k, v in value.items()}
    return value


def _equal(got, expected):
    if isinstance(expected, bool) or isinstance(got, bool):
        return type(got) is type(expected) and got == expected
    if expected is None or got is None:
        return got is expected
    if isinstance(expected, (int, float)) and isinstance(got, (int, float)):
        if isinstance(expected, float) or isinstance(got, float):
            if math.isnan(expected) and math.isnan(got):
                return True
            return math.isclose(got, expected, rel_tol=1e-6, abs_tol=1e-6)
        return got == expected
    if isinstance(expected, list) and isinstance(got, list):
        return len(got) == len(expected) and all(_equal(g, e) for g, e in zip(got, expected))
    if isinstance(expected, dict) and isinstance(got, dict):
        return got.keys() == expected.keys() and all(_equal(got[k], expected[k]) for k in expected)
    return type(got) is type(expected) and got == expected


def _sorted_any(items):
    try:
        return sorted(items)
    except TypeError:
        return sorted(items, key=repr)


def _compare(got, expected, mode):
    got = _normalize(got)
    expected = _normalize(expected)
    if mode == "unordered" and isinstance(got, list) and isinstance(expected, list):
        return _equal(_sorted_any(got), _sorted_any(expected))
    if mode == "unordered_nested" and isinstance(got, list) and isinstance(expected, list):
        g = [_sorted_any(x) if isinstance(x, list) else x for x in got]
        e = [_sorted_any(x) if isinstance(x, list) else x for x in expected]
        return _equal(_sorted_any(g), _sorted_any(e))
    return _equal(got, expected)


def _clean_stdout(text):
    lines = [line.rstrip() for line in text.replace("\r\n", "\n").split("\n")]
    while lines and lines[-1] == "":
        lines.pop()
    return "\n".join(lines)


def _show(value):
    try:
        return repr(_normalize(value))
    except Exception:
        return repr(value)


class _Sandbox:
    """Runs code with captured stdout and a fake stdin."""

    def __init__(self, stdin_text=""):
        self.stdin = io.StringIO(stdin_text or "")
        self.out = io.StringIO()

    def _input(self, prompt=""):
        # Prompts are not echoed: judges compare only what you print.
        line = self.stdin.readline()
        if line == "":
            raise EOFError("EOF when reading a line (your code asked for more input than the test gives)")
        return line.rstrip("\n")

    def __enter__(self):
        self._saved = (sys.stdout, sys.stderr, sys.stdin)
        sys.stdout = self.out
        sys.stderr = self.out
        sys.stdin = self.stdin
        return self

    def __exit__(self, *exc):
        sys.stdout, sys.stderr, sys.stdin = self._saved
        return False

    def namespace(self):
        return {"__name__": "__main__", "input": self._input}


def _register_source(code):
    linecache.cache[FILENAME] = (len(code), None, code.splitlines(True), FILENAME)


PROVIDED_NODES = {
    "ListNode": """class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
""",
    "TreeNode": """class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
""",
}


def _exec_user(code, sandbox, provided_node=None):
    ns = sandbox.namespace()
    if provided_node in PROVIDED_NODES:
        exec(compile(PROVIDED_NODES[provided_node], "<provided node>", "exec"), ns)
    exec(compile(code, FILENAME, "exec"), ns)
    return ns


class _CaseProfile:
    """Measurements of Python execution, separate from fixture generation."""

    def __init__(self):
        self.metrics = {}

    def __enter__(self):
        self.started_tracing = tracemalloc is not None and not tracemalloc.is_tracing()
        if self.started_tracing:
            tracemalloc.start()
        if tracemalloc is not None:
            self.baseline = tracemalloc.get_traced_memory()[0]
            tracemalloc.reset_peak()
        self.started_at = time.perf_counter()

    def __exit__(self, *_exc):
        elapsed_ms = (time.perf_counter() - self.started_at) * 1000
        self.metrics["runtimeMs"] = elapsed_ms
        if tracemalloc is not None and tracemalloc.is_tracing():
            peak = tracemalloc.get_traced_memory()[1]
            self.metrics["peakPythonBytes"] = max(0, peak - self.baseline)
        if self.started_tracing:
            tracemalloc.stop()


def _case_profile(job):
    return _CaseProfile() if job.get("profile") else None


# ---------------------------------------------------------------- runners

def _run_stdout_test(code, test):
    sandbox = _Sandbox(test.get("input", ""))
    error = None
    with sandbox:
        try:
            _exec_user(code, sandbox)
        except SystemExit:
            pass
        except BaseException as exc:  # noqa: BLE001 - report everything
            error = _format_error(exc)
    got = _clean_stdout(sandbox.out.getvalue())
    expected = _clean_stdout(str(test.get("output", "")))
    return {
        "passed": error is None and got == expected,
        "input": test.get("input", ""),
        "expected": expected,
        "got": _clip(got),
        "stdout": None,
        "error": error,
    }


def _run_function_test(code, test, job):
    name = job["function"]
    sandbox = _Sandbox()
    error = None
    got_repr = None
    passed = False
    profile = _case_profile(job)
    if "fixture" in test:
        fixture = {}
        exec(compile(test["fixture"], "<hidden fixture>", "exec"), fixture)
        args, expected = fixture["args"], fixture["expected"]
    else:
        args, expected = test.get("args", []), test.get("expected")
    with sandbox:
        try:
            ns = _exec_user(code, sandbox, job.get("providedNode"))
            fn = ns.get(name)
            if not callable(fn):
                raise NameError(f"Function '{name}' was not found. Keep the function name from the starter code.")
            call_args = copy.deepcopy(args)
            if "before" in test:
                fn(*copy.deepcopy(test["before"]))
            with profile or nullcontext():
                got = fn(*call_args)
            if not test.get("hidden"):
                got_repr = _show(got)
            passed = _compare(got, expected, job.get("compare", "exact"))
        except BaseException as exc:  # noqa: BLE001
            error = _format_error(exc)
    hidden = test.get("hidden", False)
    call = test.get("label", "Hidden test") if hidden else f"{name}({', '.join(_show(a) for a in args)})"
    return {
        "passed": passed and error is None,
        "input": call,
        "expected": "" if hidden else _show(expected),
        **(profile.metrics if profile else {}),
        "got": _clip(got_repr),
        "stdout": _clip(_clean_stdout(sandbox.out.getvalue())) or None,
        "error": error,
    }


def _run_assert_test(code, test, job):
    sandbox = _Sandbox()
    error = None
    test_code = test["code"]
    profile = _case_profile(job)
    with sandbox:
        try:
            ns = _exec_user(code, sandbox, job.get("providedNode"))
        except BaseException as exc:  # noqa: BLE001
            error = _format_error(exc)
        else:
            try:
                if job.get("setup"):
                    exec(compile(job["setup"], "<test setup>", "exec"), ns)
                check = compile(test_code, "<test>", "exec")
                with profile or nullcontext():
                    exec(check, ns)
            except AssertionError as exc:
                msg = str(exc).strip()
                error = "AssertionError" + (f": {msg}" if msg else ": the check above was False")
            except BaseException as exc:  # noqa: BLE001
                frames = [f for f in traceback.extract_tb(exc.__traceback__) if f.filename == FILENAME]
                if frames:
                    error = _format_error(exc)
                else:
                    error = "".join(traceback.format_exception_only(type(exc), exc)).rstrip()
    return {
        "passed": error is None,
        "input": test.get("label") or test_code,
        "expected": "check passes",
        **(profile.metrics if profile else {}),
        "got": "check passes" if error is None else "check failed",
        "stdout": _clip(_clean_stdout(sandbox.out.getvalue())) or None,
        "error": error,
    }


def run_job(job_json):
    """Entry point. job = {mode, code, tests, function?, compare?, setup?}."""
    job = json.loads(job_json) if isinstance(job_json, str) else job_json
    code = job.get("code", "")
    _register_source(code)
    try:
        compile(code, FILENAME, "exec")
    except SyntaxError as exc:
        err = _format_error(exc)
        results = [{"passed": False, "input": "", "expected": "", "got": None, "stdout": None, "error": err}
                   for _ in job["tests"]]
        return json.dumps({"results": results, "syntaxError": err})

    results = []
    for test in job["tests"]:
        mode = job["mode"]
        if mode == "stdout":
            r = _run_stdout_test(code, test)
        elif mode == "function":
            r = _run_function_test(code, test, job)
        elif mode == "assert":
            r = _run_assert_test(code, test, job)
        else:
            raise ValueError(f"unknown mode {mode}")
        results.append(r)
    return json.dumps({"results": results, "syntaxError": None})


def run_playground(code, stdin_text="", provided_node=None):
    """Run code freely (no tests) and return its output."""
    _register_source(code)
    sandbox = _Sandbox(stdin_text)
    error = None
    with sandbox:
        try:
            _exec_user(code, sandbox, provided_node)
        except SystemExit:
            pass
        except BaseException as exc:  # noqa: BLE001
            error = _format_error(exc)
    return json.dumps({"stdout": _clip(sandbox.out.getvalue()), "error": error})
