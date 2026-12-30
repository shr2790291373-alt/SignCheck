// One OCR instance belongs to one import. Bound both page renders and total work.
const counts = new WeakMap()

function matchImages({fnArray, argsArray}, pdf, slots) {
  const {OPS, Util} = pdf
  const stack = [], matches = new Map()
  let matrix = [1,0,0,1,0,0]
  for (let i=0; i<fnArray.length; i++) {
    const op = fnArray[i], args = argsArray[i]
    if (op === OPS.save || op === OPS.paintFormXObjectBegin || op === OPS.beginGroup) {
      stack.push(matrix)
      if (op === OPS.paintFormXObjectBegin && args[0]) matrix = Util.transform(matrix,args[0])
    } else if (op === OPS.restore || op === OPS.paintFormXObjectEnd || op === OPS.endGroup) {
      matrix = stack.pop() ?? matrix
    } else if (op === OPS.transform) {
      matrix = Util.transform(matrix,args)
    } else if (op === OPS.paintImageXObject || op === OPS.paintInlineImageXObject) {
      // Image space is a unit square. Ignore rotated, square and page-sized artwork.
      const [w,b,c,h,x,y] = matrix
      if (Math.abs(b) > .01 || Math.abs(c) > .01 || !(h>0 && w>=1.5*h && w<=26*h)) continue
      const hits = slots.filter(s => h>=.55*s.h && h<=2.2*s.h &&
        x>=s.x-.15*s.h && x+w<=s.end+.15*s.h &&
        y>=s.y-.4*s.h && y<=s.y+.6*s.h && y+h<=s.y+2.25*s.h && y+h>=s.y+.5*s.h)
      for (const s of hits) {
        // Do not guess when images or fields overlap each other.
        matches.set(s, hits.length===1 && !matches.has(s) ? {x,y,w,h} : null)
      }
    }
  }
  return matches
}

// Reject blank or densely painted areas, and predominantly red seal impressions.
function looksLikeText(ctx,pad,width,height) {
  const {data} = ctx.getImageData(pad,pad,Math.ceil(width),Math.ceil(height))
  let ink = 0, red = 0
  for (let i=0; i<data.length; i+=4) {
    const r = data[i], g = data[i+1], b = data[i+2]
    if (r>g+45 && r>b+45) red++
    else if (r+g+b<560) ink++
  }
  return ink>=12 && ink<data.length*.14 && red<ink*.4
}

export async function readImageFields({page,pdf,slots,ocr,signal,label,warnings,makeCanvas}) {
  signal?.throwIfAborted()
  const empty = slots.filter(s => !s.value && s.end>s.x && s.h>0)
  if (!empty.length) return false
  let used = false, checked = 0
  const message = label+'有图片栏位未能可靠读取，请核对原件并补录。'
  const warn = () => { if (!warnings.includes(message)) warnings.push(message) }
  try {
    const annotationMode = pdf.AnnotationMode.DISABLE
    const ops = await page.getOperatorList({annotationMode})
    signal?.throwIfAborted()
    if (ops.fnArray.length>100000 || empty.length>128) {
      warnings.push(label+'版面复杂，未检查图片栏位，请核对原件。')
      return false
    }
    for (const [slot,box] of matchImages(ops,pdf,empty)) {
      if (!box) { warn(); continue }
      const count = counts.get(ocr) ?? 0
      if (checked>=8 || count>=32) {
        warnings.push(label+'图片栏位较多，剩余栏位请对照原件补录。')
        break
      }
      checked++
      counts.set(ocr,count+1)
      // Render just the image above the rule, with a clean margin for text detection.
      const {x,y,w,h} = box
      const scale = Math.min(96/h, 1500/w, 8)
      const viewport = page.getViewport({scale:scale/(page.userUnit || 1),rotation:0})
      const [left,top] = viewport.convertToViewportPoint(x,y+h)
      const width = w*scale, height = (y+h-Math.max(y,slot.y))*scale, pad = 16
      const [canvas,ctx] = makeCanvas(width+2*pad,height+2*pad)
      try {
        ctx.beginPath()
        ctx.rect(pad,pad,width,height)
        ctx.clip()
        const render = page.render({canvasContext:ctx,viewport,annotationMode,
          transform:[1,0,0,1,pad-left,pad-top]})
        const stop = () => render.cancel()
        signal?.addEventListener('abort',stop,{once:true})
        try { await render.promise }
        finally { signal?.removeEventListener('abort',stop) }
        signal?.throwIfAborted()
        if (!looksLikeText(ctx,pad,width,height)) { warn(); continue }
        used = true
        const value = (await ocr.recognize(canvas,label+'图片栏位',warnings)).trim()
        signal?.throwIfAborted()
        if (value.length<=80 && !/[\r\n]/.test(value) && /[\p{L}\p{N}]/u.test(value)) slot.value = value
        else warn()
      } finally { canvas.width = canvas.height = 0 }
    }
  } catch (error) {
    signal?.throwIfAborted()
    if (error.name==='AbortError' || error.name==='RenderingCancelledException') throw error
    warn()
  }
  return used
}
