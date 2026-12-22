"""Validate every question and build src/data/curriculum.json.

For each question this script:
  * checks the YAML has every required field,
  * runs the reference solution against ALL tests (every one must pass),
  * runs the starter code and makes sure it does NOT pass (so tests are real).

Usage:
  python tools/build_content.py                 # validate everything, write JSON
  python tools/build_content.py --check         # validate only, write nothing
  python tools/build_content.py --only dsa      # one track (implies --check)
  python tools/build_content.py --only dsa/trees
"""

import argparse
import importlib.util
import json
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
OUT = ROOT / "src" / "data" / "curriculum.json"

spec = importlib.util.spec_from_file_location("harness", ROOT / "public" / "harness.py")
harness = importlib.util.module_from_spec(spec)
spec.loader.exec_module(harness)

DIFFICULTIES = {"beginner", "easy", "medium", "hard"}
MODES = {"stdout", "function", "assert"}
COMPARES = {"exact", "unordered", "unordered_nested"}
TOPIC_KEYS = {"syntax", "math", "concepts"}


class Problems:
    def __init__(self):
        self.errors = []
        self.warnings = []

    def error(self, where, msg):
        self.errors.append(f"  x {where}: {msg}")

    def warn(self, where, msg):
        self.warnings.append(f"  ! {where}: {msg}")


    def errors_to_warnings(self, start, prefix=""):
        self.warnings.extend(f"  ! {prefix}{error.strip()}" for error in self.errors[start:])
        del self.errors[start:]


def check_topics(topics, where, p):
    if topics is None:
        return {}
    if not isinstance(topics, dict):
        p.error(where, "topics must be a mapping with syntax/math/concepts lists")
        return {}
    out = {}
    for key, val in topics.items():
        if key not in TOPIC_KEYS:
            p.error(where, f"unknown topics key '{key}' (use syntax, math, concepts)")
            continue
        if val in (None, []):
            continue
        if not isinstance(val, list) or not all(isinstance(v, str) and v.strip() for v in val):
            p.error(where, f"topics.{key} must be a list of nonblank strings")
            continue
        out[key] = val
    return out


def build_lessons(doc, questions, where_m, p, strict):
    """Lessons are the module's topics. Every question belongs to one, and
    every lesson needs at least two questions."""
    raw = doc.get("lessons")
    if not raw:
        (p.error if strict else p.warn)(where_m, "no 'lessons' (topics) defined yet")
        for q in questions:
            q["topic"] = "all"
        return [{"id": "all", "title": doc.get("title", ""), "learn": (doc.get("summary") or "").strip(), "topics": {}}], questions

    lessons = []
    order = {}
    for i, les in enumerate(raw):
        lw = f"{where_m} lesson {les.get('id', i + 1)}"
        for key in ("id", "title", "learn"):
            if not les.get(key):
                p.error(lw, f"missing '{key}'")
        lid = les.get("id")
        if lid in order:
            p.error(lw, "duplicate lesson id")
        order[lid] = i
        topics = {k: les[k] for k in ("syntax", "math", "concepts") if les.get(k)}
        skills = check_topics(topics, lw, p)
        if not skills:
            (p.error if strict else p.warn)(lw, "include at least one skill to study")
        out = {"id": lid, "title": les.get("title", ""), "learn": (les.get("learn") or "").strip(),
               "topics": skills}
        example = les.get("example")
        if not isinstance(example, str) or not example.strip():
            (p.error if strict else p.warn)(lw, "missing runnable 'example'")
        else:
            out["example"] = example.rstrip() + "\n"
            res = json.loads(harness.run_playground(example))
            if res["error"]:
                if strict:
                    p.error(lw, f"example code raises: {res['error'].splitlines()[-1]}")
                else:
                    p.warn(lw, "example raises; dropped")
                    del out["example"]
        lessons.append(out)

    counts = {l["id"]: 0 for l in lessons}
    kept = []
    for q in questions:
        t = q.get("topic")
        if t not in counts:
            if strict:
                p.error(f"{where_m} {q['id']}", f"'topic: {t}' is not one of the module's lessons {list(counts)}")
            elif lessons:
                p.warn(f"{where_m} {q['id']}", f"untagged; put in first lesson")
                q["topic"] = lessons[0]["id"]
                counts[q["topic"]] += 1
                kept.append(q)
            continue
        counts[t] += 1
        kept.append(q)
    questions = kept
    for lid, n in counts.items():
        if n < 2:
            (p.error if strict else p.warn)(f"{where_m} lesson {lid}", f"has {n} question(s); every topic needs at least 2")
    if not strict:
        lessons = [l for l in lessons if counts[l["id"]] > 0]
    questions = sorted(questions, key=lambda q: order.get(q.get("topic"), 999))
    return lessons, questions


def build_job(q, code):
    return {
        "mode": q["mode"],
        "code": code,
        "tests": q["tests"],
        "function": q.get("function"),
        "compare": q.get("compare", "exact"),
        "setup": q.get("setup"),
        "providedNode": q.get("providedNode"),
    }


def validate_question(q, where, p, seen_ids, *, require_complexity=False):
    start = len(p.errors)
    required = ["id", "title", "difficulty", "mode", "statement", "starter", "solution", "tests"]
    for key in required:
        if key not in q or q[key] in (None, ""):
            p.error(where, f"missing '{key}'")
    if len(p.errors) > start:
        return None

    qid = q["id"]
    if qid in seen_ids:
        p.error(where, f"duplicate question id '{qid}' (also in {seen_ids[qid]})")
    seen_ids[qid] = where

    if q["difficulty"] not in DIFFICULTIES:
        p.error(where, f"difficulty must be one of {sorted(DIFFICULTIES)}")
    if q["mode"] not in MODES:
        p.error(where, f"mode must be one of {sorted(MODES)}")
        return None
    if q["mode"] == "function" and not q.get("function"):
        p.error(where, "function mode needs 'function: <name>'")
    if q.get("compare", "exact") not in COMPARES:
        p.error(where, f"compare must be one of {sorted(COMPARES)}")

    tests = q["tests"]
    if not isinstance(tests, list) or not tests or not all(isinstance(t, dict) for t in tests):
        p.error(where, "needs a nonempty list of test mappings")
        return None
    fixed_output = q["mode"] == "stdout" and all(not t.get("input") for t in tests)
    if len(tests) < 2 and not fixed_output:
        p.error(where, "needs at least 2 tests when the challenge accepts input")
        return None
    if all(t.get("hidden") for t in tests):
        p.error(where, "at least one test must be visible (not hidden) to act as an example")
    if require_complexity and not any(t.get("stress") for t in tests):
        p.error(where, "DSA questions need a large hidden test marked stress")

    for i, t in enumerate(tests):
        tw = f"{where} test {i + 1}"
        if "stress" in t and (t["stress"] is not True or t.get("hidden") is not True):
            p.error(tw, "stress cases must be hidden")
        fixture = t.get("fixture")
        if fixture is not None:
            if q["mode"] != "function" or not t.get("stress") or not isinstance(fixture, str) or not fixture.strip():
                p.error(tw, "fixture must contain Python on a hidden function stress case")
                continue
            if any(key in t for key in ("args", "expected", "before")):
                p.error(tw, "set args and expected inside the fixture")
            try:
                namespace = {}
                exec(compile(fixture, "<stress fixture>", "exec"), namespace)
                if not isinstance(namespace.get("args"), list) or "expected" not in namespace:
                    raise ValueError("set args to a list and supply expected")
            except Exception as exc:
                p.error(tw, f"invalid stress fixture: {exc}")
            continue
        if q["mode"] == "stdout":
            if "output" not in t:
                p.error(tw, "stdout test needs 'output'")
            for key in ("input", "output"):
                if key in t and not isinstance(t[key], str):
                    p.error(tw, f"'{key}' must be a quoted string, got {type(t[key]).__name__} {t[key]!r}")
        elif q["mode"] == "function":
            if "args" not in t or not isinstance(t["args"], list):
                p.error(tw, "function test needs 'args' as a list")
            if "expected" not in t:
                p.error(tw, "function test needs 'expected'")
            if "before" in t and (not t.get("hidden") or not isinstance(t["before"], list)):
                p.error(tw, "'before' must be a list of warm-up arguments on a hidden function test")
        elif q["mode"] == "assert":
            if not isinstance(t.get("code"), str):
                p.error(tw, "assert test needs 'code' (a string of Python with assert statements)")

    complexity = q.get("complexity")
    if require_complexity or complexity is not None:
        if not isinstance(complexity, dict):
            p.error(where, "DSA questions need a complexity check")
        else:
            for metric in ("time", "space"):
                options = complexity.get(metric)
                if (
                    not isinstance(options, list)
                    or len(options) != 3
                    or not all(isinstance(option, str) and option.startswith("O(") and option.endswith(")")
                               for option in options)
                    or len(set(options)) != 3
                ):
                    p.error(where, f"complexity.{metric} needs three distinct Big-O options, correct first")
            for field in ("variables", "explanation"):
                detail = complexity.get(field)
                if not isinstance(detail, str) or not detail.strip():
                    p.error(where, f"complexity.{field} must be nonblank text")

    skills = check_topics(q.get("topics"), where, p)
    if not skills:
        p.error(where, "include at least one skill to study")

    for pkg in q.get("packages", []) or []:
        if importlib.util.find_spec(pkg) is None:
            p.error(where, f"package '{pkg}' is not installed locally; cannot validate")
            return None

    if len(p.errors) > start:
        return None

    # Reference solution must pass everything.
    report = json.loads(harness.run_job(build_job(q, q["solution"])))
    for i, r in enumerate(report["results"]):
        if not r["passed"]:
            detail = r["error"] or f"expected {r['expected']!r}, got {r['got']!r}"
            p.error(f"{where} test {i + 1}", f"SOLUTION FAILS: {detail}")

    # Starter must not already pass.
    # One failed case suffices. Slow starters may time out on larger cases.
    for test in tests:
        job = build_job({**q, "tests": [test]}, q["starter"])
        if not json.loads(harness.run_job(job))["results"][0]["passed"]:
            break
    else:
        p.error(where, "starter code already passes every test; tests are too weak")

    debrief = q.get("debrief")
    if debrief is not None and (not isinstance(debrief, str) or not debrief.strip()):
        p.error(where, "'debrief' must be nonblank Markdown text")

    hints = q.get("hints") or []
    if not hints:
        p.warn(where, "no hints")

    out = {
        "id": qid,
        "title": q["title"],
        "difficulty": q["difficulty"],
        "mode": q["mode"],
        "statement": q["statement"].strip(),
        "topics": skills,
        "starter": q["starter"].rstrip() + "\n",
        "solution": q["solution"].rstrip() + "\n",
        "hints": hints,
        "tests": tests,
    }
    if complexity is not None:
        out["complexity"] = complexity
    if isinstance(debrief, str) and debrief.strip():
        out["debrief"] = debrief.strip()
    for key in ("function", "compare", "setup", "packages", "practice", "topic", "providedNode"):
        if q.get(key):
            out[key] = q[key]
    return out


def load_module(path, where, problems, skip_broken):
    report = problems.warn if skip_broken else problems.error
    if not path.is_file():
        report(where, "module YAML file is missing")
        return None
    try:
        document = yaml.safe_load(path.read_text(encoding="utf-8"))
    except yaml.YAMLError as error:
        report(where, f"YAML error: {str(error)[:120]}")
        return None
    if not isinstance(document, dict):
        report(where, "module YAML must contain a mapping")
        return None
    return document


def build_module(track_id, module_id, args, problems, seen_ids):
    where = f"{track_id}/{module_id}"
    path = CONTENT / track_id / f"{module_id}.yaml"
    document = load_module(path, where, problems, args.skip_broken)
    if document is None:
        return None

    if document.get("id") != module_id:
        problems.error(where, f"module id must be '{module_id}' (matches file name)")
    for key in ("title", "summary", "questions"):
        if not document.get(key):
            problems.error(where, f"missing '{key}'")

    provided_node = document.get("providedNode")
    if provided_node is not None and (
        not isinstance(provided_node, str) or provided_node not in harness.PROVIDED_NODES
    ):
        problems.error(where, "providedNode must be ListNode or TreeNode")
        provided_node = None

    questions = []
    for index, question in enumerate(document.get("questions") or [], 1):
        if provided_node is not None:
            question = {**question, "providedNode": provided_node}
        where_question = f"{where} #{index} {question.get('id', '?')}"
        error_count = len(problems.errors)
        built = validate_question(
            question, where_question, problems, seen_ids, require_complexity=track_id == "dsa"
        )
        if args.skip_broken and len(problems.errors) > error_count:
            problems.errors_to_warnings(error_count, "DROPPED ")
        elif built:
            questions.append(built)

    error_count = len(problems.errors)
    lessons, questions = build_lessons(document, questions, where, problems, strict=not args.lenient)
    if args.skip_broken:
        problems.errors_to_warnings(error_count)
    if not questions:
        return None

    print(f"  ok {where}: {len(lessons)} topics, {len(questions)} questions")
    return {
        "id": module_id,
        "title": document.get("title", module_id),
        "summary": (document.get("summary") or "").strip(),
        "topics": check_topics(document.get("topics"), where, problems),
        "lessons": lessons,
        "questions": questions,
    }


def parse_args():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="validate only")
    parser.add_argument("--only", help="track or track/module to validate")
    parser.add_argument("--write", action="store_true", help="write JSON even with --only")
    parser.add_argument("--lenient", action="store_true", help="allow modules without lessons")
    parser.add_argument("--skip-broken", action="store_true", help="skip invalid questions and unreadable modules")
    args = parser.parse_args()
    if args.only and not args.write:
        args.check = True
    return args


def main():
    args = parse_args()
    selected_track, _, selected_module = (args.only or "").partition("/")
    source = (CONTENT / "tracks.yaml").read_text(encoding="utf-8")
    manifest = yaml.safe_load(source)
    problems = Problems()
    seen_ids = {}
    tracks = []

    for track in manifest["tracks"]:
        track_id = track["id"]
        if selected_track and selected_track != track_id:
            continue

        modules = []
        for module_id in track["modules"]:
            if selected_module and selected_module != module_id:
                continue
            module = build_module(track_id, module_id, args, problems, seen_ids)
            if module:
                modules.append(module)

        tracks.append({
            "id": track_id,
            "title": track["title"],
            "tagline": track.get("tagline", ""),
            "requires": track.get("requires", []),
            "modules": modules,
        })

    for warning in problems.warnings:
        print(warning)
    if problems.errors:
        print(f"\n{len(problems.errors)} error(s):")
        for error in problems.errors:
            print(error)
        sys.exit(1)

    question_count = sum(len(module["questions"]) for track in tracks for module in track["modules"])
    print(f"\nAll {question_count} questions valid.")
    if not args.check:
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(json.dumps({"tracks": tracks}, ensure_ascii=False, indent=1), encoding="utf-8", newline="\r\n")
        print(f"Wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
