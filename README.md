# PyLadder

[Practice on PyLadder](https://chaitanyavaka.github.io/pyladder/)

Learn Python step by step, from `print()` to data structures & algorithms and
AI engineering. Each question lists the syntax, math and concepts to master
first, has a code editor beside it, and unlocks the next question only when
every test passes.

Everything runs in the browser: Python is [Pyodide](https://pyodide.org)
(CPython compiled to WebAssembly, with NumPy and Pandas). There is no server,
so it hosts for free on GitHub Pages.

## Run it on your computer

```
npm install
npm run dev
```

Then open http://localhost:5173.

## Put it online with GitHub Pages (free)

1. Create a new **public** repository on GitHub (for example `pyladder`).
2. Push this folder to it:
   ```
   git init
   git add .
   git commit -m "PyLadder"
   git branch -M main
   git remote add origin https://github.com/<your-username>/pyladder.git
   git push -u origin main
   ```
3. On GitHub, open the repository's **Settings → Pages**, and under
   **Build and deployment → Source** choose **GitHub Actions**.
4. Open the **Actions** tab and wait for "Deploy to GitHub Pages" to finish
   (about a minute). Your site is at
   `https://<your-username>.github.io/pyladder/`.

Every later `git push` to `main` redeploys automatically.

## Add or change questions

Questions are YAML files in `content/`. See [content/README.md](content/README.md)
for the format. After editing, rebuild the question bank (needs Python with
`pyyaml`, and `numpy` + `pandas` for the AI track):

```
pip install pyyaml numpy pandas
python tools/build_content.py --lenient
```

During the lesson migration, `--lenient` groups questions in modules that lack lessons under one topic. Omit the flag to check lesson coverage strictly.

The script runs every reference solution against every test and refuses to
build if anything is wrong. Commit the regenerated `src/data/curriculum.json`.

## How it works

| Part | File |
|---|---|
| Question bank (source) | `content/**/*.yaml` |
| Validator + builder | `tools/build_content.py` |
| Test judge (same code in the browser and the validator) | `public/harness.py` |
| Python in a Web Worker (with time limit) | `public/py-worker.js`, `src/lib/runner.ts` |
| Unlock rules | `src/lib/curriculum.ts` |
| Progress (saved in the browser) | `src/lib/progress.ts` |
| UI | `src/components/` |
