<p align="center"><img src="assets/logo-horizontal.svg" alt="DataLab: Learn data science with Python" width="420"></p>

# DataLab: Learn Data Science with Python

A single-page app that teaches data science from zero. Python runs **inside the browser** (via [Pyodide](https://pyodide.org)), so there is nothing to install.

## What is inside

- 38 lessons: getting started with Python, variables and types, arithmetic, lists, tuples, sets, dictionaries, loops, functions, `input()` (login and calculator), classes (OOP), a grading and ranking project, NumPy (3 lessons), pandas (6 lessons), SQL, Matplotlib and seaborn charts, statistics, probability, an exploratory project, a real-data case study and intro machine learning.
- Every lesson: a real-life problem, plain-English explanation, runnable code with line-by-line notes, a "Watch out" box of common mistakes, a spoken summary (device text-to-speech) and some diagrams.
- 82 exercises with two levels of hints, 12 multi-step challenges with four hints, quizzes and a mini quiz per lesson (🏅 badge, no locks).
- A **Data** tab: four built-in real datasets (wine, breast cancer, diabetes, iris) and upload of your own CSV or Excel file (read in the browser only, never sent anywhere).
- Light and dark themes. Progress is saved in the browser (localStorage).

## Run it

Open `index.html` in a modern browser (installing and offline mode need the site to be served over HTTPS, for example on GitHub Pages). The first time you press Run, the browser downloads the Python engine (about 30 MB) from the jsDelivr CDN, so an internet connection is needed for that first run.

## Publish it with GitHub Pages

1. Create a repository and push these files to the `main` branch.
2. Go to **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
4. After a minute your site is live at `https://<your-username>.github.io/<repository-name>/`.

## Install it as an app (PWA)

When the site is served over HTTPS (GitHub Pages does this), DataLab can be installed and used offline:

- **Android (Chrome):** tap the **Install** button in the app header, or open the browser menu and choose **Install app** or **Add to Home screen**.
- **iPhone / iPad (Safari):** tap **Share**, then **Add to Home Screen**.
- **Windows / Mac / Chromebook (Chrome or Edge):** click the install icon in the address bar, or use the **Install** button in the app header.

Offline: the lessons, quizzes and datasets are stored on the device straight away. The Python engine (about 30 MB) is downloaded the first time you press Run and then kept, so later visits also run code offline. The first Run needs internet.

When you publish a new `index.html`, change `VERSION` at the top of `sw.js` (for example from `datalab-v2` to `datalab-v3`) so installed copies pick up the update.

## Python is downloaded only once

The Python files are saved on the device the first time (in the browser's Cache Storage, and by the service worker when installed). The **Python on this device** card on the Learn screen and in the Guide tab shows whether they are saved, can download everything in one go (best on Wi-Fi), and can delete the saved copy. If a download is interrupted, files already saved are kept and the next try continues from there.

## Datasets

The bundled datasets are the classic small real datasets that ship with scikit-learn. They are for learning only (the breast cancer data is not for medical use).

| File | Source |
| --- | --- |
| wine | UCI Machine Learning Repository (Forina et al.) |
| breast_cancer | UCI ML Repository, Wisconsin Diagnostic Breast Cancer |
| diabetes | Efron et al. (2004), "Least Angle Regression" |
| iris | R. A. Fisher (1936), UCI ML Repository |

See each source for its terms. The datasets are embedded inside `index.html` so the app works without downloading them.

## Logo

The logo files are in `assets/`: `logo-mark.svg`, `logo-mark-reversed.svg`, `logo-horizontal.svg` and `logo-horizontal-reversed.svg` (the wordmark uses the Sora font, falling back to a system font), plus `favicon.svg`. The app already shows the mark in its header and as the browser tab icon.

## Notes

- Python, pandas, NumPy, Matplotlib, seaborn and scikit-learn are loaded from the Pyodide CDN at run time; they are not included in this repository.
- `input()` cannot pop up a prompt inside a web page, so answers are typed in a box under the code, one per line.
- No licence file is included. Add one (for example MIT) before sharing the code publicly.


## Recent improvements

- Python runs in `py-worker.js`, a dedicated Web Worker, so long-running code and package loading do not block the DataLab interface.
- The worker loads Pyodide and the core NumPy, pandas and Matplotlib packages only when a learner first runs code or explicitly downloads Python. Returning to the app does not automatically initialise Python.
- The Service Worker preserves both `datalab-py-v1` and `datalab-pyodide` cache stores when the app shell is updated. The worker also has a Cache Storage fallback for Pyodide CDN requests.
- The Projects tab includes guided student-performance, retail-sales, customer-segmentation and regression projects, with starter code, tasks and portfolio deliverables.
- Machine-learning packages are loaded when needed (or when the learner taps the optional pre-download button). A first download still requires internet; subsequent use can work offline when the browser retains the caches.

### Deployment note

Deploy `index.html`, `sw.js`, and `py-worker.js` together at the same path. If `py-worker.js` is missing or served from a different directory, Python execution will fail. Bump the `VERSION` constant in `sw.js` for each future release.

### Current scope

The Projects tab provides guided practice and portfolio checklists. It does not yet provide cloud-based AI mentoring, automated GitHub publishing, or a verified professional certification; those require additional backend services or integrations.
