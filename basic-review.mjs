// Literal, on-device prompts. Never present them as model findings or legal conclusions.
const checks=[
 [/【待确认】|待补充|待协商/,'未确认的内容','这里仍有待填写的内容。','写明双方谈妥的内容，再逐项检查全文。','这项还没定，我们能先把具体条件写清吗？'],
 [/押金.*(?:退|返|扣)|(?:退|返|扣).*押金/,'押金退还','退款起算点和扣款凭据会影响实际到账时间。','核对从哪一天起算、几天内退还、什么费用可以扣除。','退还时间和扣款凭证能一起确认吗？'],
 [/月租|租金|总价|价款|成交价|付款|支付|尾款/,'金额与付款','金额、收款人和付款节点需要与实际约定一致。','逐项核对金额、支付时间、收款账户与付款凭证。','我们按什么节点付款，怎么确认收款？'],
 [/维修|保修|修缮/,'维修安排','需要分清报修、费用承担和维修期限。','按损坏原因核对承担方、处理时限和凭证。','不同原因造成的损坏分别由谁处理？'],
 [/交付|验收|验货|验机/,'交付与验收','交付和验收可能发生在不同时间。','核对交付清单、检查方法、确认期限及不合格时的处理方式。','交接时我们按哪份清单逐项确认？'],
 [/违约|赔偿|退租|解除|退货/,'解除与违约','提前结束交易可能涉及通知和结算。','核对触发条件、通知期限、退款或补偿的计算方式。','如果需要提前结束，通知和结算怎么安排？'],
 [/另行通知|另行约定|视情况|尽快|适时/,'不明确的时间或条件','双方可能对这处表述有不同理解。','核对能否写成可判断的条件或者具体日期。','能否把这个时间或条件写得更具体？']
]
export function basicReview(text,focus=''){
 const lines=text.split(/\n/).map(t=>t.trim()).filter(Boolean)
 const issues=[]
 const used=new Set()
 for(const [re,title,impact,revision,talk] of checks){
   const matches=lines.filter(t=>!used.has(t)&&re.test(t))
   const quote=matches.find(t=>!/^第.{1,6}条/.test(t))||matches[0]
   if(!quote)continue
   used.add(quote)
   issues.push({title,quote,impact,revision,talk,severity:'核对',sources:[]})
 }
 if(focus&&focus!=='全面检查'){
   const matches=it=>Number(it.title.includes(focus)||it.quote.includes(focus))
   issues.sort((a,b)=>matches(b)-matches(a))
 }
 return {local:true,model:'浏览器规则',calls:[],evidence:[],issues,
   summary:issues.length?'基础检查找到 '+issues.length+' 个核对点。请结合原文逐项确认。':'基础规则未匹配到核对点，仍需人工通读全文。',
   message:'本次只检查了关键词和待确认标记，未调用 AI 或检索法规。结果仅供核对，不代表合同没有风险。'}
}
