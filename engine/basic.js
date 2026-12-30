// SignCheck v5 revised D rules. UTF-16 half-open spans throughout.
import { selectJ } from './guard.js';
const overlap=(x,y)=>x.start<y.end && y.start<x.end;
const norm=s=>s.replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/\u3000/g,' ');
const companyEnd='(?:有限责任公司|股份有限公司|集团有限公司|有限公司|分公司|公司|合伙企业|事务所|工作室|服务中心|商行|经营部|经销部|门市部|合作社|维修部|培训中心|器材店|数码店|家具店|摄影馆|照相馆|服务部|工程队|商店|商贸行|租赁行|中介所|装饰部|搬家队|维修店|俱乐部|车行|书店|家政中心|酒店|客栈|民宿|学校|商场|超市|厂)';
const roles='(?:甲方|乙方|丙方|丁方|出租方|承租方|出租人|承租人|转租人|房东|租客|业主|产权人|发包人|发包方|承包方|承包人|施工方|施工人|施工单位|承建方|管理方|受托方|委托方|委托人|受托人|服务商|服务方|提供方|服务机构|机构名称|企业名称|合同主体|签约主体|转让方|出让方|转让人|受让方|受让人|出售人|出卖人|买受人|卖家|买家|卖方|买方|出售方|购买方|购买人|收货人|收件人|寄件人|寄送人|付款人|收款主体|收款人|收款户名|收款方|开户名称|户名|开户名|账户名称|账户名|账号姓名|持卡人|收款单位|代收方|代收人|受益人|收款账户名|经办人|代理人|法定代表人|法定代表|负责人|负责人姓名|代表人|授权代表|项目经理|工长|监理|设计师|联系人|紧急联系人|联络人|对接人|验收人|验收员|签收人|担保人|保证人|师傅|摄影师|搬运工|学员|客户|当事人|姓名|签字|签名|落款)';
const glue=`[\\s:]{0,24}(?:系|为|是|叫|名为)?[\\s:]{0,24}[“"「【]*`;
const orgTrigger=roles+'|款项汇至|转账给|转入|转至|付给|付至|付入|交给|汇给|汇至|汇入|交由|委托|转交|签约方|进入|打入|划入|支付给|收款单位|指定|指定由|代收单位|转给|授权|通过|支付至|支付到|至|向|与|由|给|委派';
const generics=/^(?:本合同|各方|双方|一方|第三方|对方|本人|其他|本公司|本单位|双方约定|任一方|相关人员|原账户|收款账户|指定账户|[甲乙丙丁]方(?:本人|指定)?|银行账户|个人账户|单位账户|代收款|签名|姓名|身份证|签字|盖章|签章|付款|房屋|负责|租客|房东|业主|合同|员工|机构|公司|供应商|装修公司|物业公司|搬家公司|保险公司|快递公司|本商行|服务商|物业|平台|联系电话|经办人|联系人|代理人|法定代表人|项目经理|收款人|收款方|卖方|买方|出租人|承租人|卖家|买家|监管账户|指定|约定|中介|中介方|出租方|承租方|施工方|施工单位|承包方|服务方|工作室|受托人|委托人|消费者|施工队|负责方|验收人|维修人员|专业人员|工作人员|管理方|验收|验货|代收|押金|租金|货款|价款|尾款|违约金|定金|费用|余款|保修|施工|人民币|电话|手机|银行卡|收货人|售后服务|人民法院|仲裁委员会|[一二三四五六七八九十百千万零\d]+[元月天日年周])$/;
const geo=/^(?:北京|上海|天津|重庆|香港|澳门|[\u4e00-\u9fff]{2,5}(?:省|市|区|县|自治区|新区))$/;
const surname='赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏水窦章云苏潘葛奚范彭郎鲁韦昌马苗凤花方俞任袁柳酆鲍史唐费廉岑薛雷贺倪汤滕殷罗毕郝邬安常乐于时傅皮卞齐康伍余元卜顾孟平黄和穆萧尹姚邵湛汪祁毛禹狄米贝明臧计伏成戴谈宋茅庞熊纪舒屈项祝董梁杜阮蓝闵席季麻强贾路娄危江童颜郭梅盛林刁钟徐邱骆高夏蔡田樊胡凌霍虞万柯管卢莫房裘缪解应宗丁宣邓单杭洪包左石崔吉龚程嵇邢裴陆荣翁荀羊甄曲封芮靳段富巫焦侯边文翟尚温庄晏柴瞿阎连向易廖庾耿满匡国寇广聂曾沙关丰游权盖桓燕晁岳谷龙叶黎白武赖卓阮褚谭贲车任肖龚范池贾隋樊辛迟景查欧宁谌';
const roleRe=new RegExp('^'+roles+'$');
const isName=(v)=>/^[\u3400-\u9fff·]{2,5}$/.test(v)&&!generics.test(v)&&!roleRe.test(v)&&!(/^(?:应当|应先|应将|应按|应于|应在|应向|应于|未|不得|须|需|可以|必须|同意|有权|提供|承担|负责|按照|按时|支付|书面|确认|另行|自行|约定|指定|已|及时|完成|验收|签收|每月|每年|实际|如有|或者|以及|各自|逾期|其他|付款|现金|预付|违约|不得|无权|经双方|保证|无偿|检查|如需|收到|履行|提前|转账|当场|购买|协商|退还|签署|拒绝|到期|交付|将于|共同|本人|原件|盖章|委托|联系|赔偿|必须|代收|与|向|由|从|经|的|在)/.test(v));
function extract(t,medium,mini=[]){
 let s=norm(t),choices=[];
 function add(start,end,k,p,why){
  if(end<=start||start<0||end>s.length)return;
  choices.push({start,end,k,p,why});
 }
 function take(re,fn){
  for(const m of s.matchAll(re)){const [a,b]=m.indices[1];fn(m[1],a,b,m)}
 }
 // Structured identifiers have precedence. Original UTF-16 offsets are retained.
 take(/(?<![a-zA-Z0-9._+-])([a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+)/dg,(v,a,b)=>add(a,b,'邮',130,'邮箱'));
 take(/(?:统一社会信用代码|社会信用代码|信用代码|注册号|纳税人识别号|税号|组织机构代码|信用码)[\s:为是]*([A-Za-z0-9](?:[ \t-]?[A-Za-z0-9]){8,19})(?![A-Za-z0-9])/dg,(v,a,b)=>add(a,b,'码',135,'信用代码'));
 take(/(?:设备序列号|序列号|出厂编号|机身(?:编码|编号|号码|序号|号)|设备(?:编号|号)|产品编号|编号|串号|IMEI|S\/?N|车架号|识别码|机器码|唯一编码|编码)[\s:#为是]*([a-z0-9][a-z0-9._\/-]{2,36}[a-z0-9])/dgi,(v,a,b)=>{if(/\d/.test(v)&&!/(?:元|天|日|%)/.test(s[b]||''))add(a,b,'号',124,'编号')});
 take(/(?<![a-zA-Z0-9])((?:\+?86[\s-]?)?1[3-9](?:[\s-]?\d){9})(?![a-zA-Z0-9])/dg,(v,a,b)=>add(a,b,'机',113,'手机'));
 take(/(?<![0-9A-Za-z])(\d(?:[\s-]?\d){13,18}[\s-]?[\dxX])(?![a-zA-Z0-9])/dg,(v,a,b)=>{
   let x=v.replace(/[\s-]/g,''),left=s.slice(Math.max(0,a-18),a);
   if(/^(?:元|%|万|年|日|个工作日)/.test(s.slice(b)))return;
   let k=/(?:银行卡|账号|卡号|账户|开户|借记卡|收款|银行|汇入|付到)/.test(left)?'卡':/(?:身份证|证件|公民身份|证号)/.test(left)||/[xX]$/.test(x)||/^\d{6}(19|20)\d{2}(0[1-9]|1[0-2])([012]\d|3[01])\d{4}$/.test(x)?'证':'卡';
   add(a,b,k,118,'长号码');
 });
 take(/(?:证件号码?|身份证件?号码?|身份证|公民身份号码|银行卡号?|开户账号|收款账号|银行账号|账户号码?|卡号|账号)[\s:为是]*([0-9](?:[\s-]?[0-9xX*]){10,19})(?![a-zA-Z0-9])/dg,(v,a,b,m)=>add(a,b,/证/.test(m[0])?'证':'卡',122,'指定号码'));
 // Role + enterprise, or a company at the beginning of a sentence.
 const org=(v,a,b,rank)=>{
  if(generics.test(v)||/与|[，,。]|付尾款|应当|代表|委托人|签约人|付款给|[告付]知|验收|不得|第三条|交付|指定|[甲乙丙丁]方|代签|账户|收款方|开具|[0-9]日/.test(v)||/^([甲乙丙丁]方|应当|应向|须向|签约|租金|押金|货款|付款|装修款|支付|收款|定金|公司|本合同|尾款|款项|代收|该公司|允许|如|如果|本次|双方|本协议|未经|合同|应|须|负责|委托|同意|由)/.test(v)||/(?:须向|应向|汇入|付至|支付至|签约方|交由|转至|转给|代收人|汇至|个人账户|由|向|委托|支付给|指定|收款人|款项|甲方|乙方|第三方|支付|作为|服务由)/.test(v.slice(1)))return;
  add(a,b,'企',rank,'机构结构');
 };
 take(new RegExp('(?=(?:'+orgTrigger+')'+glue+'([\\u3400-\\u9fffA-Za-z0-9·]{2,26}?'+companyEnd+'))','dg'),(v,a,b)=>org(v,a,b,92));
 take(new RegExp('(?:^|[\\s。;，,、(:“”「])([\\u3400-\\u9fffA-Za-z0-9·]{2,26}?'+companyEnd+')','dg'),(v,a,b)=>org(v,a,b,83));
 take(/(?:以下(?:简)?称(?:为)?|下称|简称|又称|以下简称为)[\s:“"「【]*([\u3400-\u9fffA-Za-z0-9·]{2,14})(?=[”"」】),，。;\s]|$)/dg,(v,a,b)=>{if(!generics.test(v)&&!roleRe.test(v))add(a,b,'企',103,'简称声明')});
 const endName='(?=$|[\\s,(，。：:。;、)“”「」【】/]|与|和|及|应|须|需|可|要|将|为|负责|有权|同意|收取|交付|签收|向|于|在|支付|确认|提供|的|联系|电话|手机|身份证|证件|签字|签名|签订|代签|管理|代收|代付|指定|授权|委托|不得|承诺|提出|名下|个人|账户|帐号|账号|银行|收款|银行卡|卡号|验收|开具|转账|结清|收货|交接|接收|出具|送达|办理|收款|检查|承担|接受|按照|缴纳|购买|按约|作为|持有|先生|女士|进行|承租|出租|代表|代理|担任|已于|现场|安排|[0-9])';
 const addName=(v,a,b,p,why)=>{if(isName(v)&&(surname.includes(v[0])||v.length<=3&&p>=86||v.includes('·')))add(a,b,'人',p,why)};
 take(new RegExp(roles+'(?:\\s*\\([^()]{1,9}\\))?'+glue+'([\\u3400-\\u9fff·]{2,5}?)'+endName,'dg'),(v,a,b,m)=>{
   if(!surname.includes(v[0])&&!/[:为系]/.test(m[0])&&!/(?:先生|女士)/.test(s.slice(b,b+2)))return;
   addName(v,a,b,87,'角色');
 });
 take(/(?:汇入|转至|转给|汇至|付给|交给|交由|付至|转入|打入|划入|进入|收款人是|指定由|由|指定|委托|授权|向|给|经办人)[\s:]*([\u3400-\u9fff·]{2,5}?)(?=名下|的(?:账户|银行卡|账号|个人)|个人账户|账户|本人账户|代收|代为|代签|代办|管理|收取|提供|确认收款|收款|结清|负责|开具|支付|领取|签收|验收|代付|签字)/dg,(v,a,b)=>addName(v,a,b,89,'收付及委托'));
 take(new RegExp('(?:^|[。;，,\\n])\\s*(['+surname+'][\\u3400-\\u9fff]{1,3}?)(?=负责|应向|须向|收取|代收|代签|代为|签收|承诺|名下|收到|应当|应于|应在|向[\\u3400-\\u9fff]{2,4}支付)','dg'),(v,a,b)=>addName(v,a,b,71,'句首义务人'));
 take(/(?:地址|坐落于?|所在地|位于|住所地|住址|住处|送至|寄至|送达至|交货地|交付地|取货地|起点|终点|送货至|配送至|搬至|收货地|上门地点|面交地点|施工地点|拍摄地点|服务地点|房屋位置|交付地点)[\s:为是]*([\u3400-\u9fffA-Za-z0-9\-#]{4,45}?(?:号楼|单元|楼|层|室|栋|幢|号|座|区|院|门|巷|弄|街|路|店|大厦|小区|房|园|广场|[\d-]))(?=$|[，,。;(、)\s]|交付|施工|验收|使用|居住|的房屋|进行|办理|签收|收货|取货|交接|提供|搬至|送至)/dg,(v,a,b)=>{if(!geo.test(v)&&!/(?:至|应在|为准|期限|不含|仅限|不得|搬至|交付|送达|负责|应于|另行)/.test(v))add(a,b,'址',99,'地址字段')});
 take(/(?:^|[，,。;\s:])([\u3400-\u9fff]{2,8}(?:省|市|县|区)[\u3400-\u9fffA-Za-z0-9\-#]{2,35}?(?:室|栋|号|幢|单元|楼|座|层|号院))(?=$|[，,。;(\s]|仅|为|的|交付|收货|验收|办理|面交|施工|用于)/dg,(v,a,b)=>{if(!/位于|坐落|地址|送至|交到|房屋|租赁|搬至|由|从|交付|提供|需在|应在/.test(v))add(a,b,'址',81,'地址结构')});
 for(const e of medium){
  let {start:a,end:b,label}=e,v=s.slice(a,b),k=({PERSON:'人',PERSON_L2:'人',ORG:'企',ADDRESS:'址',PHONE:'机',EMAIL:'邮',FINANCIAL:'卡',ID_NUMBER:'号'})[label]||'其他';
  if(generics.test(v)||roleRe.test(v)||geo.test(v)||/^[\d,.]+(?:元|万|日|个月|天|年|%|小时)$/.test(v)||/应向|须向|支付给|向其|不得|不应|支付至|应当|同意|应于|交付给/.test(v))continue;
  if(k==='人'&&v.length<2)continue;
  if(k==='人'&&!isName(v)&&/^[\u3400-\u9fff]{2,5}$/.test(v))continue;
  add(a,b,k,75,'Medium');
 }
 for(const {start:a,end:b,label} of mini){
  const v=s.slice(a,b);
  if(generics.test(v)||roleRe.test(v)||geo.test(v))continue;
  if(label==='PER'&&isName(v)&&surname.includes(v[0])&&v.length<=4)add(a,b,'人',66,'Mini');
  if(label==='ORG'&&new RegExp('.{2,}'+companyEnd+'$').test(v))org(v,a,b,64);
  if(label==='LOC'&&/\d/.test(v)&&v.length>6&&/市|区|街|路|号|单元|室/.test(v))add(a,b,'址',65,'Mini');
 }
 return {choices};
}

function finalize(t,result,deep=false,primary=[],mini=[]){
  let s=norm(t),{items,choices}=result,issues=new Set(),aliases=new Map(),lookup=new Map();
  if(deep){
    let lastCompany=null;
    for(let u of items){
      let term=s.slice(u.start,u.end);
      if(u.why==='简称声明'){
         let last=lastCompany&&u.start-lastCompany.end<=14?lastCompany:null;
         if(last){
           let key=s.slice(last.start,last.end);
           if(aliases.has(term)&&aliases.get(term)!==key)issues.add('简称可能对应多个主体');
           else aliases.set(term,key);
         }else issues.add('简称缺少全称');
      }
      if(u.k==='企'&&u.why!=='简称声明')lastCompany=u;
      if(term.length>=2&&!roleRe.test(term)&&!generics.test(term)&&!geo.test(term)&&u.k!=='其他')lookup.set(term,u.k);
    }
    // A declared company alias takes precedence over weak model guesses.
    for (const u of items) {
      const key = s.slice(u.start, u.end);
      if (!aliases.has(key)) continue;
      lookup.set(key,'企');
      if (u.k === '人' && ['Medium','Mini'].includes(u.why)) u.k='企';
    }
    // Scan known entities once with a prefix tree. Preserve the higher-priority
    // tagged identifiers and prefer complete names to shorter fragments.
    const trie = new Map();
    for(const [term,k] of lookup){
      if(term.length > 128)continue;
      let node=trie;
      for(let i=0;i<term.length;i++){
        if(!node.has(term[i]))node.set(term[i],new Map());
        node=node.get(term[i]);
      }
      node.k=k;
    }
    const cover = new Array(s.length);
    const active = new Set(items);
    for(const x of items)cover.fill(x,x.start,x.end);
    const candidates=[];
    for(let start=0;start<s.length;start++){
      for(let i=start,node=trie;i<s.length && (node=node.get(s[i]));i++){
        if(node.k)candidates.push({start,end:i+1,k:node.k,p:61,why:'全文对应'});
      }
    }
    candidates.sort((a,b)=>b.end-b.start-(a.end-a.start));
    for(const el of candidates){
      const {start,end,k}=el;
      const overlaps = new Set(cover.slice(start,end).filter(Boolean));
      if(overlaps.size){
        if(!['人','企','址'].includes(k))continue;
        if([...overlaps].some(x=>x.start<start||x.end>end||x.p>=100||(x.start===start&&x.end===end)))continue;
        for(const x of overlaps)active.delete(x);
      }
      active.add(el);
      cover.fill(el,start,end);
    }
    items=[...active];
    items.sort((a,b)=>a.start-b.start);
    // J selects the final boundaries before local pseudonyms are assigned.
    const selected=selectJ(t,items,primary,mini);
    // Keep an explicit field label visible when the extra organisation rule
    // has covered both a heading and its value.
    items=selected.items.map(x=>{
      if(x.k!=='企')return x;
      const field=s.slice(x.start,x.end).match(/^(?:(?:账户名称|户名|收款单位|公司名称|公司全称|开户名)(?:为|是|系)|\((?:[甲乙丙丁]方|签字|盖章|签章|签名)\))(?=.{4,})/);
      return field?{...x,start:x.start+field[0].length}:x;
    });
    if(selected.changed||items.some((x,i)=>x!==selected.items[i])){
      issues.add('替换范围变化，待核对');
      aliases.clear();
      lastCompany=null;
      for(const x of items){
        if(x.k!=='企')continue;
        if(x.why!=='简称声明'){lastCompany=x;continue}
        if(!lastCompany||x.start-lastCompany.end>14){issues.add('简称缺少全称');continue}
        const term=s.slice(x.start,x.end),full=s.slice(lastCompany.start,lastCompany.end);
        if(aliases.has(term)&&aliases.get(term)!==full)issues.add('简称可能对应多个主体');
        else aliases.set(term,full);
      }
    }
  }
  const vault=new Map(),seen=new Map();
  let cursor=0,masked='',left='';
  for(let u of items){
    const {start,end,k}=u,v=s.slice(start,end);
    if(start<cursor||end<=start)throw Error('unexpected boundary');
    let name=k==='企' ? aliases.get(v)||v : v;
    if(['卡','机','证','码'].includes(k))name=name.replace(/[\s-]/g,'');
    let tag=k+'/'+name;
    if(!vault.has(tag))vault.set(tag,'【'+(k==='其他'?'其':k)+(vault.size+1)+'】');
    u.tag=vault.get(tag);
    masked+=t.slice(cursor,start)+u.tag;left+=s.slice(cursor,start)+' '.repeat(end-start);cursor=end;
    if(seen.has(v)&&seen.get(v)!==k)issues.add('同一字段类型分歧');
    seen.set(v,k);
    if(u.why!=='出生日期'&&/应当|应向|不得|支付给|同意|拒绝|代收|须向|应于|下称|甲方|乙方|转至|收到|交付|验收|元整|\d[年月日天%]|违约|签署/.test(v))issues.add('可能遮到条款');
    if(k==='其他'||k==='人'&&v.length>5||k==='址'&&v.length<5)issues.add('类型或长度异常');
    if(!deep)continue;
    if(k==='人'&&/^[\u3400-\u9fff]{1}$/.test(v))issues.add('姓名不完整');
    if(k==='企'&&/(?:有限公司|工作室|企业|供应商)$/.test(v)&&v.length<=5)issues.add('机构不完整');
  }
  left+=s.slice(cursor);masked+=t.slice(cursor);
  for(let x of choices){
    if(!['Medium','Mini','S','U','长号码','指定号码','手机','邮箱','机构结构','收付及委托','地址字段'].includes(x.why))continue;
    if(left.slice(x.start,x.end).trim()&&left.slice(x.start,x.end)!==s.slice(x.start,x.end))issues.add('候选边界分歧');
  }
  if(/(?:\d[\s-]*){11}|[a-z0-9_]{1,64}@[\w.-]+/i.test(left))issues.add('疑有号码残留');
  if(deep){
    const audit=masked;
    if(/有限(?:责任)?公司|工作室|商行|事务所|经营部|维修店|服务中心|家政部|搬家队|商贸行/.test(audit))issues.add('疑有机构残留');
    if(/[\u3400-\u9fff]{2,15}(路|街|巷|区|弄)\s*\d|[0-9]+号(?:楼|院)|[0-9]+(?:室|幢|单元)/.test(audit))issues.add('疑有地址残留');
    if(/(?:号码?|序列号|手机|电话|身份证|税号|编号|信用代码|账号|编号)[\s:为是]*[a-zA-Z0-9][\dA-Za-z -]{2,}/.test(audit))issues.add('字段仍有号码');
    if(new RegExp(roles+'(?:\\s*\\([^()]{1,10}\\))?\\s*[:为]\\s*[\\u3400-\\u9fff]{2,}').test(audit)||/(?:下称|简称)[\s:"“]*[\u3400-\u9fff]{2,}/.test(audit))issues.add('身份字段待复核');
    if(/(?:打入|付到|汇入|付至|转入|指定由|代收人)[\s:]*[\u3400-\u9fff]{2,}(?:代收|账户|名下|个人|账号)|(?:交给|联系人|经办人|委托|签名|收款人|代收人|收货人|联络人|负责人)[\s:]*[\u3400-\u9fff]{2,4}(?:[,。;(\s]|$)/.test(audit))issues.add('第三方身份待查');
    // All non-conflicting repeated values were filled by the trie above.
  }
  return {items,masked,issues:[...issues]};
}


const multipleSurname=/^(?:欧阳|司马|司徒|上官|诸葛|慕容|东方|西门|尉迟|公孙|夏侯|皇甫|令狐|南宫|宇文|闻人|长孙|仲孙|司空|端木|独孤|钟离|万俟|闾丘|鲜于|百里|呼延|拓跋|范姜|东郭|公羊|公冶|巫马)/;
const legalWords=/^(?:项目|查验|工程|职业|设备|人员|物业|出厂|已|未|应当|应按|应在|应由|应于|应将|应向|应先|应原|应凭|应付|应当|应以|应对|应自|应把|应于|应予|应退|应提|应配|应负|应于|应保|应承|应无|应书|应出|应另|应完|应确|应依|应允|应当|应及|应遵|需|须|不|可|应履|可以|同意|授权|通知|迟延|完成|每|如|需要|收取|家长|签约|签字|签名|买卖|承担|履约|参加|负责|逾期|负责|迟延|按照|按月|按约|当日|时生效|之日|后生效|原路|效力|返还|拒收|第三方|款项|个人$|代为|他人|管家$|楼下|本合同|届时|验收|付款|签收|负担|现金|使用|退租|出示|交|本人|对方|出厂|供方|机构|客户|由|从|按|无须|维修|担保|违约|继续|约定|甲乙|该|双方|保险|负责|结清|承诺|到场|经办|直接|无法|签章|持有|收款|申请|原件|确认|书面|依法|另行|及时|移交|保证|不得|提供|交付|取得|发生|履行|承租|出租|协商|各方|签署|租金|付清|业主|正常|其他|面交|人工|搬运|有效期|经理$|收到|房屋|物业|共同|实际|工作|房东|检查|指定|核实|报名|签订|便于|租客|送货|剩余|补偿|现场|转账|保证|个人账户|联系方式|单位|[一二三四五六七八九十0-9]+(?:日|天|元|个月|次|年|号|月))/;
const formalRoles='(?:归还人|维修人员|安装师傅|家政人员|管家|水电工|电工|教师|律师|教练|技术员|居间方|担保方|第三方|中介方|监理代表|核验人|经办|收货方|代签人|服务人员|师傅|经手人|配偶|使用人|代办人|开户人|申请人|收件方|联系人员|监护人|项目负责人|签约代表|设计人|寄件方|接收人|送货人|户主|签署人|承办人|签约人|代表|代理|收款账户户名|委托代理人|'+roles+')';
const extraSurnames=surname+'甘马邝齐郁章逯钱司欧樊覃刁毕许费谈章易翟巢符闫隋亓庞喻滕牟房项廖裴葛施傅蓝梅顾闻郁伍连古凌卞温封路詹葛闵武成龙尉松易迟冷苑曲覃乔向邵侯尹庄牛高邹庾桂符穆耿雷严楼管梅边柳闻洪祖蒲慎';
const surnameOK=v=>extraSurnames.includes(v[0])||multipleSurname.test(v);
function analyze5(t,main,aux,origin='D'){
 let s=norm(t);
 const filtered=main.filter(x=>!['amount','ratio','date'].includes(x.label)).map(x=>{
  let label=({person:'PERSON',organization:'ORG',identifier:'ID_NUMBER',contact:s.slice(x.start,x.end).includes('@')?'EMAIL':'PHONE',address:'ADDRESS',account:'FINANCIAL',secret:'ID_NUMBER'})[x.label]||x.label;return {...x,label}
 });
 let {choices}=extract(t,filtered,aux);

 function legalName(v){
   if(!v||generics.test(v)||roleRe.test(v)||legalWords.test(v)||/(?:违约|金额|条款|当事人|签署|负责|规定|人代|生效|到期|联系人|签字|迟延|付款|收款|验收|应当|出具|先生|女士|公司|商行|编号|出厂|不得|无偿|当日|进入|购买|本次|自行|经办人|交付|委托|期限|合同|约定|开具|原路|服务|现金|退还|账号|电话)/.test(v))return false;
   if(/^[\u3400-\u9fff]+$/.test(v)&&v.length>(multipleSurname.test(v)?4:3))return false;
   return v.length>=2;
 }
 const add=(a,b,k,p,why)=>{if(a>=0&&a<b&&b<=s.length)choices.push({start:a,end:b,k,p,why})};
 const post='(?=$|[;:，,。、/()\\n\\s“”]|将|与|及|向|后|需|是|联系电话|身份证|证件|手机|电话|如|应|须|可|负责|签署|签字|于|的|约定|进行|出具|进入|履行|出示|经|声明|持|已经|拒绝|承诺|要求|未|领取|验收|办理|名下|收取|居住|代为|签收|凭|同意|代理|管理|交付|负责|购买|承担|不得|可以|提供|代收|个人账户|开户|开具|结清|代签|试用|签约|因|确认|付款|支付|先生|女士|[0-9])';
 for(let m of s.matchAll(new RegExp('(?=(?:'+formalRoles+'|须向|应向|交由|交给|委托|转至|汇入|退至|支付至|付给|授权|转给|打入|指定|联系|通知|交还|送达|仅供|由|交予)'+glue+'([\\u3400-\\u9fff]{2,4}?)'+post+')','dg'))){
    let [a,b]=m.indices[1],v=m[1];
    if(surnameOK(v)&&legalName(v)&&!(v.length===2&&multipleSurname.test(v)))add(a,b,'人',92,'人名与动词');
 }
 for(let m of s.matchAll(new RegExp(multipleSurname.source.slice(1)+'[\\u3400-\\u9fff]{1,2}?'+post,'g'))){
   if(legalName(m[0]))add(m.index,m.index+m[0].length,'人',96,'复姓');
 }
 for(let m of s.matchAll(new RegExp('(?:交给|寄给|发给|委托|收件人|经办人|发往|由|给|抄送|交予|设计师|通知|送达|见证人|联系人|代理人|交还|核验人|签约人|签名|人名|姓名)[: ]*([\\u3400-\\u9fff]{2,4}?)[和及、与]([\\u3400-\\u9fff]{2,4}?)'+post,'dg'))){
   if(m.slice(1).every(v=>surnameOK(v)&&legalName(v)))for(let n of [1,2])add(...m.indices[n],'人',97,'并列姓名')
 }
 for(let m of s.matchAll(/(?:[向由与至]|第三方|居间方|中介方|单位|公司名称|提供方|代表|甲方|乙方|卖方|买方|出售方|施工方|受托方|委托方|收款方|服务商|服务方|受托人|签约方|承办方|经销商|转让方|租赁方|承包方|户名|开票方|收款单位|收款人|机构|代理方|承运方|供货方)[\s:为是“]*([\u3400-\u9fffA-Za-z0-9]{2,22}?(?:有限责任公司|股份有限公司|有限公司|工作室|商行|经营部|服务中心|维修部|维修店|培训中心|商店|俱乐部|事务所|回收站|餐饮店|门市部|二手店|门店|经营店|商贸行|数码店|车行|摄影馆|影楼|经营中心|运输队|服务部|店铺|修理厂|加工厂|工厂|装饰部|装修队|摄影店|商贸中心))/dg)){
  if(!/(?:委托|代收|收到|由|经办|授权|支付|转账|[甲乙]方|验收|应当|[应须]向|指定|联系|转至|服务方|款项|付至|给|签约)/.test(m[1]))add(...m.indices[1],'企',95,'企业边界');
 }
 for(let m of s.matchAll(/(?:地址|住址|位置|地点|住处|位于|送达|寄至|寄往|发往|搬到|搬至|搬出地|搬入地|坐落|到达|交至|送到|送至|[从在向至将由到于:])[\s:为是于]*([\u3400-\u9fff]{2,9}?(?:省|市|自治区|县|区)[\u3400-\u9fffA-Za-z0-9\-#]{3,42}?(?:室|号|楼|层|栋|座|厅|铺|房|门|馆|店|街|苑|院|单元|幢|小区|公寓|号院|园|大厦|[\d-]+))(?=$|[，,。;:\s、()]|出租|出发|至|后|搬至|搬到|交付|收货|面交|进行|交割|交接|验收|提供|的房屋|内进行|上门|签收|安装|用于|作为|办公)/dgm)){
   let [a,b]=m.indices[1],v=m[1];
   if(!/\d/.test(v)||/(?:发往|公司|付款|收款|转至|委托|交付|位于|义务|合同|应当|须在|当日|业主|房屋|买方|租赁|维修|将|从|住址|送至|出租|搬至|地点|时间|起点|交接|[甲乙]方)/.test(v))continue;
   add(a,b,'址',104,'地址终点');
 }
 addGeneral(s,add);
 let valid=[];
 for(let u of choices){
   let {start:a,end:b,k,p,why}=u;
   if(why==='Medium'&&origin!=='D')why=origin;
   let v=s.slice(a,b),left=s.slice(Math.max(0,a-7),a),right=s.slice(b,b+9);
   if(why!=='出生日期'&&/^(?:\d{4}[-./年]\d{1,2}[-./月]\d{1,2}日?|[0-9]+(?:天|年|元|个月|日|小时|%))$/.test(v))continue;
   if(/^(?:家庭|查询|方式|方法|地址|人员|事项|条款|对象|资料|日期|工作日|单价|金额|姓名|地址|个人资料|开户行|开户银行|收件人|手机号码|手机|签名|签署日期|联系人|联系方式|收货地址|支付方式|身份证号|证件号码|电子邮箱|联系电话|公民身份号码|银行账号|法定代表人|银行账户|银行卡号|应当|人民币|公司名称|合同编号|企业名称|中华人民共和国|民法典)$/.test(v))continue;
   if(/^(?:(?:人民币|RMB|CNY|[¥￥$])\s*)?\d[\d,]*(?:\.\d+)?\s*(?:万?元(?:整)?|万元|亿|%|天|日|年|个月|小时|个工作日)$/.test(v))continue;
   if(/^[\d,.]+$/.test(v)&&/^\s*(?:元|万元|亿元|%|年|个工作日)/.test(right)&&p<120)continue;
   if(k==='人'&&why!=='姓名字段'){
     if(/^(?:若|如|由|向|与|及|或|给|和|请|因|经)/.test(v)&&v.length>=3&&surnameOK(v.slice(1))){a++;v=v.slice(1)}
     if(/达$/.test(v[0])&&/送|到|转/.test(left.slice(-1))&&v.length>=3){a++;v=v.slice(1)}
     if(/^(?:管家|财务|师傅|经理|联系人|经办人|电工|家长|维修工)/.test(v)){let w=v.replace(/^(?:管家|财务|师傅|经理|联系人|经办人|电工|家长|维修工)/,'');a+=v.length-w.length;v=w}
     if(/^(?:家长|个人|公户|单位|当事人|委托方|卖家|买家|被告|退款人|签名|签章|原价|时生效|监护人|承包商|公司|本方|现场|收款|原路)$/.test(v))continue;
     const q=v.replace(/(?:签署|签字|签约|进入|如需|持有|应于|迟延|送达|代理|登记|提供|确认)$/,'');
     if(q.length>=2&&q.length<v.length){b=a+q.length;v=q}
     if(v.length>=3&&((/进$/.test(v)&&right.startsWith('入'))||(/如$/.test(v)&&/^(?:有|需|未|若|要|遇)/.test(right))||(/持$/.test(v)&&/^(?:证|身份证|有)/.test(right))||(/[将应须向]$/.test(v)&&/^(?:按|在|向|负责|于|收|支付|将|收到|为)/.test(right)))){b--;v=v.slice(0,-1)}
     if(!legalName(v)||/^(?:应|将|若|如|有|甲|乙|持|且|时|交|在|业主)/.test(v)&&!multipleSurname.test(v)&&!/^应[\u3400-\u9fff]{1,2}$/.test(v))continue;
     if(why==='Mini'&&/^(?:齐|全)/.test(v)&&left.endsWith('带')&&right.startsWith('购'))continue;
     if(why==='Mini'&&!surnameOK(v))continue;
   }
   // Company names can contain a location in brackets but never absorb
   // a signing-role label and the preceding party name from another field.
   if(k==='企'&&why!=='简称声明'){
     if(why==='公司字段' && /\((?:[甲乙丙丁]方|签字|盖章|签章|签名)\)/.test(v))continue;
     const marker=v.match(/^\((?:[甲乙丙丁]方|签字|盖章|签章|签名)\)/);
     if(marker&&v.length-marker[0].length>=4){a+=marker[0].length;v=v.slice(marker[0].length)}
   }
   if(k==='企'&&why!=='简称声明'&&why!=='公司字段'){
     let w=v.replace(/^(?:居间方|第三方|中介方|受托方|施工方|出租方|承租方|买方|卖方|收款方|服务方|供货商|乙方|甲方|委托人|开户单位|承运方|代理方|销售方|承包商|承包方|签约方|收款单位|货物由|受托人|收款人|付款单位|乙方为|户名|由|向|给|至|和|与|及|请|由|代收方|供货方|为)+/,'');
     if(w!==v){a+=v.length-w.length;v=w}
     if(v.length<2||/出厂$|^本厂$|^(?:保险|快递|燃气|电力|物业|装修|搬家|家政|自来水|本|母|该|分|代理|物流|网络|供水|供电|安装)公司$|^(?:收款|签字|应|须|本次|请|若|如|未|并|由|待|按|立即|另|当|联系|受|受托|已|送至|同意)/.test(v)||/(?:不得|合同|立即|通知|支付|汇入|需向|验收|签署|交付|联系|义务|逾期|账户|个人|收款方|原路)/.test(v)||roleRe.test(v)||generics.test(v))continue;
   }
   if(k==='址'){
     let w=v.replace(/^(?:[甲乙丙]方将|甲方|乙方|交付地点|出租人将|搬家路线由|出租方将|送达至|搬至|送达|至|送至|房屋坐落于|位于|从|将|在|由|到达|到)/,'');
     if(w.startsWith('达')&&/[送到]$/.test(left))w=w.slice(1);
     a+=v.length-w.length;v=w;
     let split=v.match(/^(.+\d.*?(?:室|号|单元|楼|院|层|栋|座|号院))(至|到|搬至|搬到|与|和)(.+\d.*)$/);
     if(split){let n=a+split[1].length;valid.push({start:a,end:n,k,p:106,why:'并列地址'},{start:n+split[2].length,end:b,k,p:106,why:'并列地址'});continue}
     if(v.length<4||geo.test(v)||/^(?:客户|上门|售后|现场|房屋|本地|全国|中国|项目|施工|维修|送货|原件|送达|约定)$/.test(v))continue;
   }
   if(/^[\d.,]+$/.test(v)&&v.length<=8&&!/(?:号|电话|机身|编号|码|账号|账户|卡|IMEI|SN)\s{0,16}[:为是]?\s{0,16}$/i.test(left)&&k!=='号')continue;
   if(k==='其他'&&/^\d{1,8}$/.test(v))continue;
   if(b>a)valid.push({start:a,end:b,k,p,why});
 }
 const items=[],occupied=new Uint8Array(s.length);
 for(let x of valid.sort((a,b)=>b.p-a.p||(b.end-b.start)-(a.end-a.start))){
   if(occupied.subarray(x.start,x.end).includes(1))continue;
   occupied.fill(1,x.start,x.end);items.push(x);
 }
 const res=finalize(t,{items:items.sort((a,b)=>a.start-b.start),choices:valid},true,filtered,aux);
 const issues=new Set(res.issues);
 for(let x of res.items){
   let v=s.slice(x.start,x.end);
   if(x.k==='人'&&(/迟延|生效|签署|原路|送达|持证|约定|签字|不得|义务|履约|之日/.test(v)||!surnameOK(v)&&!/[A-Za-z·]/.test(v)))issues.add('人名证据不足');
   if(x.k==='址'&&/[至到]/.test(v))issues.add('地址边界不确定');
 }
 if(/(?:合同|乙方|甲方|代理人|经办人|户名|收件人|负责人|服务方|收款人|见证人)[:：]\s*[\u3400-\u9fff]{2,4}(?=[，。;；\s]|$)/.test(res.masked))issues.add('角色字段待核对');
 return {...res,issues:[...issues]};
}

function addGeneral(s, add) {
  const field = (re, k, p, label) => {
    for (const m of s.matchAll(re)) add(...m.indices[1], k, p, label);
  };
  field(/(?:姓名|真实姓名|名字|签名|法定代表人|联系人|监护人|经办人|本人|我叫|代办人|负责老师|收货人|收件人|寄件人|户名|开户人|患者|员工|员工姓名|学生|家长|同学|法定代理人|紧急联系人|被告|原告|被申请人|申请人|被保险人|受益人|法人|负责人|委托人|开户名|签约人|签字)\s*[:为是]\s*([\u3400-\u9fff]{1,8}(?:·[\u3400-\u9fff]{1,8}){1,3}|[A-Za-z][A-Za-z'-]{1,30}(?: [A-Za-z][A-Za-z'-]{1,30}){1,3})(?=$|[\s,。、:;()])/dg, '人', 119, '姓名字段');
  for (const m of s.matchAll(/(?:(?:请)?(?:联系|通知|找|给|交给|致电|咨询|称呼)|我叫|我是|本人|由|与|向|或|及|和|致|请|^|[\s,。!?:;、()“”])([\u3400-\u9fff]{1,4}?)(?=先生|女士|小姐|老师|师傅|律师|经理|主任|医生|同学|教授|总监|总[\s,。:])/dg)) {
    if (surnameOK(m[1]) && !roleRe.test(m[1]) && !legalWords.test(m[1])) add(...m.indices[1], '人', 98, '姓名字段');
  }
  for (const m of s.matchAll(/(?:我叫|我是|本人|名字叫|姓名|签字人|原告|被告|学生姓名|患者姓名|户主|用户姓名|开户人|同事|受益人|销售顾问|户名|接收人|发件人|发货人|客户经理|负责老师|法定代理人|雇员|律师|代理律师|联系|请找|咨询|车主|驾驶员|患者|投保人|被保险人|员工|员工姓名|同学|学员|学生|家长|监护人|法定监护人)\s{0,16}[:为是]?\s{0,16}([\u3400-\u9fff]{2,4}?)(?=$|[\s,。;:()!?、]|电话|手机|的|身份证|住在|现住|住址|性别|负责|签字|出生|先生|女士|老师|提供|有权|同意|将于|收取|联系|与|及|于|[0-9])/dg)) {
    if (surnameOK(m[1]) && !legalWords.test(m[1])) add(...m.indices[1], '人', 99, '资料姓名');
  }
  field(/(?:身份证(?:件)?(?:号码?)?|证件(?:号码?)?|公民身份号码|护照(?:号码?)?|通行证(?:号码?)?|驾驶证(?:号码?)?|居住证(?:号码?)?)\s{0,16}[:为是]?\s{0,16}([A-Za-z0-9*](?:[ \t-]?[A-Za-z0-9*]){6,19})(?![a-zA-Z0-9])/dg, '证', 140, '证件字段');
  field(/(?:账号|帐号|账户|卡号|银行账户|存折号|收款卡|付款卡|银行卡|对公账户|开户账号|结算账户|汇入账户)(?:号码?)?\s*[:为是]?\s*([0-9](?:[ \t-]?[0-9*]){5,29})(?![0-9元万年%])/dg, '卡', 139, '银行字段');
  field(/(?:出生日期|出生年月日|出生年月|生日|生于|出生于)\s{0,16}[:为是]?\s{0,16}((?:19|20)\d{2}[-./年]\d{1,2}(?:[-./月]\d{1,2}日?|月)?)/dg, '其', 129, '出生日期');
  field(/(?:电话|固话|手机|联系方式|座机|传真|热线|联系电话|电话号码|联系电话号码|手机号)\s{0,16}[:为是]?\s{0,16}((?:\+?86[- ]?)?(?:\(0\d{2,3}\)[ -]?)?\d(?:[ -]?\d){6,11}(?:转\d{1,5})?)(?![0-9元万年%])/dg, '机', 138, '电话字段');
  field(/(?<![A-Za-z0-9])((?:\+?86[- ]?)?(?:\(0\d{2,3}\)|0\d{2,3})[- ]?\d{7,8}(?:转\d{1,5})?)(?![0-9元万年%])/dg, '机', 125, '固定电话');
  field(/(?<![A-Za-z0-9])(\d{11,26})(?![A-Za-z0-9]|\s*(?:元|万|亿|%|小时|年|天|日|个工作日))/dg, '号', 87, '长数字');
  field(/(?:微信号?|QQ号?|钉钉号?|社保号|学号|病历号|档案号|工号|员工编号|车牌号?|订单号|客户号|保单号|会员号|用户ID)\s{0,16}[:为是]?\s{0,16}([A-Za-z0-9][A-Za-z0-9_.-]{3,39})(?![A-Za-z0-9])/dgi, '号', 131, '标识字段');
  field(/(?<![0-9A-Za-z])([京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼使领][A-Z][A-Z0-9]{5,6})(?![A-Za-z0-9])/dgi, '号', 128, '车牌号');
  field(/(?<![A-Za-z0-9])(\d{6}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dxX])(?![0-9A-Za-z])/dg, '证', 123, '身份证结构');
  field(/(?<![A-Za-z0-9])([159Y][1239]\d{6}[A-HJ-NP-RTUW-Y0-9]{10})(?![A-Za-z0-9])/dgi, '码', 120, '信用代码');
  field(/(?:开户行|开户银行|收款银行|开户网点|银行名称)\s{0,16}[:为是]?\s{0,16}([\u3400-\u9fffA-Za-z]{2,18}?银行(?:[\u3400-\u9fffA-Za-z0-9]{2,24}?(?:支行|分行|营业部|分理处))?)(?=$|[\s,。;:()、]|账号|账户|卡号)/dg, '企', 116, '公司字段');
  field(/(?:^|[\s,。;:“”(]|任职于|就职于|就职|任职|来自|单位名称|工作单位|供职于|服务商|企业|公司名称|甲方|乙方|雇主|公司|单位|组织|机构|所在单位|就读于|就诊于)\s{0,16}[:为是]?\s{0,16}([\u3400-\u9fffA-Za-z0-9·]{2,20}(?:\([\u3400-\u9fffA-Za-z0-9]{2,12}\))[\u3400-\u9fffA-Za-z0-9]{0,14}?(?:有限责任公司|股份有限公司|有限公司|分公司|合伙企业|事务所|工作室|商行)(?:\([\u3400-\u9fff]{2,8}\))?)/dg, '企', 119, '公司字段');
  field(/(?:地址|住址|住处|住所|住在|家住|现住|户籍地|居住地|家庭住址|详细地址|地址为|寄到|邮寄至|送到|居住于|通讯地址|户口所在地|坐落于|所在地|联系地址|位置|送达地址|送达地|目的地|工作地点|现居|收货地|位于)\s{0,16}[:为是]?\s{0,16}([\u3400-\u9fffA-Za-z0-9#-]{2,30}(?:街道|街|路|大道|巷|弄|村|里|小区|花园|大厦|公寓|新村|社区|镇|园区)(?:[\u3400-\u9fffA-Za-z0-9#-]{0,24}?(?:单元|楼|栋|层|室|幢|号院|号|座|村|弄|院|房|店|门|铺|区|\d))?)(?=$|[\s,。;:()、]|收件人|联系人|手机|电话|邮编|办理|的房屋|签收|居住|交付)/dg, '址', 109, '地址字段');
}

export function analyze(text, main = [], extra = []) {
  if (!text.trim()) return {spans: [], alerts: []};
  const {items, issues} = analyze5(text, main, extra);
  const spans = items.map(({start, end, k, tag}) => ({ start, end, tag, k: k === '其他' ? '其' : k }));
  return {spans, alerts: issues};
}

export function basic(text) {
  return analyze(text).spans;
}
