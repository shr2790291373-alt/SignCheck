import {webDemo} from './services.js'
// Keep quote offsets in the same UTF-16 coordinate space as the local mask editor.
export function originalRange(doc,quote,masked=false){
  if(!quote)return null
  const a=doc.text.indexOf(quote)
  if(a<0||doc.text.indexOf(quote,a+1)>=0)return null
  const b=a+quote.length
  if(masked)return [a,b]
  function offset(position,right){
    let shift=0
    for(const span of doc.spans){
      const start=span.start+shift,end=start+span.tag.length
      if(position<=start)break
      if(position<end)return right?span.end:span.start
      shift+=span.tag.length-span.end+span.start
    }
    return position-shift
  }
  return [offset(a,false),offset(b,true)]
}

const articleStart=/^[ \t　]*(第[一二三四五六七八九十百千万〇零两0-9０-９]{1,8}条)/gm
function documentBody(p,masked){
  const text=masked?p.doc.text:p.doc.raw
  // Several findings may cite the same words. The active finding takes priority.
  const hits=[]
  const order=p.report.issues.map((_,i)=>i).sort((a,b)=>(b===p.issue)-(a===p.issue))
  for(const i of order){
    const range=originalRange(p.doc,p.report.issues[i].quote,masked)
    if(!range)continue
    const [start,end]=range
    if(!hits.some(h=>start<h.end&&end>h.start))hits.push({start,end,i})
  }
  hits.sort((a,b)=>a.start-b.start)

  // Format only headings present in this document. Do not split a multi-line quote.
  const title=text.match(/^[^\n]{0,48}(?:合同|协议|协议书|合同书)[ \t　]*\r?\n/)?.[0]
  const headings=Array.from(text.matchAll(articleStart),m=>m.index)
  const cuts=new Set([0,text.length,...headings])
  if(title)cuts.add(title.length)
  if(!headings.length){
    for(const h of hits){
      cuts.add(text.lastIndexOf('\n',h.start-1)+1)
      const end=text.indexOf('\n',h.end)
      if(end!==-1)cuts.add(end+1)
    }
  }
  const bounds=[...cuts].filter(n=>!hits.some(h=>h.start<n&&n<h.end)).sort((a,b)=>a-b)
  return bounds.slice(1).map((end,j)=>{
    const start=bounds[j],block=text.slice(start,end)
    const matches=hits.filter(h=>h.start>=start&&h.end<=end)
    if(!matches.length){
      if(start===0&&block===title)return '<h1>'+esc(block)+'</h1>'
      if(end===headings[0])return '<div class="names">'+esc(block)+'</div>'
      if(!headings.length)return esc(block)
    }
    let cursor=start,html=''
    for(const h of matches){
      const active=h.i===p.issue,words=esc(text.slice(h.start,h.end))
      html+=esc(text.slice(cursor,h.start))
      html+='<button type="button" class="quote-link" data-a="frompaper:'+h.i+'" id="clause'+h.i+'" '+
        'title="查看第 '+(h.i+1)+' 项建议"><mark'+(active?' id="anchor"':'')+'>'+words+'</mark></button>'
      cursor=h.end
    }
    html+=esc(text.slice(cursor,end))
    return `<div class="clause${matches.some(h=>h.i===p.issue)?' hit':''}">${html}</div>`
  }).join('')
}

export function paper(p){
  const masked=p.mode!=='local'
  return `<aside class="docpane" aria-label="合同对照"><div class="between paperbar">
    <div class="row grow"><span class="primaryText">${ico('doc')}</span><b class="ell doctitle">${masked?'脱敏副本':'合同原文'}</b><span class="tiny compact">第 ${esc(p.version)} 版</span></div>
    <div class="row tight">${btn('switchDoc',masked?'看本机原文':'看脱敏副本','sm','eye')}${ib('smaller','缩小字号','less','zoom')}${ib('larger','增大字号','plus','zoom')}${btn('mobileChat','回到聊天','mobileonly sm tint','talk')}</div></div>
    <div class="paperscroll"><article class="paper" style="--sz:${Number(p.zoom)||16}px"><div class="copybody">${documentBody(p,masked)}</div>
    <div class="docfoot">${masked?(p.report.local?'基础检查副本 · 未发送':p.report.example?'虚构示例副本':'已确认发送的审查副本'):esc(p.doc.file||'本机原文')+' · 请与原件核对'}</div></article></div></aside>`
}

function law(item){
  let href=''
  try{
    const url=new URL(item.url)
    if(url.protocol==='https:'&&!url.username&&!url.password&&/(^|\.)(qcc\.com|pkulaw\.(com|cn)|gov\.cn)$/.test(url.hostname))href=url.href
  }catch{}
  return `<details class="source"><summary>${esc(item.title)} ${esc(item.article)} · ${item.verified===true?'已核对原文':'待核实'}</summary>
    <small>${esc(item.source)}　${esc(item.status)}</small><p>${esc(item.text||'未取得可核对的条文正文。')}</p>
    ${href?`<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">查看来源 ↗</a>`:''}</details>`
}

function clauses(p){
  const {issues,evidence,message,calls,model}=p.report
  const headings=Array.from(p.doc.text.matchAll(articleStart))
  const rows=issues.map((it,i)=>{
    const active=p.issue===i
    const range=originalRange(p.doc,it.quote,true)
    const number=range&&headings.filter(m=>m.index<=range[0]).at(-1)?.[1]
    const sources=it.sources.map(n=>evidence[n]).filter(s=>s?.verified===true)
    return `<button type="button" class="riskhead" data-a="risk:${i}" aria-expanded="${active}">
      <span class="loc">${number||String(i+1).padStart(2,'0')}</span><span class="grow">${esc(it.title)}</span>
      ${tag(p.report.local?'待核对':p.report.example?'示例':esc(it.severity)+'风险',it.severity==='高'?'wait':'')}${ico(active?'up':'down',14)}</button>
      ${active?`<div class="risktext"><blockquote>${esc(it.quote)}</blockquote>
        <p><b>对你的影响　</b>${esc(it.impact)}</p>
        <div class="revision"><div class="between"><b class="primaryText">建议改成</b><button type="button" class="link" data-a="copyfix:${i}">${ico('copy',13)}复制</button></div><p>${esc(it.revision)}</p></div>
        <p><b>可以这样谈　</b>${esc(it.talk)}</p>
        <div class="between wrap">${range?`<button type="button" class="link" data-a="locate:${i}">${ico('target',14)}定位原文</button>`:'<span class="warn">无法唯一定位，请人工核对原文。</span>'}
        <span class="tiny">${sources.length?'引用依据 · '+sources.length+' 条':'本项法条依据待核实'}</span></div>
        ${sources.map(law).join('')}</div>`:''}`
  }).join('')
  return (rows||hint('未提取出可定位的建议，仍需人工核对全文。','caution'))+
    `<div class="audit"><p class="tiny">${esc(message)}</p><details><summary>本次调用与检索记录</summary>
     <p class="tiny">${esc(model)}　${esc(calls.join(' → '))}</p>${evidence.map(law).join('')}</details></div>`
}

export function company(p){
  if(webDemo)return hint('在线版不查询企业。需要核查时，请在本机完整版单独配置并授权。')
  const c=p.companyResult??(typeof p.company==='object'?p.company:null)
  if(!c)return `<h3>尚无企业核查结果</h3><p>如需核查签约主体，请核对企业登记全称，并单独授权企查查查询。查询结果不会发给 DeepSeek。</p>
    ${btn('authorize','授权查询企业','sm sp','seal')}`
  return `<div class="between wrap"><h3>${esc(c.name||'企业核查')}</h3>${c.ok?tag('已查询','done'):tag('核查未完成','wait')}</div>
    <p class="tiny">企查查　${esc(c.when)}</p><p>${esc(c.message)}</p>
    ${c.registration?`<div class="card"><b>企业登记</b><p>${esc(c.registration)}</p>
      <b>风险扫描</b>${c.risks.map(t=>'<p>'+esc(t)+'</p>').join('')||'<p>未取得有效的扫描明细。</p>'}</div>`:''}
    ${c.calls.length?`<details class="source"><summary>查看查询记录</summary><p class="tiny">${esc(c.calls.join(' → '))}</p></details>`:''}
    ${btn('authorize','重新授权查询','sm sp','seal')}`
}

function checklist(p){
  if(!p.report.issues.length)return hint('暂无可整理的协商建议。')
  return `<div class="between"><b>准备跟对方谈的事</b><small>已选 ${p.checked.length} 项</small></div>
    ${p.report.issues.map((it,i)=>`<label class="clausepick"><input type="checkbox" data-check="${i}" ${p.checked.includes(i)?'checked':''}><span><strong>${esc(it.title)}</strong>${esc(it.talk)}</span></label>`).join('')}
    ${btn('copytalk','复制选中的话术','pri full','copy',p.checked.length?'':'disabled')}`
}

export function report(p){
  const title=p.report.local?'基础检查 · 未调用 AI':p.report.example?'合同审查报告 · 示例':p.version>1?'修改稿复核':'合同审查报告'
  const tabs=['条款审查','企业风险','协商清单'].map((label,i)=>webDemo&&i===1?'':
    `<button type="button" data-a="tab:${i}" class="${p.tab===i?'on':''}" aria-pressed="${p.tab===i}">${label}</button>`).join('')
  const body=`<div class="reportbox"><div class="report-top"><div class="between"><h3>${title}</h3>${tag('第 '+esc(p.version)+' 版')}</div>
    <div class="rtabs">${tabs}</div></div><div class="rbody">${[clauses,company,checklist][p.tab](p)}</div></div>`
  return `<div id="report">${reply(esc(p.report.summary)+body)}</div>`
}
