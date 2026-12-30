// Entity IDs stay stable while editing. Never derive them from a name or account.
export const labels={人:'个人',企:'企业',机:'电话',邮:'邮箱',证:'证件',码:'信用代码',卡:'账户',址:'地址',号:'编号',其:'其他'};
export const groups=['姓名','企业机构','联系方式','证件及代码','银行账户','详细地址','其他编号'];
export const category={人:0,企:1,机:2,邮:2,证:3,码:3,卡:4,址:5,号:6,其:6};
function letters(index){
  let id='';
  do {
    id=String.fromCharCode(65+index%26)+id;
    index=Math.floor(index/26)-1;
  } while(index>=0);
  return id;
}
export function nextTag(k,raw,spans){
  const used=new Set(spans.map(x=>x.tag));
  let tag,i=0;
  do {tag='【'+labels[k]+letters(i++)+'】'} while(used.has(tag)||raw.includes(tag));
  return tag;
}
export function identify(raw,spans){
  let end=0;
  const ids=new Map(), counters={};
  return spans.map(s=>{
    if(!Number.isInteger(s.start)||!Number.isInteger(s.end)||s.start<end||s.end<=s.start||s.end>raw.length)throw Error('Invalid range');
    end=s.end;
    const k=Object.hasOwn(labels,s.k)?s.k:'其';
    const key=k+':'+(s.tag || raw.slice(s.start,s.end));
    if(!ids.has(key)){
      counters[k]??=0;
      let tag;
      do{tag='【'+labels[k]+letters(counters[k]++)+'】'}while(raw.includes(tag));
      ids.set(key,tag);
    }
    return {start:s.start,end:s.end,k,tag:ids.get(key)};
  });
}
export function occurrences(raw,range){
  const part=raw.slice(range.start,range.end);
  if(!part)return [];
  const found=[range];
  for(let i=0;(i=raw.indexOf(part,i))>=0;i+=part.length){
    if(i+part.length<=range.start||i>=range.end)found.push({start:i,end:i+part.length});
  }
  return found.sort((a,b)=>a.start-b.start);
}
// Applying a new range replaces overlapping annotations. If several source
// occurrences touch other annotations the UI warns before replacing them.
export function change(spans,ranges,replacement){
  const kept=[];
  let i=0;
  for(const span of spans){
    while(i<ranges.length && ranges[i].end<=span.start)i++;
    if(i===ranges.length || ranges[i].start>=span.end)kept.push(span);
  }
  if(replacement)for(const {start,end} of ranges)kept.push({start,end,...replacement});
  return kept.sort((a,b)=>a.start-b.start);
}
