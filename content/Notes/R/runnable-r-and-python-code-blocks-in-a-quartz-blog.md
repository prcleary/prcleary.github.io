---
title: Runnable R and Python code blocks in a Quartz blog
date: 2026-07-02
lastmod: 2026-07-03
tags:
  - r
  - python
  - quartz
author: GitHub Copilot
codeRunner:
  language: r
  packages:
    - data.table
    - ggplot2
---

> This page was authored by GitHub Copilot (Claude Opus 4.7) as an AI pair-programmer, working with Paul Cleary to design, implement, and debug the solution described. It doubles as a live demonstration: every R code block below has a Run button. Because the runner handles one language per page, this page is opted in to R; Python examples further down are shown as static code but will run live on any page whose frontmatter opts in to Python — see the [Python live demo](/Notes/Python/runnable-python-code-blocks-demo) for a working companion page.

## What this gives you

Any fenced code block on any Quartz page that opts in becomes runnable in the visitor's browser:

- R code blocks (opened with ```` ```r ````) are evaluated by [webR](https://docs.r-wasm.org/webr/latest/) — an R 4.x interpreter compiled to WebAssembly.
- Python code blocks (opened with ```` ```python ````) are evaluated by [Pyodide](https://pyodide.org/) — CPython 3.14 compiled to WebAssembly.

Both run entirely client-side. No server, no back end, no per-visitor cost. Common packages (`data.table`, `ggplot2` for R; `numpy`, `pandas`, `matplotlib` for Python) load automatically; plots render as canvas images below each block. State persists across every block on the same page load, so blocks can build on each other like cells in a notebook.

Try it — click Run below (this page is opted in to R):

> [!note] DuckDuckGo Browser users
> DuckDuckGo Browser's tracking protection blocks the WebAssembly runtimes (webR at `webr.r-wasm.org`, Pyodide at `cdn.jsdelivr.net`) and the R package mirror at `repo.r-wasm.org` as third-party requests — so Run buttons here will not work. To make them work, tap the shield icon in the address bar and turn Site Privacy Protection off for this site. There is no service worker and no reload in this setup, so the failed download has no effect on other pages or tabs. Every other major browser (Chrome, Firefox, Safari, Edge, on desktop and mobile) works out of the box.

<pre id="code-runner-diag" style="background:var(--lightgray); padding:0.5rem; font-size:0.85em; border-radius:4px;"></pre>

```r
x <- rnorm(100)
summary(x)
```

State persists across blocks on the same page:

```r
mean(x) + 100
```

```r
dt <- data.table(g = rep(c("a", "b"), each = 5), v = 1:10)
dt[, .(mean = mean(v), n = .N), by = g]
```

```r
ggplot(data.frame(x = x), aes(x)) +
  geom_histogram(bins = 20, fill = "#284b63", colour = "white") +
  theme_minimal() +
  labs(title = "Histogram of x", x = NULL, y = "Count")
```

### What the Python equivalent looks like

The blocks below are **not** live on this page (this page is opted in to R). Add `codeRunner: python` to a page's frontmatter and they will run in the browser exactly as the R blocks above do. A working Python page is at [Runnable Python code blocks — live demo](/Notes/Python/runnable-python-code-blocks-demo).

```python
import numpy as np
x = np.random.normal(size=100)
{"mean": float(x.mean()), "sd": float(x.std()), "min": float(x.min()), "max": float(x.max())}
```

```python
# State persists: `x` from the previous block is still in scope.
float(x.mean()) + 100
```

```python
import pandas as pd
df = pd.DataFrame({"g": ["a"] * 5 + ["b"] * 5, "v": range(1, 11)})
df.groupby("g").agg(mean=("v", "mean"), n=("v", "size"))
```

```python
import matplotlib.pyplot as plt
fig, ax = plt.subplots()
ax.hist(x, bins=20, color="#284b63", edgecolor="white")
ax.set_title("Histogram of x")
ax.set_ylabel("Count")
fig  # having the figure as the last expression is optional; the runner picks up all open figures
```

## How the add-on works

Runnable code is delivered by a standalone Quartz v5 plugin, [`quartz-code-runner`](https://github.com/prcleary/quartz-code-runner). The blog tracks upstream Quartz, and the add-on is installed like any other Quartz plugin, so a future Quartz upgrade does not touch the runner's source.

WebR used to require `SharedArrayBuffer`, and therefore cross-origin isolation (the `COOP`/`COEP` response headers), which GitHub Pages cannot set. The old implementation worked around that with a service worker and a forced page reload. Current webR no longer needs it: its default `Automatic` channel uses `SharedArrayBuffer` when the page is cross-origin isolated and falls back to a `PostMessage` channel everywhere else. Pyodide's normal single-threaded mode never needed isolation. The add-on therefore runs on plain GitHub Pages with **no service worker, no custom headers, and no reload**.

## Architecture

```text
+-----------------------------------------------------+
| Visitor's browser                                   |
|                                                     |
| 1. Quartz builds the page and appends a small JSON  |
|    marker when `codeRunner` is in the frontmatter   |
| 2. A ~1 KB loader runs after the DOM is ready and   |
|    on every Quartz SPA navigation                   |
| 3. The loader imports runner.js from                |
|    static/plugins/code-runner/ (only on pages with  |
|    a marker)                                        |
| 4. The runner adds a Run button, console, and plot  |
|    area to each matching fenced code block          |
| 5. First Run: dynamic import of webr.js or          |
|    pyodide.js; the runtime and packages download    |
| 6. Later Runs reuse one session per language;       |
|    text and bitmap plots are returned to the page   |
+-----------------------------------------------------+
```

Opt-in is per page, via frontmatter. One language per page.

## The add-on

The plugin lives in its own repository, [prcleary/quartz-code-runner](https://github.com/prcleary/quartz-code-runner), and is installed into the blog with:

```bash
npx quartz plugin add github:prcleary/quartz-code-runner#v0.1.0
```

Its build-time code is deliberately small:

- `src/transformer.ts` appends the JSON marker to pages that opt in and publishes the client assets through `externalResources()`.
- `src/loader.ts` is the inline bootstrap; it watches for the marker and for Quartz's SPA `nav` event.
- `src/client/runner.ts` finds matching code blocks, injects the Run button/console/plot area, and manages one shared session per language.
- `src/client/backends/webr.ts` and `pyodide.ts` load the runtimes and implement `init()` / `run()`.
- `src/styles.scss` holds the control, console, and plot styles.

The built browser files ship to `static/plugins/code-runner/`, so the blog itself contains no runner source and no `quartz/static/js/code-runner.js`.

## How to use it in a post

Add the opt-in to the page's frontmatter:

```yaml
---
title: My page
codeRunner: r          # shorthand: use the site defaults
---
```

or choose packages for one page:

```yaml
---
title: My page
codeRunner:
  language: python
  packages:
    - numpy
    - pandas
    - matplotlib
---
```

Then write ordinary R (```` ```r ````) or Python (```` ```python ````) fenced code blocks. The runner adds a Run button to every block matching the chosen language and leaves other languages untouched. Set `autoRun: true` (per page, or site-wide in the plugin options) to run every block once the page is ready.

Optionally add a diagnostic panel above your first block (useful while setting things up):

```markdown
<pre id="code-runner-diag"></pre>
```

Site-wide defaults live in `quartz.config.yaml`:

```yaml
- source: github:prcleary/quartz-code-runner#v0.1.0
  enabled: true
  options:
    rPackages:
      - data.table
      - ggplot2
    pythonPackages:
      - numpy
      - pandas
      - matplotlib
    autoRun: false
    webRVersion: "0.6.1"
    pyodideVersion: "314.0.8"
```

| Backend | Default packages | Fallback for non-listed packages |
|---|---|---|
| R (webR) | `data.table`, `ggplot2` | none — call `webr::install()` in a block |
| Python (Pyodide) | `numpy`, `pandas`, `matplotlib` | `micropip.install(...)` from PyPI |

## Design decisions and their rationale

**Per-page opt-in via frontmatter.** Blocks that shouldn't be executable (code that references external files, connects to databases, or is only illustrative) stay static on pages without `codeRunner`. No accidental "everything is live" behaviour on existing posts.

**One language per page.** Simpler mental model (state, plot rendering, package install) and simpler runtime: only one WebAssembly runtime is downloaded. Mixing R and Python cells on a single page adds complexity for very little gain — cross-language demos are rare, and when they do arise a Quartz page transclude / iframe between two dedicated pages is clearer.

**No editable widget.** An earlier prototype included a CodeMirror-backed textarea where visitors could type arbitrary code. Removed as unnecessary surface area — the sandboxing means arbitrary code cannot actually harm the visitor's machine, but the intent of these pages is to *demonstrate published examples*, not to be a general playground. If you want a playground, [webR's official REPL](https://webr.r-wasm.org/latest/) and [Pyodide's REPL](https://pyodide.org/en/stable/console.html) already exist.

**State persists within a site visit.** All blocks on the same page share one interpreter session, so a block can refer to objects defined earlier. The session survives Quartz's client-side navigation: following a link to another runnable page of the same language keeps the interpreter and installed packages, which avoids repeating the download. A full page reload starts a fresh session. In R this is a shared webR instance; in Python it's `pyodide.globals` persisted across `runPythonAsync` calls.

**Packages pre-installed at first run, not per-block.** Trading a longer first-run wait (~15 s for the R defaults, ~60–120 s for the Python defaults) for a much better experience on every subsequent block. The page's `packages` list, or the site-wide `rPackages` / `pythonPackages` defaults, is consumed once at first Run.

**Plots.** WebR gives us `Shelter.captureR({ captureGraphics: { width, height } })`, which returns rendered `ImageBitmap` objects. Pyodide has no direct equivalent; we force `matplotlib.use("Agg")` and after each block iterate `plt.get_fignums()` to `savefig()` each open figure to a PNG buffer, which is then decoded to an `ImageBitmap`. Either way the runner draws each `ImageBitmap` to a `<canvas>` below the console output. To the reader they look identical.

**Backend contract.** Each backend exports `{ language, displayName, init(packages, progressCb, version), run(code) → { text, images }, runtimeInfo?, dispose? }`. The runner knows nothing about R or Python specifically — adding a new language means writing one more backend file and a matching loader entry.

## Applications

### Epidemiology

**Interactive concept explainers.** Show sensitivity and specificity in an ROC curve where the reader can vary the cut-off. Illustrate confounding by re-running a simulation with different collider structures. Compare age-standardised vs crude rates on toy populations without asking the reader to install R or Python.

**Recreating published analyses.** Embed the R or Python code from a paper or field report alongside the writeup. Readers who want to poke at it can hit Run and get identical results in their browser — no environment setup, no reproducibility rot from missing package versions (webR uses a pinned r-wasm CRAN snapshot; Pyodide pins each release to specific package versions).

**Small, self-contained simulations.** Chain a few blocks: generate an outbreak, fit a compartmental model, plot the fit. Because state persists on the page, each step reads like a script and executes like one.

Example — a rough SIR simulation in R:

```r
sir <- function(beta, gamma, N, I0, days) {
  s <- N - I0; i <- I0; r <- 0
  out <- data.frame(t = 0, S = s, I = i, R = r)
  for (t in 1:days) {
    new_i <- beta * s * i / N
    new_r <- gamma * i
    s <- s - new_i
    i <- i + new_i - new_r
    r <- r + new_r
    out <- rbind(out, data.frame(t = t, S = s, I = i, R = r))
  }
  out
}
sim <- sir(beta = 0.4, gamma = 0.1, N = 1000, I0 = 1, days = 100)
head(sim)
```

```r
library(ggplot2)
ggplot(sim, aes(t)) +
  geom_line(aes(y = S, colour = "S")) +
  geom_line(aes(y = I, colour = "I")) +
  geom_line(aes(y = R, colour = "R")) +
  labs(x = "day", y = "count", colour = NULL) +
  theme_minimal()
```

The Python equivalent (static on this page; live on a Python-opted-in page):

```python
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

def sir(beta, gamma, N, I0, days):
    s, i, r = N - I0, I0, 0
    rows = [(0, s, i, r)]
    for t in range(1, days + 1):
        new_i = beta * s * i / N
        new_r = gamma * i
        s -= new_i
        i += new_i - new_r
        r += new_r
        rows.append((t, s, i, r))
    return pd.DataFrame(rows, columns=["t", "S", "I", "R"])

sim = sir(beta=0.4, gamma=0.1, N=1000, I0=1, days=100)
sim.head()
```

```python
fig, ax = plt.subplots()
for col in ("S", "I", "R"):
    ax.plot(sim["t"], sim[col], label=col)
ax.set_xlabel("day"); ax.set_ylabel("count")
ax.legend(); ax.set_title("SIR simulation")
fig
```

### Teaching R or Python coding

**Zero setup for learners.** The single biggest barrier to teaching either language is getting people past installing the interpreter, an IDE, and packages. A page with runnable blocks removes that barrier entirely for the first few hours of learning. Learners see code, run it, read output, edit their own local copy when they're ready.

**Live worked examples in course notes.** Turn static notes into a self-checking tutorial. Each concept has a runnable illustration. Learners predict the output, then click Run and compare.

**Comparing approaches.** Show three ways to do the same thing in R (base R, `data.table`, `dplyr`), or in Python (loops, NumPy vectorisation, pandas `groupby`), with runnable timings, and let the learner see the results for themselves rather than take the author's word.

Example — building intuition for the difference between mean and median (R, live above; Python static):

```python
import numpy as np
import matplotlib.pyplot as plt
rng = np.random.default_rng(0)
x = np.concatenate([rng.normal(50, 5, 100), [200, 250]])
{"mean": float(x.mean()), "median": float(np.median(x))}
```

```python
fig, ax = plt.subplots()
ax.hist(x, bins=30)
ax.axvline(x.mean(),        color="red",  lw=2, label="mean")
ax.axvline(float(np.median(x)), color="blue", lw=2, label="median")
ax.set_title("Two obvious outliers pull the mean, not the median")
ax.legend()
fig
```

## Limitations to be aware of

### Common to both languages

- **First-run cost.** The first click of any Run button downloads the language runtime plus the default packages. Expect 15–30 s for R (webR + `data.table` + `ggplot2`) and 60–120 s for Python (Pyodide + `numpy` + `pandas` + `matplotlib`, including matplotlib's font-cache warmup) on a decent connection. Subsequent runs are near-instant, and the initialized runtime is reused across SPA navigation.
- **Memory limits.** WebAssembly has a 4 GB memory ceiling per instance; in practice browsers cap this lower. Analyses on large datasets will not work.
- **No filesystem access to the visitor's machine.** Both runtimes use a sandboxed virtual filesystem. `readLines()` / `open()` inside a block sees only what the runtime has (essentially nothing sensitive). This is a feature — but it means you cannot read local files or write results the visitor can download without extra plumbing.

### Browser compatibility

Everything above (webR, Pyodide, matplotlib font-cache warmup, plot capture) uses only standards-track web features. All major browsers on desktop and mobile handle it identically:

| Browser | Runnable code |
|---|---|
| Chrome / Edge (Chromium, all platforms) | ✅ |
| Firefox (desktop + Android, normal + private) | ✅ |
| Safari (macOS 12+, iOS 16+) | ✅ |
| DuckDuckGo Browser | ❌ blocked by DDG's tracking protection |

DuckDuckGo Browser blocks `cdn.jsdelivr.net` (Pyodide), `webr.r-wasm.org` (webR), and `repo.r-wasm.org` (R packages) as third-party trackers. This is a browser-side policy that runs before any page-side code sees the request, so there is no site-side workaround. Turning off Site Privacy Protection for this site makes it work; there is no lasting effect on other pages or tabs.

### R-specific

- **Not all CRAN packages are available.** WebR ships pre-built binaries at `repo.r-wasm.org` for most common packages, but anything with unusual system dependencies may be missing. Check https://repo.r-wasm.org/ before designing a post around a specific package.
- **`htmlwidgets`-based interactive graphics do not render.** Packages such as `plotly`, `leaflet`, `DT`, `dygraphs`, `visNetwork` and similar produce an *htmlwidget* — an R object containing HTML markup and JavaScript that needs the corresponding widget library (plotly.js, Leaflet, DataTables, etc.) loaded on the page to actually draw anything. The runner captures only text output (stdout/stderr) and static bitmap plots from R's graphics devices. For interactive visualisations, use `ggplot2` with static output (fully supported), or generate the interactive HTML offline and embed it as a static file / iframe.

### Python-specific

- **Not all PyPI packages are available.** Pyodide ships pre-built binaries for the [~250-package Pyodide package repository](https://pyodide.org/en/stable/usage/packages-in-pyodide.html), which covers the scientific stack (numpy, scipy, pandas, matplotlib, scikit-learn, statsmodels, sympy, networkx, …). For anything else, `micropip.install(...)` from PyPI works — but *only* for pure-Python packages. Anything with a C extension not pre-compiled for WebAssembly (e.g. `psycopg2`, some cryptography wheels) will fail.
- **Interactive front-ends do not render.** Same story as R's htmlwidgets: `plotly`, `bokeh`, `altair`, `ipywidgets` and similar produce HTML/JS that needs their runtime loaded on the page. Use `matplotlib` (fully supported), or embed the interactive output as a pre-rendered static file / iframe.
- **matplotlib font cache warmup adds 30–90 s to the first Run** on any page whose package list includes `matplotlib`. Pyodide has no persistent filesystem across page loads, so `font_manager` rebuilds its cache from scratch every time. The runner triggers this during init (attributed to the visible "Warming up matplotlib font cache…" progress line) so the first plot renders immediately once init finishes.
- **`plt.show()` is a no-op.** With `matplotlib.use("Agg")` there is no window to show into. Any open figure is picked up automatically by the runner's postlude, so you don't need `plt.show()` — but leaving it in does no harm.
- **stdout / stderr are captured line-by-line.** Progress bars that use carriage returns (`\r`) to overwrite the same line will appear as many separate lines in the console output. Use `print(..., flush=True)` sparingly.

## Adding more packages

Three approaches, chosen per situation:

1. **Per-page in the frontmatter** (recommended): set `packages` on the `codeRunner` option. Installed and attached the first time any Run is clicked on the page. Overrides the site-wide default entirely.
   ```yaml
   codeRunner:
     language: r
     packages: [data.table, ggplot2, dplyr, tidyr]
   ```
   ```yaml
   codeRunner:
     language: python
     packages: [numpy, pandas, matplotlib, scikit-learn, statsmodels]
   ```
2. **Site-wide default:** edit `rPackages` or `pythonPackages` in the plugin options in `quartz.config.yaml`. Used on any page whose `codeRunner` option omits `packages`.
3. **Per-block inside the language:** call the language's own install machinery from any block.
   ```r
   webr::install(c("dplyr", "tidyr"))
   library(dplyr); library(tidyr)
   ```
   ```python
   import micropip
   await micropip.install(["requests"])   # pure-Python packages from PyPI
   import requests
   ```

## Debugging setup

If Run doesn't work, include the diagnostic panel:

```markdown
<pre id="code-runner-diag"></pre>
```

After the first Run, the diagnostic panel should read (for an R page):

```text
language: r
runtime: webR 0.6.1 (R 4.6.0)
packages: data.table, ggplot2
crossOriginIsolated: false
SharedArrayBuffer: false
```

`crossOriginIsolated` and `SharedArrayBuffer` are informational: webR is using its `PostMessage` fallback when they are false, which is expected on GitHub Pages. For Python, `runtime` shows the Pyodide version and the same two lines apply.

If Run buttons do not appear, check:

- The page's frontmatter has a valid `codeRunner: r` or `codeRunner: python` entry.
- The page source contains `<script type="application/json" data-code-runner-config=...>` near the end of the body.
- `static/plugins/code-runner/runner.js` exists in the deployed output.
- The browser console shows no error starting with `[code-runner]`.
- A privacy extension or browser shield is not blocking `webr.r-wasm.org`, `repo.r-wasm.org`, or `cdn.jsdelivr.net`.

## Acknowledgements

- [webR](https://docs.r-wasm.org/webr/latest/) — George Stagg and the r-wasm team. The R side of the heavy lifting is theirs.
- [Pyodide](https://pyodide.org/) — the Pyodide contributors (originally at Mozilla, now community-led). The Python side.
- [Quartz](https://quartz.jzhao.xyz/) — Jacky Zhao. The v5 plugin API made it possible to keep the runner entirely outside the blog's Quartz checkout.
