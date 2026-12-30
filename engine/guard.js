// Browser adaptation for SignCheck J, based on v0.7's combine.py + guard.py.
// Includes modified legal-anonymizer selection and selected contract-related
// entity and address rules. Apache-2.0, see LICENSE-legal-anonymizer.txt.
// https://github.com/rainbow1111-lalala/legal-anonymizer/tree/1fdc381b706558a47f39c6acb5026a5c3594d423
// Modified: implementation in JavaScript, UTF-16 offsets, collision-safe
// half-open ranges, no Python/LLM/document exporter, no external requests.

const role = '(?:供货商|供应商|供应方|销售方|收购人|承揽人|买受人|乙方|甲方|代理商|服务商|委托人|转让方|代理方|承租方|出租方|出租人|收货人|收款方|承包方|承包人|提供方|安装方|施工方|买方|卖方|厂家|第三方|维修点|维修方|材料商|经销商|交易方|采购方|客户|法定代表人|收件人|技术员|联系人|监理|负责人|担保人|签字人|委托方|交接人|验收人|经办人|户名|购买方|受让人|工长|合同双方|各方|商户|双方|业主|店员|门店|顾客|车主|物业|本人|对方|出租房|房东|代表|配送员|工作人员|发包方|承运人)';
const common = new RegExp('^(?:' + role + '|车辆|买家|卖家|维修|清洁|保洁|定金|押金|尾款|货物|设备|中介|费用|房屋|房间|货款|租金|金额|房租|付款|方式为?|支付|交款|付款方|收款|送达|联系|签字|盖章|签章|签名|签收|出具|无权|授权|不得|应当|履行|公司|服务|应(?:当|通知|付|交|向|退|于|由|负责|按|提供)|应在|责任|物品|电器)$');
const context = new RegExp('(?:' + role + '|交付给|支付给|授权|交由|委托|由|交给|与|或|和|、|及|联系|通知|打给|付给|转给|给|寄给|经|向|指定|户名|姓名|另为|签名|签字|开户名|负责人|签收人|代办人|管家|代领人|收款人|见证人|师傅|配偶|家属|签单人|设计师|经理)[（(“\\s:：]*(?:为|是|系)?[“\\s:：]*$');
const orgEnd = /(?:公司|工作室|商贸行|商行|中心|门市部|合作社|经营部|有限合伙|维修部|酒店|商店|事务所|修理厂|器材厂|专营店|服务部|家政部|经营店|集团|工程队|装饰部|家具厂|厂)$/;
const phrases = /^(?:负责|完成|代领|签收|代收|签字|签名|代为|代付|代办|代签|确认|出示|收取|出席|接收|清点|签署|登记|购买|出售|转让|收款|交付|付款|承诺|到场|收到|履行|共同|签约|领取|办理|开具|见证|对接|监理|[，。；,;、\s:：()（）]|$)/;
const plate = /(?:街|巷|路|弄|道|栋|室|幢|层|号|门|单元|座|院|楼|村|园|铺|公寓)/;

// Local subset of legal-anonymizer detectors/entity_detector.py.
const surnames = '赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏水窦章云苏潘葛奚范彭郎鲁韦昌马苗凤花方俞任袁柳酆鲍史唐费廉岑薛雷贺倪汤滕殷罗毕郝邬安常乐于时傅皮卞齐康伍余元卜顾孟平黄和穆萧尹姚邵湛汪祁毛禹狄米贝明臧计伏成戴宋茅庞熊纪舒屈项祝董梁杜阮蓝闵席季麻强贾路娄危江童颜郭梅盛林刁钟徐邱骆高夏蔡田樊胡凌霍虞饶万支柯昝管卢莫经房裘缪干解应宗丁宣邓贲郁单杭洪包诸左石崔吉钮龚程嵇邢滑裴陆荣翁荀羊甄家封芮储靳汲邴糜松井富乌焦巴弓牧隗山谷车侯宓蓬全郗班仰秋仲伊宫宁仇栾暴甘钭厉戎祖武符刘景詹束龙叶幸司韶郜黎蓟薄印宿白怀蒲邰从鄂索咸籍赖卓蔺屠蒙池乔阴胥能苍双闻莘党翟谭贡劳逄姬申扶堵冉宰郦雍璩桑桂濮牛寿通边扈燕冀';
const separators = '的了过把将被让给在向从对与和或及是为由于到至以但却而且也又还要会可等则诉请求按照根据依照鉴于经因故系不称简小见受得入需改收并指号书另暨人方';
const compound = /^(?:万俟|上官|东方|令狐|仲孙|公冶|公孙|公羊|南宫|司徒|司空|司马|夏侯|太叔|太史|宇文|宗政|尉迟|慕容|欧阳|澹台|濮阳|独孤|申屠|皇甫|端木|诸葛|赫连|钟离|长孙|闻人|鲜于)/;
const contextNames = /(?:委托诉讼代理人|执行事务合伙人|签字注册会计师|再审被申请人|被申请执行人|证券事务代表|人民陪审员|代理审判员|保荐代表人|再审申请人|委托代理人|实际控制人|普通合伙人|有限合伙人|法定代表人|注册会计师|犯罪嫌疑人|申请执行人|签字会计师|董事会秘书|诉讼代理人|财务负责人|非独立董事|项目协办人|主审法官|副总经理|总会计师|执行董事|承办法官|控股股东|法官助理|独立董事|翻译人员|被上诉人|被保险人|被执行人|被申请人|财务总监|上诉人|书记员|买受人|付款人|代理人|保证人|借款人|出卖人|出租人|副总裁|受托人|受益人|合伙人|委托人|嫌疑人|审判员|审判长|总经理|执行人|承租人|投保人|担保人|收款人|申请人|第三人|经办人|经营者|联系人|董事长|被告人|负责人|贷款人|辩护人|鉴定人|陪审员|丁方|丙方|乙方|原告|甲方|监事|经理|董事|被告|证人)/;
const orgVerbs = /(?:第一百七十七条|专项意见书|人民检察院|全资子公司|审计意见书|控股子公司|核查意见书|案涉工程由|法定代表人|法律意见书|经审理查明|专项意见|主体资格|人民法院|企业类型|召开情况|吸收合并|审计意见|审议情况|整体注入|本所认为|本院认为|核查意见|法律意见|直接持有|第十一条|第十三条|第十二条|第十五条|第十四条|表决情况|被上诉人|被申请人|间接持有|上诉人|付款方|代理人|供货方|保证人|债务人|债权人|出售给|出租方|发包方|受托方|受让方|变更为|委托人|委托方|子公司|已投资|承包方|承租方|担保人|支付给|收款方|本规定|现持有|申请人|第一条|第一款|第一项|第七条|第七款|第三人|第三条|第三款|第三项|第九条|第九款|第二条|第二款|第二项|第五条|第五款|第五项|第八条|第八款|第六条|第六款|第十条|第四条|第四款|第四项|负责人|转让方|转让给|过程中|丁方|上诉|不服|丙方|乙方|买方|交付|交给|付给|传唤|使得|供方|修改|入股|兼任|减持|出让|分立|判令|判决|前述|包括|协调|卖方|原告|双方|发回|取得|各方|合并|同意|否决|吸收|命令|围绕|委托|实付|实收|审判|对方|尊重|尚需|已付|已收|应付|应收|应诉|强制|我方|批准|投资|担任|拥有|持有|指定|接受|接收|提供|撤销|旗下|服从|未付|未收|本方|查明|案涉|注入|注销|清算|甲方|登录|确认|移送|类型|终止|给予|维持|获得|被告|裁令|裁定|要求|规定|解散|解除|触发|认为|责令|责成|购入|购得|起诉|身兼|转入|违反|违约|追加|适用|通知|配合|需方|驳回|任|兼|此|诉|该)/g;
const departments = /(?:先进制造业|人力资源|技术开发|投资管理|综合管理|资产管理|制造业|业务|客服|市场|技术|数据|清算|研发|管理|结算|行政|财务|运维|运营|销售)/;
const nonNames = /^(?:承办律师|承担损失|承担责任|承担费用|提交证据|提供担保|提供服务|支付利息|支付工资|支付货款|支付费用|签字律师|经办律师|高级管理|万元整|人民币|会计师|审计师|本公司|评估师|该公司|违约金|一审|万元|上诉|主任|主张|之前|之后|之间|事实|二审|产生|以上|以下|以便|以免|以及|仲裁|使用|依据|依照|侵权|保护|保障|元整|公司|公园|公路|其中|再审|决定|出售|出租|刑事|判决|利息|制度|办理|协议|博士|占有|原则|原告|双方|发生|变更|各方|合同|命令|地铁|处分|大厦|如下|存在|审理|对方|对此|导致|属于|履行|工资|广场|建设|开发|律师|总监|恢复|意见|我方|执行|承担|承租|投资|拆除|按照|损失|损害|措施|提交|提供|搬迁|撤销|支付|收取|教授|方案|本人|本案|本金|本院|机场|条件|条款|构成|标准|根据|民事|法官|法院|清空|港口|港币|理由|申请|监事|码头|硕士|确认|租赁|程序|答辩|签订|管理|终审|终止|经理|经营|续租|维护|维持|缴纳|美元|董事|行政|补偿|被告|裁定|规定|解除|认定|证据|诉求|该案|请求|调解|货款|质证|购买|费用|赔偿|起诉|车站|转让|辩论|运营|返还|违反|违约|退还|通知|造成|铁路|银行|驳回|高管|高速|高铁)$/;
const industries = /^(?:传媒|保险|信息|医药|咨询|商贸|工程|广告|建材|技术|教育|文化|服务|材料|物流|环保|电子|科技|网络|能源|装饰|设备|贸易|食品|餐饮)$/;
const genericOrg = /^(?:上市公司|代管公司|全资公司|全资子公司|公开发行证券公司|关联公司|分公司|加入公司|原公司|参加公司|参股公司|发行证券公司|合资公司|吸收公司|国有全资公司|国有资本运营公司|境内公司|境外公司|大型企业公司|大型保险公司|子公司|延长公司|总公司|成立公司|所在公司|托管公司|拟设公司|持股公司|控股公司|新公司|有限责任公司|本公司|注销公司|清算公司|目标公司|相关子公司|经营公司|老公司|股份有限公司|营管理公司|解散公司|触发公司|设立公司|该公司|详见公司|资本投资运营公司|资本运营公司|运营公司|集团公司)$/;
const suffixes = ["会计师事务所", "有限责任公司", "股份有限公司", "集团有限公司", "律师事务所", "医药公司", "有限公司", "有限合伙", "股份公司", "集团公司", "中心", "集团"];

const roleStart = new RegExp('^' + role);
const wholeRole = new RegExp('^' + role + '$');
const isEntity = k => k === '人' || k === '企' || k === '址';
const category = {PERSON:'人',PER:'人',ORG:'企',ADDRESS:'址'};
const bySpan = (x,y) => x.start-y.start || x.end-y.end;
const value = (t,x) => t.slice(x.start,x.end);
const key = x => x.start + ':' + x.end;
const shift = (x,start,end,why) => ({start,end,k:x.k,why});
const valid = (t,x) => Number.isInteger(x.start) && Number.isInteger(x.end)
  && x.start>=0 && x.start<x.end && x.end<=t.length;

// Keep all offsets with respect to the untouched source, including punctuation.
// These extra candidates can fill a gap, never displace a protected number.
function supplements(t) {
  const out=[];
  const offer = (start,end,k) => out.push({start,end,k,why:'项目一补充'});
  for(const suffix of [...suffixes,'公司']) {
    if(!t.includes(suffix)) continue;
    const rx = suffix==='公司' ? /[\u4e00-\u9fa5]{2,6}公司(?!有限|股份|集团|律师|会计)/g
      : new RegExp('[\\u4e00-\\u9fa5]{2,10}(?:[（(][\\u4e00-\\u9fa5]{1,36}[）)])?[\\u4e00-\\u9fa5]{0,4}'+suffix,'g');
    for(const m of t.matchAll(rx)) {
      const raw=m[0], end=m.index+raw.length;
      let stem=raw.slice(0,-suffix.length);
      if(genericOrg.test(raw)||stem.endsWith('公司')||/子公司|上市公司/.test(raw))continue;
      let cut=0;
      for(const v of stem.matchAll(orgVerbs))cut=v.index+v[0].length;
      if(cut)stem=stem.slice(cut).replace(/^[的了过在以为与和或及是则系另暨并]+/,'');
      else {
        let last=-1;
        for(let i=0;i<stem.length;i++)if(separators.includes(stem[i]))last=i;
        if(last!==-1 && [...stem.slice(0,last+1)].every(c=>separators.includes(c)))stem=stem.slice(last+1);
      }
      if(stem.length<2||industries.test(stem.replace(/(?:股份|实业|控股|产业)$/,'')))continue;
      if(suffix==='中心'&&departments.test(stem))continue;
      if(genericOrg.test(stem+suffix)||/^(?:其公司|公司|的公司|意公司|合同|本合同|根据)/.test(stem))continue;
      if(stem.length>=2)offer(end-suffix.length-stem.length,end,'企');
    }
  }
  const names = new RegExp(contextNames.source+'(?:[：:、 \\t]{1,24}|为|是|系)?([\\u4e00-\\u9fa5]{2,4})(?=[，。、；：\\s的了是为系先女男诉向不等因被涉（(教博士硕]|$)','dg');
  for(const m of t.matchAll(names)){
    if(nonNames.test(m[1]) || !(surnames.includes(m[1][0]) || compound.test(m[1])))continue;
    offer(...m.indices[1],'人');
  }
  const address=/[\u4e00-\u9fa5]{2,10}(?:省|市|区|县|镇|街道)[\u4e00-\u9fa5\d]{2,50}(?:层|楼|室|栋|幢|单元|\d号|苑|园|城|座|铺|店|馆|厅|堂|坊|府|邸|庄|寓|舍|宅|村|组|路|街|巷|弄|里|胡同|大道|公路|大街|小区|花园|工业区|产业园|商务中心|\d{2,5})(?![\u4e00-\u9fa5\d%％股权])/g;
  for(const m of t.matchAll(address)){
    const v=m[0].replace(/^(?:住所地|住所|地址)/,'');
    if(/人民法院|人民检察院|交易所|监管指引|管理办法|管理条例|实施细则|上市/.test(v))continue;
    const end=m.index+m[0].length;
    offer(end-v.length,end,'址');
  }
  return out.sort((a,b)=>b.end-b.start-(a.end-a.start)||a.start-b.start);
}

// Adapted from LegalAnonymizer._merge_cn_ner. A candidate must beat every
// overlapping selection. Only semantic categories can be arbitrated.
function wins(t,model,rule) {
  const len=model.end-model.start, old=rule.end-rule.start;
  if(rule.k==='人' && model.k==='企')return true;
  if(rule.k!==model.k)return false;
  if(model.k==='人' && (len>old || (len>=3 && compound.test(value(t,model)))))return true;
  if(model.k==='址' && model.start<=rule.start && model.end>=rule.end && len>old)return true;
  return rule.start<=model.start && rule.end>=model.end && len<old && len*2>=old;
}

function acceptExtra(t,x,terms) {
  const v=value(t,x), backed=terms.has(key(x));
  if(x.k==='人') {
    if(!/^[一-鿿·]{2,4}$/.test(v)||common.test(v)||/[甲乙丙]方|^双方|^应当|^费用|^向|^于|^不得|^[按须并及]|[的由或与及和为须应]$/.test(v))return false;
    return backed || (context.test(t.slice(Math.max(0,x.start-10),x.start)) && phrases.test(t.slice(x.end,x.end+8)));
  }
  if(x.k==='企')return backed || orgEnd.test(v) && !/联系|不得|负责|应当|人民法院|双方|向|由|转账|须在/.test(v);
  return backed || v.length>=6 && /\d/.test(v) && plate.test(v) && !/双方|签署|完成|交付|同意|负责|坐落|出租人|乙方|甲方|应于|应在/.test(v);
}

function safeCut(t,x,old) {
  if(!old.length)return true;
  const r=old[0];
  if(old.length!==1 || x.k!==r.k || r.start>x.start || r.end<x.end)return false;
  const left=t.slice(r.start,x.start),right=t.slice(x.end,r.end);
  if(x.k==='企')return !right && wholeRole.test(left);
  if(x.k==='人')return !right && (wholeRole.test(left)||/^[由与向和给若为经]$/.test(left)) ||
    !left && /^[持将如已可若向由于应须与]$/.test(right) && /^(?:授权书|合同|将|在|可|按|向|联系|出示|交|凭|提供|给|有|领取|办理|签)/.test(t.slice(r.end,r.end+6));
  return !right && /[至自到从达于在为由]$/.test(left) && !/\d+号|[省市区栋室]/.test(left);
}

function candidates(t,base,models) {
  const occupied=new Array(t.length);
  const overlaps=(table,x)=>[...new Set(table.slice(x.start,x.end).filter(Boolean))];
  const add=(table,x)=>table.fill(x,x.start,x.end);
  for(const x of base)add(occupied,x);
  const originals=occupied.slice();
  const active=new Set(base);
  for(const x of supplements(t)) {
    if(overlaps(occupied,x).length)continue;
    add(occupied,x);active.add(x);
  }
  const initial=occupied.slice(), terms=new Set(), proposed=new Map();
  for(const m of models) {
    if(!Object.hasOwn(category,m.label)||!valid(t,m))continue;
    const k=category[m.label], v=value(t,m);
    terms.add(key(m));
    if(k==='人' && (v.length<2||v.length>4) || k==='企'&&v.length<3 ||
       k==='址'&&(v.length<5||!/\d/.test(v)))continue;
    const hit=overlaps(initial,m);
    if(!hit.length||hit.some(x=>!isEntity(x.k)))continue;
    proposed.set(key(m)+k,{start:m.start,end:m.end,k,why:'项目一冲突选择'});
  }
  for(const x of proposed.values()){
    const hit=overlaps(occupied,x);
    if(!hit.every(item=>wins(t,x,item)))continue;
    for(const old of hit){
      active.delete(old);
      occupied.fill(undefined,old.start,old.end);
    }
    const original=initial[x.start];
    const pick=original && original.k===x.k && key(original)===key(x) ? original:x;
    add(occupied,pick);active.add(pick);
  }

  // Never let an untrusted model suggestion remove the initial identifier.
  // Restore the previous range whenever the new candidate was rejected.
  const accepted=new Array(t.length), picked=[];
  for(const x of active){
    if(x.why==='项目一补充' && !acceptExtra(t,x,terms))continue;
    if(x.why==='项目一冲突选择' && !safeCut(t,x,overlaps(originals,x)))continue;
    add(accepted,x);picked.push(x);
  }
  for(const x of base)if(!overlaps(accepted,x).length)picked.push(x);
  return picked.sort(bySpan);
}

const route=/^(?:(?:搬家|运输|货运|配送)?(?:路线|行程|线路)(?:自|由|从)|(?:上午|下午|晚上|早上|中午)?[零一二三四五六七八九十百\d:：时分点半]{1,10}(?:之?前|之?后)?(?:送达|抵达|运至|搬至|到达)|(?:货物|物品|设备)?(?:寄往|送到|寄到|运至|送往|寄至|搬至|运到|抵达|到达))/;
const transition=/(?<=[室号栋门院幢座楼铺])(?:更正为|改为|搬至|迁往|调整为|变更为|修改为|送往|运至|送至|改至|至|到|与|和)/;
const tail=/^(?:主卧|次卧|房间|清运点|交接点|收货点|单元|楼道|[栋室幢门户])(?=交|[，。；、\s]|处|为|内|后|用|$)/;

export function selectJ(t,base,main=[],mini=[]) {
  const picked=candidates(t,base,[...main,...mini]);
  const items=[];
  for(const [i,x] of picked.entries()){
    let {start:a,end:b}=x;
    const v=value(t,x);
    if(x.k==='人'){
      if(common.test(v) || /^(?:新|旧).{1,3}$/.test(v)&&t[b]==='从')continue;
      if(t.slice(Math.max(0,a-2),a)==='联系'&&v.startsWith('方式'))continue;
      if(v.startsWith('若')&&v.length>2&&phrases.test(t.slice(b,b+8)))a++;
      if(v.length>2&&v.endsWith('持')&&/^(?:证|授权|身份|原件)/.test(t.slice(b,b+2)))b--;
    }
    if(x.k==='企') {
      const m=roleStart.exec(v);
      if(m&&v.length-m[0].length>=4&&orgEnd.test(v)&&!v.endsWith('分公司'))a+=m[0].length;
    }
    if(x.k==='址') {
      const prefix=route.exec(v);
      if(prefix&&v.length-prefix[0].length>=5&&plate.test(v.slice(prefix[0].length)))a+=prefix[0].length;
      if(t[a]==='达'&&a+1<b&&a>0&&/[抵送到]/.test(t[a-1]))a++;
      const address=t.slice(a,b), parts=transition.exec(address);
      if(parts){
        const middle=a+parts.index, next=middle+parts[0].length;
        if([t.slice(a,middle),t.slice(next,b)].every(s=>/\d/.test(s)&&plate.test(s))){
          items.push(shift(x,a,middle,'区分两个地址'),shift(x,next,b,'区分两个地址'));
          continue;
        }
      }
      const end=tail.exec(t.slice(b,b+8));
      if(end&&b+end[0].length<=(picked[i+1]?.start??t.length))b+=end[0].length;
    }
    if(a>=b||a<0||b>t.length)throw Error('Invalid selection');
    items.push(a===x.start&&b===x.end?x:shift(x,a,b,'保护合同语义'));
  }
  const changed=base.length!==items.length||base.some((x,i)=>x.start!==items[i].start||x.end!==items[i].end);
  return {items,changed};
}
