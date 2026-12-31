import {webDemo, status, check, settings, saveSettings, wipe} from './services.js'
import {report as reviewReport, paper as contractPaper} from './report.js'
import {samples} from './samples.js'
import {drafting} from './drafting.js'
import {agent} from './agent.js'

// Original workspace views. Guided examples have a separate, offline conversation.
const settingsLabel=webDemo?'体验说明':'接口设置'
const guide=()=>btn('guide','原型导览','guide','map');
const choices=(items,kind='say')=>`<div class="pills">${items.map((c,i)=>btn(kind+':'+i,esc(c))).join('')}</div>`;
const typeInfo=[
 {id:'rent',name:'房屋租赁',title:'房屋租赁合同',sampleRole:'乙方',aliases:['房东','租客'],focus:['押金','维修','提前退租'],icon:'home',who:['出租方','承租方'],subject:'租赁房屋',body:'甲方将约定房屋交付乙方居住，双方共同核对房内设施。',money:'每月租金为 3,500 元，按季度支付。押金为 3,500 元。',promise:'对方答应退房后 7 天内退押金',co:'示例云岸住房有限公司',qa:'押金多久退，应该怎么写？',explain:'可以把起算日、退款期限和扣款凭据写在一起。比如约定从交还房屋当天算起，7 天内退还无争议的押金。如果对方要扣钱，先提供明细。',issues:[
 [8,'押金返还','甲方在验收后退还押金。','押金最晚什么时候退？','如果验收一直拖着，退款也会跟着推迟。合同里没有明确的截止日期。','甲方应在乙方交还房屋后 7 日内完成验收，并退还无争议的押金余额。扣款时应提供明细和凭据。','退房后 7 天内完成验收并退还押金，能把这个时间写进第八条吗？'],
 [6,'维修责任','租赁期间，所有维修费用均由乙方承担。','哪些维修费需要自己出？','自然老化和使用不当没有区分，设备坏了容易产生争议。','设施自然老化的维修费由甲方承担。因乙方使用不当造成的损坏，由乙方负责修复。','我们能把自然老化和使用不当分开写吗？这样设备坏了就知道由谁维修。'],
 [9,'提前退租','乙方提前退租须赔偿甲方全部损失。','提前退租怎么算费用？','没有写通知期限和损失计算方式，预算很难确定。','乙方提前 30 日书面通知甲方，双方按可证明的实际损失结算，补偿上限为一个月租金。','能否提前 30 天通知，并把补偿上限写成一个月租金？']
 ]},
 {id:'svc',name:'装修服务',title:'装修服务协议',sampleRole:'甲方',focus:['工程验收','增项','工期'],icon:'case',who:['委托方','施工方'],subject:'装修范围',body:'乙方按双方确认的图纸完成工作室的装修工程。',money:'本项目总价为 45,000 元，按约定节点支付。',promise:'对方答应验收后再付尾款',co:'示例杉木装饰有限公司',qa:'装修增项怎么避免扯皮？',explain:'开工前把报价单附到合同里。施工中如果要加项目，先列清单、报价和延期时间，双方书面确认后再做。',issues:[
 [8,'工程验收','完工当日甲方结清全部尾款。','没验收就要付尾款？','付款时间只和完工挂钩，未说明质量不合格怎么办。','双方按附件标准验收，整改通过并签署验收单后 5 日内支付尾款。','尾款能否等双方验收合格，再在 5 天内付清？'],
 [6,'变更增项','新增费用按乙方结算单支付。','增项由谁确认？','施工前没有确认价格的环节，可能产生额外开支。','增项内容、费用及工期变化经双方书面确认后实施。','我们先书面核对增加的费用和天数，再施工可以吗？'],
 [9,'施工期限','乙方可根据现场情况顺延工期。','延期有没有期限？','顺延范围和通知程序都不清楚。','乙方应在发现影响工期事项后 2 日内书面告知原因，双方确认顺延天数。','能否发现延期后两天内就告知，双方一起确认新的日期？']
 ]},
 {id:'buy',name:'二手买卖',title:'相机转让协议',sampleRole:'乙方',focus:['验货','配件','交货时间'],icon:'folder',who:['卖方','买方'],subject:'转让标的',body:'甲方向乙方转让一台二手相机，型号及机身编号见附件。',money:'相机转让价为 4,800 元，双方约定当面交货。',promise:'对方答应先验货再付款',co:'',qa:'二手相机怎么约定验货？',explain:'可以把机身编号、快门次数、配件和已知瑕疵列出来，再约定现场试拍和核验。发现描述不符时，双方要提前说好如何处理。',issues:[
 [8,'验货付款','乙方应先转账全款，甲方收到款项后提供验机。','转账前能不能验机？','如果发现相机与描述不符，退款办法没有写清。','乙方现场试拍并核对机身编号，确认与清单一致后付款，不一致时可放弃交易。','我们能先对照描述验机，确认没问题再现场付款吗？'],
 [6,'随附物品','附件按实物交付。','哪些配件一起交付？','只说以实物为准，无法确认电池、镜头是否包含在内。','双方列明镜头、电池及充电器的数量和状况，交付时逐项核验。','可以一起列一份配件清单吗？'],
 [9,'交付安排','甲方另行通知具体交货时间。','什么时候交货？','未约定最晚交付日。','签订后 3 日内当面交付，变更时间需双方确认。','能约好三天内见面交付吗？']
 ]}
];
const cn='〇一二三四五六七八九';
function record(id,name,type=0){return {id,name,type,stage:'start',log:[],posts:[],role:'',focus:'',note:'',status:'pending',raw:'',masked:'',verified:'',company:'',file:'',tab:0,issue:0,checked:[0,1,2],version:1,old:null,history:[],consults:[],versions:[],archived:false,edition:1,when:'刚刚',maskBase:'',input:'',hiddenDoc:false,mode:'local',zoom:16}}
typeInfo.push({id:'other',name:'其他合同',icon:'folder',title:'合同',focus:['付款','期限','违约责任'],who:['甲方','乙方'],qa:'违约责任应该怎样约定？'})
let projects=[],serial=5,cur=null,selection=1,archived=false,screen='home',isPhonePaper=false,modalId='',scratch=null,noticeTimer,job,jobIndex=0,filter='',deckMode=false;
const data=(p=cur)=>typeInfo[p.type];
const progressStep={confirm:4,import:0,ocr:0,mask:1,masking:1,role:2,focus:2,note:2,company:3,match:3,busy:4};
const stepTitle={confirm:'确认审查内容',start:'开始对话',import:'导入合同',ocr:'校对文字',mask:'核对脱敏副本',masking:'脱敏中',role:'确认立场',focus:'选择关注点',note:'补充约定',company:'企业授权',match:'选择企业',busy:'正在审查',report:'审查报告',consult:'咨询'};
const roleOptions=['甲方','乙方'];
function partyFromText(t,s){
 // 合同中的 who 始终按甲方、乙方排列。只把明确的自述当作用户立场。
 const parties=roleOptions.filter((party,i)=>[party,t.who[i],t.aliases?.[i]].some(name=>
   name && new RegExp('(?:^|我(?:们|这边)?(?:是|代表|选|属于)|作为|站在|从)'+name+'(?:$|[，。！,、\\s]|视角|角度|这边|一方|立场)').test(s)
 ));
 return parties.length===1&&!/不确定|跳过|双方/.test(s)?parties[0]:''
}
function docs(p){
const t=data(p);
let list=[[1,t.subject,t.body],[2,'合同价款',t.money],[3,'履行安排','双方应依约履行各自的义务，妥善保管交付及付款凭证。'],[4,'通知方式','双方联系方式以签约时确认的信息为准，变更后应及时告知对方。'],[5,'材料交接','双方确认交接清单，清单作为本合同的附件。'],[7,'其他约定','对本合同的修改或补充，经双方书面确认后生效。'],...t.issues.map(([n,k,v,,,fix],i)=>[n,k,p.version>1&&i===0?fix:v])];
return list.sort((a,b)=>a[0]-b[0]).map(([n,k,v])=>'第'+cn[n]+'条　'+k+'\n'+v).join('\n\n')
}
function prepare(p,format='PDF'){
const t=data(p);p.company=t.co;p.file=t.title+(p.version>1?'（修改稿）':'')+({'文字':'.txt','Word':'.docx','扫描件':'.pdf','照片':'（照片）'}[format]||'.pdf');
p.format=format;p.edition=p.version;p.status='pending';p.verified='';p.role='';p.focus='';p.note='';p.checked=[0,1,2];p.tab=0;p.issue=0;p.posts=[];p.hiddenDoc=false;p.mode='local';p.badRead=false;p.pageIdx=0;p.pageOrder=[0,1,2];p.noEvidence=false;p.multiple=false;p.ident=0;
let people=p.type===0?[t.co,'林小雨']:p.type===1?['林小雨',t.co]:['周小明','林小雨'];
p.title=t.title;p.people=people;p.chosen='';
p.raw='甲方（'+t.who[0]+'）：'+people[0]+'\n乙方（'+t.who[1]+'）：'+people[1]+'\n联系电话：138 0000 0000\n\n'+docs(p);
p.parts=p.raw.split(/\n\n(?=第[四七]条)/);p.ocrDraft=[...p.parts];
makeMask(p)
}
function maskFor(p,s){let tx=String(s);[p.company,'林小雨','周小明','138 0000 0000'].forEach((x,i)=>{if(x)tx=tx.replaceAll(x,['【企业 A】','【姓名 A】','【姓名 B】','【手机号】'][i])});return tx.replace(/1[3-9]\d{9}/g,'【手机号】')}
function makeMask(p){p.masked=p.maskBase=maskFor(p,p.raw)}
function seed(id,name,type,stage){
let p=record(id,name,type),d=data(p);
if(stage==='start')return p;
prepare(p,stage==='ocr'?'照片':'PDF');
p.log=[['ai','你想先处理什么？'],['user','想请你审查一下这份合同。'],['ai','请把合同放进聊天框。'],['user',p.file]];p.stage=stage;
if(['mask','ocr'].includes(stage))return p;
p.log.push(['ai','请核对脱敏副本，确认后再开始。'],['user','已核对，使用这份副本。']);p.verified=p.masked;
if(stage==='role')return p;
p.role=d.sampleRole;p.focus=d.focus[0];p.note=d.promise;p.log.push(['ai','你代表哪一方？'],['user',p.role],['ai','你最关注哪一项？'],['user',p.focus],['ai','除了合同里的文字，双方还有什么约定？'],['user',d.promise]);
if(stage==='company')return p;
p.status=d.co?'ok':'na';
if(d.co)p.log.push(['ai','是否同意单独核查企业 A 的风险？'],['user','确认查询企业 A。']);
return p
}
// The third project opens on a labeled, pre-written sample. Its composer,
// attachments and new versions use the same live agent as any other project.
function exampleReport(p){
 const t=data(p)
 const spans=[...p.raw.matchAll(/林小雨|周小明|138 0000 0000/g)].map(m=>({
   start:m.index,end:m.index+m[0].length,k:m[0].startsWith('138')?'机':'人',tag:maskFor(p,m[0])
 }))
 p.doc=p.auto={raw:p.raw,text:p.masked,file:p.file,spans,warnings:[],alerts:[],fallback:false}
 p.report={example:true,model:'预置示例',summary:'这是虚构的买卖合同示例。点选建议可以对照原文。',
   issues:t.issues.map(([,title,quote,,impact,revision,talk])=>({title,quote,impact,revision,talk,severity:'示例',sources:[]})),
   calls:[],message:'预置案例，未调用模型或法律检索服务。',evidence:[]}
}
// A project's navigation is deliberately outside review snapshots. Restoring a
// review never rewinds its drafts, or restores any other task's consent.
const sessions=new WeakMap()
function session(p){
 let s=sessions.get(p)
 if(!s){
   s={review:p,active:p}
   sessions.set(p,s)
 }
 return s
}
function currentTask(root){
 const p=session(root).active
 p.name=root.name
 return p
}
function projectBusy(p){
 if(!p)return false
 const s=session(p)
 return s.review.busy||s.draft?.busy||s.consult?.busy
}
function taskOf(root,kind){
 const s=session(root)
 if(!s[kind]){
   const p=record(root.id,root.name,root.type)
   p.task=kind
   if(kind==='draft')drafts.init(p)
   sessions.set(p,s)
   s[kind]=p
 }
 s[kind].name=root.name
 return s[kind]
}
const isDraft=p=>p?.task==='draft'
function selectTask(from,kind,input=''){
 const s=session(from)
 if(projectBusy(from))return notify('请先等待当前任务完成。')
 if(modal.open)modal.close()
 const p=taskOf(s.review,kind)
 if(p.stage==='start'){
   if(kind==='draft'){p.stage='import';p.log.push(['user','我想生成合同。'])}
   if(kind==='review'){p.known={};p.stage='import';p.log.push(['user','我想审查合同。'])}
   if(kind==='consult'){p.stage='consult';p.log.push(['user','先问个问题。'])}
 }
 jumpIn(p)
 if(input){
   if(p.input&&p!==from)return notify('已保留原有输入，请先处理后继续。')
   if(p!==from)from.input=''
   p.input=input
   if(isDraft(p))return drafts.send(p)
   return liveAgent.talk(p,input)
 }
}
function taskMenu(p){
 const {draft,review}=session(p)
 const detail=review.stage==='start'?'导入材料，在本机脱敏后核对':stepTitle[review.stage]
 showModal('项目内切换任务','<p class="muted">同一项目内保留草稿和审查进度。</p><div class="branch">'+
  branch('draft','pen','生成合同',draft?drafts.stepTitle[draft.stage]+' · 继续起草':'填写约定，生成可编辑的 Word 草稿')+
  branch('review','seal','审查合同',detail)+
  (p.doc?branch('reference','doc','参考这份合同起草','在填写约定时查看原文和已有建议'):'')+(webDemo?'':branch('consult','talk','签前咨询','单独提问，不附带合同'))+'</div>')
}
function projectDetails(p){
 const {draft,review}=session(p)
 const stats=[draft?.versions.length?'草稿 '+draft.versions.length+' 版':'',review.file?'审查材料 '+(review.versions.length+1)+' 份':''].filter(Boolean)
 const idle=['start','consult'].includes(p.stage)
 const steps=isDraft(p)?['项目对话','填写约定','确认立场','核对内容','查看草稿']:
   idle?['项目对话','选择生成或审查','准备合同材料','核对关键信息','查看草稿或报告']:['项目对话','导入与脱敏','确认审查需求','审查条款','查看报告']
 const at=isDraft(p)?({import:1,mask:1,role:2,confirm:3,report:4})[p.stage]:currentStage(p)
 const title='<div class="between"><small>已选项目</small>'+ib('manage:'+p.id,'项目操作','dots')+'</div><h2>'+esc(p.name)+'</h2><p class="muted">'+data(p).name+'　/　'+(stats.join(' · ')||'暂无材料')+'</p>'
 const head=title+meter(steps,at)
 if(archived)return head+btn('restore:'+p.id,'恢复项目','pri full','redo')
 const demo=p.type<3?btn('sample:'+p.id,'预览示例报告','quiet sm','eye'):''
 return head+'<div class="task-pair">'+btn('openDraft:'+p.id,draft?'继续生成':'生成合同',isDraft(p)?'pri':'tint','pen')+
   btn('openReview:'+p.id,review.stage==='start'?'审查合同':'继续审查',!idle&&!isDraft(p)?'pri':'tint','seal')+
   '</div><div class="project-links">'+btn('open:'+p.id,idle?'进入对话':'继续对话','quiet sm','talk')+demo+'</div>'
}
function transferDraft(p){
 if(!isDraft(p)||p.stage!=='report'||projectBusy(p))return
 const {review}=session(p)
 if(modal.open)modal.close()
 const text=drafts.full(p)
 if(review.doc?.raw===text&&review.sourceVersion===p.version)return selectTask(p,'review')
 // Existing reviews are captured by the same versioning path used for uploads.
 if(review.stage==='ocr')return showModal('还有材料未校对',hint('请先完成当前审查材料的文字校对，再导入草稿。')+actionrow(btn('review','继续校对','pri'),btn('close','取消')))
 if(review.stage==='report'&&!review.report)exampleReport(review)
 if(!review.doc&&review.stage==='mask'){review.stage='import';review.file='';review.log=[]}
 review.name=p.name
 session(p).active=review
 cur=review
 isPhonePaper=false
 return liveAgent.scanDraft(review,text,p.version)
}
function uploadFor(p,files){
 if(isDraft(p))return drafts.upload(p,files)
 if(p.task==='consult'){
   if(projectBusy(p))return
   selectTask(p,'review')
   if(cur.busy)return notify('请等材料处理完成再添加文件。')
   p=cur
 }
 return liveAgent.upload(p,files)
}

function resetDemo(){
projects=[seed(1,'滨江租房',0,'start'),seed(2,'工作室装修',1,'mask'),seed(3,'二手相机交易',2,'report')];projects[0].log=[['ai','你好，我是签小查。今天想聊什么？'],['user','我准备在滨江租房，想先把租房合同的事弄清楚。']];projects[1].when='昨天';projects[2].when='12 月 24 日';selection=1;archived=false;filter=''
}
const statusWord=p=>p.busy?'处理中':isDraft(p)?drafts.stepTitle[p.stage]:({start:'待开始',mask:'待核对副本',report:'查看报告'}[p.stage]||stepTitle[p.stage]);
const realProjects=()=>projects.filter(p=>p.archived===archived).map(currentTask);
const currentStage=(p)=>['start','consult'].includes(p.stage)?0:progressStep[p.stage]<=1?1:progressStep[p.stage]<=3?2:p.stage==='report'?4:3;
const meter=(names,i)=>'<div class="track">'+names.map((t,n)=>`<div class="step ${n<i?'past':n===i?'now':''}"><i>${n<i?ico('check',12):n===i?ico('next',11):''}</i>${t}</div>`).join('')+'</div>';
function brandMark(){return logo}
function renderHome(){
screen='home';cur=null;deckMode=false;isPhonePaper=false;clearTimeout(job);let list=realProjects();
app.innerHTML=`<main class="home"><aside class="rail">${logo}${['我的项目','已归档'].map((t,i)=>`<button class="nav ${archived===!!i?'sel':''}" data-a="${i?'archives':'home'}">${ico(i?'archive':'grid',18)}${t}</button>`).join('')}
<div style="flex:1"></div><button class="nav" data-a="settings">${ico('list')}${settingsLabel}</button><button class="nav" data-a="privacy">${ico('seal')}隐私说明</button>
<div class="navfoot"><div class="ava">林</div><div class="grow">林小雨<small style="display:block">${webDemo?'在线体验版':'本机工作台'}</small></div>${ib('exit','退出当前工作台','out')}</div></aside>
<section class="shell"><div class="between homebar">${logo}<div class="row muted path">个人空间 ${ico('next',13)} <b>${archived?'已归档':'项目管理'}</b></div><div class="row"><span class="security">${btn('privacy','原件仅在本机','quiet sm','lock')}</span>${guide()}${ib('menu','更多操作','dots','mobilemenu')}</div></div>
<div class="between headline"><div><h1>${archived?'已归档':'我的项目'}</h1><p class="muted">${archived?'恢复后可以继续上次的对话。':'选择一个项目，生成或审查合同。'}</p></div>${archived?btn('home','我的项目','','back'):btn('create','新建项目','pri','plus')}</div>
${list.length?`<div class="dashboard"><section class="panel"><div class="between tabletop"><h3>${archived?'已归档':'进行中'}　<small>${list.length}</small></h3><label class="search">${ico('search',16)}<input id="find" type="search" aria-label="搜索项目" placeholder="搜索项目" value="${esc(filter)}"></label></div><div class="th"><span>项目名称</span><span>当前进度</span><span class="hide-mobile">更新</span><span></span></div><div id="rows"></div><div class="tfooter">${archived?'归档项目不会参与当前审查。':'同一项目中可以查看合同草稿和审查报告。'}</div></section><aside id="detail" class="summary panel"></aside></div>`:`<div class="panel empty">${iconbox('folder')}<h2>${archived?'还没有归档的项目':'从第一件签约的事开始'}</h2><p class="muted">${archived?'结束的项目可以归档，之后随时恢复。':'给项目起个名字，签小查会一步步引导你。'}</p><div class="row wrap">${archived?btn('home','回到我的项目','pri'):btn('create','新建第一个项目','pri','plus')+btn('examples','载入示例项目')}</div></div>`}
<div class="between wrap home-tip"><div class="flex">${ico('lock',14)}${webDemo?'在线体验版仅做基础检查，请使用虚构材料。':'内置项目为虚构示例。'}刷新会清空项目，请先导出草稿和报告。</div>${btn('exit','退出工作台','quiet sm','out')}</div></section></main>`;
if(list.length)refreshRows()
}
function refreshRows(){
let rows=realProjects().filter(p=>(p.name+data(p).name).includes(filter.trim())),sel=rows.find(p=>p.id===selection)||rows[0];
if(sel)selection=sel.id;
$('#rows').innerHTML=rows.map(p=>`<div class="project ${p===sel?'active':''}"><button class="name" data-a="select:${p.id}">${iconbox(data(p).icon,data(p).id)}<div class="grow"><div class="ell"><b>${esc(p.name)}</b></div><small>${data(p).name} ${p.role?' / '+esc(p.role):''}</small></div></button><div>${tag(statusWord(p),p.stage==='report'?'done':p.stage==='mask'?'wait':'')}</div><span class="muted hide-mobile">${p.when}</span>${ib('manage:'+p.id,'管理'+esc(p.name),'dots')}</div>`).join('')||'<div class="empty">没有匹配的项目</div>';
$('#detail').innerHTML=sel?projectDetails(sel):'<small>换个关键词试试</small>'
}

function welcome(exited=false){
 screen='welcome';cur=null;clearTimeout(job);
 app.innerHTML=`<section class="welcome"><div class="intro"><div class="cover">${logo}<svg viewBox="0 0 280 202" fill="none" stroke-width="1.6" stroke="#2855b9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><ellipse cx="140" cy="176" rx="109" ry="8" fill="#d8e5ff" stroke="none"/><path fill="#abc7ff" d="M37 158V54q0-7 7-7h60l17 18h111v93z"/><g transform="rotate(8 140 87)"><rect x="85" y="16" width="119" height="133" rx="7" fill="white"/><path d="M103 36h37m-37 11h74m-74 11h65m-65 11h36" stroke-width="3" stroke="#adc4fc"/></g><path d="M37 172 24 86h101l16 13h102l-12 73z" fill="#3c6ee2"/><path d="M63 133l10 11 23-28" stroke="white" stroke-width="5"/><path d="m211 108 35 11q1 45-35 58-35-13-35-58z" fill="white"/><rect x="202" y="135" width="18" height="16" rx="3" fill="#b9ceff"/><path d="M205 135v-6a6 6 0 0 1 12 0v6M227 26v18m-9-9h18M42 15v14m-7-7h14"/></svg><div><h2>签之前，先把约定看清楚。</h2></div></div>
 <div class="introtext">${tag('签前　/　本机工作台')}<h1>${exited?'已退出本次工作台':'欢迎使用签前'}</h1><p class="muted">${exited?'本次项目、对话和临时材料已清除。可重新开始或载入虚构示例。':'一件签约的事建一个项目。可以生成合同、审查已有合同，也可以直接提问。'}</p>
 <div class="row">${ico('lock',19)}<div><b>先在本机处理</b><small>原件留在本机，确认脱敏副本后才进入审查。</small></div></div><div class="row">${ico('seal',19)}<div><b>查企业时再问你</b><small>每次查询单独确认，跳过不影响审查合同。</small></div></div>
 <p class="tiny">对话与合同只在当前页面保留，关闭或刷新后会被清除。</p>
 ${btn('enter','进入我的项目','pri full','arrow')}${btn('examples','体验示例项目','quiet full')}</div></div></section>`
}
const routes=[
 ['welcome','首次进入','欢迎与隐私说明'],['empty','空项目列表','新用户的起点'],['new','新建项目','命名与选择合同类型'],['start','进入项目','从 AI 对话开始'],['consult','签前咨询','问完可直接转审查'],['import','导入材料','文字、文件、照片'],['ocr','校对扫描件','调页、编辑、重拍'],['mask','核对脱敏副本','对照、补遮与确认'],['role','确认需求','身份、重点、口头约定'],['company','企业查询授权','可跳过或选择主体'],['busy','审查进度','条款、法条与企业核查'],['report','双栏报告','左边聊天，右边合同'],['follow','继续追问','协商话术和新版复核'],['exceptions','特殊情况','模糊、同名、超时、未命中'],['exit','退出确认','清除本次演示数据']
];
function tour(){
showModal('原型导览',`<p class="muted">选择要看的场景。导览使用虚构样例。导览中不会调用真实服务。回到「我的项目」可继续处理自己的材料。</p><div class="navgrid">${routes.map(([id,n,t],i)=>`<button class="jump" data-a="demo:${id}"><b>${String(i+1).padStart(2,'0')}</b><div><strong>${n}</strong><small>${t}</small></div>${ico('next',15)}</button>`).join('')}</div>`,true)}
function dialogCreate(p,preview=deckMode){
showModal(p?'修改项目名称':'新建项目',`<form id="newproject" data-preview="${preview?1:0}" data-id="${p?.id||''}"><label class="label" for="nm">项目名称</label><input class="field" id="nm" maxlength="24" required autofocus placeholder="例如：滨江租房" value="${esc(p?.name||'')}">
${p?'':`<label class="label" for="type">合同类型</label><select id="type" class="field">${(preview?typeInfo.slice(0,3):typeInfo).map((t,i)=>'<option value="'+i+'">'+t.name+'</option>').join('')}</select><p class="tiny">${preview?'导览中的临时项目不会保存，也不会调用外部服务。':'进入项目后可选择生成合同或审查合同。'}</p>`}
<div class="row sp" style="justify-content:flex-end">${btn('close','取消')}<button class="btn pri" type="submit">${p?'保存名称':'创建并进入对话'}</button></div></form>`)
}
function manage(id){
 const p=projects.find(x=>x.id===id);if(!p)return;
 showModal(esc(p.name),`<div class="stack">${btn('rename:'+id,'重命名','','pen')}${p.archived?btn('restore:'+id,'恢复项目','','redo'):btn('archive:'+id,'归档项目','','archive')}${btn('delete:'+id,'删除项目','quiet','close')}</div>`)
}
function demo(key){
 if(key==='exit')return previewExit();
 if(key==='exceptions')return showModal('特殊情况',`<div class="stack">${[['blurry','照片模糊，校对或重拍'],['match','企业匹配到多个候选'],['timeout','企业核查超时，报告仍可查看'],['missing','法条原文未核实'],['blank','文件无法读取']].map(([k,v])=>btn('demo:'+k,v,'','risk')).join('')}</div>`);
 if(key==='welcome'){deckMode=true;return welcome(false)}
 if(key==='empty'){archived=false;filter='';let keep=projects;projects=[];renderHome();projects=keep;deckMode=true;return}
 if(key==='new')return dialogCreate(null,true);
 let st=({blurry:'ocr',match:'company',missing:'report',timeout:'report',follow:'report',blank:'import'})[key]||key;
 let p=seed(0,'滨江租房',0,['start','consult','import'].includes(st)?'start':st);p.stage=st;
 if(key==='blurry'){p.badRead=true;p.pageIdx=1}
 if(key==='match'){p.stage='match';p.multiple=true;p.log.push(['user','同意核查企业 A。'])}
 if(key==='timeout'){p.status='timeout';p.tab=1}
 if(key==='missing')p.noEvidence=true;
 if(key==='follow')p.posts=[['user','第八条怎么说得更委婉？'],['ai','我想再核对一下押金的安排。我们之前聊到退房后 7 天内退，方便一起补进第八条吗？这样交接时双方都好确认。']];
 jumpIn(p,true);if(key==='blank')badFile()
}
function previewExit(){
 showModal('退出本次导览？',`<p>只结束示例体验。你的项目、合同和接口配置保持不变。</p>${actionrow(btn('close','继续使用'),btn('home','退出导览','pri','out'))}`)
}
function exitPrompt(){showModal('退出并清除本次工作台？',`<p>当前浏览器里的临时项目、合同副本、对话和接口配置会一起清除。电脑上的文件不受影响。</p>${actionrow(btn('close','继续使用'),btn('confirmexit','退出并清除','red','out'))}`)}
function pickFile(){
showModal('选择合同材料',`<p class="muted">用虚构的《${data().title}》体验不同的提交方式。这里不会读取你的真实文件。</p><div class="branch">${[['PDF','文字版 PDF','直接提取正文','doc'],['Word','Word 文档','支持 .docx 示例','doc'],['扫描件','扫描版 PDF','逐页识别，校对模糊文字','list'],['照片','手机照片','查看三张照片，调整顺序','photo'],['文字','粘贴合同正文','预览示例文字','pen']].map(([k,t,d,i])=>branch('file:'+k,i,t,d)).join('')}</div><div class="sp">${btn('badfile','查看无法识别的情况','quiet sm','risk')}</div>`)
}
function badFile(){showModal('这份材料没有读到正文',`<p>原件没有发出。可以重新选择清晰的照片，或改用合同文字。</p>${actionrow(btn('attach','重新选择','pri'),btn('file:文字','改用文字'))}`)}
const promptText=p=>({
 confirm:webDemo&&!deckMode?'请核对副本和关注点，确认后在浏览器内检查。':'请最后核对一次。确认后，我会结合你的立场和关注点审查这份副本。',
 start:p.log.length?'你可以把谈好的条件写成合同，或发来已有合同让我帮你审查。':'你好，我是签小查。在「'+p.name+'」里，你想先做什么？',import:'把合同放在这里吧。我会先在本机提取文字，做一份脱敏副本给你核对。',ocr:'我按页识别了文字。请对照原件检查金额、日期和页序。',mask:webDemo&&!deckMode?'请核对浏览器生成的脱敏副本。':'发给 AI 之前，请检查这份脱敏副本。有遗漏可以直接修改。',role:'你代表合同里的哪一方？',focus:webDemo&&!deckMode?'你想优先核对哪一项？':'你最担心什么？我会先看这一项，也会检查其他条款。',note:'除了合同里写的，对方还有口头承诺吗？有的话，可以直接告诉我。',company:'我在合同里识别到了企业名称。需要单独查询它的风险吗？',match:'找到了名称相近的企业，请确认你要核查哪一家。',busy:'我正在核对合同和你补充的约定。',consult:'你想了解哪一条约定？'
})[p.stage]||'';
const optList=p=>({role:deckMode?roleOptions:[...roleOptions,'双方'],focus:[...data(p).focus,'全面检查','跳过'],note:['没有','不记得','跳过'],consult:[data(p).qa]})[p.stage]||[];
function progress(p){if(isDraft(p))return drafts.progress(p);const basic=webDemo&&!deckMode;const s=p.scanning?1:basic&&p.stage==='confirm'?3:progressStep[p.stage];if(s===undefined)return '';return `<div class="topstatus">${(basic?['材料','脱敏','需求','检查']:['材料','脱敏','需求','企业','审查']).map((n,j)=>`<div class="${j===s?'active':j<s?'past':''}"><i>${j<s?ico('check',12):j+1}</i>${n}</div>`).join('<span></span>')}</div>`}
function fileLine(p){return `<div class="fileline">${iconbox('doc')}<div class="grow"><b>${esc(p.file)}</b><small>虚构样例　/　原件留在本机</small></div>${btn('original','对照原文','sm')}</div>`}
const maskDuration=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?650:2100;
function maskingCard(p){
 // 只演示已确认副本中的常用代称，不在动效中重现原文或用户填写的内容。
 const fields=[...new Set(p.masked.match(/【(?:企业 A|姓名 [AB]|手机号)】/g))].slice(0,3);
 const rows=fields.map((token,i)=>{
  const label=token.includes('企业')?'企业名称':token.includes('姓名')?'姓名':'联系电话';
  return `<div class="mask-field" style="--delay:${i*440+120}ms">
    <span>${label}</span><span class="mask-dots" aria-hidden="true">••••••••</span>${ico('arrow',16)}
    <span class="mask-token">${token}</span><span class="mask-check">${ico('check',14)}</span>
  </div>`
 }).join('');
 return `<div class="card mask-card" role="status" style="--duration:${maskDuration()}ms">
   <div class="row mask-title">${ico('seal',21)}<b>脱敏中</b><small class="ell">${esc(p.file)}</small></div>
   ${rows?`<div class="mask-fields">${rows}</div>`:'<p>正在生成待你核对的合同副本…</p>'}
   <div class="row tiny tight">${ico('lock',14)}原件留在本机，只发送你确认的副本。</div>
 </div>`
}
function activeCard(p){
if(isDraft(p))return drafts.activeCard(p)
const t=data(p),s=p.stage,n=optList(p);
if(!deckMode){
 const card=liveAgent.card(p);
 if(card!==null)return card;
}
if(s==='start')return reply(esc(promptText(p))+`<div class="pills">${(deckMode?'':btn('draft','生成合同','tint','pen'))+btn('review','审查合同','tint','seal')+(webDemo&&!deckMode?'':btn('consult','先问个问题','','talk'))}</div>`);
if(s==='report')return deckMode?report(p):reviewReport(p);
if(s==='masking')return reply(maskingCard(p));
let body='';
if(s==='import')body=`<div class="card"><b>${t.title} · 示例材料</b><p class="muted">文字、Word、PDF、扫描件和手机照片</p>${actionrow(btn('file:PDF','使用示例合同','pri','doc'),btn('attach','选择其他格式','','clip'))}</div>`;
if(s==='ocr'){
 let idx=p.pageOrder[p.pageIdx];body=`<div class="card compactcard"><div class="pages">${p.pageOrder.map((id,j)=>`<button class="sheet ${p.badRead&&id===1?'blur':''} ${p.pageIdx===j?'sel':''}" data-a="page:${j}">第 ${id+1} 页 ${p.badRead&&id===1?'· 模糊':''}</button>`).join('')}</div><div class="between"><small>当前位置 ${p.pageIdx+1} / ${p.pageOrder.length}</small><div class="row">${btn('prevPage','前移','sm','',p.pageIdx===0?'disabled':'')}${btn('nextPage','后移','sm','',p.pageIdx===p.pageOrder.length-1?'disabled':'')}</div></div>
${p.badRead?hint('第 2 页模糊，请重新拍摄或手动补录。','caution'):''}<details class="sp"><summary>查看初次识别文字</summary><div class="excerpt">${esc(p.parts[idx])}</div></details><label class="label" for="ocr">识别文字 · 可校正</label><textarea class="field" rows="5" id="ocr">${esc(p.badRead&&idx===1?'':p.ocrDraft[idx])}</textarea>
${actionrow(p.badRead?btn('retake','重拍第 2 页','pri','photo'):btn('read','核对完成','pri','check'),p.badRead&&idx===1?btn('retype','确认补录'):'',btn('attach','换一份','quiet'))}</div>`
}
if(s==='mask')body=`<div class="card compactcard"><div class="between wrap"><div class="row tight"><b>${esc(p.file)}</b>${tag('尚未发送','wait')}</div>${btn('original','对照原文','sm','eye')}</div><div class="excerpt sp" style="max-height:clamp(100px,15vh,150px);overflow:auto">${marked(p.masked)}</div><div class="row wrap sp">${btn('editmask','查看并修改完整副本','sm','pen')}${btn('undoMask','恢复自动遮盖','quiet sm','redo')}</div>${hint('检查姓名、手机号和企业名。可保留审查需要的金额与日期。')}${actionrow(btn('approve','确认并发送脱敏副本','pri','check'),btn('abort','取消发送','quiet'))}</div>`;
if(s==='company')body=`<div class="card"><div class="between"><b>企业 A</b>${tag('单独授权','wait')}</div><h3 class="sp">${esc(p.company)}</h3><p class="tiny">虚构企业，仅本机显示全称。AI 对话里仍称企业 A。</p>${hint('同意后，仅向第三方查询服务提供这家企业的全称，不发送合同。跳过也能查看审查报告。')}${actionrow(btn('permit','同意查询这家企业','pri'),btn('skipco','跳过核查'),btn('ambiguous','模拟同名','quiet sm'))}</div>`;
if(s==='match')body=`<div class="card">${candidates(p).map((name,i)=>btn('candidate:'+i,name,'full sp','case')).join('')}${actionrow(btn('skipco','都不符合，跳过','quiet'))}</div>`;
if(s==='busy')body=`<div class="card"><div class="between"><b>审查进度</b>${tag('演示')}</div><div id="busylist">${busyList(p)}</div>${actionrow(btn('finish','直接看示例报告','pri'),btn('stop','取消审查','quiet'))}</div>`;
if(n.length)body=choices(n);
if(s==='consult')body+=actionrow(deckMode?'':btn('draft','生成合同','tint','pen'),btn('review','审查合同','tint','seal'));
return reply(esc(promptText(p))+body)
}
const candidates=p=>[p.company,p.company.replace('有限公司','服务有限公司')];
function busyList(p){return meter(['分析脱敏条款','核对引用',p.status==='ok'?'核对企业风险':p.status==='na'?'无企业需要核查':'已跳过企业核查','整理改法与协商清单'],jobIndex)}

function quote(p,i){
 const [n]=data(p).issues[i],src=p.verified||p.masked;
 return src.split('第'+cn[n]+'条')[1]?.split(/第[一二三四五六七八九]条/)[0].trim().split('\n').slice(1).join('\n').trim()||''
}
// 两方核对同一份原文与修改稿。以下是另一方会关注的问题和协商说法。
const otherPartyView={
 rent:[
  ['交房后，验收和退押金怎么安排？','合同没写验收期限，也没说扣款要提供什么凭据。交接时，双方可能对退款时间和金额有不同理解。','我们交房时一起核对设施，7 天内退还无争议的押金。如有扣款，我会列明细并提供凭据，可以吗？'],
  ['设施损坏时怎么分清维修责任？','合同把费用都交给乙方承担，却没区分自然老化和使用不当。出现损坏时，双方容易对原因有争议。','设备自然老化由我负责维修，如果是使用不当导致损坏，由你修复，可以吗？'],
  ['租客提前退租，损失怎么核算？','条款只写了全部损失，没有写提前多久通知，也没说哪些损失可以计入。','如果要提前退租，能提前 30 天通知我吗？我们按有凭据的实际损失结算，最多一个月租金。']
 ],
 svc:[
  ['验收结果和尾款到账时间怎么确认？','合同写了完工当天结清尾款，但没有写怎么确认工程合格。双方对完工标准理解不同时，尾款可能拖延。','我们按附件标准一起验收，整改通过后签验收单，5 天内结清尾款，可以吗？'],
  ['开工后增加的项目怎么结算？','只凭施工方的结算单，事后可能难以确认对方是否同意增加工作和费用。','您需要增加项目时，我先列出费用和工期变化，双方确认后再施工，可以吗？'],
  ['遇到延期，怎么确认新工期？','条款没有写明顺延的原因、通知期限和天数，双方可能对交付日有不同理解。','发现可能延期的情况，我会在两天内说明原因，我们一起确认顺延天数，您看行吗？']
 ],
 buy:[
  ['怎么当面验机和收款？','合同只写了先收款再验机。如果对方发现相机与描述不符，双方还要协商退款。','我们当面核对机身编号和清单，您试拍确认后再付款，不符合描述就不交易，可以吗？'],
  ['哪些配件要随相机一起交付？','合同没有列出配件的数量和状况，交货时对方可能以为镜头、电池都已包含。','我把随相机转让的配件和使用状况列出来，我们交货时逐项确认，行吗？'],
  ['最晚什么时候交货？','合同只约定由你通知，没有确定最后的交货日期，双方可能对见面时间有不同预期。','我们签好后 3 天内当面交货，如果要改时间，双方再确认一下，可以吗？']
 ]
};
function reviewIssues(p){
 const t=data(p);
 if(p.role===t.sampleRole)return t.issues;
 return t.issues.map(([n,k,original,,,fix],i)=>{
  const [question,detail,phrase]=otherPartyView[t.id][i];
  return [n,k,original,question,detail,fix,phrase]
 })
}
function riskPanel(p){
 const t=data(p),issues=reviewIssues(p),set=[p.prefer??0,0,1,2].filter((v,i,a)=>a.indexOf(v)===i);
 return set.map(i=>{
 const [n,title,orig,question,desc,fix,talk]=issues[i],active=p.issue===i,seen=quote(p,i),changed=seen!==orig,improved=p.version>1&&i===0&&seen===fix;
 const heading=!seen?'核对'+title+'条款':improved?'新稿已补充'+title+'约定':question;
 let warning=improved?'修改稿已采用示例改法，请对照双方最终约定确认。':!seen?'在副本里找不到对应条款，请人工检查原文。':changed?'你改过这段文字。样稿只演示定位，请重新核对实际含义。':desc;
 let focus=p.focus===t.focus[i],note=i===0&&p.note===t.promise&&!improved?'你提到“'+esc(p.note)+'”。这是你的补充，原文还没有写明。':'';
 return `<button class="riskhead" data-a="risk:${i}" aria-expanded="${active}"><span class="loc">第${cn[n]}条</span><span class="grow">${heading}</span>${improved?tag('已修改','done'):i===0?tag('优先谈','wait'):focus?tag('关注项'):''}${ico(active?'up':'down',14)}</button>${active?`<div class="risktext"><p>${warning}${note}</p>${!improved?`<div class="revision"><div class="between"><b class="primaryText">建议改成</b><button class="link" data-a="copyfix:${i}">${ico('copy',13)}复制</button></div><p>${fix}</p></div><p><b>可以这样谈　</b>“${talk}”</p>`:''}
 <div class="between wrap"><button class="link" data-a="locate:${i}">${ico('target',14)}定位原文</button><button class="link muted" data-a="law">${p.noEvidence?'法条未核实':'查看依据'} ${ico('next',13)}</button></div></div>`:''}`
 }).join('')
}
function companyBlock(p){
 if(p.status==='na')return '<h3>本次没有企业需要查询</h3><p>合同双方均为自然人。</p>';
 if(p.status==='skip')return `<h3>已跳过本次核查</h3><p>没有向第三方发送企业信息。你仍可查看合同建议。</p>${btn('recheck','重新选择是否授权','sm sp','seal')}`;
 if(p.status==='timeout')return `<h3>本次核查超时</h3><p>暂时无法判断企业情况，其他条款仍可查看。</p>${btn('recheck','重试查询','tint sm','redo')}`;
 return `<div class="between"><h3>企业 A</h3>${tag('虚构核查示例','wait')}</div><p class="tiny">示例日期 2026 年 12 月 28 日</p><div class="card stack8"><div class="between">登记状态<b class="good">存续</b></div><div class="between">当前经营异常<span>示例范围内未见记录</span></div><div class="between">历史经营异常<b class="warn">1 条，已移出</b></div></div><p class="sp">签约前可核对合同签章和收款主体是否一致。历史记录不能单独说明对方会违约。</p>${btn('source','查看示例记录与来源','sm','list')}`
}
function checklist(p){
return `<div class="between"><b>准备跟对方谈的事</b><small>已选 ${p.checked.length} 项</small></div>${reviewIssues(p).map(([n,k,,,,,text],i)=>`<label class="clausepick"><input type="checkbox" data-check="${i}" ${p.checked.includes(i)?'checked':''}><span><strong>第${cn[n]}条　${k}</strong>${text}</span></label>`).join('')}${btn('copytalk','复制选中的话术','pri full','copy',p.checked.length?'':'disabled')}`
}
function report(p){
let title=p.version>1?'修改稿复核':'合同审查报告';
return `<div id="report">${reply(`<span>我从<b>${esc(p.role)}</b>的角度整理了 3 处约定。点任一条就能对照原文。</span><div class="reportbox"><div class="report-top"><div class="between"><h3>${title}</h3>${tag('示例 · 第 '+p.version+' 版')}</div>
<div class="rtabs">${['条款审查','企业风险','协商清单'].map((t,i)=>`<button data-a="tab:${i}" class="${p.tab===i?'on':''}" aria-pressed="${p.tab===i}">${t}${i===1&&p.status==='timeout'?' !':''}</button>`).join('')}</div></div><div class="rbody">${[riskPanel,companyBlock,checklist][p.tab](p)}</div></div>`)}</div>`
}
function paper(p){
 const src=p.mode==='local'?p.raw:p.verified,t=data(p);
 let blocks=src.split(/\n+(?=第[一二三四五六七八九]条)/),names=blocks.shift();
 return `<aside class="docpane" aria-label="合同对照"><div class="between paperbar"><div class="row grow"><span class="primaryText">${ico('doc')}</span><b class="ell doctitle">${p.mode==='local'?'合同原文':'脱敏副本'}</b><span class="tiny compact">第 ${p.version} 版</span></div>
<div class="row tight">${btn('switchDoc',p.mode==='local'?'看脱敏副本':'看本机原文','sm','eye')}${ib('smaller','缩小字号','less','zoom')}${ib('larger','增大字号','plus','zoom')}${btn('mobileChat','回到聊天','mobileonly sm tint','talk')}</div></div>
<div class="paperscroll"><article class="paper" style="--sz:${p.zoom}px"><h1>${t.title}</h1><div class="names">${esc(names)}</div>
${blocks.map(part=>{let [head,...body]=part.split('\n'),i=t.issues.findIndex(([n])=>head.startsWith('第'+cn[n]+'条')),clause=esc(body.join('\n').trim());return i<0?`<div class="clause"><strong>${esc(head)}</strong>${clause}</div>`:`<button class="clause ${p.issue===i?'hit':''}" id="clause${i}" data-a="frompaper:${i}"><strong>${esc(head)}</strong>${p.issue===i?'<span class="note">正在对照</span>':''}<mark>${clause}</mark></button>`}).join('')}
<div class="signature"><span>甲方（签章）</span><span>乙方（签章）</span></div><div class="docfoot">虚构合同样本　/　${p.mode==='local'?'原件仅本机显示':'已确认的审查副本'}</div></article></div></aside>`
}
function chatbar(p){
const done=p.stage==='report',busy=!!p.busy||p.stage==='busy'||p.stage==='masking';
const draft=isDraft(p)
const basic=done&&!draft&&!deckMode&&(webDemo||p.report?.local)
const hintText=basic?'使用上方按钮查看清单、保存报告或更换材料。':draft?({report:'例如，把第四条押金改为 2500 元',import:'输入谈好的条件，或点击上方「填写约定」…',role:'请选择甲方、乙方或双方…'}[p.stage]||'补充约定，或选择上面的选项…'):{report:'继续问这份合同，例如“这句话能再委婉些吗？”',start:'比如，帮我生成一份租房合同，或帮我检查合同风险…',import:deckMode?'用回形针选择虚构材料，或输入“示例合同”':'直接粘贴合同正文，或用回形针选择文件…',masking:'正在生成脱敏副本…',role:deckMode?'请选择甲方或乙方…':'你是甲方、乙方，还是希望兼顾双方？',note:'写下对方的口头承诺，或选择上面的选项…',busy:'正在核对合同…'}[p.stage]||'回复签小查，或选择上面的选项…';
const shortcuts=done?(draft?drafts.actions(p):
 (basic?btn('save','保存报告','sm','doc'):btn('asksoft','换个委婉说法','sm'))+
 btn('tab:2','整理协商清单','sm')+
 ((!deckMode||p.version===1)?btn('newversion','复核修改稿','sm'):btn('previous','查看上一版','sm'))):''
return `<div class="inputwrap">${done?'<div class="pills">'+shortcuts+'</div>':''}
<div class="chatbox"><textarea rows="1" id="msg" maxlength="${draft?2000:!deckMode&&['start','consult','import'].includes(p.stage)?50000:1200}" aria-label="给签小查发消息" placeholder="${hintText}" ${busy||basic?'disabled':''}>${esc(p.input)}</textarea>
<div class="between entrytools"><div class="flex tight">${btn('attach',draft?'添加参考材料':done?'换一份合同':'添加合同','attach','clip',busy?'disabled':'')}${done&&deckMode?btn('backReport','回到报告','sm quiet','doc'):btn('tasks','切换任务','sm quiet','grid',busy?'disabled':'')}</div><button class="send" id="send" data-a="send" aria-label="发送" ${!p.input.trim()||busy||basic?'disabled':''}>${ico('send')}</button></div></div><div class="footnote">${ico('lock',12)}${deckMode?'仅供设计演示 · 材料和 AI 回答均为示例，不会实际上传':draft?'本机模板起草 · 刷新前请导出 Word 草稿':webDemo?'在线体验 · 合同仅在浏览器中处理':basic?'本机基础检查 · 未调用 AI':'原件留在本机 · 发送前请核对脱敏内容'}</div></div>`
}
const turns=arr=>arr.map(([by,s])=>{
 if(by==='status')return `<div class="mask-done" role="status">${ico('seal',15)}${esc(s)}</div>`;
 return by==='user'?mine(s):reply(esc(s))
}).join('');
function renderChat(position='bottom'){
 const p=cur,done=p.stage==='report',was=$('.conversation')?.scrollTop||0,dt=$('.paperscroll')?.scrollTop||0;
 app.innerHTML=`<main class="room"><header class="roomhead row">${logo}<div class="crumb flex">${btn('home','我的项目','quiet sm','back','aria-label="回到我的项目"')}<span class="soft">/</span><strong class="ell">${esc(p.name)}</strong></div><div class="row actions">${btn('material','项目资料','quiet sm','folder')}${guide()}${ib('menu','更多操作','dots')}</div></header>
<section class="mainarea ${done?'split':''} ${isPhonePaper?'paper-on':''}"><div class="chat" aria-label="项目对话"><div class="between chatmeta"><div class="flex left">${orb}<b>签小查</b><span class="tiny">${deckMode?'导览样例':data(p).name+(isDraft(p)?' · 生成合同':['start','consult'].includes(p.stage)?'':' · 审查合同')}</span></div><div class="row tight">${!deckMode&&!isDraft(p)&&session(p).draft?btn('draft','返回草稿','sm tint','pen'):''}${done?btn('mobileDoc','查看合同','mobileonly sm tint','doc'):tag(p.scanning?'脱敏中':isDraft(p)?drafts.stepTitle[p.stage]:stepTitle[p.stage])}${done?btn('details',esc(p.role)+'视角','sm quiet hide-mobile','list'):btn('privacy','隐私','quiet sm','lock')}</div></div>
${progress(p)}<section class="conversation" aria-label="聊天记录"><div class="thread">${p.log.length?'<div class="clock">本次项目对话</div>':''}${turns(p.log)}<div id="active">${!deckMode&&p.error?reply(hint(esc(p.error),'caution')):''}${activeCard(p)}</div>${done?turns(p.posts):''}${done&&p.busy?reply(esc(p.busy)):''}</div></section>${chatbar(p)}</div>${done?(deckMode?paper(p):isDraft(p)?drafts.contractPaper(p):contractPaper(p)):''}</section></main>`;
 const box=$('.conversation');if(position==='keep')box.scrollTop=was;else if(done&&(position==='report'||p.error)){const el=p.error?$('#active'):$('#report');box.scrollTop=el.getBoundingClientRect().top-box.getBoundingClientRect().top-(box.clientHeight>540?84:14)}
 else if(done&&(p.posts.length||p.busy))box.scrollTop=box.scrollHeight;
 else if(p.stage!=='start'||p.busy||p.error){const anchor=$('#active');box.scrollTop=Math.max(0,anchor.getBoundingClientRect().top-box.getBoundingClientRect().top-14)}
 if(done){const pane=$('.paperscroll');if(position==='keep')pane.scrollTop=dt;else locate(false)}
}
function locate(warn=true){
let pane=$('.paperscroll'),el=deckMode?$('#clause'+cur.issue):$('#anchor');
if(el&&pane)pane.scrollTop+=el.getBoundingClientRect().top-pane.getBoundingClientRect().top-pane.clientHeight*.29;
else if(warn)notify('没有找到对应原文，请核对副本。')
}
function jumpIn(p,guideMode=false){
 if(!guideMode)session(p).active=p
 if(!guideMode&&!isDraft(p)&&p.stage==='report'&&!p.report)exampleReport(p);
 clearTimeout(job);cur=p;selection=p.id||selection;isPhonePaper=false;screen='room';deckMode=guideMode;jobIndex=0;
 if(!guideMode&&!isDraft(p)&&p.stage==='mask'&&!p.doc&&!p.busy){
   p.stage='import';p.log=p.log.slice(0,2)
   p.file=p.masked=p.raw=p.company='';p.parts=p.ocrDraft=[]
   return liveAgent.sample(p)
 }
 renderChat(p.stage==='report'&&(!p.posts.length||p.error)?'report':'bottom');runStage(p)
}
function runStage(p){
 if(!deckMode)return;
 if(p.stage==='busy')return tick();
 if(p.stage!=='masking')return;
 clearTimeout(job);
 job=setTimeout(function finishMask(){
  if(cur!==p||p.stage!=='masking')return;
  if(modal.open){job=setTimeout(finishMask,200);return}
  p.verified=p.masked;
  p.log.push(['status','脱敏完成，已采用你确认的副本']);
  onward('','role')
 },maskDuration())
}
function tick(){
 clearTimeout(job);job=setTimeout(()=>{if(cur?.stage!=='busy')return;if(modal.open){tick();return}if(++jobIndex>=4)return complete();$('#busylist').innerHTML=busyList(cur);tick()},820)
}
function complete(){clearTimeout(job);cur.stage='report';cur.issue=cur.prefer??0;cur.tab=0;cur.when='刚刚';renderChat('report')}
function move(answer,next,logQuestion=true){
 toast.hidden=true;
 let p=cur;if(logQuestion&&promptText(p))p.log.push(['ai',promptText(p)]);if(answer)p.log.push(['user',answer]);p.stage=next;p.when='刚刚';p.input='';isPhonePaper=false;jobIndex=0;renderChat();runStage(p)
}

function startFile(f,v=1,textValue=''){
 let p=cur;
 if(f==='文字'&&!textValue){let preview=record(0,p.name,p.type);prepare(preview,f);return showModal('粘贴合同正文 · 示例',`<p class="muted">用下面的虚构文字预览本机脱敏。请勿粘贴真实资料。</p><textarea class="field" rows="9" id="paste">${esc(preview.raw)}</textarea>${actionrow(btn('acceptText','使用示例文字','pri'),btn('attach','换个格式'))}`);}
 if(p.stage==='report'){
   p.known={};let snapshot={...p,old:null,input:''};p.old=JSON.parse(JSON.stringify(snapshot));
   p.log.push(['ai','第 '+p.version+' 版审查报告已生成。'],...p.posts,['user',v>1?'对方发了修改稿，请再帮我核对。':'换一份合同重新审查。'])
 }
 p.version=v;p.prefer=0;
 prepare(p,f);p.stage='import';
 if(textValue){p.raw=textValue;makeMask(p)}
 move(p.file,['照片','扫描件'].includes(f)?'ocr':'mask',false)
}
function chooseTask(s){
 if(cur.stage==='report'){
   const p=cur;p.old=JSON.parse(JSON.stringify({...p,old:null}));p.log.push(['ai','上一次示例审查已经完成。'],...p.posts);p.posts=[]
 }
 cur.known={};cur.role='';cur.focus='';cur.note='';
 move({import:'我想审查合同。',consult:'先问个问题。'}[s],s,cur.stage==='start')
}
function onward(t,next){
 let p=cur;const k=p.known||{};
 if(next==='role'&&(p.role||k.role)){p.role=p.role||k.role;next='focus'}
 if(next==='focus'&&k.focus){p.focus=k.focus;p.prefer=Math.max(0,data().focus.indexOf(k.focus));next='note'}
 if(next==='note'&&k.note){p.note=k.note;next='company'}
 if(next==='company'&&!p.company){p.status='na';next='busy'}
 move(t,next)
}
function talk(s){
 if(!deckMode)return liveAgent.talk(cur,s);
 let p=cur,t=data();s=maskFor(p,s.trim());if(!s)return;p.input='';
 if(p.stage==='report'){
  let i=t.issues.findIndex(([n,ti],j)=>s.includes('第'+cn[n]+'条')||s.includes(t.focus[j])||s.includes(ti));
  if(i>=0)p.issue=i;
  let [n,topic,,,detail,fix,how]=reviewIssues(p)[p.issue],response;
  if(/委婉|客气|柔和|温和|换个/.test(s))response='我想再跟您确认一下'+topic+'这部分。'+how+' 这样双方到时候都有个明确的依据，您看方便吗？';
  else if(/清单|一起复制/.test(s)){p.tab=2;response='已把这几项放在协商清单里，你可以勾选想一起复制的内容。'}
  else if(/企业|公司|经营异常/.test(s)){p.tab=1;response=p.status==='ok'?'本次企业核查为虚构示例，实际记录需要另行查询。':'这次没有可用的企业核查结果，无法判断企业风险。'}
  else if(/法条|法律依据|违法/.test(s))response='这是合同措辞方面的协商建议。此原型没有实际核验法律依据，不据此判断条款是否合法。';
  else if(/协商|怎么说|怎么谈/.test(s))response=how;
  else if(/版本|新稿/.test(s))response=p.version>1?'修改稿更新了第八条，建议再核对其他两处约定。':'可点“复核修改稿”，重新确认这一版的脱敏内容。';
  else response='结合第'+cn[n]+'条的示例，'+(p.version>1&&p.issue===0?'这版已经补充了对应约定。':detail)+'\n建议参考这个写法：'+fix;
  p.posts.push(['user',s],['ai',response]);p.when='刚刚';isPhonePaper=false;renderChat();return
 }
 if(['start','consult'].includes(p.stage)){
  if(/审查|帮我看|看合同|核对合同|坑|检查合同|查合同|审核|看看合同|合同风险|收到.{0,8}合同|合同.{0,8}风险/.test(s)){
   const role=partyFromText(t,s),focus=t.focus.find(r=>s.includes(r)),note=s.includes(t.promise)?t.promise:'';p.known={role,focus,note};p.initText=s;
   return move(s,'import')
  }
  if(p.stage==='start'&&/咨询|提问/.test(s))return move(s,'consult');
  if(p.stage==='start'&&/^(好[的啊]?|可以|开始[吧]?|是[的啊]?|行|审合同)[。！!]*$/.test(s))return move(s,'import');
  let ans=t.explain,match=t.focus.findIndex(x=>s.includes(x));if(match>0)ans=t.issues[match][4]+' 你可以这样提议：'+t.issues[match][5];
  if(/(?:起草|拟定?|写)(?:一份|个|一份新的)?.{0,8}(?:合同|协议)/.test(s))ans='我可以帮你审查已有的合同。发来合同后，我会带你逐条看风险。';
  p.log.push(['user',s],['ai',ans]);p.stage='consult';renderChat();return
 }
 if(p.stage==='import'){if(/照片|拍照/.test(s))return startFile('照片');if(/扫描/.test(s))return startFile('扫描件');if(/word|docx/i.test(s))return startFile('Word');if(/文字|粘贴/.test(s))return startFile('文字');if(/示例|样例|pdf/i.test(s))return startFile('PDF');return pickFile()}
 if((p.stage==='company'||p.stage==='match')&&/^(跳过(核查)?|不用(查)?|不(用)?查询|不查|不需要|不同意)[。！!]*$/.test(s))return handle('skipco');
 if(['ocr','mask','company','match'].includes(p.stage)){
  p.log.push(['user',s],['ai',({mask:'请核对上面的副本，点确认按钮后才会继续。',ocr:'请先校对文字，模糊的地方可以手动补录。',company:'你可以选择跳过。未经单独确认，不会启动企业查询。',match:'请选择正确的企业，或者直接跳过。'})[p.stage]]);renderChat();return
 }
 if(p.stage==='role'){
  const party=partyFromText(t,s);
  if(!party){p.input=s;return notify('请按合同上的身份选择甲方或乙方。')}
  p.role=party;
  p.known=p.known||{};p.known.focus=t.focus.find(r=>s.includes(r))||p.known.focus;if(s.includes(t.promise))p.known.note=t.promise;
  return onward(s,'focus')
 }
 if(p.stage==='focus'){if(s.includes(t.promise))p.known={...p.known,note:t.promise};p.focus=s;p.prefer=Math.max(0,t.focus.findIndex(r=>s.includes(r)));return onward(s,'note')}
 if(p.stage==='note'){p.note=s;return onward(s,'company')}
}
function authorization(retry=false){
 let p=cur;
 showModal('确认本次企业查询',`<p>查询时只向第三方提供以下企业全称，用于确认企业身份并核查风险，不发送合同。</p><div class="excerpt"><b>${esc(p.chosen||p.company)}</b></div>${hint('原型仅演示授权流程，企业为虚构示例，不调用外部服务。')}${actionrow(btn(retry?'retryok':'allow','同意本次查询','pri'),btn('close','返回'))}`)
}
function copyText(s){
 if(!s)return;const backup=()=>showModal('选中文字复制',`<textarea class="field" rows="7" id="copytext" readonly>${esc(s)}</textarea>${actionrow(btn('close','完成','pri'))}`);
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(s).then(()=>notify('已复制')).catch(backup);else backup()
}
function tasks(){
 showModal('项目内切换任务',`<p class="muted">继续沿用这个项目的对话。当前未完成的审查将重新开始，新材料需要再次确认。</p><div class="branch">${branch('review','seal','审查合同','导入另一份示例合同')+branch('consult','talk','签前咨询','先问一个问题')}</div>`)
}
function details(){
 const p=cur;showModal('本次审查条件',`<div class="stack"><div>审查立场　<b>${esc(p.role)}</b></div><div>优先关注　${esc(p.focus||'全面检查')}</div><div>合同外约定　${esc(p.note||'未补充')}</div>${hint('“不记得”和“跳过”仅表示信息未知。报告里的提议需要双方确认。')}</div>`)
}
async function handle(key){
 const [k,val]=key.split(':'),n=Number(val),p=cur;
 if(deckMode){
   if(['confirmexit','exit'].includes(k))return previewExit();
   if(['settings','probe','wipeKeys'].includes(k))return notify('请先回到「我的项目」再配置接口。');
   if(k==='examples'){modal.close();return renderHome()}
 }
 if(k==='settings'){
   const resume=$('#company')?'company':modal.open&&p?.question&&/确认(咨询|追问)内容/.test($('#modalTitle')?.textContent)?'question':''
   settings()
   if(webDemo)return
   $('#settings').dataset.resume=resume
   return
 }
 if(k==='probe')return saveSettings(val);
 if(k==='wipeKeys')return wipe();
 if(k==='confirmexit'){
   if(projects.some(projectBusy))return notify('请等正在处理的项目完成后再退出。');
   await wipe();
 }
 if(k==='remove'&&projectBusy(projects.find(x=>x.id===n)))return notify('请等待该项目处理完成。');
 if(!deckMode){
   if(k==='openDraft'||k==='openReview')return selectTask(projects.find(x=>x.id===n),k==='openDraft'?'draft':'review')
   if(p){
     if(k==='tasks')return taskMenu(p)
     if(k==='reference'){
       if(!p.doc||projectBusy(p))return
       if(modal.open)modal.close()
       const d=taskOf(session(p).review,'draft')
       const ref=[p.doc.raw,...(p.report?.issues||[]).map(it=>'核对项：'+it.title+'\n建议：'+it.revision)].join('\n\n')
       if(!d.ref?.includes(ref))d.ref=[d.ref,ref].filter(Boolean).join('\n\n')
       selectTask(p,'draft')
       return drafts.form(d)
     }
     if(k==='toReview')return transferDraft(p)
     if(['draft','review','consult'].includes(k))return selectTask(p,k)
     if(isDraft(p)&&drafts.commands.has(k))return drafts.act(p,k,n)
     if(p.task==='consult'&&k==='attach')return selectTask(p,'review')
     if(k==='send'&&['start','consult'].includes(p.stage)){
       const input=p.input.trim()
       if(input.length<=2000&&!input.includes('\n')&&/^(?:请|帮我|给我|请帮我|我想|我需要|我要|想要|想)?(?:生成|起草|拟定|写|拟).{0,16}(合同|协议)/.test(input)){
         if(session(p).draft?.stage==='report')return taskMenu(p)
         return selectTask(p,'draft',input)
       }
       if(p.task==='consult'&&(/审查|帮我看|检查合同|审核|合同风险|审合同|上传合同|^示例合同|^甲方[（(：:]|\n.*第.{1,5}条/.test(input)||input.length>1200)){
         return selectTask(p,'review',session(p).review.stage==='start'&&(input.length>1200||/^甲方[（(：:]|\n/.test(input))?input:'')
       }
     }
   }
 }
 if(!deckMode&&p&&liveAgent.actions.has(k))return liveAgent.act(p,k,val);
 if(k==='saveMask'){
  let v=$('#edited').value.trim();if(!v){$('#edited').focus();return}p.masked=v
 }
 if(k==='acceptText'){
  let v=$('#paste').value.trim();if(!v){$('#paste').focus();return}modal.close();return startFile('文字',1,v)
 }
 if(modal.open)modal.close();
 switch(k){
 case 'close':return;
 case 'guide':return tour();
 case 'demo':return demo(val);
 case 'privacy':if(webDemo&&!deckMode)return settings();return showModal('原件和副本有什么区别？',`<div class="stack"><div><h3>你的电脑</h3>合同生成和 Word 导出在本机完成。原件、照片及代称对应关系只留在本机。</div><div><h3>确认后给 AI</h3>只用你核对过的副本和补充信息审查。核对引用时，只向第三方提供必要的法规检索词。</div><div><h3>企业核查需单独同意</h3>只向第三方提供当次同意核查的企业全称，不发送合同。</div>${hint('自动遮盖可能遗漏。提交前请逐字核对，导览和预览使用虚构示例。')}</div>`);
 case 'menu':return showModal('更多操作',`<div class="stack">${btn('home','我的项目','','grid')}${btn('archives','已归档','','archive')}${btn('privacy','隐私说明','','lock')}${p?btn('material','项目资料','','folder'):''}${deckMode?'':btn('settings',settingsLabel,'','list')}${p?.stage==='report'?btn('details',isDraft(p)?'生成条件':'审查条件','','list'):''}${btn('exit',deckMode?'退出导览':'退出并清除','','out')}</div>`);
 case 'enter':return renderHome();
 case 'home':case 'archives':archived=k==='archives';filter='';return renderHome();
 case 'examples':if(!projects.length)resetDemo();else{for(let i=0;i<3;i++)if(!projects.some(x=>x.id===i+1))projects.push(seed(i+1,['滨江租房','工作室装修','二手相机交易'][i],i,['start','mask','report'][i]))}archived=false;filter='';return renderHome();
 case 'sample':{let source=projects.find(x=>x.id===n);return jumpIn(seed(0,source.name,source.type,'report'),true)}
 case 'select':if((selection===n||matchMedia('(max-width:760px)').matches)&&!archived)return jumpIn(currentTask(projects.find(x=>x.id===n)));selection=n;return refreshRows();
 case 'open':return jumpIn(currentTask(projects.find(x=>x.id===n)));
 case 'create':return dialogCreate();
 case 'manage':return manage(n);
 case 'rename':return dialogCreate(projects.find(x=>x.id===n));
 case 'delete':return showModal('删除这个项目？',`<p>项目中的对话、草稿、文档和报告会一起移除。</p>${actionrow(btn('close','取消'),btn('remove:'+n,'确认删除','red'))}`);
 case 'remove':projects=projects.filter(x=>x.id!==n);return renderHome();
 case 'archive':case 'restore':projects.find(x=>x.id===n).archived=k==='archive';renderHome();notify(k==='restore'?'已恢复到我的项目':'已归档');return;
 case 'exit':return exitPrompt();
 case 'confirmexit':clearTimeout(job);deckMode=false;archived=false;projects=[];selection=0;filter='';scratch=null;modal.innerHTML='';welcome(true);return;
 case 'review':return chooseTask('import');
 case 'consult':return chooseTask('consult');
 case 'tasks':return tasks();
 case 'material':return showModal('项目资料',`<h3>${esc(p.name)}</h3><p class="muted">${data().name}　/　${stepTitle[p.stage]}</p>${p.file?fileLine(p):'<p>还没有添加合同。</p>'}${p.verified?btn('verified','查看本次脱敏副本','full','seal'):''}${p.stage==='report'?btn('backReport','回到审查报告','full sp tint','doc')+btn('details','审查条件','full sp','list'):''}${p.old?btn('previous','上一版记录','full sp','clock'):''}${p.stage==='start'?btn('attach','添加示例材料','pri full','clip'):''}`);
 case 'attach':return pickFile();
 case 'badfile':return badFile();
 case 'file':return startFile(val);
 case 'send':return talk($('#msg').value);
 case 'say':return talk(optList(p)[n]);
 case 'page':p.pageIdx=n;return renderChat('keep');
 case 'prevPage':case 'nextPage':{
 const i=p.pageIdx,j=i+(k==='prevPage'?-1:1);if(j>=0&&j<p.pageOrder.length){[p.pageOrder[i],p.pageOrder[j]]=[p.pageOrder[j],p.pageOrder[i]];p.pageIdx=j}return renderChat('keep')}
 case 'retake':p.ocrDraft[1]=p.parts[1];p.pageIdx=1;p.badRead=false;renderChat();notify('已用清晰的示例页替换');return;
 case 'retype':if(!$('#ocr').value.trim())return notify('请先补录第 2 页的文字');p.ocrDraft[1]=$('#ocr').value.trim();p.badRead=false;return renderChat();
 case 'read':if(p.ocrDraft.some(x=>!x.trim()))return notify('还有页面未填写，请先补录。');p.raw=p.pageOrder.map(i=>p.ocrDraft[i]).join('\n\n');makeMask(p);return move('已校对文字和页序。','mask');
 case 'original':case 'verified':return showModal(k==='original'?'本机原文 · 虚构样例':'本次确认的副本',`<div class="excerpt">${marked(k==='original'?p.raw:p.verified)}</div>${actionrow(btn('close','返回对话','pri'))}`,true);
 case 'editmask':return showModal('检查脱敏副本',`<details><summary>展开本机原文对照</summary><div class="excerpt">${esc(p.raw)}</div></details><label class="label" for="edited">选中遗漏的文字，可以直接替换或删除。</label><textarea id="edited" class="field" rows="13">${esc(p.masked)}</textarea>${actionrow(btn('saveMask','保留修改，返回确认','pri'),btn('close','取消'))}`,true);
 case 'undoMask':p.masked=p.maskBase;return renderChat('keep');
 case 'saveMask':renderChat();notify('已修改副本，还未发送');return;
 case 'approve':if(p.stage!=='mask')return;return move('我已核对，使用这份副本。','masking');
 case 'abort':p.file='';p.raw=p.masked=p.verified='';p.parts=p.ocrDraft=[];p.company='';return move('取消发送，重新选择材料。','import');
 case 'permit':p.status='ok';return move('同意只查询企业 A。','busy');
 case 'ambiguous':return move('同意查询，模拟返回多个候选。','match');
 case 'candidate':p.chosen=candidates(p)[n];return authorization();
 case 'allow':p.status='ok';p.company=p.chosen||p.company;return move('确认仅查询我选中的企业。','busy');
 case 'skipco':p.status='skip';return move('跳过企业核查。','busy');
 case 'finish':return complete();
 case 'stop':clearTimeout(job);p.status=p.company?'pending':'na';return move('暂停本次审查。',p.company?'company':'note');

 case 'tab':p.tab=n;isPhonePaper=false;return renderChat('report');
 case 'risk':case 'frompaper':case 'locate':{
  if(k==='locate')p.mode='local';
  p.tab=0;p.issue=val===undefined?p.issue:n;isPhonePaper=k==='locate';renderChat('report');locate();
  const body=$('.risktext'),box=$('.conversation');
  if(body&&box.clientHeight){let room=box.getBoundingClientRect(),end=body.getBoundingClientRect().bottom-room.bottom+10,head=body.previousElementSibling.getBoundingClientRect().top-room.top-12;box.scrollTop+=Math.max(0,Math.min(end,head))}
  return
 }
 case 'switchDoc':p.mode=p.mode==='local'?'mask':'local';renderChat('keep');return locate(false);
 case 'larger':case 'smaller':p.zoom=Math.max(13,Math.min(23,p.zoom+(k==='larger'?1:-1)));$('.paper').style.setProperty('--sz',p.zoom+'px');return locate();
 case 'mobileDoc':isPhonePaper=true;renderChat('keep');return locate(false);
 case 'mobileChat':case 'backReport':isPhonePaper=false;return renderChat('report');
 case 'asksoft':return talk('这句话怎么说得更委婉？');
 case 'details':return details();
 case 'recheck':return authorization(true);
 case 'retryok':p.status='ok';p.tab=1;renderChat('report');notify('已更新模拟查询结果');return;
 case 'copyfix':return copyText(data().issues[n][5]);
 case 'copytalk':{const items=reviewIssues(p);return copyText(p.checked.map(i=>items[i][6]).join('\n'))}
 case 'law':return showModal('这条建议从哪里来？',`<h3>第${cn[data().issues[p.issue][0]]}条</h3><div class="qt">${esc(quote(p,p.issue)||'未能定位原文')}</div><b>你补充的约定</b><p>${esc(p.note||'未补充')}</p><b>核对引用 · ${p.noEvidence?'未找到法条原文':'核验示例'}</b><p>拟检索“${data().name}、${data().issues[p.issue][1]}”。${p.noEvidence?'本次模拟未找到可靠原文，依据待核实。':'此处将展示法规名称、条号、时效和原文来源。'}</p>${hint('改法和期限仅供协商。当前原型没有实际核验法条。','caution')}`);
 case 'source':return showModal('企业记录 · 虚构样例',`<p>核查对象　${esc(p.company)}</p><p>2025 年 4 月　列入经营异常名录<br>2025 年 6 月　已移出名录</p><p>模拟来源　经营异常名录</p>${hint('当前仅展示信息结构，没有进行实际查询。')}`);
 case 'newversion':return showModal('复核修改稿',`<p>演示对方改过第八条后，如何在同一段对话里核对新版。新版本需要重新确认副本和企业授权。</p>${actionrow(btn('newfile','选择示例修改稿','pri','doc'),btn('close','取消'))}`);
 case 'newfile':p.known={};return startFile('PDF',2);
 case 'previous':if(!p.old)return;return showModal('上一版记录',`<h3>${esc(p.old.file)}</h3><div class="excerpt sp">${esc(p.old.verified)}</div><h3 class="sp">上一次协商建议</h3>${reviewIssues(p.old).map(i=>'<p>'+i[6]+'</p>').join('')}`,true);
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-a]');if(b&&!b.disabled){handle(b.dataset.a).catch(err=>notify(err.message));return}
 if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}
});
document.addEventListener('submit',e=>{
 e.preventDefault();if(e.target.id==='settings')return saveSettings();
 if(e.target.id!=='newproject')return;
 const name=$('#nm').value.trim();if(!name){$('#nm').focus();return}
 if(e.target.dataset.preview==='1'){
   const sample=record(0,name,Number($('#type').value))
   modal.close();return jumpIn(sample,true)
 }
 const id=Number(e.target.dataset.id);
 if(id){projects.find(x=>x.id===id).name=name;filter='';modal.close();return renderHome()}
 let p=record(++serial,name,Number($('#type').value));projects.unshift(p);modal.close();filter='';archived=false;jumpIn(p)
});
document.addEventListener('input',e=>{
 const field=e.target;
 if(field.id==='find'){filter=field.value;refreshRows();return}
 if(field.id==='msg'){cur.input=field.value;$('#send').disabled=!field.value.trim();field.style.height='auto';field.style.height=Math.min(104,Math.max(48,field.scrollHeight))+'px'}
 if(field.id==='ocr')cur.ocrDraft[cur.pageOrder[cur.pageIdx]]=field.value;
});
document.addEventListener('change',e=>{
 if(e.target.id==='consent'){$(isDraft(cur)?'[data-a="build"]':'[data-a="submitReview"]').disabled=!e.target.checked;return}
 if(e.target.dataset.check===undefined)return;
 const i=Number(e.target.dataset.check);cur.checked=e.target.checked?[...cur.checked,i].sort():cur.checked.filter(el=>el!==i);renderChat('keep')
});
document.addEventListener('keydown',e=>{if(e.target.id==='msg'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();if(e.target.value.trim())$('#send').click()}});

function refreshTask(p,position){
 if(cur===p&&!deckMode)renderChat(position)
 else if(!cur&&screen==='home'&&!deckMode&&$('#rows'))refreshRows()
}
const drafts=drafting({data,cn,choices,partyFromText,move,renderChat,copyText,here:p=>cur===p&&!deckMode,refresh:refreshTask})
const liveAgent=agent({
  record, data, promptText, optList, stepTitle, partyFromText, move, renderChat,
  maskingCard, copyText, reviewSample:p=>samples[['lease','service','sale'][p.type]],
  here:p=>cur===p&&!deckMode,
  refresh:refreshTask
})
$('#files').onchange=e=>{
 const files=Array.from(e.target.files)
 e.target.value=''
 if(files.length&&cur&&!deckMode)uploadFor(cur,files)
}
for(const kind of ['dragover','drop'])document.addEventListener(kind,e=>{
 if(!e.dataTransfer.types.includes('Files'))return
 e.preventDefault()
 if(kind!=='drop'||modal.open)return
 if(!cur||deckMode)return notify('请先进入自己的项目再添加合同。')
 if(!cur.busy)uploadFor(cur,Array.from(e.dataTransfer.files))
})
modal.addEventListener('close',()=>{
 if(modal.open)return
 const form=$('#settings')
 modal.replaceChildren()
 if(form&&cur&&!deckMode){
   renderChat(cur.stage==='confirm'?'bottom':'keep')
   liveAgent.resume(cur,form.dataset.resume)
 }
})
// Keep the current conversation step visible after a phone rotation or split view.
let roomWidth=window.innerWidth
window.addEventListener('resize',()=>{
 const previous=roomWidth
 roomWidth=window.innerWidth
 if(!cur||previous===roomWidth||modal.open||cur.stage==='report')return
 const active=$('#active'),box=$('.conversation')
 if(!active||!box)return
 const gap=active.getBoundingClientRect().top-box.getBoundingClientRect().top
 if(gap<box.clientHeight+80&&gap+active.offsetHeight>box.clientHeight)box.scrollTop+=gap-14
})
const initial=location.hash.slice(1)
if(initial!=='welcome'&&initial!=='empty')resetDemo()
renderHome()
if(initial==='chat')jumpIn(projects[0])
else if(initial==='draft'||initial==='review')selectTask(projects[0],initial)
else if(routes.some(r=>r[0]===initial))demo(initial)
try{await check()}catch(e){notify(e.message)}
if(initial==='settings'&&!modal.open&&screen==='home')settings()
