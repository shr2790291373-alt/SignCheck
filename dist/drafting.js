import {readMaterials} from './material.js'

export function drafting({data,cn,choices,partyFromText,move,renderChat,copyText,here,refresh}) {
const stepTitle={start:'开始对话',import:'起草方式',mask:'填写约定',role:'确认立场',confirm:'确认内容',report:'合同草稿',consult:'签前咨询'}
const progress=p=>['start','consult','report'].includes(p.stage)?'':'<div class="topstatus">'+['类型','约定','立场','核对','生成'].map((t,i)=>{const j=['import','mask','role','confirm','busy'].indexOf(p.stage);return `<div class="${i===j?'active':i<j?'past':''}"><i>${i<j?ico('check',12):i+1}</i>${t}</div>`}).join('<span></span>')+'</div>'
const draftTitle=p=>p.type===2?'二手买卖合同':data(p).title
const forms=[
 [['房屋与用途','租赁期限','月租金及支付方式','押金及退还条件','费用和维修','提前退租与转租'],['滨江区示例路 8 号，供居住使用','2027 年 1 月 1 日至 12 月 31 日','月租 3500 元，每月 5 日前支付当月租金','押金 3500 元，交房后 7 日内退还。仅凭双方核对的未结费用单据扣减。','水电按表结算，自然老化由出租方维修','提前退租须提前 30 日告知，转租需书面同意']],
 [['施工范围','施工期限','工程总价及付款节点','验收标准','增项与变更','保修安排'],['示例工作室墙面与地板翻新，详见清单','开工后 60 日内完工','总价 45000 元，开工付 30%，中期验收付 40%，竣工确认付 30%','按双方确认的图纸逐项验收，签署交接单','新增费用和工期由双方书面确认','保修范围、期限见双方确认的附件']],
 [['物品与配件','使用情况与瑕疵','成交价及支付方式','交付时间地点','验货方式','不符处理'],['二手相机一台，含电池、镜头、充电器','机身有轻微划痕，其他状况按交接记录核实','成交价 4800 元，验货后转账','2027 年 1 月 10 日在双方确认的地点交付','现场试拍并核对序列号、快门和配件','与书面描述不一致的，双方先暂停交易并重新确认']],
 [['合作事项','履行期限','金额与支付','交付标准','变更与解除','其他约定'],['示例设计服务，提交三张插图','确认需求后 15 日内交付','总价 3000 元，分两期等额支付','按附件确认尺寸与格式','范围变更须双方书面确认','修改两次，新增工作另议']]]
const template=p=>forms[p.type],labels=p=>template(p)[0]
const placeholder='【待确认】'
function init(p){p.values??=Array(6).fill('');p.people??=['',''];p.extra??='';return p}
function setExample(p){
 init(p);p.values=template(p)[1].slice();p.people=['示例甲方','示例乙方'];p.extra='';p.isExample=true
}
const names=p=>data(p).who.map((x,i)=>['甲方','乙方'][i]+(x!==['甲方','乙方'][i]?'（'+x+'）':''))
function clauses(p){
 const a=labels(p).map((t,i)=>[t,p.values[i]||placeholder])
 a.push(['违约责任与争议处理',p.extra||placeholder])
 return a
}
function missing(p){
 return [...names(p),...labels(p),'违约责任与争议处理'].filter((s,i)=>![...p.people,...p.values,p.extra][i]||[...p.people,...p.values,p.extra][i].includes(placeholder))
}
function full(p){
 return [draftTitle(p)+'（'+(p.isExample?'虚构示例，':'')+'协商草稿）',...names(p).map((s,i)=>s+'：'+(p.people[i]||placeholder)),...clauses(p).map(([t,v],i)=>'第'+cn[i+1]+'条　'+t+'\n'+v),'甲方签字或盖章：____________　日期：____________','乙方签字或盖章：____________　日期：____________'].join('\n\n')
}
function summary(p){
 return [...names(p).map((t,i)=>[t,p.people[i]]),...clauses(p)].map(([t,v])=>'<p><b>'+t+'</b>　'+esc(v||placeholder)+'</p>').join('')
}
function version(p){
 return {role:p.role,people:[...p.people],values:[...p.values],extra:p.extra,isExample:p.isExample}
}
function generate(p){
 p.role||='双方'
 p.versions.push(version(p));p.version=p.versions.length;p.stage='report';p.issue=0;p.tab=0;p.file=draftTitle(p)+'.docx';p.posts=[];p.input='';p.when='刚刚'
}
function entry(i,title,v=''){return `<label class="label" for="v${i}">${title}</label><textarea class="field" rows="${i<0?1:2}" id="v${i}" maxlength="2000" placeholder="未谈妥可留空">${esc(v)}</textarea>`}
function form(p){
 showModal('填写合同约定',hint('核对双方身份和条件，空白项将标为待确认。')+(p.ref?'<details><summary>查看参考材料，请手动补充到下方条款</summary><div class="reviewText">'+esc(p.ref)+'</div></details>':'')+
 names(p).map((t,i)=>entry(i-2,t,p.people[i])).join('')+clauses(p).map(([t,v],i)=>entry(i,t,v===placeholder?'':v)).join('')+actionrow(btn('doneForm','保存并继续','pri','check'),btn('close','取消')),true)
}
function activeCard(p){
 if(p.busy&&p.stage!=='report')return reply(esc(p.busy))
 const t=data(p)
 if(p.stage==='import')return reply('你可以直接填写约定，也可以先用虚构示例试试。'+`<div class="card"><b>${draftTitle(p)} · 起草材料</b><p class="muted">支持直接输入，也可以添加参考文件。</p>${actionrow(btn('form','填写约定','pri','pen'),btn('attach','添加材料','','clip'),btn('example','使用示例约定','quiet','doc'))}</div>`)
 if(p.stage==='mask')return reply('请核对起草内容。未填写的条件会标为待确认。'+`<div class="card compactcard"><div class="between wrap"><b>${draftTitle(p)}</b>${tag(p.isExample?'虚构示例':'仅在本机','wait')}</div><div class="excerpt sp" style="max-height:235px;overflow:auto">${summary(p)}</div>${actionrow(btn('approve','核对完成，继续','pri','check'),btn('form','补充或修改','','pen'))}</div>`)
 if(p.stage==='role')return reply('你代表哪一方？合同中的双方称谓以刚才的核对结果为准。'+choices([...names(p),'双方']))
 if(p.stage==='confirm')return reply('确认后将在本机生成一份可编辑的合同草稿。'+`<div class="card compactcard"><div class="between"><b>${draftTitle(p)}</b>${btn('form','返回修改','quiet sm','pen')}</div><div class="excerpt sp">起草立场　${esc(p.role)}<br>待确认　${missing(p).join('、')||'已填写全部字段'}</div><details class="sp"><summary>查看完整约定</summary>${summary(p)}</details><label class="consent"><input type="checkbox" id="consent">我已核对起草信息</label>${actionrow(btn('build','确认生成合同','pri','seal','disabled'),btn('role','调整立场','quiet'))}</div>`)
 const tabs=['合同条款','版本记录','待确认项'].map((x,i)=>`<button type="button" class="${p.tab===i?'on':''}" data-a="tab:${i}">${x}</button>`).join('')
 let body=clauses(p).map(([title,v],i)=>`<button class="riskhead" data-a="risk:${i}"><span class="loc">第${cn[i+1]}条</span><span class="grow">${title}</span>${tag(v.includes(placeholder)?'待确认':'已写入',v.includes(placeholder)?'wait':'done')}${ico(i===p.issue?'up':'down',14)}</button>${p.issue===i?'<div class="risktext"><blockquote>'+esc(v)+'</blockquote>'+actionrow(btn('edit','修改条款','sm','pen'),btn('copy','复制','sm','copy'),btn('locate:'+i,'定位正文','sm quiet','target'))+'</div>':''}`).join('')
 if(p.tab===1)body=versions(p)
 if(p.tab===2)body=hint(missing(p).length?'待确认　'+missing(p).join('、'):'字段已填写，请双方核实内容。')+actionrow(btn('form','补充约定','sm','pen'))
 return '<div id="report">'+reply('合同草稿已生成。请核对双方信息、金额和期限。'+`<div class="reportbox"><div class="report-top"><div class="between"><h3>合同草稿${p.isExample?' · 示例':''}</h3>${tag('第 '+p.version+' 版')}</div><div class="rtabs">${tabs}</div></div><div class="rbody">${body}</div></div>`)+'</div>'
}
function contractPaper(p){
 return `<aside class="docpane"><div class="between paperbar"><div class="row grow"><span class="primaryText">${ico('doc')}</span><b class="ell doctitle">合同草稿</b><span class="tiny compact">第 ${p.version} 版</span></div><div class="row tight">${btn('newversion','导出 Word','sm','doc')}${ib('smaller','缩小字号','less','zoom')}${ib('larger','增大字号','plus','zoom')}${btn('mobileChat','回到聊天','mobileonly sm tint','talk')}</div></div><div class="paperscroll"><article class="paper" style="--sz:${p.zoom}px"><div class="copybody"><h2>${draftTitle(p)}</h2><div class="docname">${p.isExample?'虚构示例 · ':''}协商草稿，签署前请复核</div>${names(p).map((x,i)=>esc(x+'：'+(p.people[i]||placeholder))).join('<br>')}<br><br>${clauses(p).map(([t,v],i)=>`<button class="clause ${i===p.issue?'hit':''}" data-a="frompaper:${i}"><strong>第${cn[i+1]}条　${t}</strong><mark ${i===p.issue?'id="anchor"':''}>${esc(v)}</mark></button>`).join('')}<div class="signature">甲方签字：________<br>乙方签字：________<br>签约日期：________</div></div></article></div></aside>`
}
function versions(p){return p.versions.map((s,i)=>btn('version:'+i,'第 '+(i+1)+' 版'+(i+1===p.version?'（当前）':''),'full sp','clock')).join('')}
async function word(p){
 const text=full(p),file=draftTitle(p)+'-草稿-V'+p.version+'.docx'
 const {Document,Packer,Paragraph,TextRun}=await import('./word.mjs')
 const blocks=text.split('\n\n').map((part,i)=>new Paragraph({alignment:i?'left':'center',spacing:{after:210,line:380},children:part.split('\n').map((s,j)=>new TextRun({text:s,break:j?1:0,bold:!i||!j&&part.startsWith('第'),size:i?24:34,font:'宋体'}))}))
 const doc=new Document({creator:'SignCheck',sections:[{children:blocks}]})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(await Packer.toBlob(doc));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}
function edit(p,i=p.issue,v){
 p.issue=i
 const [t,old]=clauses(p)[i]
 showModal('修改第'+cn[i+1]+'条',`<b>${t}</b><blockquote class="sp">${esc(old)}</blockquote><label class="label" for="newbody">替换后的整条内容</label><textarea class="field" id="newbody" rows="5" maxlength="2000">${esc(v??(old===placeholder?'':old))}</textarea>${actionrow(btn('apply','另存为新版','pri','check'),btn('close','取消'))}`)
}
function send(p){
 const s=p.input.trim()
 if(!s||p.busy)return
 if(s.length>2000)return notify('请分段填写约定，或导入参考材料。')
 if(/sk-[a-z\d_-]{16,}|Bearer\s+/i.test(s))return notify('请先删除疑似密钥。')
 if(p.stage==='report'){
 const n=s.match(/第([一二三四五六七1-7])条/)
 let i=n?(Number(n[1])||cn.indexOf(n[1]))-1:clauses(p).findIndex(([t])=>s.includes(t.slice(0,2)))
 if(i<0)i=p.issue
 let v=s.split(/改成|改为|替换为/).pop().trim(),old=clauses(p)[i][1]
 if(/^\d+(?:\.\d+)?\s*元[。！]?$/.test(v)&&old.match(/\d+(?:\.\d+)?\s*元/g)?.length===1)v=old.replace(/\d+(?:\.\d+)?\s*元/,v.replace(/[。！]$/,''))
 p.input='';return edit(p,i,v)
 }

 if(p.stage==='role'){p.role=partyFromText(data(p),s)||(/甲方|乙方|双方/.exec(s)?.[0]);if(!p.role)return notify('请选择甲方、乙方或双方。');return move(s,'confirm',false)}
 if(p.stage==='confirm')return form(p)
 if(/^(?:帮我|我要|请)?(?:生成|起草|拟|写)(?:一份)?(?:房屋租赁|租房|装修服务|装修|买卖|二手买卖)?(?:合同|协议)[。！]?$/.test(s))return move(s,'import',false)
 const unplaced=[]
 for(let item of s.split(/[，；。\n]/).filter(Boolean)){
 if(/^(帮我|请|我要|想要)?(生成|起草|写).*(合同|协议)$/.test(item))continue
 const idx=labels(p).findIndex((label,i)=>item.includes(label.slice(0,2))||(p.type===0&&[/房屋|地址|坐落/,/租期|起止/,/月租|租金|押.付/,/押金|退还/,/水电|物业|维修/,/退租|转租/][i].test(item)))
 if(idx<0)unplaced.push(item);else p.values[idx]=[p.values[idx],item].filter(Boolean).join('，')
 }
 p.ref=[p.ref,...unplaced].filter(Boolean).join('\n');p.input='';p.log.push(['user',s]);p.stage=p.values.some(Boolean)?'mask':'import';renderChat();form(p)
}

async function upload(p,files){
 if(p.busy||!files.length)return
 p.busy='正在本机读取参考材料…'
 refresh(p)
 try{
  const x=await readMaterials(files)
  p.ref=[p.ref,x.parts.join('\n\n')].filter(Boolean).join('\n\n')
  if(here(p)&&!modal.open)form(p)
 }catch(e){notify(e.message)}
 finally{p.busy='';refresh(p)}
}

function actions(p){
 return btn('toReview','审查这份草稿','sm','seal')+btn('asksoft','修改条款','sm','pen')+btn('tab:2','待确认项','sm')+btn('newversion','导出 Word','sm','doc')
}

const commands=new Set(['form','attach','example','doneForm','approve','role','say','send','build','apply','material','version','newversion','asksoft','edit','details','copy'])
function act(p,k,n){
 if(p.busy)return notify('请等待参考材料读取完成。')
 if(k==='build'&&!(p.stage==='confirm'&&$('#consent')?.checked))return
 if(k==='doneForm'){
 const value=i=>$('#v'+i).value.trim()
 const vs=Array.from({length:6},(_,i)=>value(i))
 if(!vs.some(Boolean)&&!value(6))return notify('请至少填写一项合同约定。')
 if([value(-2),value(-1),...vs,value(6)].some(s=>/sk-[\w-]{16,}|Bearer\s+/i.test(s)))return notify('请删除疑似接口密钥。')
 p.people=[value(-2),value(-1)];p.values=vs;p.extra=value(6)
 }
 if(k==='apply'){
 const v=$('#newbody').value.trim();if(!v)return notify('请输入修改内容。')
 if(/sk-[\w-]{16,}|Bearer\s+/i.test(v))return notify('请删除疑似密钥。')
  if(p.issue===6)p.extra=v;else p.values[p.issue]=v
 }
 if(modal.open)modal.close()
 switch(k){
 case 'form':return form(p)
 case 'attach':return $('#files').click()
 case 'example':setExample(p);return move('使用示例约定。','mask',false)
 case 'doneForm':return move('已填写约定。','mask',false)
 case 'approve':if(!p.values.some(Boolean)&&!p.extra)return form(p);return move('已核对起草内容。','role',false)
 case 'role':return move('调整立场。','role',false)
 case 'say':p.role=['甲方','乙方','双方'][n];return move(p.role,'confirm',false)
 case 'send':return send(p)
 case 'build':case 'apply':{const idx=p.issue;generate(p);if(k==='apply')p.issue=idx;p.log.push(['status',k==='apply'?'已修改条款，生成新版':'已确认约定，在本机生成草稿']);return renderChat('report')}
 case 'material':return showModal('项目资料',`<h3>${esc(p.name)}</h3><p>${data(p).name}　/　${stepTitle[p.stage]}</p>${p.ref?'<details><summary>参考材料</summary><div class="reviewText">'+esc(p.ref)+'</div></details>':''}${p.stage==='report'?btn('newversion','保存 Word 草稿','pri full sp','doc')+btn('toReview','审查这份草稿','full sp','seal'):btn('form','填写约定','full sp','pen')}${versions(p)}${btn('tasks','切换任务','full sp','grid')}${btn('attach','添加参考材料','full sp','clip')}`)
 case 'version':Object.assign(p,structuredClone(p.versions[n]),{version:n+1,stage:'report',tab:0,issue:0,file:draftTitle(p)+'.docx'});return renderChat('report')
 case 'newversion':return word(p)
 case 'asksoft':case 'edit':return edit(p)
 case 'details':return showModal('生成条件',summary(p)+actionrow(btn('form','调整约定','pri','pen')))
 case 'copy':return copyText(clauses(p)[p.issue][1])

 }
}
return {activeCard,contractPaper,full,init,actions,stepTitle,progress,upload,commands,act,send,form}
}
