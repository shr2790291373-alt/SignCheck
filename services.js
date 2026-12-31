import {credential,modelName} from './credentials.mjs'
// Only this module outside the local editor is allowed to submit to the review gateway.
// Public demos have no gateway. Do not collect credentials or POST any data.
export const webDemo=!['127.0.0.1','localhost','[::1]'].includes(location.hostname)
const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('')
let id=newId()
try{
  id=sessionStorage.getItem('reviewSession')||id
  sessionStorage.setItem('reviewSession',id) // opaque handle only, no API keys
}catch{}
export const services=[
 ['DEEPSEEK_API_KEY','DeepSeek','合同审查与追问','deepseek','https://platform.deepseek.com/api_keys'],
 ['QCC_API_KEY','企查查 MCP','法律检索与可选企业核查','qcc','https://agent.qcc.com/'],
 ['PKULAW_TOKEN','北大法宝 MCP','主查询不足时复核','pkulaw','https://mcp.pkulaw.com/console']
]
export let status={configured:{},model:'deepseek-flash'}
export async function request(route,data={}){
  if(webDemo)throw Error("在线体验版仅在浏览器内处理，未连接外部服务。")
  let response
  try{
    response=await fetch('/api/'+route,{method:'POST',credentials:'omit',mode:'same-origin',
      headers:{'Content-Type':'application/json','X-Review-Session':id},redirect:'error',
      cache:'no-store',body:JSON.stringify(data)})
    const result=await response.json()
    if(!response.ok)throw Object.assign(new Error(result.error),{usable:true})
    return result
  }catch(e){
    throw e.usable?e:new Error('本机服务未连接。请双击「打开签前工作台」重新启动。')
  }
}
export async function check(){if(webDemo)return;status=await request('status')}
export function settings(feedback=''){
  if(webDemo)return showModal('在线体验说明',`<h3>在当前浏览器体验</h3><p>生成和修改合同、导出 Word、核对脱敏副本和基础检查均在浏览器中完成。建议使用虚构示例，刷新前请先导出。</p><p>在线体验版不接收密钥，不提供 AI 审查、咨询和企业核查。需要这些功能时，可下载完整项目，在自己的电脑上启动并配置接口。</p><a href="https://github.com/shr2790291373-alt/SignCheck" target="_blank" rel="noopener noreferrer">查看完整项目与安装说明 ↗</a>`)
  const markup=services.map(([key,name,desc,code,url],i)=>`<section class="service">
    <div class="between"><div><strong>${name}</strong>　${status.configured[key]?tag('已填写','done'):tag(i?'未填写 · 可选':'待填写','wait')}</div>
    <a href="${url}" target="_blank" rel="noopener noreferrer">前往平台 ↗</a></div>
    <small>${desc}</small>
    <div class="row"><input id="${key}" aria-label="${name} 凭证" class="field" type="password" autocomplete="new-password" maxlength="32768" placeholder="${status.configured[key]?'留空沿用，填写新值可替换':i===2?'粘贴 Token 或 Bearer 凭证':'粘贴 API Key 或 Bearer 凭证'}">
    ${btn('probe:'+code,'检查连接','sm')}</div>
    ${i===0?`<label class="row"><small>模型名称</small><input class="field" id="model" aria-label="模型名称" value="${esc(status.model)}" maxlength="69"></label>`:''}
    <div class="probe" id="result-${code}" role="status"></div>
  </section>`).join('')
  showModal('接口设置',`<form id="settings" autocomplete="off">
    <div class="tiny">密钥仅由这台电脑的工作台临时保管。空闲 8 小时或重启服务后需重新填写。每次只保存并检查所选平台，其他输入互不影响。不发送合同。</div>
    ${markup}<div id="service-msg" role="status">${esc(feedback)}</div>
    <div class="between wrap">${btn('wipeKeys','清除临时配置','quiet sm')}<button class="btn pri" type="submit">保存并返回</button></div></form>`)
  const form=$('#settings')
  for(const [key,name,,code]of services){
    const input=form.querySelector('#'+key)
    const update=()=>{
      showResult(form,code,'')
      const pending=input.value.trim()||(code==='deepseek'&&form.querySelector('#model').value!==status.model)
      labelRow(form,key,pending?'待检查':status.configured[key]?'已填写':'未填写',pending?'wait':status.configured[key]?'done':'')
    }
    input.oninput=update
    if(code==='deepseek')form.querySelector('#model').oninput=update
  }
}
function showResult(root,provider,message,tone=''){
  const target=root.querySelector('#result-'+provider)
  target.textContent=message
  target.className='probe '+tone
}
function labelRow(form,key,label,style=''){
  const pill=form.querySelector('#'+key).closest('.service').querySelector('.pill')
  pill.textContent=label
  pill.className='pill '+style
}
export async function saveSettings(probe){
  const form=$('#settings')
  if(!form||form.dataset.busy==='1')return
  const which=services.filter(s=>!probe||s[3]===probe)
  if(!which.length)return
  const msg=form.querySelector('#service-msg')
  msg.textContent=''
  const inputs={}, invalid=[]
  for(const [key,name,,code] of which){
    const field=form.querySelector('#'+key)
    const changed=!!field.value.trim()
    showResult(form,code,'')
    let value,model
    try{
      if(changed){
        value=credential(code,field.value)
        if(!value)throw new Error('请粘贴完整的凭证。')
      }
      if(probe&&!value&&!status.configured[key])
        throw new Error('请先填写 '+name+' 的'+(code==='pkulaw'?' Token。':' API Key。'))
      if(code==='deepseek')model=modelName(form.querySelector('#model').value)
    }catch(e){
      showResult(form,code,e.message+' 未向平台发出请求。','warn')
      labelRow(form,key,'待修正','wait')
      invalid.push(field)
      continue
    }
    if(value)inputs[key]=value
    if(model)inputs.DEEPSEEK_MODEL=model
  }
  if(probe&&invalid.length){invalid[0].focus();return}
  form.dataset.busy='1'
  form.setAttribute('aria-busy','true')
  form.querySelectorAll('input,button').forEach(b=>b.disabled=true)
  try{
    if(Object.keys(inputs).length)status=await request('settings',inputs)
    if(!form.isConnected)return
    for(const [key,,,code] of which)if(inputs[key]){
      const field=form.querySelector('#'+key)
      field.value=''
      field.placeholder='已临时保存，留空沿用'
      labelRow(form,key,'已填写','done')
    }
    if(inputs.DEEPSEEK_MODEL)form.querySelector('#model').value=status.model
    if(!probe){
      if(invalid.length){
        msg.className='warn'
        msg.textContent='请检查标为「待修正」的输入框。其他有效填写已保留。'
        return
      }
      modal.close();notify('本机临时配置已保存');return
    }
    const [key,name]=which[0]
    showResult(form,probe,'正在检查 '+name+'…')
    const res=await request('probe',{confirmed:true,provider:probe})
    if(!form.isConnected)return
    labelRow(form,key,res.ok?'检查通过':'请看下方说明',res.ok?'done':'wait')
    showResult(form,probe,res.message,res.ok?'good':'warn')
  }catch(error){
    if(probe)showResult(form,probe,error.message,'warn')
    else{msg.className='warn';msg.textContent=error.message}
  }finally{
    form.dataset.busy='0';form.removeAttribute('aria-busy')
    form.querySelectorAll('input,button').forEach(b=>b.disabled=false)
    if(form.isConnected&&invalid.length)invalid[0].focus()
  }
}

export async function wipe(){
  if(webDemo)return
  status=await request('clear')
  settings('已清除临时配置。环境变量中的配置不受影响。')
}

// Reuse the browser worker for added context and follow-up questions.
// Always present the result to the user before sending, even when no match was found.
export async function localCopy(value,doc){
  if(!value.trim())return ''
  const known=new Map()
  for(const s of doc.spans){
    const name=doc.raw.slice(s.start,s.end)
    if(name.length>1)known.set(name,s.tag)
  }
  const worker=new Worker('./engine/worker.js',{type:'module'})
  let t
  try{
    const spans=await new Promise((resolve,reject)=>{
      const fail=()=>reject(new Error('本机模型无法检查补充信息。请重新加载模型，或清空补充信息后继续。'))
      t=setTimeout(fail,60000)
      worker.onerror=fail
      worker.onmessage=({data})=>{
        if(data.type==='error')fail()
        if(data.type==='result')resolve(data.spans)
      }
      worker.postMessage({id:1,type:'scan',text:value})
    })
    let ranges=spans.map(s=>({start:s.start,end:s.end}))
    for(const word of known.keys()){
      for(let i=0;(i=value.indexOf(word,i))!==-1;i+=word.length)ranges.push({start:i,end:i+word.length})
    }
    ranges.sort((a,b)=>a.start-b.start)
    const combined=[]
    for(const range of ranges){
      const last=combined.at(-1)
      if(last&&last.end>range.start)last.end=Math.max(last.end,range.end)
      else combined.push({...range})
    }
    let dst='',cursor=0
    for(const s of combined){
      dst+=value.slice(cursor,s.start)+(known.get(value.slice(s.start,s.end))||'【补充信息已遮盖】')
      cursor=s.end
    }
    return dst+value.slice(cursor)
  }finally{clearTimeout(t);worker.terminate()}
}

