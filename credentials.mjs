// Never request an address taken from pasted text. Read only a single,
// unambiguous key, and pass it to the fixed localhost settings endpoint.
const formats={
  deepseek:{label:'DeepSeek',host:'api.deepseek.com',word:'API Key',env:'DEEPSEEK_API_KEY'},
  qcc:{label:'企查查',host:'agent.qcc.com',word:'API Key',env:'QCC_API_KEY'},
  pkulaw:{label:'北大法宝',host:'apim-gateway.pkulaw.com',word:'Token',env:'PKULAW_TOKEN'}
}
const wrapped=s=>s.replace(/^(["'])(.+)\1$/s,'$2').trim()
const clean=s=>s.replace(/^[\s\u200b\u200e\u200f\ufeff]+|[\s\u200b\u200e\u200f\ufeff]+$/gu,'')
function fromConfig(raw,provider){
  const {host,label,word}=formats[provider]
  let config
  try{config=JSON.parse(raw)}catch{
    throw new Error(label+' 配置不是完整的 JSON。可只粘贴 Authorization 中 Bearer 后面的值。')
  }
  const matching=new Set()
  const entries=config?.mcpServers||config?.servers
  let seen=false
  for(const item of entries?Object.values(entries):[config]){
    if(!item||typeof item!=='object'||Array.isArray(item))continue
    const address=item.url||item.serverUrl||item.server_url||item.httpUrl
    if(entries&&!address)continue
    if(address){
      try{
        const target=new URL(address)
        if(target.origin!=='https://'+host||target.username||target.password)continue
        if(provider==='qcc'&&/^\/mcp\/unified(?:\/|$)/.test(target.pathname))continue
      }catch{continue}
    }
    seen=true
    for(const obj of [item.headers,item.http_headers,item.env,item]){
      if(!obj||typeof obj!=='object'||Array.isArray(obj))continue
      for(const [k,v] of Object.entries(obj)){
        if(typeof v==='string'&&v.trim()&&(k.toUpperCase()===formats[provider].env||
           /^(?:authorization|x-api-key|api[_-]?key|token)$/i.test(k))){
          matching.add(clean(v).replace(/^Bearer\s+/i,''))
        }
      }
    }
  }
  if(matching.size>1)throw new Error('找到多份不同的'+label+'凭证，请只粘贴要使用的那一份。')
  if(!matching.size)throw new Error(seen?'配置里没有可用的 '+word+'，请复制实际凭证。':'未找到匹配的'+label+'配置。请核对平台和服务地址。')
  return [...matching][0]
}
export function credential(provider,source){
  const {label,word,env}=formats[provider]
  let s=wrapped(clean(source))
  if(!s)return ''
  if(s.startsWith('{'))s=fromConfig(s,provider)
  const pair=s.match(/^(?:export\s+)?([a-z][a-z0-9_ -]*?)\s*[:=：]\s*(.+)$/i)
  if(pair){
    const key=pair[1].toUpperCase()
    if(Object.values(formats).some(f=>f.env===key)&&key!==env)
      throw new Error('这份配置属于其他平台，请填写'+label+'的 '+word+'。')
    if(key===env||/^(?:authorization|x-api-key|api[_ -]?key|token)$/i.test(key))s=wrapped(pair[2])
  }
  s=clean(wrapped(s.replace(/^Bearer\s+/i,'')))
  if(s.includes('://')){
    if(provider==='qcc'&&s.includes('/mcp/unified/'))throw new Error('这是登录授权地址。请从企查查智能体平台复制 API Key。')
    throw new Error('这里只收到网址。请粘贴'+label+'的 '+word+'，或包含 Authorization 的配置。')
  }
  if(/[*＊•●…]|\.{3}|\$\{|<[^>]*>/.test(s)||/^(?:Bearer|undefined|null|YOUR[_-].*)$/i.test(s))
    throw new Error('这像是掩码或占位符，请从'+label+'控制台复制完整的 '+word+'。')
  if(!/^[!-~]{6,4096}$/.test(s)||/[{}"'\\<>]/.test(s))
    throw new Error(label+' '+word+' 格式不对。请检查是否少复制了字符，或夹有空格、中文说明。')
  return s
}
export function modelName(input){
  const model=input.trim().toLowerCase()
  if(!model||/^deepseek[ -](?:v4(?:\.1)?[ -])?flash$/.test(model))return 'deepseek-flash'
  if(!/^deepseek-[a-z0-9._-]{1,60}$/.test(model))
    throw new Error('DeepSeek 模型名应填写 deepseek-flash 等模型 ID，API Key 请填在上方。')
  return model
}

