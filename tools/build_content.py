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
        if not isinstance(val, list) or not all(isinstance(v, str) for v in val):
            p.error(where, f"topics.{key} must be a list of strings")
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
        out = {"id": lid, "title": les.get("title", ""), "learn": (les.get("learn") or "").strip(),
               "topics": check_topics(topics, lw, p)}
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
    }


def validate_question(q, where, p, seen_ids):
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
    for i, t in enumerate(tests):
        tw = f"{where} test {i + 1}"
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
        elif q["mode"] == "assert":
            if not isinstance(t.get("code"), str):
                p.error(tw, "assert test needs 'code' (a string of Python with assert statements)")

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

    hints = q.get("hints") or []
    if not hints:
        p.warn(where, "no hints")

    out = {
        "id": qid,
        "title": q["title"],
        "difficulty": q["difficulty"],
        "mode": q["mode"],
        "statement": q["statement"].strip(),
        "topics": check_topics(q.get("topics"), where, p),
        "starter": q["starter"].rstrip() + "\n",
        "solution": q["solution"].rstrip() + "\n",
        "hints": hints,
        "tests": tests,
    }
    for key in ("function", "compare", "setup", "packages", "practice", "topic"):
        if q.get(key):
            out[key] = q[key]
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="validate only")
    ap.add_argument("--only", help="track or track/module to validate")
    ap.add_argument("--write", action="store_true", help="write JSON even with --only")
    ap.add_argument("--lenient", action="store_true", help="allow modules without lessons (during migration)")
    ap.add_argument("--skip-broken", action="store_true", help="drop broken questions/modules instead of failing")
    args = ap.parse_args()
    if args.only and not args.write:
        args.check = True

    tracks_doc = yaml.safe_load((CONTENT / "tracks.yaml").read_text(encoding="utf-8"))
    p = Problems()
    seen_ids = {}
    tracks_out = []
    total = 0

    for track in tracks_doc["tracks"]:
        tid = track["id"]
        if args.only and args.only.split("/")[0] != tid:
            continue
        modules_out = []
        for mid in track["modules"]:
            if args.only and "/" in args.only and args.only.split("/")[1] != mid:
                continue
            path = CONTENT / tid / f"{mid}.yaml"
            if not path.exists():
                (p.warn if args.skip_broken else p.error)(f"{tid}/{mid}", "module YAML file is missing")
                continue
            where_m = f"{tid}/{mid}"
            try:
                doc = yaml.safe_load(path.read_text(encoding="utf-8"))
            except yaml.YAMLError as exc:
                (p.warn if args.skip_broken else p.error)(where_m, f"YAML error, module skipped: {str(exc)[:120]}")
                continue
            if doc.get("id") != mid:
                p.error(where_m, f"module id must be '{mid}' (matches file name)")
            for key in ("title", "summary", "questions"):
                if not doc.get(key):
                    p.error(where_m, f"missing '{key}'")
            questions = []
            for i, q in enumerate(doc.get("questions") or []):
                where_q = f"{where_m} #{i + 1} {q.get('id', '?')}"
                before = len(p.errors)
                built = validate_question(q, where_q, p, seen_ids)
                if args.skip_broken and len(p.errors) > before:
                    p.warnings += ["  ! DROPPED " + e.strip() for e in p.errors[before:]]
                    del p.errors[before:]
                    built = None
                if built:
                    questions.append(built)
            before = len(p.errors)
            lessons, questions = build_lessons(doc, questions, where_m, p, strict=not args.lenient)
            if args.skip_broken and len(p.errors) > before:
                p.warnings += ["  ! " + e.strip() for e in p.errors[before:]]
                del p.errors[before:]
            if not questions:
                continue
            total += len(questions)
            modules_out.append({
                "id": mid,
                "title": doc.get("title", mid),
                "summary": (doc.get("summary") or "").strip(),
                "topics": check_topics(doc.get("topics"), where_m, p),
                "lessons": lessons,
                "questions": questions,
            })
            print(f"  ok {where_m}: {len(lessons)} topics, {len(questions)} questions")
        tracks_out.append({
            "id": tid,
            "title": track["title"],
            "tagline": track.get("tagline", ""),
            "requires": track.get("requires", []),
            "modules": modules_out,
        })

    for w in p.warnings:
        print(w)
    if p.errors:
        print(f"\n{len(p.errors)} error(s):")
        for e in p.errors:
            print(e)
        sys.exit(1)

    print(f"\nAll {total} questions valid.")
    if not args.check:
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(json.dumps({"tracks": tracks_out}, ensure_ascii=False, indent=1), encoding="utf-8", newline='\r\n')
        print(f"Wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
