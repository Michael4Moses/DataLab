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
