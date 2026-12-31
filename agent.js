import {company as companyDetails} from './report.js'
import {basicReview} from './basic-review.mjs'
import {webDemo,request,status,localCopy} from './services.js'
import {readMaterials,scanMaterial} from './material.js'

// All tools return to the current project. Only explicit consent actions below
// can use the three business routes. Keep the raw text and offsets in this tab.
const companies=doc=>[...new Set(doc.spans.filter(s=>s.k==='企').map(s=>doc.raw.slice(s.start,s.end)))]
const account=()=>btn('settings',webDemo?'查看体验说明':'填写 DeepSeek 凭证','pri','list')
function containsCredential(text){
  return /(?:\bsk-[A-Za-z0-9_-]{16,}|\bBearer\s+[a-z0-9._\-~+/=]{10,}|\b(?:mcpServers|DEEPSEEK_API_KEY|QCC_API_KEY|PKULAW_TOKEN|api[_-]?key)["']?\s*[:=]\s*["'{a-z0-9_-])/i.test(text)
}
const credentialWarning='发现疑似接口凭证。请从材料或消息里删除，凭证只需填在「接口设置」。'
const ready=()=>!!status.configured.DEEPSEEK_API_KEY
const noDoc=Object.freeze({raw:'',spans:[]})

function textPanel(text){
  return `<div class="reviewText" tabindex="0">${marked(text)}</div>`
}
function download(title,text){
  const a=document.createElement('a')
  a.download=title+'.txt';a.href=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function exportReport(p){
  const r=p.report
  const blocks=['签前 · 合同审查报告',r.local?r.message:r.example?'虚构的示例报告，未调用模型。':'本报告由 '+r.model+' 生成，仅供参考。',r.summary,...r.issues.map((item,i)=>
   [i+1+'. '+item.title+(r.example?'（示例）':r.local?'（核对项）':'（'+item.severity+'风险）'),'副本引文　'+item.quote,'对你的影响　'+item.impact,'建议修改　'+item.revision,'协商话术　'+item.talk,
   '依据　'+(item.sources.map(j=>r.evidence[j].title+r.evidence[j].article).join('、')||'待核实')].join('\n')),
   r.message,...r.evidence.map(s=>[s.title,s.article,s.verified?'原文已核对':'待核实',s.status,s.text,s.source,s.url].join(' ')),
   ...p.history.map(row=>row.question+'\n'+row.answer)]
  download('签前-条款审查与追问',blocks.join('\n\n'))
}
function companyConsent(p){
  const names=companies(p.doc)
  showModal('授权查询一家企业',`<p>仅向企查查提交下面的企业全称，用于主体匹配、工商登记和风险扫描。不会提交合同，也不把企业记录发给 DeepSeek。</p>
  <label class="label" for="company">本次查询的企业全称</label>
  <input class="field" id="company" maxlength="100" list="names" autocomplete="off" value="${esc(names[0]||'')}" placeholder="请逐字核对登记名称"><datalist id="names">${names.map(n=>`<option value="${esc(n)}"></option>`).join('')}</datalist>
  ${hint('每次查询可能消耗企查查积分。仅当名称准确时才同意查询。','warn')}
  ${actionrow(btn('close','跳过'),status.configured.QCC_API_KEY?btn('company','同意并查询这家企业','pri','seal'):btn('settings','填写企查查凭证','pri'))}`)
}

function maskCard(p){
  const d=p.doc,notes=[...d.warnings],pdf=p.pdf
  const stats=pdf?[pdf.pageCount+' 页',d.raw.length.toLocaleString('zh-CN')+' 字',pdf.recovered?'识别到 '+pdf.recovered+' 处填写内容':'','已遮盖 '+d.spans.length+' 处'].filter(Boolean).join(' · '):''
  if(d.fallback)notes.push('模型未完成，仅用了基础规则。请重点核对姓名和企业。')
  if(!d.spans.length)notes.push('这份副本与原文相同。请确认没有需要遮盖的信息。')
  if(d.alerts.length)notes.push('请复核　'+d.alerts.join('、'))
  return `<div class="card compactcard"><div class="between wrap"><div class="row tight"><b>${esc(d.file)}</b>${tag(webDemo?'仅在浏览器':'尚未发送','wait')}</div>${btn('original','对照原文','sm','eye')}</div>
    ${pdf?`<div class="between wrap sp"><small class="pdf-info">${stats}</small>${btn('expandCopy','展开全文','quiet sm','down','aria-expanded="false" aria-controls="maskedPreview"')}</div>`:''}
    <div class="excerpt sp" id="maskedPreview" tabindex="0" style="max-height:clamp(100px,15vh,150px);overflow:auto">${marked(d.text)}</div>
    <div class="row wrap sp">${btn('editmask','查看并修改完整副本','sm','pen')}${btn('undoMask','恢复自动遮盖','quiet sm','redo')}</div>
    ${notes.length?hint(esc(notes.join('　')),'caution'):hint('请逐字检查姓名、手机号和企业名。可保留审查需要的金额与日期。')}
    ${actionrow(btn('approve','核对完成，继续','pri','check'),btn('abort',webDemo?'更换材料':'取消发送','quiet'))}</div>`
}

function reviewCard(p){
  if(webDemo)return `<div class="card compactcard"><div class="between wrap"><b>${esc(p.file)}</b>${btn('revisit','返回核对','quiet sm','pen')}</div>
    <p>当前立场　${esc(p.role)}　 /　 优先关注　${esc(p.focus)}</p>
    <details><summary>查看核对过的副本</summary>${textPanel(p.doc.text)}</details>
    ${hint('仅按副本中的关键词和待确认标记列出核对点，不分析口头承诺或判断合同效力。')}
    ${actionrow(btn('basicReview','开始基础检查','pri','seal'),btn('requirements','调整需求','quiet'))}</div>`

  return `<div class="card compactcard"><div class="between wrap"><b>${esc(p.file)}</b>${btn('revisit','返回核对','quiet sm','pen')}</div>
  <div class="excerpt sp">审查立场　${esc(p.role)}<br>优先关注　${marked(p.focus)}<br>补充约定　${marked(p.note||'未补充')}</div>
  ${p.companyResult?`<details class="sp"><summary>查看本次企业核查结果 · 不随合同发送</summary>${companyDetails(p)}</details>`:''}
  <details class="sp"><summary>查看将要发送的完整副本</summary>${textPanel(p.doc.text)}</details>
  <p class="tiny">确认后把上面的副本和审查需求交给 DeepSeek。已配置的法律检索服务只接收法规检索词。调用可能产生费用。</p>
  ${ready()?`<label class="consent"><input type="checkbox" id="consent">我已核对副本和补充信息，同意本次审查。</label>`:''}
  ${actionrow(ready()?btn('submitReview','确认并发送脱敏副本','pri','send','disabled'):account(),btn('requirements','修改需求','quiet'),btn('basicReview','仅在本机基础检查','quiet'))}</div>`
}

function adjust(p,done){
  const frame=document.createElement('iframe')
  frame.title='核对脱敏副本'
  frame.className='editor'
  frame.src='./mask.html'
  frame.onload=()=>{
    const mount=frame.contentWindow.mountEditor
    if(!mount){modal.close();return notify('无法加载本机脱敏工具。')}
    mount(p.doc,doc=>{
      if(!frame.isConnected)return
      if(doc.text.length>50000||!doc.text.trim())return notify('请检查副本长度，应为 1 至 5 万字符。')
      modal.close()
      done(doc)
    },()=>modal.close())
  }
  modal.className='editor-window'
  modal.removeAttribute('aria-labelledby')
  modal.setAttribute('aria-label',frame.title)
  modal.replaceChildren(frame)
  modal.showModal()
}

export function agent({record,data,promptText,optList,stepTitle,partyFromText,move,
  renderChat,maskingCard,copyText,reviewSample,here,refresh}){
  function card(p){
    if(p.busy){
      if(p.stage==='report')return null
      return reply((p.scanning?maskingCard({...p,masked:'',file:p.reading}):'')+
        `<div class="tasking" role="status"><i></i><span id="workstate">${esc(p.busy)}</span>${p.cancel?btn('cancelLocal','取消','quiet sm'):''}</div>`)
    }
    const s=p.stage,t=data(p)
    let body=''
    if(s==='import')body=`<div class="card"><b>${t.title} · 合同材料</b><p class="muted">文字、Word、PDF、扫描件和手机照片</p>${actionrow(btn('pick','选择文件','pri','clip'),btn('paste','粘贴文字','','pen'),reviewSample(p)?btn('example','使用示例合同','quiet','doc'):'')}</div>`
    else if(s==='mask')body=maskCard(p)
    else if(s==='company')body=`<div class="card"><div class="between"><b>企业核查</b>${tag('单独授权','wait')}</div>
      ${companies(p.doc).map(n=>'<h3 class="sp">'+esc(n)+'</h3>').join('')}
      ${hint('如需核查，请单独确认一家企业的全称。企查查不会收到合同。跳过也能继续审查。')}
      ${actionrow(btn('permit','选择企业并授权','pri'),btn('skipco','跳过核查'))}</div>`
    else if(s==='confirm')body=reviewCard(p)
    else return null
    return reply(esc(promptText(p))+body)
  }

  async function work(p,label,fn,cancellable=false){
    if(p.busy)return
    const controller=cancellable?new AbortController():null
    p.busy=label;p.error='';p.cancel=controller
    refresh(p)
    const progress=message=>{
      if(controller?.signal.aborted)return
      p.busy=message
      if(here(p)&&$('#workstate'))$('#workstate').textContent=message
    }
    try{await fn(progress,controller?.signal)}
    catch(e){if(e.name!=='AbortError')p.error=e.message||'操作未完成。请重试。'}
    finally{
      p.busy='';p.cancel=null;p.scanning=false
      refresh(p,p.stage==='report'&&!p.posts.length?'report':'bottom')
    }
  }

  // A new version takes effect only once its contents are readable.
  // Restore a prior version as a unit, including its own consent and history.
  function stageDocument(p,file){
    const {id,name,type,archived,versions,consults}=p
    const log=[...p.log]
    if(p.report)log.push(['ai','第 '+p.version+' 版审查报告已生成。'],...p.posts)
    if(p.doc){
      const {versions:ignore,cancel,busy,scanning,reading,...snapshot}=p
      versions.push({...snapshot,input:'',error:''})
    }
    const version=Math.max(0,...versions.map(v=>v.version))+1
    const known=p.doc?{}:p.known
    const base=record(id,name,type)
    Object.assign(p,base,{consults,archived,log,versions,version,known,file,
      sourceVersion:null,companyResult:null,report:null,confirmed:null,doc:null,auto:null,role:'',focus:'',note:'',
      ocrDraft:[],pageOrder:[],parts:[],pageIdx:0,warnings:[],badRead:false,pdf:null})
    p.log.push(['user',file])
  }
  function setCopy(p,doc){
    p.doc=doc;p.file=doc.file;p.raw=doc.raw;p.masked=doc.text
    p.verified='';p.company=companies(doc)[0]||''
    p.stage='mask';p.confirmed=null;p.input='';p.error=''
  }
  function scan(p,raw,file,warnings=[],corrected=false,sourceVersion=null){
    if(p.busy)return
    p.scanning=true;p.reading=file
    return work(p,'正在生成本机脱敏副本…',async(progress,signal)=>{
      const doc=await scanMaterial(raw,file,warnings,progress,signal)
      if(!corrected){
        stageDocument(p,file)
        if(sourceVersion){
          p.sourceVersion=sourceVersion
          p.known={}
        }
      }
      else p.log.push(['user','已校对文字和页序。'])
      setCopy(p,doc);p.auto=doc
    },true)
  }
  function upload(p,files){
    if(!files.length||p.busy)return
    return work(p,'正在本机读取合同…',async(progress,signal)=>{
      const {file,parts,warnings,ocr,pdf}=await readMaterials(files,progress,signal)
      if(ocr||files.length>1){
        stageDocument(p,file)
        Object.assign(p,{pdf,parts,ocrDraft:[...parts],pageOrder:parts.map((_,i)=>i),warnings,stage:'ocr'})
        if(warnings.length)p.log.push(['ai',warnings.join(' ')])
        return
      }
      p.reading=file;p.scanning=true;refresh(p)
      const doc=await scanMaterial(parts.join('\n\n'),file,warnings,progress,signal)
      stageDocument(p,file);p.pdf=pdf;setCopy(p,doc);p.auto=doc
    },true)
  }
  function sample(p){
    return scan(p,reviewSample(p),'虚构示例 · '+data(p).title)
  }
  function pick(p){
    showModal('选择合同材料',`<div class="branch">${branch('pick','doc','选择本机文件','Word、TXT、PDF、扫描件或手机照片')+branch('paste','pen','粘贴合同正文','粘贴后在本机提取并遮盖敏感内容')+(reviewSample(p)?branch('example','list','使用示例合同','虚构的'+data(p).title):'')}</div>`)
  }
  function materials(p){
    showModal('项目资料',`<h3>${esc(p.name)}</h3><p class="muted">${data(p).name}　/　${stepTitle[p.stage]}</p>
    ${p.doc?`<div class="fileline">${iconbox('doc')}<div class="grow"><b>${esc(p.file)}</b><small>第 ${p.version} 版 · 原件留在本机</small></div>${btn('original','对照原文','sm')}</div>
    ${btn('copyView','查看本次脱敏副本','full','seal')+btn('copyFile','保存脱敏副本','full sp','doc')}`:'<p>尚未生成合同副本。</p>'}
    ${p.report?btn('backReport','回到审查报告','full sp tint','doc')+btn('details','审查条件','full sp','list')+btn('save','保存报告','full sp','doc'):''}
    ${p.versions.map((v,i)=>btn('switch:'+i,'查看第 '+v.version+' 版 · '+esc(v.file),'full sp','clock')).join('')}
    ${btn('tasks','切换任务','full sp','grid')}
    ${btn('attach',p.file?'添加修改稿':'添加合同','full sp','clip')}`)
  }


  function nextStep(p,after){
    if(after==='role'&&p.known?.role){p.role=p.known.role;after='focus'}
    if(after==='focus'&&p.known?.focus){p.focus=p.known.focus;after='note'}
    if(webDemo&&['note','company'].includes(after))return 'confirm'
    if(after==='note'&&p.known?.note){p.note=p.known.note;after='company'}
    if(after==='company'&&(!p.company||p.companyResult))after='confirm'
    return after
  }
  function remember(p,s){
    const t=data(p)
    p.known??={}
    const role=partyFromText(t,s)
    if(role)p.known.role=role
    const focus=t.focus.find(item=>s.includes(item))
    if(focus)p.known.focus=focus
    if(t.promise&&s.includes(t.promise))p.known.note=t.promise
  }
  async function contextAnswer(p,s){
    const which=p.stage
    if(which==='focus'&&s.length>600)return notify('请把关注点缩短到 600 字以内。')
    let safe=s
    if(!optList(p).includes(s)){
      await work(p,'正在本机检查补充信息…',async()=>{safe=await localCopy(s,p.doc)})
      if(p.error||!here(p))return
    }
    if(which==='focus'){
      p.focus=safe==='跳过'?'全面检查':safe
      return move(safe,nextStep(p,'note'))
    }
    p.note=['跳过','没有','不记得'].includes(safe)?'':safe
    move(safe,nextStep(p,'company'))
  }
  async function question(p,s){
    if(webDemo||p.report?.local)return notify('基础检查不支持 AI 追问，请使用本机版的模型审查。')
    if(s.length>1200)return notify('请把问题缩短到 1200 字以内。')
    p.input=s
    let safe
    await work(p,'正在本机检查问题…',async()=>{safe=await localCopy(s,p.doc||noDoc)})
    if(!safe||!here(p)||modal.open)return
    previewQuestion(p,safe)
  }
  function previewQuestion(p,safe){
    const review=!!p.report
    p.question=safe
    showModal(review?'确认追问内容':'确认咨询内容',`<p>${p.report?.example?'将问题、虚构示例的脱敏副本、示例需求与建议及最近四轮追问交给 DeepSeek。':review?'将这个问题、已确认副本、审查需求、条款建议和最近四轮追问交给 DeepSeek。不发送企业核查记录。':'将这个问题、合同类型和最近四轮已确认的咨询交给 DeepSeek。不提交项目材料。'}调用可能产生费用。</p>
      ${textPanel(safe)}${p.report?.example?'<details><summary>核对虚构示例副本</summary>'+textPanel(p.doc.text)+'</details>':''}${actionrow(btn('close','返回修改'),ready()?btn('ask',review?'确认发送追问':'确认发送问题','pri','send'):account())}`)
  }
  async function ask(p){
    if(!p.question||!ready())return
    const question=p.question,review=!!p.report
    p.question=''
    const history=review?p.history:p.consults
    const issues=review?p.report.issues.map(({title,quote,impact,revision,talk})=>({title,quote,impact,revision,talk})):[]
    const context=review?(p.report.example?{text:p.doc.text,role:p.role,focus:p.focus,note:p.note}:p.confirmed):{role:'双方',focus:'签前咨询',note:'',text:data(p).name+'。未提供合同全文，仅就用户描述的问题作答。'}
    return work(p,'签小查正在整理回答…',async()=>{
      const {answer}=await request('followup',{...context,issues,question,history:history.slice(-4),confirmed:true})
      history.push({question,answer})
      const turns=review?p.posts:p.log
      turns.push(['user',question],['ai',answer])
      if(!review)p.stage='consult'
      p.input='';p.when='刚刚'
    })
  }

  function talk(p,input){
    const s=input.trim(),stage=p.stage
    if(p.busy||!s)return
    p.error=''
    if(containsCredential(s))return notify(credentialWarning)
    if(stage==='report')return question(p,s)
    if(stage==='start'||stage==='consult'||stage==='import'){
      if(/^(示例|样例)(合同)?[。!]?$/.test(s)&&reviewSample(p))return sample(p)
      if(s.length>1200||/\n.*(?:甲方|乙方|第.{1,5}条|委托方|承租人)/.test(s)||/^(甲方|乙方)[（(：:]/.test(s))
        return scan(p,s,'粘贴的合同')
      if(stage==='import'){
        if(/^(添加合同|选择文件|上传文件|上传合同|文件|照片|扫描件|文字|粘贴|word|pdf|docx)$/i.test(s))return pick(p)
        if(s.length<100&&!s.includes('\n')&&(/我(是|代表)|重点|担心|关注/.test(s))){
          remember(p,s)
          if(p.known.role||p.known.focus)return move(s,'import',false)
        }
        return scan(p,s,'粘贴的合同')
      }
      if(/审查|帮我看|看合同|核对合同|检查合同|查合同|审核|看看合同|合同风险|收到.{0,8}合同|合同.{0,8}风险|审合同|上传合同/.test(s)
          ||(stage==='start'&&(/^(好[的啊]?|可以|开始[吧]?|是[的啊]?|行)[。！!]*$/.test(s)||(partyFromText(data(p),s)&&/担心|关注|重点/.test(s)&&!/[？?]/.test(s))))){
        remember(p,s)
        return move(s,'import')
      }
      if(/^(先)?(问个问题|咨询|提问|签前咨询)[。！!]*$/.test(s))return move(s,'consult')
      return question(p,s)
    }
    if(stage==='role'){
      const party=s==='双方'?'双方':partyFromText(data(p),s)
      if(!party)return notify('请选择你在合同里的立场。如果不确定，可以先选双方。')
      remember(p,s)
      p.role=party
      return move(s,nextStep(p,'focus'))
    }
    if(stage==='focus'||stage==='note')return contextAnswer(p,s)
    if(stage==='company'&&/^(跳过(核查)?|不用(查)?|不查|不需要|不同意)[。！!]*$/.test(s))return move('跳过企业核查。','confirm')
    notify(({mask:'请核对副本，再点「核对完成，继续」。',company:'请单独选择授权或跳过。',ocr:'请先校正文字与页序。',confirm:'请核对后确认发送，或选择「修改需求」。'})[stage]||'请先确认对话中的选项。')
  }

  async function submit(p){
    if(!ready()||p.stage!=='confirm'||!$('#consent')?.checked||p.verified!==p.doc.text)return
    if([p.verified,p.focus,p.note].some(containsCredential))return notify(credentialWarning)
    const payload=Object.freeze({text:p.verified,role:p.role,focus:p.focus,note:p.note})
    p.stage='busy'
    await work(p,'签小查正在审查条款并核对法律依据…',async()=>{
      try{
        const result=await request('review',{...payload,confirmed:true})
        Object.assign(p,{report:result,confirmed:payload,issue:0,tab:0,stage:'report',mode:'local',
          checked:result.issues.map((_,i)=>i),input:'',when:'刚刚'})
        p.log.push(['user','已确认副本和审查需求，开始审查。'])
      }catch(e){p.stage='confirm';throw e}
    })
  }
  async function company(p,name){
    return work(p,'正在通过企查查核对企业身份和风险…',async()=>{
      const result=await request('company',{name,authorized:true,confirmed:true})
      p.companyResult={...result,when:new Date().toLocaleString('zh-CN')}
      if(p.stage==='company'){
        p.log.push(['user','同意本次企业查询。'],['ai',result.ok?'企业核查已完成。你可以展开下方的查询结果。':result.message||'未查到匹配的企业，可重新授权。'])
        p.input='';p.stage='confirm'
      }else p.tab=1
    })
  }
  const commands={
    review:p=>{p.known={};move('我想审查合同。','import',p.stage==='start')},
    consult:p=>move('先问个问题。','consult',p.stage==='start'),
    tasks:()=>showModal('项目内切换任务',`<p class="muted">继续沿用这个项目的对话。新材料需要再次核对和确认。</p><div class="branch">${branch('review','seal','审查合同','添加合同并核对脱敏副本')+branch('consult','talk','签前咨询','先问一个问题')}</div>`),
    attach:pick,newversion:pick,pick:()=>$('#files').click(),example:sample,
    paste:()=>showModal('粘贴合同正文',`<textarea class="field" rows="12" id="paste" placeholder="请在这里粘贴合同文字，仅在本机处理。"></textarea>${actionrow(btn('acceptText','在本机处理','pri','seal'),btn('close','取消'))}`,true),
    acceptText:(p,_,text)=>scan(p,text,'粘贴的合同'),
    cancelLocal:p=>p.cancel?.abort(),
    read:p=>{
      if(p.ocrDraft.some(t=>!t.trim()))return notify('请先补录空白页的文字。')
      return scan(p,p.pageOrder.map(i=>p.ocrDraft[i]).join('\n\n'),p.file,p.warnings,true)
    },
    expandCopy:()=>{
      const control=$('[data-a="expandCopy"]'),preview=$('#maskedPreview')
      const open=control.getAttribute('aria-expanded')!=='true'
      control.setAttribute('aria-expanded',String(open))
      control.innerHTML=ico(open?'up':'down',16)+(open?'收起全文':'展开全文')
      preview.style.maxHeight=open?'none':'clamp(100px,15vh,150px)'
      preview.scrollTop=0
    },
    editmask:p=>adjust(p,doc=>{
      if(doc.raw!==p.doc.raw){
        stageDocument(p,doc.file);p.auto=doc
      }
      setCopy(p,doc);renderChat('keep')
    }),
    undoMask:p=>{setCopy(p,p.auto);renderChat('keep')},
    original:p=>showModal('本机原文',textPanel(p.doc.raw),true),
    copyView:p=>showModal('本次脱敏副本',textPanel(p.doc.text),true),
    copyFile:p=>download('签前-脱敏副本',p.doc.text),
    approve:p=>{
      if(p.stage!=='mask')return
      p.verified=p.doc.text
      p.log.push(['status','已核对脱敏副本，尚未发送'])
      move('我已核对，使用这份副本。',nextStep(p,'role'),false)
    },
    abort:p=>{Object.assign(p,{doc:null,auto:null,masked:'',raw:'',file:'',verified:'',known:{},ocrDraft:[],parts:[],company:'',sourceVersion:null});move('取消发送，重新选择材料。','import',false)},
    revisit:p=>{p.verified='';p.known={role:p.role,focus:p.focus,note:p.note};move('我再检查一下副本。','mask',false)},
    requirements:p=>{p.known={};p.role=p.note=p.focus='';move('我想调整审查需求。','role',false)},
    skipco:p=>move('跳过企业核查。','confirm'),
    permit:companyConsent,authorize:companyConsent,
    company:(p,_,name)=>company(p,name),
    basicReview:p=>{
      if(p.stage!=='confirm'||!p.doc||p.verified!==p.doc.text)return
      const result=basicReview(p.verified,p.focus)
      Object.assign(p,{report:result,confirmed:null,stage:'report',issue:0,tab:0,mode:'local',
        checked:result.issues.map((_,i)=>i),input:'',when:'刚刚'})
      p.log.push(['status','已在浏览器完成基础检查，未发送材料'])
      renderChat('report')
    },
    submitReview:submit,
    send:p=>talk(p,p.input),say:(p,val)=>talk(p,optList(p)[Number(val)]),
    asksoft:p=>question(p,'请把第 '+(p.issue+1)+' 项协商建议改得委婉一些，保留原条件。'),
    ask,
    copyfix:(p,i)=>copyText(p.report.issues[i].revision),
    copytalk:p=>copyText(p.checked.map(i=>p.report.issues[i].talk).join('\n\n')),
    material:materials,save:exportReport,
    switch:(p,i)=>{
      const next=p.versions[i]
      if(!next)return
      const {versions,...snapshot}=p
      versions.splice(i,1)
      if(p.doc)versions.push(snapshot)
      Object.assign(p,next,{versions,archived:p.archived,name:p.name,input:'',question:'',error:''})
      renderChat(p.report?'report':'bottom')
    }
  }
  function act(p,k,val){
    if(p.busy&&k!=='cancelLocal')return notify('请稍等，当前步骤还在处理。')
    let value
    if(k==='company'||k==='acceptText'){
      const field=$(k==='company'?'#company':'#paste')
      value=field.value.trim()
      if(!value){field.focus();return}
    }
    if(modal.open)modal.close()
    p.error=''
    return commands[k](p,val,value)
  }
  function resume(p,kind){
    if(kind==='question'&&p.question&&ready())previewQuestion(p,p.question)
    if(kind==='company'&&status.configured.QCC_API_KEY)companyConsent(p)
  }
  function scanDraft(p,text,version){
    return scan(p,text,'合同草稿 · 第 '+version+' 版',[],false,version)
  }
  return {card,upload,sample,talk,act,resume,scanDraft,actions:new Set(Object.keys(commands))}
}

