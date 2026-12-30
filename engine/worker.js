// Dedicated module worker. Both model loaders only read assets from this directory.
import { analyze } from './basic.js';

const root = new URL('./', import.meta.url);
async function local(path) {
  const url = new URL(path, root);
  if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) throw Error();
  const res = await fetch(url, { mode: 'same-origin', redirect: 'error', credentials: 'omit' });
  if (!res.ok) throw Error();
  return res;
}

async function loadPrimary() {
  const { createRedactor } = await import('./sdk/index.js');
  const model = await createRedactor({
    size: 'medium', engine: 'builtin', cache: false, verify: true,
    modelUrl: new URL('medium/', root).href, fetch: local
  });
  if (!model.info.verified) throw Error();
  return model;
}

async function loadMini() {
  const [ort, { Tokenizer }, vocab, config, labels, bytes] = await Promise.all([
    import('./ort/ort.mjs'), import('./mini/tokenizers.mjs'),
    ...['tokenizer', 'tokconfig', 'config'].map(name => local('mini/mini-' + name + '.json').then(r => r.json())),
    local('mini/mini.onnx').then(r => r.arrayBuffer())
  ]);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  if (Array.from(hash, n => n.toString(16).padStart(2, '0')).join('') !==
    '80db3cf7b9edc7d1ba4cc20561a46efda957b1f07a27ac911d31304be8baf5f3') throw Error();
  const tokenizer = new Tokenizer(vocab, config);
  ort.env.wasm.wasmPaths = new URL('ort/', root).href;
  ort.env.wasm.numThreads = 1;
  const session = await ort.InferenceSession.create(new Uint8Array(bytes), { executionProviders: ['wasm'] });
  return async function detect(text) {
    const { tokens, ids } = tokenizer.encode(text);
    if (ids.length > 128) throw Error();
    const inputs = {};
    for (const name of session.inputNames) {
      const data = BigInt64Array.from(ids, x => BigInt(name === 'input_ids' ? x : name === 'token_type_ids' ? 0 : 1));
      inputs[name] = new ort.Tensor('int64', data, [1, ids.length]);
    }
    const out = await session.run(inputs);
    const scores = out[session.outputNames[0]].data;
    const spans = [];
    let start = 0;
    for (let i = 1; i < tokens.length - 1; i++) {
      while (start < text.length && /\s/.test(text[start])) start++;
      const token = tokens[i] === '[UNK]' ? text[start] : tokens[i].replace(/^##/, '');
      // Mini only sees Chinese BMP characters and punctuation, so token alignment
      // stays in JS UTF-16 coordinates even for documents containing emoji.
      if (!token || !text.startsWith(token, start)) throw Error();
      const end = start + token.length;
      let cls = 0;
      for (let j = 1; j < 9; j++) if (scores[i * 9 + j] > scores[i * 9 + cls]) cls = j;
      if (cls) {
        const label = labels.id2label[cls].slice(2);
        const last = spans.at(-1);
        if (cls % 2 === 0 && last?.end === start && last.label === label) last.end = end;
        else spans.push({ start, end, label });
      }
      start = end;
    }
    if (start !== text.trimEnd().length) throw Error();
    return spans;
  };
}

// Use sentence boundaries when available. At a hard cut, re-scan the tail of
// the last window and prefer spans touching neither artificial boundary.
async function windows(text, limit, margin, detect) {
  const hits = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(text.length, start + limit);
    let next = end;
    if (end < text.length) {
      const tail = text.slice(start + Math.floor(limit / 2), end);
      const cut = Math.max(...['。', '\n', ';', '；', '!', '?', '！', '？'].map(c => tail.lastIndexOf(c)));
      if (cut >= 0) next = end = end - tail.length + cut + 1;
      else {
        if (/[\ud800-\udbff]/.test(text[end - 1])) end--;
        next = end - margin;
        if (/[\udc00-\udfff]/.test(text[next])) next--;
      }
    }
    const segment = text.slice(start, end);
    if (segment.trim()) {
      for (const hit of await detect(segment)) {
        if (next < end && hit.end === segment.length && hit.start >= next - start) continue;
        hits.push({ start: hit.start + start, end: hit.end + start, label: hit.label });
      }
    }
    start = next;
  }
  return hits;
}

const models = Promise.all([loadPrimary(), loadMini()]).then(pair => {
  self.postMessage({type: 'ready'});
  return pair;
}).catch(() => {
  self.postMessage({type: 'error', message: '本地模型加载失败，请使用基础识别并手动复核。'});
  return null;
});

// Keep one inference in flight. Never return the source, candidate values,
// exception payloads or model dumps to the UI.
let queue = Promise.resolve();
self.onmessage = ({data}) => {
  if (data?.type !== 'scan') return;
  const { id, text } = data;
  queue = queue.then(async () => {
    const loaded = await models;
    if (!loaded || typeof text !== 'string') throw Error();
    const [medium, mini] = loaded;
    const source = text.replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0)-65248))
      .replace(/[^\u3400-\u9fff\s,.!?();:。、，；！？：“”]/g, ' ');
    const main = await windows(text, 1800, 96, medium.detect);
    const extra = await windows(source, 106, 24, mini);
    const {spans, alerts} = analyze(text, main, extra);
    self.postMessage({type: 'result', id, spans, alerts});
  }).catch(() => {
    self.postMessage({type: 'error', id, message: '本次模型识别未完成，请使用基础识别并手动复核。'});
  });
};
