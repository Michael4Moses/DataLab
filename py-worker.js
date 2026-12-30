/* DataLab Python runtime. Pyodide and all Python work stay off the UI thread. */
'use strict';
const PY_CACHE = 'datalab-py-v1';
const CDN_PREFIX = 'https://cdn.jsdelivr.net/pyodide/';
let pyodide = null;
let initPromise = null;
let snsLiteSource = '';
let seabornState = 'not-loaded';

// Fallback cache for browsers where the service worker is not controlling yet.
try {
  if (typeof caches !== 'undefined' && !self.__datalabFetchWrapped) {
    self.__datalabFetchWrapped = true;
    const originalFetch = self.fetch.bind(self);
    self.fetch = async function(input, init) {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const method = (init && init.method) || (input && input.method) || 'GET';
      if (method === 'GET' && url.startsWith(CDN_PREFIX)) {
        try {
          const cache = await caches.open(PY_CACHE);
          const hit = await cache.match(url);
          if (hit) return hit;
          const response = await originalFetch(input, init);
          if (response && response.ok) await cache.put(url, response.clone());
          return response;
        } catch (_) { return originalFetch(input, init); }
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
    progress(id, 'Loading the Python runtime in the background…');
    importScripts(message.py + 'pyodide.js');
    pyodide = await loadPyodide({indexURL:message.py});
    progress(id, 'Loading core data science libraries…');
    await pyodide.loadPackage(['numpy','pandas','matplotlib']);
    progress(id, 'Preparing built-in practice datasets…');
    try { pyodide.FS.mkdirTree('/datasets'); } catch (_) {}
    for (const [name, csv] of Object.entries(message.datasets || {})) {
      pyodide.FS.writeFile('/datasets/' + name + '.csv', csv);
    }
    pyodide.runPython(message.helper || '');
    pyodide.runPython(message.dshelp || '');
    snsLiteSource = message.snslite || '';
    progress(id, 'Python is ready. Your code will run in the background.');
    return true;
  })();
  try { return await initPromise; }
  catch (error) { initPromise = null; pyodide = null; throw error; }
}

async function ensureSeaborn() {
  if (seabornState === 'real' || seabornState === 'lite') return;
  try {
    await pyodide.loadPackage('seaborn');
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
        if (names.length) { progress(id, 'Downloading optional machine-learning libraries…'); await pyodide.loadPackage(names); }
        reply(id, {loaded:names});
      } else throw new Error('Unknown worker command: ' + message.type);
    }
  } catch (error) { fail(id, error); }
}

// A single execution queue prevents two learner programs from modifying the same
// Python namespace or Matplotlib state at the same time.
let queue = Promise.resolve();
self.onmessage = event => {
  const message = event.data || {};
  queue = queue.then(() => handle(message)).catch(error => fail(message.id, error));
};
