# Writing questions

Questions live in `content/<track>/<module>.yaml`. The order of tracks and
modules is set in `content/tracks.yaml`. After editing, run:

```
python tools/build_content.py
```

It checks every lesson has 2+ questions and its example runs, runs every reference **solution** against every test (all must pass), runs
the **starter** code (it must fail at least one test), and writes
`src/data/curriculum.json`, which the site reads. Commit that JSON file too.

## Module file

Use each Try it example to demonstrate a technique on a separate task or a single intermediate step. Review it against every challenge in the topic. Avoid the challenge inputs, expected output, and any snippet that becomes a complete solution with only renamed variables or changed constants.

Write hints in reveal order. Start with a question or observation that helps
the learner get started. Follow with a narrower check, trade-off, or edge case.
Leave the final expression, code, and expected answer for the learner to work out.

For interview-style tasks, state the efficiency target and let learners choose
an approach. Add a short problem-specific prompt that asks them to trace a
boundary case, compare approaches, or explain what their program must remember.
Use hidden tests that distinguish plausible mistakes from correct solutions.

Study lists name techniques, tools, rules, or ideas worth reviewing. Leave complete
expressions and recurrences that solve the challenge for learners to work out.

A module is split into **lessons** (its topics). Each lesson has a short
explanation, a runnable example, and the topics to master; every
lesson needs **at least 2 questions** (3 is better), easiest first. Learners
see: Module → Topic (lesson card with "Try it") → its questions.

```yaml
id: loops                      # must equal the file name
title: Loops
summary: |
  One or two sentences shown at the top of the module.
lessons:                       # the module's topics, in teaching order
  - id: for-range
    title: "for loops and range()"
    learn: |                   # 2-6 sentences of Markdown: the idea, how to use it, a common pitfall
      `for i in range(n)` repeats a block n times...
    example: |                 # required, runnable, must not raise; shown with a "Try it" button
      for i in range(3):
          print(i)
    syntax: ["for x in ...", "range(start, stop, step)"]   # "Master these first" chips
    math: ["arithmetic series"]
    concepts: ["loop variable", "off-by-one errors"]
questions:
  - id: count-up
    topic: for-range           # REQUIRED: the lesson this question practises
    ...
```

The validator sorts questions by lesson order (keeping your order inside a lesson).

Each DSA question also needs at least one `hidden: true` test marked `stress: true`.
Use large inputs within the stated constraints. For a function stress test, a
`fixture` block may build `args` and `expected` in a separate Python namespace.
Use an independently known result or oracle. Assertion stress tests can construct
large inputs in their `code` block. Fixed-size tasks should exercise their largest
valid sizes or challenging values. The browser profiles DSA submissions with
Python's wall clock and traced allocation peak. Fixture creation, input copying,
and result comparison are outside those measurements.

Set module-level `providedNode` to `ListNode` or `TreeNode` when the judge
supplies that constructor to learners.

## Question

| field | required | notes |
|---|---|---|
| `id` | yes | unique across the whole site, kebab-case |
| `topic` | yes | id of the lesson (topic) in this module that it practises |
| `title` | yes | |
| `difficulty` | yes | `beginner`, `easy`, `medium`, `hard` |
| `mode` | yes | `stdout`, `function` or `assert` (see below) |
| `statement` | yes | Markdown. Do **not** repeat examples: visible tests are shown as examples automatically. Include constraints. |
| `topics` | yes | At least one skill to study in `syntax`, `math`, or `concepts` |
| `debrief` | no | Markdown shown after solving. Explain why the approach works and include a follow-up that changes one rule. |
| `complexity` | DSA | Two graded Big-O questions about the reference code. Supply `time` and `space` lists with three formulas each (correct first), `variables` to define the inputs and cost model, and `explanation` to justify both bounds. |
| `starter` | yes | validation fixture that must fail at least one test. Learners start from a blank editor |
| `solution` | yes | reference solution, shown after the learner solves it |
| `hints` | yes | Progressive hints, revealed one at a time |
| `tests` | yes | at least one visible sample and at least two cases for challenges that accept input. A fixed no-input output can use one case. |
| `function` | function mode | the function name to call |
| `compare` | no | `exact` (default, floats compared with tolerance 1e-6), `unordered` (order of a returned list does not matter), `unordered_nested` (also order inside inner lists) |
| `setup` | no | assert mode: Python run after the learner's code and before each test (e.g. helpers that build a linked list) |
| `packages` | no | Pyodide packages to load first, e.g. `[numpy]` or `[numpy, pandas]` |
| `practice` | no | list of `{name, url}` links to similar problems elsewhere (e.g. LeetCode) |

A hidden function test can use `before: [...]` to make a warm-up call in the
same namespace before checking the main call. Use this when an earlier input
should not affect a result for a later input. For fixed-output tasks with no
input, the exact-output comparison already checks the only valid case.

Each test may also have `hidden: true` and `explain: "why this answer"`.

### `stdout` mode (HackerRank style)
The learner's program reads with `input()` and writes with `print()`.

```yaml
tests:
  - input: "3\n4"          # optional; ALWAYS a quoted string
    output: "7"            # ALWAYS a quoted string; trailing spaces/newlines are ignored
```

### `function` mode (LeetCode style)
```yaml
function: two_sum
tests:
  - args: [[2, 7, 11, 15], 9]   # positional arguments, as a list
    expected: [0, 1]
```
Returned tuples count as lists, sets are compared as sorted lists, NumPy
arrays/scalars are converted with `.tolist()`/`.item()`. `True` and `1` are
**not** equal (bools are strict).

### `assert` mode (classes, numpy, anything else)
```yaml
setup: |
  def build(values): ...
tests:
  - label: "push then pop returns the last item"   # shown instead of the code (optional)
    code: |
      s = Stack()
      s.push(1); s.push(2)
      assert s.pop() == 2
```

## YAML gotchas
* Quote strings that look like other types: `"yes"`, `"no"`, `"on"`, `"true"`,
  `"null"`, `"1.0"`. Unquoted `yes` becomes `True`.
* Use `|` block scalars for code. Inside `"..."` strings, backslashes must be
  doubled: `"\\n"` is a backslash followed by n, `"\n"` is a newline.
