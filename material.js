import {identify} from './review.js'

const limit = 50_000
const separator = '\n\n'

function checkCancelled(signal) {
  if (signal?.aborted) throw new DOMException('本次处理已取消。', 'AbortError')
}

export async function readMaterials(files, onProgress = () => {}, signal) {
  checkCancelled(signal)
  const list = Array.from(files || [])
  if (!list.length || list.length > 20 || (list.length > 1 && !list.every(f => /\.(png|webp|jpe?g)$/i.test(f.name)))) {
    throw Error('请选择一份合同，或按页码顺序选择最多 20 张照片。')
  }
  const parts = [], notes = new Set()
  let length = 0, ocr = false, pdf=null
  try {
    const {readFile} = await import('./reader/index.js')
    for (const [i, file] of list.entries()) {
      checkCancelled(signal)
      const prefix = list.length === 1 ? '' : `第 ${i+1} / ${list.length} 张 · `
      const data = await readFile(file, msg => {
        if (!signal?.aborted) onProgress(prefix + msg)
      }, signal)
      checkCancelled(signal)
      length += data.text.length + (i ? separator.length : 0)
      if (length > limit) throw Error('正文合计超过 5 万字符，请拆分文件或减少图片数量。')
      // Use the reader's real page boundaries, including empty pages and form fills.
      parts.push(...(data.pages || [data.text]))
      if(data.pages)pdf={pageCount:data.pageCount,recovered:data.recovered}
      checkCancelled(signal)
      ocr ||= data.usedOCR
      for (const note of data.warnings) notes.add(note.startsWith('图片部分文字') ? prefix + note : note)
    }
  } catch (error) {
    checkCancelled(signal)
    if (/[\u4e00-\u9fff]/.test(error.message)) throw error
    throw Error('文件加载失败，请重试或直接粘贴文字。')
  }
  return {parts, ocr, pdf, warnings:[...notes], file:list.length === 1 ? list[0].name : list.length + ' 张图片'}
}

// Each call owns its worker. Cancelling one project must not interrupt
// another project's scan or leave an earlier contract queued for inference.
async function detect(raw, onProgress, signal) {
  let worker, timer, stop
  try {
    worker = new Worker(new URL('./engine/worker.js', import.meta.url), {type:'module'})
    return await new Promise(resolve => {
      stop = () => resolve(null)
      signal?.addEventListener('abort', stop, {once:true})
      timer = setTimeout(stop, 45_000)
      worker.onerror = event => { event.preventDefault(); stop() }
      worker.onmessageerror = stop
      worker.onmessage = ({data}) => {
        if (data.type === 'ready') {
          clearTimeout(timer)
          timer = setTimeout(stop, 150_000)
          onProgress('正在本机识别姓名、机构、地址与号码…')
        } else if (data.type === 'result' && data.id === 1) {
          resolve(data)
        } else if (data.type === 'error') stop()
      }
      worker.postMessage({type:'scan', id:1, text:raw})
    })
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', stop)
    worker?.terminate()
  }
}

export async function scanMaterial(raw, file = '粘贴的合同', warnings = [], onProgress = () => {}, signal) {
  checkCancelled(signal)
  if (typeof raw !== 'string' || !raw.trim()) throw Error('请先输入合同内容或选择文件。')
  // The editor stores its source in a textarea. Use its newline convention
  // before measuring UTF-16 offsets so all later selections stay aligned.
  raw = raw.replace(/\r\n?/g, '\n')
  if (raw.length > limit) throw Error('正文超过 5 万字符，请拆分后再试。')
  onProgress('正在准备本机脱敏模型…')
  checkCancelled(signal)
  const result = await detect(raw, onProgress, signal)
  checkCancelled(signal)
  let items = result?.spans
  if (!result) {
    onProgress('模型识别未完成，正在使用本机基础规则…')
    try {
      const {basic} = await import('./engine/basic.js')
      checkCancelled(signal)
      items = basic(raw)
    } catch {
      checkCancelled(signal)
      throw Error('基础识别也未完成，请缩短正文或重新加载页面。')
    }
  }
  let spans
  try {
    spans = identify(raw, items)
  } catch {
    throw Error('识别选区异常，未生成副本，请重新识别。')
  }
  let text = '', cursor = 0
  for (const {start, end, tag} of spans) {
    text += raw.slice(cursor, start) + tag
    cursor = end
  }
  text += raw.slice(cursor)
  if (text.length > limit) throw Error('脱敏副本超过 5 万字符，请拆分原文后重新识别。')
  const alerts = Array.isArray(result?.alerts) ? result.alerts : []
  return {raw, text, spans, alerts, warnings:[...warnings], fallback:!result, file}
}
