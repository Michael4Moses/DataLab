# DataLab performance and curriculum update

## Web Worker architecture

- `py-worker.js` owns the Pyodide runtime and runs learner code away from the main UI thread.
- The worker is created only when a learner runs code, uploads a dataset for analysis, or explicitly chooses **Download Python now**.
- Python startup loads NumPy, pandas and Matplotlib. Seaborn is loaded only when a learner's code imports it. scikit-learn and other optional packages are loaded when needed or through the existing optional pre-download control.
- Worker messages are queued so two code cells cannot mutate the same Python session at the same time.
- The main thread receives progress messages while the worker starts, downloads packages or executes code.

## Offline storage

- `sw.js` is versioned as `datalab-v8`.
- Both `datalab-py-v1` and `datalab-pyodide` are protected from app-shell cache cleanup.
- `py-worker.js` is included in the precached app shell.
- The worker also caches Pyodide CDN fetches in Cache Storage when the Service Worker is not controlling the page yet.
- First-time Python and optional package downloads still need an internet connection. Later use can be offline if the browser retains the cached files. Browser storage can still be removed by the user or the operating system in exceptional circumstances.

## Curriculum additions

- Added a Projects tab with guided student performance, retail sales, customer segmentation and regression projects.
- Each project includes a practical starter program, learner tasks and a portfolio deliverable.
- Added a professional project checklist, project review questions and a suggested GitHub portfolio structure.
- Expanded the suggested learning pathway to 20 weeks, covering foundations, data work, SQL, visualisation, statistics, machine learning and a capstone portfolio.

## Important scope note

The app now has self-review and mentor-style project questions, but it does not call an online AI mentor. A genuine AI mentor requires a model provider, secure server-side API handling and usage controls; an API key should not be embedded in the public GitHub Pages code.

## Deployment and manual verification

1. Deploy `index.html`, `sw.js`, `py-worker.js`, `README.md`, `assets/` and `icons/` together at the same site path.
2. Publish over HTTPS (GitHub Pages is suitable).
3. Open the app and navigate between tabs. Python should not initialise merely because the app opened.
4. Run a basic Python/pandas example. Confirm the worker starts and returns text output.
5. Run a Matplotlib example and confirm the chart appears.
6. Run a seaborn example and a scikit-learn project. The first use of optional packages may require internet and take longer, but should not freeze navigation.
7. Close and reopen the app, then run code offline after the first download. Confirm the Python runtime is served from cache.
8. Confirm that the app's navigation remains responsive while a longer Python task runs.

JavaScript syntax and all four project starter Python snippets were checked before packaging. A full Android browser test still needs to be performed on a real device because the runtime and storage behaviour depend on the browser and its cache policies.

## Update: Python starts on visit, Run toggles output, freeze protection (sw.js datalab-v9)

- Python now starts in the background about half a second after the app opens (a small pill at the bottom shows progress). Tapping Run before it is ready waits for it and shows the progress.
- The Run button toggles: Run shows the output and the button becomes "Hide output"; tapping again hides it; tapping once more runs the code again. Editing the code changes the button to "Run again".
- Freeze protection: if the Python worker sends nothing for 60 s while running code (for example an endless loop) or 240 s while starting, it is stopped and restarted automatically with a clear message. Output is shortened above 20,000 characters and at most 6 charts are shown.
- Download reliability: the cache names changed to `datalab-py-v2` and `datalab-pyodide-v2`, so any partial or damaged copy saved by older versions is removed. Only complete, successful downloads are saved. The worker reports MB downloaded and each failing step by name.
- Seaborn: the worker imports the built-in seaborn-style module directly, because real seaborn is not part of the Pyodide 0.26 runtime.
- Deploy all files together: index.html, sw.js, py-worker.js, manifest.webmanifest, README.md, assets/, icons/.

## Update: libraries load only when needed

- On visit only the small Python core starts. numpy, pandas and matplotlib are no longer loaded together.
- Opening a lesson loads just the libraries its code uses (for example Python basics lessons load none; a pandas lesson loads numpy and pandas; a chart lesson loads matplotlib). The code also loads whatever it imports when you tap Run.
- Seaborn, scikit-learn and SQL tools load only when code uses them.
- Loaded libraries are saved on the device after the first download.

## Update: background save of the libraries

- About 4 seconds after Python starts, the worker quietly downloads the files for numpy, pandas and matplotlib (and what they depend on) and saves them on the device, without loading them into memory. Files already saved are skipped. It is skipped when the browser's Data Saver mode is on.
- A library is loaded into memory only when a lesson or your code needs it, straight from the saved copy.
- Prefetch runs outside the code queue, so it never delays running code, and it is not covered by the stuck-run watchdog.

## Update: portfolio lessons (sw.js datalab-v10)

- Three new lessons after the machine-learning lessons: Portfolio 1 (what a portfolio is and how to choose projects), Portfolio 2 (one project from start to finish), Portfolio 3 (GitHub, README, CV bullets and getting noticed).
- Each has a real-life story, plain explanation, runnable code cells with line-by-line explanations, exercises (matching, ordering and code), 6 quiz questions and a spoken summary.

## Update: statistics basics, pivot tables, reporting and motivation (sw.js datalab-v11)

- New lessons: Statistics basics 1 to 3 (why statistics, types of data and charts, samples and bias), Statistics 4 (choosing the right tool and avoiding traps), pandas 7 (pivot tables in depth) and Communication (reports, slides and dashboards). Each has a story, exercises, 6 quiz questions and a spoken summary.
- Guide is now the first tab. First-time visitors open on it (the tab pulses until it has been opened). The Learn page carries a soft reminder to read it.
- "All lessons" is a large sticky button at the top of every lesson and is repeated at the bottom.
- Motivation: levels (XP), a daily streak, celebrations (toast and confetti), a Continue button, a 5-minute challenge button, a daily encouragement line, and a checklist of every section with live progress bars.
- The Python status pill now sits above the bottom navigation.
