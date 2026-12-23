# DataLab: Learn Data Science with Python

A single-page app that teaches data science from zero. Python runs **inside the browser** (via [Pyodide](https://pyodide.org)), so there is nothing to install.

## What is inside

- 38 lessons: getting started with Python, variables and types, arithmetic, lists, tuples, sets, dictionaries, loops, functions, `input()` (login and calculator), classes (OOP), a grading and ranking project, NumPy (3 lessons), pandas (6 lessons), SQL, Matplotlib and seaborn charts, statistics, probability, an exploratory project, a real-data case study and intro machine learning.
- Every lesson: a real-life problem, plain-English explanation, runnable code with line-by-line notes, a "Watch out" box of common mistakes, a spoken summary (device text-to-speech) and some diagrams.
- 82 exercises with two levels of hints, 12 multi-step challenges with four hints, quizzes and a mini quiz per lesson (🏅 badge, no locks).
- A **Data** tab: four built-in real datasets (wine, breast cancer, diabetes, iris) and upload of your own CSV or Excel file (read in the browser only, never sent anywhere).
- Light and dark themes. Progress is saved in the browser (localStorage).

## Run it

Open `index.html` in a modern browser. The first time you press Run, the browser downloads the Python engine (about 30 MB) from the jsDelivr CDN, so an internet connection is needed for that first run.

## Publish it with GitHub Pages

1. Create a repository and push these files to the `main` branch.
2. Go to **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
4. After a minute your site is live at `https://<your-username>.github.io/<repository-name>/`.

## Datasets

The bundled datasets are the classic small real datasets that ship with scikit-learn. They are for learning only (the breast cancer data is not for medical use).

| File | Source |
| --- | --- |
| wine | UCI Machine Learning Repository (Forina et al.) |
| breast_cancer | UCI ML Repository, Wisconsin Diagnostic Breast Cancer |
| diabetes | Efron et al. (2004), "Least Angle Regression" |
| iris | R. A. Fisher (1936), UCI ML Repository |

See each source for its terms. The datasets are embedded inside `index.html` so the app works without downloading them.

## Notes

- Python, pandas, NumPy, Matplotlib, seaborn and scikit-learn are loaded from the Pyodide CDN at run time; they are not included in this repository.
- `input()` cannot pop up a prompt inside a web page, so answers are typed in a box under the code, one per line.
- No licence file is included. Add one (for example MIT) before sharing the code publicly.
