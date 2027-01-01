/* DataLab Python runtime. Pyodide and all Python work stay off the UI thread. */
'use strict';
const PY_CACHE = 'datalab-py-v2';
const CDN_PREFIX = 'https://cdn.jsdelivr.net/pyodide/';
let pyodide = null;
let initPromise = null;
let snsLiteSource = '';
let seabornState = 'not-loaded';

let currentId = 0, dlBytes = 0, dlFiles = 0;
function note(msg) { if (currentId) self.postMessage({id: currentId, type: 'progress', message: msg}); }
// Fallback cache for when the service worker is not controlling the page yet.
// Only complete, successful, non-opaque responses are kept, so a bad download is never saved.
try {
  if (typeof caches !== 'undefined' && !self.__datalabFetchWrapped) {
    self.__datalabFetchWrapped = true;
    const originalFetch = self.fetch.bind(self);
    self.fetch = async function(input, init) {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const method = (init && init.method) || (input && input.method) || 'GET';
      const viaSW = !!(self.navigator && navigator.serviceWorker && navigator.serviceWorker.controller);
      if (method === 'GET' && url.startsWith(CDN_PREFIX)) {
        let cache = null;
        if (!viaSW) { try { cache = await caches.open(PY_CACHE); const hit = await cache.match(url); if (hit) return hit; } catch (_) { cache = null; } }
        const response = await originalFetch(input, init);
        if (response && response.status === 200) {
          const len = parseInt(response.headers.get('content-length') || '0', 10) || 0;
          dlBytes += len; dlFiles++;
          note('Downloading Python files… ' + (dlBytes / 1048576).toFixed(1) + ' MB so far');
          if (cache) { try { await cache.put(url, response.clone()); } catch (_) {} }
        }
        return response;
      }
      return originalFetch(input, init);
    };
  }
} catch (_) {}

function progress(id, message) { self.postMessage({id, type:'progress', message}); }
function reply(id, result) { self.postMessage({id, ok:true, result}); }
function fail(id, error) { self.postMessage({id, ok:false, error:String(error && error.message || error)}); }

async function initialise(message, id) {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    currentId = id;
    progress(id, 'Loading the Python runtime…');
    try { importScripts(message.py + 'pyodide.js'); }
    catch (e) { throw new Error('Could not download the Python runtime. Check your internet connection and try again. (' + String(e && e.message || e) + ')'); }
    try { pyodide = await loadPyodide({indexURL:message.py}); }
    catch (e) { throw new Error('Python runtime failed to start: ' + String(e && e.message || e)); }
    progress(id, 'Preparing built-in practice datasets…');
    try { pyodide.FS.mkdirTree('/datasets'); } catch (_) {}
    for (const [name, csv] of Object.entries(message.datasets || {})) {
      pyodide.FS.writeFile('/datasets/' + name + '.csv', csv);
    }
    pyodide.runPython(message.helper || '');
    pyodide.runPython(message.dshelp || '');
    snsLiteSource = message.snslite || '';
    progress(id, 'Python is ready.');
    currentId = 0;
    return true;
  })();
  try { return await initPromise; }
  catch (error) { initPromise = null; pyodide = null; currentId = 0; throw error; }
}

async function ensureSeaborn() {
  if (seabornState === 'real' || seabornState === 'lite') return;
  try {
    await pyodide.loadPackage(['numpy','pandas','matplotlib']);
    pyodide.runPython('import seaborn');
    seabornState = 'real';
  } catch (error) {
    try {
      pyodide.FS.writeFile('/home/pyodide/seaborn.py', snsLiteSource);
      pyodide.runPython('import sys\nif "/home/pyodide" not in sys.path: sys.path.insert(0, "/home/pyodide")\nimport seaborn');
      seabornState = 'lite';
    } catch (fallbackError) {
      seabornState = 'failed';
      throw new Error('Could not load seaborn: ' + String(fallbackError.message || fallbackError));
    }
  }
}

async function runCode(message, id) {
  const code = String(message.code || '');
  if (/\bseaborn\b/.test(code)) {
    progress(id, 'Preparing chart tools…');
    await ensureSeaborn();
  }
  progress(id, 'Running your Python code…');
  if (/\.plot\b|\.hist\(|\.boxplot\(|\.scatter\(/.test(code)) {
    try { await pyodide.loadPackage(['numpy','pandas','matplotlib']); } catch (_) {}
  }
  if (/load_dataset|load_uploaded|read_csv|read_excel|DataFrame/.test(code)) {
    progress(id, 'Loading pandas…');
    try { await pyodide.loadPackage(['numpy','pandas'], {messageCallback: m => progress(id, m), errorCallback: m => progress(id, m)}); } catch (_) {}
  }
  // Machine-learning tools are loaded explicitly so a failed download is reported instead of hidden.
  const heavy = [];
  if (/\bsklearn\b|scikit/.test(code)) heavy.push('scikit-learn');
  if (/\bscipy\b/.test(code)) heavy.push('scipy');
  if (heavy.length) {
    const need = ['numpy','pandas', ...heavy];
    progress(id, 'Loading ' + heavy.join(' and ') + ' (large, first time needs internet)…');
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try { await pyodide.loadPackage(need, {messageCallback: m => progress(id, m), errorCallback: m => progress(id, m)}); lastErr = null; break; }
      catch (e) { lastErr = e; progress(id, 'Retrying the download…'); }
    }
    if (lastErr) throw new Error('Could not load ' + heavy.join(' and ') + ': ' + String(lastErr && lastErr.message || lastErr) + '. Check your internet connection and run again.');
  }
  try {
    const importScan = seabornState === 'lite' ? code.replace(/^\s*import\s+seaborn[^\n]*$/gm, '').replace(/^\s*from\s+seaborn[^\n]*$/gm, '') : code;
    await pyodide.loadPackagesFromImports(importScan, {messageCallback: m => progress(id, m), errorCallback: m => progress(id, m)});
  } catch (_) { /* Python will return the useful import error during execution. */ }
  pyodide.globals.set('_tmpq', message.inputs || []);
  pyodide.runPython('import builtins\nbuiltins._INQ = list(_tmpq)\ndel _tmpq');
  const output = [];
  pyodide.setStdout({batched: value => output.push(value)});
  pyodide.setStderr({batched: value => output.push(value)});
  const namespace = pyodide.runPython('{"__name__":"__main__"}');
  let error = null, pass = null, checkError = null, figures = [];
  try { await pyodide.runPythonAsync(code, {globals:namespace}); }
  catch (e) { error = String(e && e.message || e); }
  if (!error && message.check) {
    try { pass = !!pyodide.runPython('bool(' + message.check + ')', {globals:namespace}); }
    catch (e) { pass = false; checkError = String(e && e.message || e); }
  }
  try {
    const result = pyodide.runPython('_grab()');
    figures = result.toJs();
    result.destroy();
  } catch (_) {}
  try { namespace.destroy(); } catch (_) {}
  return {out:output.join('\n'), err:error, figs:figures, pass, perr:checkError, seaborn:seabornState};
}

async function handle(message) {
  const id = message.id;
  try {
    if (message.type === 'init') {
      await initialise(message, id);
      reply(id, {ready:true});
    } else {
      if (!pyodide) throw new Error('Python has not been initialised.');
      if (message.type === 'run') reply(id, await runCode(message, id));
      else if (message.type === 'writeFile') {
        const data = message.data instanceof Uint8Array ? message.data : new Uint8Array(message.data || []);
        pyodide.FS.writeFile(message.path, data);
        reply(id, {written:true});
      } else if (message.type === 'loadPackages') {
        const names = (message.names || []).filter(name => name && name !== 'sqlite3');
        if (names.length) { currentId = id; progress(id, 'Downloading optional machine-learning libraries…'); await pyodide.loadPackage(names, {messageCallback: m => progress(id, m), errorCallback: m => progress(id, m)}); currentId = 0; }
        reply(id, {loaded:names});
      } else throw new Error('Unknown worker command: ' + message.type);
    }
  } catch (error) { fail(id, error); }
}

// A single execution queue prevents two learner programs from modifying the same
// Python namespace or Matplotlib state at the same time.
// Save the library files on the device without loading them into memory.
async function prefetch(message, id) {
  const base = message.py;
  const lock = await (await fetch(base + 'pyodide-lock.json')).json();
  const pk = lock.packages || {};
  const want = new Set(), stack = [...(message.names || [])];
  while (stack.length) {
    const n = String(stack.pop()).toLowerCase();
    if (want.has(n) || !pk[n]) continue;
    want.add(n);
    (pk[n].depends || []).forEach(d => stack.push(d));
  }
  const files = [...want].map(n => pk[n].file_name).filter(Boolean);
  let done = 0;
  for (const f of files) {
    const url = /^https?:/.test(f) ? f : base + f;
    try {
      if (!(await caches.match(url))) { const r = await fetch(url); if (r && r.ok) await r.arrayBuffer(); }
    } catch (_) {}
    done++;
    self.postMessage({id, type:'progress', message:'Saving libraries for offline use… ' + done + '/' + files.length});
  }
  return {files: files.length};
}

let queue = Promise.resolve();
self.onmessage = event => {
  const message = event.data || {};
  if (message.type === 'prefetch') { prefetch(message, message.id).then(r => reply(message.id, r), e => fail(message.id, e)); return; }
  queue = queue.then(() => handle(message)).catch(error => fail(message.id, error));
};
