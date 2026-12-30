// PDF content streams are in painting order. Keep the existing paragraph
// order, and move only values whose glyphs actually overlap a ruled field.
const clean=s=>s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'')
  .replace(/[\u2f00-\u2fd5]/g,c=>c.normalize('NFKC'))
const blanks=/[_＿]{3,}/g
// Approximate relative advances only to split a single glyph run into labels
// and blanks. Preserve the document's reported width and baseline.
const weight=s=>Array.from(s).reduce((n,c)=>n+(c.charCodeAt(0)>255 ? 1 : /\s/.test(c) ? .28 : .556),0)

function findSlots(rows){
  const slots=[]
  for(const row of rows){
    if(!row.horizontal||row.w<=0||row.h<=0)continue
    const runs=[...row.str.matchAll(blanks)]
    if(!runs.length)continue
    if(runs.length>128 || slots.length+runs.length>1024)return null
    const unit=row.w/weight(row.str)
    for(const m of runs){
      const x=row.x+unit*weight(row.str.slice(0,m.index))
      slots.push({row,start:m.index,stop:m.index+m[0].length,x,y:row.y,
        end:x+unit*weight(m[0]),h:row.h,pieces:[],value:''})
    }
  }
  return slots
}

function matchSlot(slots,item){
  let match,best=Infinity
  for(const slot of slots){
    if(slot.row===item)continue
    const h=slot.h, dy=(item.y-slot.y)/h
    if(dy<-.42||dy>.8||item.x<slot.x-h*.65||item.x>=slot.end-h*.10)continue
    if(item.x+item.w<=slot.x||item.w>2*(slot.end-slot.x)+h)continue
    const score=Math.abs(dy-.24)+Math.abs(item.x-slot.x)/h*.15
    if(score<best){match=slot;best=score}
  }
  return match
}

function formValue(a){
  // No metadata, signature dictionaries, passwords or hidden annotations.
  if(a.hidden||a.noView||(a.annotationFlags & 35)||a.password||(a.fieldFlags & 8192))return ''
  let v
  if(a.subtype==='Widget'&&['Tx','Ch'].includes(a.fieldType))v=a.fieldValue
  if(a.subtype==='FreeText')v=a.contentsObj?.str
  if(Array.isArray(v))v=v.join('、')
  return typeof v==='string'?clean(v).trim():''
}

export function pageLayout(items,annotations=[]){
  const rows=[]
  for(const it of items){
    if(typeof it.str!=='string')continue
    const [a,b,,,x,y]=it.transform||[]
    rows.push({str:clean(it.str),eol:it.hasEOL,x,y,w:it.width,h:it.height,
      horizontal:a>0&&Math.abs(b)<.01*a})
  }
  // Keep the original text and flag unusually complex pages for manual review.
  const slots=findSlots(rows)
  if(!slots||(slots.length+annotations.length)*rows.length>4_000_000){
    const text=rows.map(r=>r.str+(r.eol?'\n':'')).join('').replace(/\r\n?/g,'\n').trim()
    return {slots:[],result:()=>({text,restored:0,unmatched:1})}
  }
  let unmatched=0
  for(const slot of slots){
    const left=rows.filter(r=>r.horizontal&&Math.abs(r.y-slot.y)<slot.h*.7&&r.x<slot.x)
      .map(r=>r===slot.row?r.str.slice(0,slot.start):r.str).join('').slice(-18)
    slot.signature=/签[名字署章]|盖章|印章|签字|签约代表|手印|公章|骑缝/.test(left)
  }
  if(slots.length){
    for(const item of rows){
      if(!item.str.trim()||!item.horizontal||/[_＿]{3,}/.test(item.str))continue
      const slot=matchSlot(slots,item)
      if(!slot||item.h<slot.h*.38||item.h>slot.h*1.8)continue
      slot.pieces.push(item)
    }
  }
  for(const slot of slots){
    let last
    for(const item of slot.pieces.sort((l,r)=>l.x-r.x)){
      const s=item.str.trim()
      if(last&&item.x<last.x+last.w-.3*slot.h&&s!==last.str.trim()){
        // Two competing fills: leave both in the source and require review.
        slot.value=''
        unmatched++
        break
      }
      if(!last||last.str.trim()!==s||Math.abs(item.x-last.x)>1){
        const gap=last?item.x-last.x-last.w:0
        slot.value+=(gap>.4*slot.h?' ':'')+s
        last=item
      }
    }
    if(slot.value)for(const item of slot.pieces)item.moved=true
  }
  let extra=0
  for(const a of annotations){
    const value=formValue(a)
    if(!value||!a.rect)continue
    const [x,b,r,t]=a.rect
    if(t<=b||r<=x)continue
    const slot=matchSlot(slots,{x,y:b+(t-b)*.30,w:r-x})
    if(slot){
      if(!slot.value)slot.value=value
      else if(slot.value!==value)unmatched++
      continue
    }
    // A visible textbox next to a label may have a border instead of underscores.
    const label=rows.filter(row=>!row.moved&&row.horizontal&&row.y>=b-row.h*.35&&row.y<=t
      &&row.x+row.w<=x+2&&/[:：]\s*$/.test(row.str)).sort((a,b)=>b.x+b.w-a.x-a.w)[0]
    if(label&&x-label.x-label.w<3*label.h){label.str+=value;extra++}
    else unmatched++
  }
  function result(){
    const lines=rows.map(r=>r.moved?'':r.str)
    let restored=extra
    const indices=new Map(rows.map((row,i)=>[row,i]))
    // Reverse order preserves character offsets for several blanks in one run.
    for(let i=slots.length-1;i>=0;i--){
      const slot=slots[i]
      if(!slot.value)continue
      const j=indices.get(slot.row),s=lines[j]
      lines[j]=s.slice(0,slot.start)+slot.value+s.slice(slot.stop)
      restored++
    }
    const text=lines.map((s,j)=>s+(rows[j].eol?'\n':'')).join('').replace(/\r\n?/g,'\n').trim()
    return {text,restored,unmatched}
  }
  return {slots,result}
}
