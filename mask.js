import {icons} from './icons.js';
import {samples} from './samples.js';
import {groups,labels,category,identify,occurrences,change,nextTag} from './review.js';

const $=id=>document.getElementById(id);
const source=$('source'), original=$('original'), result=$('result'), popup=$('floating');
const create=(tag,txt='',cls='')=>{
  const el=document.createElement(tag);
  el.textContent=txt;
  el.className=cls;
  return el;
};
const action=(title,fn,cls='')=>{
  const b=create('button',title,cls);
  b.onclick=fn;
  return b;
};
const show=(id,visible)=>{$(id).hidden=!visible};
icons();
let job=0, worker, reader, initTimer, scanTimer, model='loading', busy='', mode='edit';
let raw='', spans=[], undo=[], alerts=[], warnings=[], fallback=false, fromSample=false;
let sync=true, toastTimer=0, selected=-1, activeGroup=-1;
const progress=$('notice');
const number=n=>n.toLocaleString('zh-CN');
const resetTips=$('tips').textContent;

function toast(text){
  clearTimeout(toastTimer);
  $('toast').textContent=text;
  show('toast',true);
  toastTimer=setTimeout(()=>show('toast',false),3200);
}
function ask(title,paragraphs,okLabel='知道了',allowCancel=false){
  if($('dialog').open)return Promise.resolve(false);
  closePopup();
  $('dialog-title').textContent=title;
  const body=$('body'),buttons=$('buttons');
  body.replaceChildren();
  for(const p of paragraphs){
    if(Array.isArray(p))body.append(create('strong',p[0]),create('p',p[1]));
    else body.append(create('p',p));
  }
  buttons.replaceChildren();
  if(allowCancel)buttons.append(action('取消',()=>$('dialog').close('cancel'),'btn'));
  buttons.append(action(okLabel,()=>$('dialog').close('yes'),'btn primary'));
  $('dialog').returnValue='';
  $('dialog').showModal();
  return new Promise(resolve=>$('dialog').addEventListener('close',()=>resolve($('dialog').returnValue==='yes'),{once:true}));
}
$('close').onclick=()=>$('dialog').close('cancel');
$('help').onclick=()=>ask('如何使用合同脱敏',[
  ['1　导入或粘贴','选择 TXT、DOCX、PDF 或图片，也可以把文字粘贴到左侧。单个文件最多 20 MB，PDF 最多 50 页，正文合计最多 5 万字符。多张照片请按页码顺序选择。'],
  ['2　核对两份文字','左侧是识别到的原文，右侧是实际导出的副本。点击上方类别可逐个定位，点击高亮可调整类别、合并代号或恢复原文。拖选左侧文字可补遮或重划范围。'],
  ['3　确认内容后导出','复制或下载纯文本副本。可能漏掉人名、地址和机构简称，请通读全文，并核对金额、日期和义务。扫描页可能有错字，文档中的图片、批注和附件可能未提取。'],
  ['本步仅在本机处理','完成核对后返回工作台，之后仍须确认才会外发副本。清空或刷新会丢弃当前内容。下载的文件与复制到剪贴板的文字由你自行保管。']
]);
$('model').onclick=async()=>{
  const failed=model==='error';
  const yes=await ask('本机识别状态',[
    [model==='ready'?'两套模型已就绪':failed?'模型暂不可用':'正在加载模型','在浏览器内运行 Newmean PII Medium 和中文 BERT Mini，结合号码规则与合同上下文识别。照片和扫描页按需加载 PaddleOCR。'],
    ['数据范围','只从这台电脑读取运行资源，无需调用云端 AI。模型未就绪时只有基础规则可用，姓名和机构尤其容易漏检。'],
    ['识别局限','不保证完全匿名。即使没有提示，合同细节也可能指向特定个人。']
  ],failed?'重新加载模型':'知道了',failed);
  if(failed && yes)boot();
};
function announce(text,isBusy=false){
  progress.replaceChildren(create('span',text));
  progress.classList.toggle('busy',isBusy);
  show('notice',!!text);
  if(isBusy)progress.append(action('取消',cancelJob));
}
function findings(){
  const notes=[];
  if(fallback)notes.push('仅使用基础规则，模型识别未完成。请重点检查人名和机构。');
  if(mode==='review' && !spans.length)notes.push('当前副本与原文相同，请确认是否有遗漏，或选中原文补遮。');
  if(warnings.length)notes.push(...warnings);
  if(alerts.length){
    const messages={
      '候选边界分歧':'部分高亮范围可能过长或过短','同一字段类型分歧':'相同文字的类别不一致',
      '可能遮到条款':'可能误遮了金额、日期或权利义务','身份字段待复核':'请检查当事人和签字栏',
      '人名证据不足':'请检查人名是否准确','类型或长度异常':'请检查代号类别和遮盖范围',
      '第三方身份待查':'请检查联系人和收款人信息','角色字段待核对':'请检查当事人姓名',
    };
    notes.push('首次识别提示　'+alerts.map(x=>messages[x]||x).join('，')+'。');
  }
  announce(notes.join(' '));
  if(fallback)progress.append(action('重试识别',async()=>{
    if(undo.length && !await confirmDiscard())return;
    if(model==='error')boot();
    scan();
  }));
}
function setModel(state){
  model=state;
  $('model').className='model '+state;
  $('model').querySelector('span').textContent=({loading:'正在加载本机模型',ready:'本机模型已就绪',error:'仅基础规则可用'})[state];
}
function boot(){
  worker?.terminate();
  clearTimeout(initTimer);
  setModel('loading');
  try{
    const current=worker=new Worker('./engine/worker.js',{type:'module'});
    current.onmessage=({data})=>{
      if(current!==worker)return;
      if(data.type==='ready'){
        clearTimeout(initTimer);
        setModel('ready');
        if(busy==='scan')announce('正在本机识别姓名、机构、地址与号码…',true);
      }else if(data.type==='error' && data.id==null)onWorkerError(current);
      else if(data.id===job && busy==='scan'){
        if(data.type==='result')finish(data.spans,data.alerts);
        else useRules(job);
      }
    };
    current.onerror=e=>{e.preventDefault();onWorkerError(current)};
    initTimer=setTimeout(()=>onWorkerError(current),45000);
  }catch{onWorkerError(worker)}
}
function onWorkerError(current){
  if(current!==worker)return;
  clearTimeout(initTimer);
  worker?.terminate();
  worker=undefined;
  setModel('error');
  if(busy==='scan')useRules(job);
}
async function useRules(id){
  clearTimeout(scanTimer);
  try{
    const {basic}=await import('./engine/basic.js');
    if(id!==job || busy!=='scan')return;
    finish(basic(raw),[],true);
  }catch{
    if(id===job)failJob('基础识别也未完成，请缩短正文或重新加载页面。');
  }
}
function finish(items,issues,onlyRules=false){
  clearTimeout(scanTimer);
  try{spans=identify(raw,items)}
  catch{return failJob('识别选区异常，未生成副本，请重新识别。')}
  busy='';
  mode='review';
  fallback=onlyRules;
  alerts=Array.isArray(issues)?issues:[];
  undo=[];
  paint(true);
  findings();
  if(matchMedia('(max-width:800px)').matches)(progress.hidden?$('panels'):progress).scrollIntoView({block:'start'});
}
function cancelJob(){
  if(!busy)return;
  job++;
  clearTimeout(scanTimer);
  if(busy==='scan')boot();
  if(busy==='read')reader?.abort();
  busy='';
  update();
  findings();
  toast('本次处理已取消');
}
function failJob(text){
  busy='';
  clearTimeout(scanTimer);
  update();
  announce(text);
}
function scan(){
  if(busy)return;
  if(!source.value.trim()){source.focus();toast('请先输入合同内容或选择文件');return}
  if(source.value.length>50000){announce('内容超过 5 万字符，请拆分后再试。');return}
  clearReview();
  raw=source.value;
  const id=++job;
  busy='scan';
  update();
  announce(model==='loading'?'正在准备本机模型…':'正在本机识别姓名、机构、地址与号码…',true);
  if(model==='error')return useRules(id);
  worker.postMessage({type:'scan',id,text:raw});
  scanTimer=setTimeout(()=>{if(busy==='scan' && job===id)onWorkerError(worker)},150000);
}
function update(){
  const reviewed=mode==='review',active=!!busy,has=!!source.value;
  $('count').textContent=number(source.value.length)+' 字';
  $('hint').textContent=reviewed?'选中原文可补遮':has&&!active?'⌘ / Ctrl + Enter':'';
  show('entry',!reviewed);
  show('original',reviewed);
  show('drop',!has&&!active);
  show('edit',reviewed);
  show('paste',!reviewed);
  show('start',!reviewed);
  show('empty',!reviewed);
  show('result',reviewed);
  show('undo',reviewed);
  show('sync',reviewed);
  show('counter',reviewed);
  $('undo').disabled=active||!undo.length;
  $('start').disabled=active||!source.value.trim();
  $('clear').disabled=active||!has;
  $('use').disabled=active||!reviewed;
  $('save').disabled=$('copy').disabled=!reviewed||active;
  for(const id of ['example','import','edit','paste'])$(id).disabled=active;
  source.readOnly=active||reviewed;
  $('panels').setAttribute('aria-busy',String(active));
  $('tips').textContent=reviewed?'点击类别逐项定位。选中左侧原文可补遮，点击两侧高亮可修改或恢复。请同时核对未高亮的部分。':resetTips;
  $('scopeTitle').textContent=reviewed?'识别结果':'识别范围';
  if(!reviewed && !$('groups').children.length)legend();
}
function clearReview(){
  mode='edit';
  spans=[];undo=[];alerts=[];raw='';fallback=false;
  closePopup();
  original.replaceChildren();
  result.replaceChildren();
  $('groups').replaceChildren();
  selected=activeGroup=-1;
}
function reset(){
  job++;clearTimeout(scanTimer);
  reader?.abort();reader=undefined;
  clearReview();
  warnings=[];fromSample=false;
  source.value='';
  $('filename').textContent='';
  $('file').value='';
  busy='';
  announce('');
  update();
}
function put(text,name,notes=[],sample=false){
  reset();
  source.value=text;
  fromSample=sample;
  $('filename').textContent=name;
  warnings=notes;
  scan();
}
function confirmDiscard(){
  return ask('重新识别这份合同？',['再次识别将替换手动调整的内容。建议先下载需要保留的副本。'],'继续',true);
}
async function replaceOK(){
  if(!source.value.trim() || (fromSample&&!undo.length))return true;
  return ask('替换当前内容？',['当前原文和脱敏副本只保留在本页。导入新内容后无法恢复当前修改。'],'替换',true);
}
$('clear').onclick=async()=>{
  if(!fromSample||undo.length){
    if(!await ask('清空当前合同？',['原文、脱敏副本和代号对应表将一并清空，无法撤销。'],'清空',true))return;
  }
  reset();
  boot();
  source.focus();
};
$('edit').onclick=async()=>{
  if(undo.length && !await confirmDiscard())return;
  const top=original.scrollTop;
  clearReview();
  update();findings();
  source.focus();
  source.scrollTop=top;
};
$('start').onclick=scan;
source.oninput=()=>{
  fromSample=false;
  update();
  if(source.value.length>50000)announce('正文已超过 5 万字符，请拆分后再识别。');
  else findings();
};
source.onkeydown=e=>{
  if((e.metaKey||e.ctrlKey)&&e.key==='Enter'&&!e.isComposing){e.preventDefault();scan()}
};
source.onpaste=()=>{
  if(!source.value.trim())setTimeout(()=>{if(mode==='edit'&&!busy&&source.value.trim())scan()},0);
};
$('paste').onclick=async()=>{
  if(!await replaceOK())return;
  const id=job;
  try{
    const s=await navigator.clipboard.readText();
    if(id!==job||busy||mode!=='edit')return;
    if(!s.trim()){toast('剪贴板中没有文字');return}
    if(s.length>50000){toast('文字超过 5 万字符，请分段粘贴');return}
    put(s,'');
  }catch{source.focus();toast('请在原文框按 ⌘V 或 Ctrl+V 粘贴')}
};
function menu(open=false){
  show('choices',open);
  $('example').setAttribute('aria-expanded',String(open));
}
$('example').onclick=()=>{closePopup();menu($('choices').hidden)};
for(const el of document.querySelectorAll('[data-sample]'))el.onclick=async()=>{
  menu();
  if(!busy && await replaceOK())put(samples[el.dataset.sample],'虚构示例',[],true);
};
$('drop').onclick=$('import').onclick=()=>$('file').click();
$('file').onchange=e=>{
  const files=Array.from(e.target.files);
  e.target.value='';
  filesIn(files);
};
async function filesIn(files){
  if(!files.length||busy)return;
  if(files.length>20||files.length>1&&!files.every(f=>/\.(png|webp|jpe?g)$/i.test(f.name))){
    toast('请选择一份合同，或一次选择最多 20 张照片');return;
  }
  if(!await replaceOK())return;
  closePopup();
  const id=++job;
  const controller=reader=new AbortController();
  busy='read';update();
  announce('正在本机读取文件…',true);
  try{
    const {readFile}=await import('./reader/index.js');
    const parts=[],notes=new Set();
    let length=0;
    for(let n=0;n<files.length;n++){
      const prefix=files.length>1?'第 '+(n+1)+' / '+files.length+' 张 · ':'';
      const data=await readFile(files[n],msg=>{if(id===job)announce(prefix+msg,true)},controller.signal);
      if(id!==job)return;
      parts.push(data.text);
      length+=data.text.length+(n?2:0);
      if(length>50000)throw Error('正文合计超过 5 万字符，请减少图片数量。');
      for(const msg of data.warnings)notes.add(msg);
    }
    put(parts.join('\n\n'),files.length===1?files[0].name:files.length+' 张图片',[...notes]);
  }catch(e){
    if(id===job)failJob(e.message?.match(/[\u4e00-\u9fff]/)?e.message:'文件加载失败，请重试或直接粘贴文字。');
  }finally{
    if(controller===reader)reader=undefined;
  }
}
let depth=0;
for(const ev of ['dragenter','dragover','dragleave','drop'])document.addEventListener(ev,e=>{
  if(!e.dataTransfer.types.includes('Files'))return;
  e.preventDefault();
  if(ev==='dragenter')depth++;
  if(ev==='dragleave')depth=Math.max(0,depth-1);
  if(ev==='drop'){
    depth=0;
    if(!$('dialog').open)filesIn(Array.from(e.dataTransfer.files));
  }
  show('dropzone',depth>0&&!busy&&!$('dialog').open);
});

function legend(){
  const row=$('groups');
  row.replaceChildren();
  groups.forEach((name,i)=>{
    const n=spans.filter(s=>category[s.k]===i).length;
    const b=action(name,()=>{
      if(busy)return;
      closePopup();
      const all=spans.flatMap((s,j)=>category[s.k]===i?[j]:[]);
      const hit=all[(all.indexOf(activeGroup===i?selected:-1)+1)%all.length];
      activeGroup=i;
      highlight(hit);
      for(const panel of [original,result])locate(panel,hit);
      if(matchMedia('(max-width:800px)').matches)original.scrollIntoView({block:'center'});
    },'group');
    b.disabled=!n;b.dataset.group=i;b.prepend(create('i'));
    if(n){
      b.title='点击逐个查看'+name;
      b.append(create('em',n));
    }
    row.append(b);
  });
}
function paint(top=false){
  closePopup();
  for(const panel of [original,result]){
    const fragment=document.createDocumentFragment();
    let cursor=0;
    spans.forEach((s,i)=>{
      fragment.append(raw.slice(cursor,s.start));
      const m=create('mark',panel===original?raw.slice(s.start,s.end):s.tag);
      m.dataset.index=i;
      m.dataset.group=category[s.k];
      m.tabIndex=0;
      m.setAttribute('role','button');
      m.title=panel===original?s.tag+' · 点击修改或恢复':'点击修改或恢复';
      fragment.append(m);
      cursor=s.end;
    });
    fragment.append(raw.slice(cursor));
    panel.replaceChildren(fragment);
    if(top)panel.scrollTop=0;
  }
  $('counter').textContent='已替换 '+number(spans.length)+' 处';
  selected=activeGroup=-1;
  legend();
  update();
}
function highlight(i){
  for(const el of document.querySelectorAll('mark.active'))el.classList.remove('active');
  selected=i;
  if(i<0)return;
  for(const panel of [original,result])panel.querySelector('[data-index="'+i+'"]')?.classList.add('active');
}
function locate(panel,i){
  const m=panel.querySelector('[data-index="'+i+'"]');
  if(m)panel.scrollTop=Math.max(0,m.offsetTop-panel.clientHeight*.4);
}
$('sync').onclick=()=>{
  sync=!sync;
  $('sync').setAttribute('aria-pressed',String(sync));
  toast(sync?'已开启同步滚动':'可独立滚动两份文字');
  if(sync)align(original,result);
};
const ignore=new WeakMap();
function align(panel,other){
  const h=panel.scrollHeight-panel.clientHeight;
  if(!sync||h<=0||mode!=='review')return;
  other.scrollTop=panel.scrollTop/h*(other.scrollHeight-other.clientHeight);
  ignore.set(other,other.scrollTop);
}
for(const panel of [original,result]){
  const other=panel===original?result:original;
  panel.addEventListener('scroll',()=>{
    if(ignore.get(panel)===panel.scrollTop){ignore.delete(panel);return}
    align(panel,other);
  });
  panel.addEventListener('click',e=>{
    if(panel===original && selectionRange())return;
    if(!window.getSelection().isCollapsed)return;
    const m=e.target.closest('mark');
    if(!m||busy)return;
    const i=Number(m.dataset.index);
    const rect=m.getBoundingClientRect();
    const s=spans[i];
    if(sync){
      const target=other.querySelector('[data-index="'+i+'"]');
      if(target && (target.offsetTop<other.scrollTop||target.offsetTop>other.scrollTop+other.clientHeight-25)){
        locate(other,i);ignore.set(other,other.scrollTop);
      }
    }
    openPopup(s,rect,i);
  });
  panel.addEventListener('keydown',e=>{
    if(e.target.tagName==='MARK'&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}
  });
}
// DOM text consists exclusively of exact source slices plus inline marks.
// Offsets thus stay in the same UTF-16 coordinate space used by both models.
function selectionRange(){
  const sel=window.getSelection();
  if(!sel.rangeCount||sel.isCollapsed||mode!=='review'||busy)return;
  const range=sel.getRangeAt(0);
  if(!original.contains(range.startContainer)||!original.contains(range.endContainer))return;
  const prefix=document.createRange();
  prefix.selectNodeContents(original);
  prefix.setEnd(range.startContainer,range.startOffset);
  const start=prefix.toString().length,end=start+range.toString().length;
  if(!raw.slice(start,end).trim())return;
  return {start,end};
}
function showSelection(){
  const range=selectionRange();
  if(!range)return;
  const rect=window.getSelection().getRangeAt(0).getBoundingClientRect();
  const index=spans.findIndex(s=>s.start===range.start&&s.end===range.end);
  openPopup(index<0?range:spans[index],rect,index);
}
original.addEventListener('pointerup',()=>setTimeout(showSelection,0));
original.addEventListener('keyup',e=>{if(e.key.startsWith('Arrow')||e.key==='Shift')showSelection()});
let touchTimer;
document.addEventListener('selectionchange',()=>{
  if(!matchMedia('(pointer:coarse)').matches)return;
  clearTimeout(touchTimer);
  touchTimer=setTimeout(()=>{if(selectionRange())showSelection()},400);
});
function closePopup(){
  popup.hidden=true;
  popup.replaceChildren();
  highlight(-1);
}
function openPopup(range,rect,i){
  if(busy||mode!=='review')return;
  closePopup();
  menu();
  highlight(i);
  const existing=i>=0,value=raw.slice(range.start,range.end);
  const matches=occurrences(raw,range);
  const hit=spans.find(s=>s.start<range.end&&range.start<s.end);
  const header=create('div','','row');
  const x=action('',closePopup,'close');
  x.setAttribute('aria-label','关闭修改');
  x.dataset.ico='x';
  header.append(create('strong',existing?'调整脱敏':'补充脱敏'),x);
  popup.append(header,create('p',value,'excerpt'));
  const types=create('select'),ids=create('select'),all=create('input');
  for(const [k,label] of Object.entries(labels))types.add(new Option(label,k));
  types.value=range.k||hit?.k||'其';
  const selectRow=(name,el)=>{
    const label=create('label',name,'row');label.append(el);popup.append(label);
  };
  selectRow('类别',types);selectRow('代号',ids);
  function populate(){
    const k=types.value;
    ids.replaceChildren();
    const fresh=nextTag(k,raw,spans);
    ids.add(new Option('新建 '+fresh,fresh));
    const names=new Set();
    let preferred;
    for(const s of spans){
      if(s.k!==k)continue;
      const word=raw.slice(s.start,s.end);
      if(word===value)preferred??=s.tag;
      if(names.has(s.tag))continue;
      names.add(s.tag);
      ids.add(new Option(s.tag+' '+word.slice(0,12),s.tag));
    }
    ids.value=k===range.k?range.tag:preferred||fresh;
  }
  types.onchange=populate;
  populate();
  all.type='checkbox';
  if(matches.length>1){
    const line=create('label',' 同时处理全文相同文字（共 '+matches.length+' 处）');
    line.style.display='block';
    line.prepend(all);
    popup.append(line);
  }
  const note=create('p','','warn');
  popup.append(note);
  const target=()=>all.checked?matches:[range];
  const oldTargets=()=>all.checked?spans.filter(s=>raw.slice(s.start,s.end)===value):[range];
  function overlapWarning(){
    const ranges=target();
    const outside=change(spans,ranges,null);
    const whole=new Set(ranges.map(s=>s.start+'/'+s.end));
    const removed=spans.length-outside.length;
    const exact=spans.filter(s=>whole.has(s.start+'/'+s.end)).length;
    const conflict=removed>exact;
    note.textContent=conflict?'新选区与已有标记重叠。应用后会替换原标记，选区外的文字将恢复。':'';
    return conflict;
  }
  all.onchange=overlapWarning;
  overlapWarning();
  const buttons=create('div','','actions');
  if(existing)buttons.append(action('恢复原文',()=>applyChange(oldTargets(),null),'plain'));
  buttons.append(action(existing?'应用修改':'确认补遮',()=>applyChange(target(),{k:types.value,tag:ids.value}),'btn compact primary'));
  popup.append(buttons);
  icons(popup);
  popup.hidden=false;
  const {width,height}=popup.getBoundingClientRect();
  popup.style.left=Math.max(10,Math.min(innerWidth-width-10,rect.left+Math.min(rect.width/2,120)-width/2))+'px';
  popup.style.top=Math.max(8,Math.min(innerHeight-height-8,rect.bottom+height+13<innerHeight?rect.bottom+8:rect.top-height-8))+'px';
}
function applyChange(ranges,replacement){
  if(busy||mode!=='review')return;
  const next=change(spans,ranges,replacement);
  undo.push(spans);if(undo.length>30)undo.shift();
  spans=next;
  getSelection().removeAllRanges();
  paint();
  findings();
  toast((replacement?'已更新 ':'已恢复 ')+ranges.length+' 处');
}
$('undo').onclick=()=>{
  if(!undo.length||busy)return;
  spans=undo.pop();
  getSelection().removeAllRanges();
  paint();findings();toast('已撤销上一步');
};
document.addEventListener('pointerdown',e=>{
  if(!popup.hidden&&!popup.contains(e.target))closePopup();
  if(!e.target.closest('.menu-anchor'))menu();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closePopup();menu()}
  if(!$('dialog').open&&mode==='review'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.shiftKey){
    e.preventDefault();$('undo').click();
  }
});
window.addEventListener('resize',()=>{if(!popup.hidden)closePopup()});
async function exportText(download){
  if(mode!=='review'||busy)return;
  const id=job;
  if(!spans.length||fallback){
    const confirm=await ask('请核对副本',[
      !spans.length?'目前没有任何替换，导出的文字将与原文完全相同。':'本次只使用了基础规则，敏感信息可能仍然可见。'
    ],download?'继续下载':'继续复制',true);
    if(!confirm||id!==job||mode!=='review'||busy)return;
  }
  const text=result.textContent;
  if(download){
    const link=document.createElement('a');
    const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    link.href=url;
    link.download='签前-脱敏副本.txt';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
    toast('已生成 TXT 副本');
  }else{
    try{
      await navigator.clipboard.writeText(text);
      toast('已复制脱敏副本');
    }catch{
      const r=document.createRange();
      r.selectNodeContents(result);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      toast('已选中副本，请按 ⌘C 或 Ctrl+C 复制');
    }
  }
}
$('save').onclick=()=>exportText(true);
$('copy').onclick=()=>exportText(false);
window.addEventListener('pagehide',()=>{
  worker?.terminate();worker=undefined;clearTimeout(initTimer);
  reset();
});
window.addEventListener('pageshow',e=>{if(e.persisted)boot()});
reset();
boot();
const sample=new URLSearchParams(location.search).get('example');
if(Object.hasOwn(samples,sample))put(samples[sample],'虚构示例',[],true);

// Same-origin editor bridge. Data crosses only this page's memory boundary.
// A separate explicit consent in the parent is required before any external call.
window.mountEditor = (draft, done, close) => {
  $('return').onclick = async () => {
    if (busy || source.value.trim()) {
      if (!await ask('返回项目？',['未确认的本次修改将丢弃，已保存到项目的副本保持原样。'],'返回项目',true)) return;
    }
    close();
  };
  $('use').onclick = () => {
    if (busy || mode!=='review') return;
    done({raw, text:result.textContent, spans:spans.map(x=>({...x})),
          alerts:[...alerts], warnings:[...warnings], fallback, file:$('filename').textContent});
  };
  document.body.classList.toggle('adjust',!!draft.raw)
  if (draft.files) filesIn(draft.files);
  else if (draft.raw && draft.spans) {
    raw = source.value = draft.raw;
    spans=draft.spans.map(x=>({...x}));
    mode='review'; alerts=draft.alerts; warnings=draft.warnings; fallback=draft.fallback;
    $('filename').textContent=draft.file;
    paint(true); findings();
  } else if(draft.text) put(draft.text,draft.file||'粘贴的合同');
  else source.focus();
};
