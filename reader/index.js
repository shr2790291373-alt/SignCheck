// Read files in memory. Only fixed same-origin runtime assets are requested.
const MAX_CHARS = 50_000
const resource = path => new URL(path, import.meta.url).href
const fail = message => { throw new ReaderError(message) }
class ReaderError extends Error {}

function checkLength(text) {
  if (text.length > MAX_CHARS) fail('正文超过 5 万字符，请拆成较短的文件后导入。')
  return text
}

function decode(bytes) {
  for (const label of ['utf-8', 'gb18030']) {
    try {
      const text = new TextDecoder(label, {fatal:true}).decode(bytes)
      if (!/[\x00-\x08\x0e-\x1f]/.test(text)) return text
    } catch { /* try next encoding */ }
  }
  fail('无法识别文本，请另存为 UTF-8 或 GB18030 文本后导入。')
}

// Only decompress word/document.xml. Ignore relationships and all embedded objects.
async function bodyXML(bytes) {
  const dv = new DataView(bytes.buffer)
  const u16 = i => dv.getUint16(i, true)
  const u32 = i => dv.getUint32(i, true)
  let end = bytes.length - 22
  while (end >= Math.max(0, bytes.length - 65557) && u32(end) !== 0x06054b50) end--
  if (end < 0 || u32(end) !== 0x06054b50 || u16(end+8) !== u16(end+10)) fail('无法读取 DOCX，请检查文件是否损坏或已加密。')
  const decoder = new TextDecoder()
  const limit = 12 * 1024 * 1024
  let pos = u32(end+16)
  for (let i=0; i<u16(end+10); i++) {
    if (u32(pos) !== 0x02014b50) break
    const nameEnd = pos + 46 + u16(pos+28)
    const name = decoder.decode(bytes.subarray(pos+46, nameEnd))
    if (name === 'word/document.xml') {
      const method = u16(pos+10), size = u32(pos+24), start = u32(pos+42)
      if (u16(pos+8)&1 || ![0,8].includes(method) || u32(start) !== 0x04034b50) break
      if (size > limit) fail('Word 文档结构过大，请拆分文件后导入。')
      const offset = start + 30 + u16(start+26) + u16(start+28)
      const data = bytes.subarray(offset, offset + u32(pos+20))
      let stream = new Blob([data]).stream()
      if (method === 8) stream = stream.pipeThrough(new DecompressionStream('deflate-raw'))
      const reader = stream.getReader()
      const content = new Uint8Array(size)
      let n = 0
      while (true) {
        const {value, done} = await reader.read()
        if (done) break
        if (n + value.length > size) {
          await reader.cancel()
          fail('Word 正文与文件记录不一致，请另存后重试。')
        }
        content.set(value,n)
        n += value.length
      }
      if (n !== size) break
      return new TextDecoder('utf-8',{fatal:true}).decode(content)
    }
    pos = nameEnd + u16(pos+30) + u16(pos+32)
  }
  fail('没有找到可读取的 Word 正文，请另存为未加密的 DOCX 文件。')
}

async function word(bytes) {
  const xml = await bodyXML(bytes)
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) fail('此文档包含不支持的 XML 声明。')
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const ns = doc.documentElement.namespaceURI
  const body = doc.getElementsByTagNameNS(ns,'body')[0]
  if (!body || doc.getElementsByTagName('parsererror').length) fail('无法解析 Word 正文。')
  const walker = doc.createTreeWalker(body, NodeFilter.SHOW_ELEMENT, {
    acceptNode(el) {
      if (['del','moveFrom','drawing','pict','object','txbxContent','Fallback'].includes(el.localName)) return NodeFilter.FILTER_REJECT
      return el.namespaceURI === ns ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP
    }
  })
  let result = ''
  for (let node; (node = walker.nextNode());) {
    if (node.localName === 't') result += node.textContent
    else if (node.localName === 'tab') result += '\t'
    else if (node.localName === 'p') {
      // Keep column labels adjacent to their values for local entity detection.
      const cell = node.parentElement
      const nextColumn = cell.localName === 'tc' && cell.previousElementSibling?.localName === 'tc'
        && cell.getElementsByTagNameNS(ns,'p')[0] === node
      result += nextColumn ? '\t' : '\n'
    } else if (['br','cr'].includes(node.localName)) result += '\n'
    checkLength(result)
  }
  return result.trim()
}

function newOCR(progress, signal) {
  let worker, id = 0, ready
  const call = (type, payload, transfer=[]) => new Promise((resolve,reject) => {
    const abort = () => { worker?.terminate(); done(false) }
    const timer = setTimeout(() => done(false), 120000)
    signal?.addEventListener('abort',abort,{once:true})
    function done(ok,data) {
      clearTimeout(timer)
      signal?.removeEventListener('abort',abort)
      if (ok) resolve(data)
      else reject(new ReaderError('本机文字识别失败，请检查浏览器是否支持 WebAssembly，或改用清晰单页图片、粘贴文字。'))
    }
    worker.onerror = event => { event.preventDefault(); done(false) }
    worker.onmessage = ({data}) => {
      if (data.requestId === id) done(data.status === 'success',data.payload)
    }
    worker.postMessage({kind:'worker-transport-request',type,payload,requestId:++id}, transfer)
  })
  function initialize() {
    progress('正在本机加载中文识别模型，首次使用需稍等…')
    worker = new Worker(resource('ocr/worker-entry-C9UNuyOJ.js'),{type:'module'})
    const modelSelection = {textDetectionModelName:'PP-OCRv6_tiny_det',textRecognitionModelName:'PP-OCRv6_tiny_rec'}
    const assets = {det:{url:resource('ocr/det.tar')}, rec:{url:resource('ocr/rec.tar')}}
    const runtimeDefaults = {text_det_limit_side_len:1536,text_det_limit_type:'max',text_det_max_side_limit:4000,
      text_det_thresh:0.3,text_det_box_thresh:0.55,text_det_unclip_ratio:2,text_rec_score_thresh:0}
    const pipelineConfig = {pipelineName:'OCR',modelSelection,assets,runtimeDefaults,pipelineBatchSize:1,
      textDetectionBatchSize:1,textRecognitionBatchSize:1,warnings:[]}
    const ortOptions = {backend:'wasm',wasmPaths:resource('ocr/'),numThreads:1,disableWasmProxy:true}
    return call('init',{options:{...modelSelection,textDetectionModelAsset:assets.det,
      textRecognitionModelAsset:assets.rec,ortOptions,pipelineConfig}})
  }
  return {
    close() { worker?.terminate() },
    async recognize(canvas,label,warnings) {
      signal?.throwIfAborted()
      ready ??= initialize()
      await ready
      signal?.throwIfAborted()
      progress('正在本机识别' + label + '…')
      const imageBitmap = await createImageBitmap(canvas)
      if (signal?.aborted) {imageBitmap.close(); signal.throwIfAborted()}
      const [result] = await call('predict',{sources:[{kind:'imageBitmap',imageBitmap}]},[imageBitmap])
      if (result.items.some(item=>item.score<0.8)) warnings.push(label+'部分文字置信度较低，请核对原件。')
      return result.items.map(item=>item.text.trim()).filter(Boolean).join('\n')
    }
  }
}

function makeCanvas(w,h) {
  const c = document.createElement('canvas')
  c.width = Math.ceil(w)
  c.height = Math.ceil(h)
  const ctx = c.getContext('2d',{alpha:false})
  ctx.fillStyle = '#fff'
  ctx.fillRect(0,0,c.width,c.height)
  return [c,ctx]
}

async function imageText(file,ocr,warnings) {
  const image = await createImageBitmap(file)
  try {
    const scale = Math.min(1,2200 / Math.max(image.width,image.height))
    const [canvas,ctx] = makeCanvas(image.width*scale,image.height*scale)
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    return await ocr.recognize(canvas,'图片',warnings)
  } finally { image.close() }
}

async function pdfText(bytes,ocr,progress,out,signal) {
  const pdf = await import('./pdf/pdf.min.mjs')
  const {pageLayout} = await import('./pdf-layout.js')
  signal?.throwIfAborted()
  pdf.GlobalWorkerOptions.workerSrc = resource('pdf/pdf.worker.min.mjs')
  const task = pdf.getDocument({data:bytes,isEvalSupported:false,enableXfa:false,
    cMapUrl:resource('pdf/cmaps/'),cMapPacked:true,standardFontDataUrl:resource('pdf/standard_fonts/'),
    wasmUrl:resource('pdf/wasm/'),verbosity:0,maxImageSize:50000000})
  const parts = []
  let destroying
  const stop = () => destroying ??= task.destroy().catch(()=>{})
  signal?.addEventListener('abort',stop,{once:true})
  try {
    const doc = await task.promise
    out.pageCount = doc.numPages
    if (doc.numPages > 50) fail('PDF 超过 50 页，请拆分后导入。')
    const blanks = []
    out.recovered = 0
    for (let n=1;n<=doc.numPages;n++) {
      signal?.throwIfAborted()
      const label = '第 ' + n + ' / ' + doc.numPages + ' 页'
      progress('正在读取 PDF ' + label + '…')
      const page = await doc.getPage(n)
      let items = [], annotations = []
      try { items = (await page.getTextContent()).items }
      catch { /* unreadable text layer: render below */ }
      try { annotations = await page.getAnnotations({intent:'display'}) }
      catch { out.warnings.push(label+'的表单无法读取，请对照原件检查。') }
      signal?.throwIfAborted()
      const layout = pageLayout(items, annotations)
      let {text,restored,unmatched} = layout.result()
      if (unmatched) out.warnings.push(label+'有未能对齐的表单内容，请对照原件补录。')
      if (!text || /^[\s\d/—-]{1,14}$/.test(text) || /[\ufffd\ue000-\uf8ff]/.test(text)) {
        out.usedOCR = true
        const {width,height} = page.getViewport({scale:1})
        const viewport = page.getViewport({scale:Math.min(3,2200/Math.max(width,height))})
        const [canvas,canvasContext] = makeCanvas(viewport.width,viewport.height)
        try {
          await page.render({canvasContext,viewport}).promise
          const recognized = await ocr.recognize(canvas,label,out.warnings)
          if (!recognized) blanks.push(n)
          else { text = recognized; restored = 0 }
        } finally { canvas.width = canvas.height = 0 }
      }
      else {
        const slots = layout.slots.filter(s=>!s.value&&!s.pieces.length&&!s.signature)
        if(slots.length){
          try {
            const {readImageFields} = await import('./pdf-image-fields.js')
            const attempted = await readImageFields({page,pdf,slots,ocr,signal,label,warnings:out.warnings,makeCanvas})
            if(attempted)out.usedOCR = true
            const updated = layout.result()
            text=updated.text; restored=updated.restored
          } catch {
            signal?.throwIfAborted()
            out.warnings.push(label+'的图片栏位未能识别，请对照原件检查。')
          }
        }
      }
      out.recovered+=restored
      parts.push(text)
      checkLength(parts.join('\n\n'))
      page.cleanup()
    }
    if (blanks.length) out.warnings.push('第 '+blanks.join('、')+' 页未识别到文字，请核对空页或补录。')
    out.pages = parts
    out.warnings.push('请对照原件核对填写内容、签章和图片，复杂排版可能遗漏或错位。')
    return parts.join('\n\n')
  } catch (e) {
    if (e.name === 'PasswordException') fail('PDF 需要密码，请先在本机另存未加密副本。')
    throw e
  } finally {
    signal?.removeEventListener('abort',stop)
    await stop()
  }
}

export async function readFile(file, onProgress = () => {}, signal) {
  signal?.throwIfAborted()
  if (!file?.size) fail('文件为空，请重新选择。')
  if (file.size > 20*1024*1024) fail('单个文件不能超过 20 MB，请压缩或拆分后导入。')
  const type = file.name.split('.').pop().toLowerCase()
  const out = {text:'',warnings:[],usedOCR:false,pageCount:1}
  const ocr = newOCR(onProgress,signal)
  onProgress('正在本机读取文件…')
  try {
    if (['png','jpg','jpeg','webp'].includes(type)) {
      out.usedOCR = true
      out.text = await imageText(file,ocr,out.warnings)
    } else {
      const bytes = new Uint8Array(await file.arrayBuffer())
      signal?.throwIfAborted()
      if (type === 'pdf') out.text = await pdfText(bytes,ocr,onProgress,out,signal)
      else if (type === 'docx') {
        out.text = await word(bytes)
        out.warnings.push('仅提取 Word 正文，未处理页眉页脚、图片、批注和附件，表格和修订内容请对照原件核查。')
      } else if (['txt','md','text'].includes(type)) out.text = decode(bytes)
      else fail('请选择 TXT、DOCX、PDF、JPG、PNG 或 WebP 文件。旧版 DOC 请先另存为 DOCX。')
    }
    if (out.usedOCR) out.warnings.push('图片识别可能漏字或错字，请重点检查姓名、号码、手写内容和印章。')
    out.text = checkLength(out.text.replace(/\r\n?/g,'\n'))
    if (!out.text.trim()) fail(out.usedOCR ? '未识别出可用文字，请改用更清晰的图片或手动粘贴。' : '未读到正文，请检查文件是否只有图片或空白。')
    return out
  } catch (error) {
    if (error instanceof ReaderError) throw error
    fail('无法在本机读取此文件，请检查格式、加密状态和完整性，或改用新版 Chrome 浏览器。')
  } finally { ocr.close() }
}
