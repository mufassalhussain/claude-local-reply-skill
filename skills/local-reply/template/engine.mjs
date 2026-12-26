import fs from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'

const words = s => String(s || '').normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []
const id = s => typeof s === 'string' && /^\d+$/.test(s)
const need = (ok,msg) => { if (!ok) throw Error(msg) }
export function validate(cfg) {
  need(Array.isArray(cfg.rules) && cfg.rules.length, 'Provide at least one rule')
  for(const limit of [cfg.hourlyLimit,cfg.dailyLimit]) need(Number.isSafeInteger(limit) && limit>0,'Invalid send limit')
  need(Array.isArray(cfg.publicReplies) && cfg.publicReplies.every(s=>typeof s==='string' && s.trim() && s.length<=300 && !/https?:|www\.|@/i.test(s)), 'Use short public replies without links or mentions')
  const used = new Set()
  for(const r of cfg.rules){
    need(['instagram','facebook'].includes(r.platform),'Unknown platform')
    need(typeof r.post==='string' && (r.platform==='instagram'?id(r.post):/^\d+_\d+$/.test(r.post)), 'Check post ID and keep it quoted')
    need(typeof r.publicReply==='boolean' && (!r.publicReply || cfg.publicReplies.length),'Check publicReply and publicReplies')
    need(typeof r.name==='string' && r.name.trim() && typeof r.message==='string' && r.message.includes('{link}'),'Provide name and message with {link}')
    need(!r.message.replace(/\{(link|name|keyword)\}/g,'').match(/[{}]/),'Unknown placeholder')
    need(typeof r.link==='string' && URL.canParse(r.link) && new URL(r.link).protocol==='https:' && !/\s/.test(r.link) && !new URL(r.link).username,'Use a public HTTPS destination')
    need(Array.isArray(r.keywords) && r.keywords.length,'Missing keywords')
    for(const k of r.keywords){
      need(typeof k==='string' && /^[\p{L}\p{N}]+$/u.test(k) && words(k).length===1,'Use single-word keywords')
      const key=[r.platform,r.post,words(k)[0]].join(':')
      need(!used.has(key),'Duplicate keyword on a post')
      used.add(key)
      need(render(r,k).length<=900,'Shorten the private message')
    }
  }
}
function render(r,k){return r.message.replace(/\{(name|link|keyword)\}/g,(_,key)=>key==='keyword'?k:r[key])}
export function match(rules,text){
  const tokens=words(text)
  if(tokens.some(w=>['stop','unsubscribe','cancel'].includes(w)))return
  for(const w of tokens)for(const r of rules){
    const k=r.keywords.find(s=>words(s)[0]===w)
    if(k)return {rule:r,text:render(r,k)}
  }
}
export function requests(rule,account,comment,text,line){
  return [
    [account+'/messages',{recipient:{comment_id:comment},message:{text}}],
    [comment+(rule.platform==='instagram'?'/replies':'/comments'),{message:line}]
  ]
}
export function store(dir){
  fs.mkdirSync(dir,{recursive:true,mode:0o700})
  const file=k=>join(dir,createHash('sha256').update(k).digest('hex'))
  return {
    has:k=>fs.existsSync(file(k)),
    claim(k){
      try{fs.writeFileSync(file(k),String(Date.now()),{flag:'wx',mode:0o600});return true}
      catch(e){if(e.code==='EEXIST')return false;throw e}
    },
    start(k){this.claim(k);return Number(fs.readFileSync(file(k),'utf8'))},
    reserve(cfg){
      const f=join(dir,'attempts')
      const times=fs.existsSync(f)?fs.readFileSync(f,'utf8').trim().split('\n').map(Number):[]
      const count=duration=>times.filter(t=>t>Date.now()-duration).length
      if(count(3600000)>=cfg.hourlyLimit||count(86400000)>=cfg.dailyLimit)return false
      fs.appendFileSync(f,Date.now()+'\n',{mode:0o600})
      return true
    }
  }
}
export async function handle({rules,account,c,start,live,db,api,cfg,log,choose}){
  const ig=rules[0].platform==='instagram'
  const actor=c.from?.id, time=Date.parse(ig?c.timestamp:c.created_time)
  if(!id(actor)||actor===account||typeof c.id!=='string'||!/^\d+(_\d+)?$/.test(c.id)||!Number.isFinite(time)||time<start||time>Date.now()+60000||Date.now()-time>6.5*86400000||c.hidden||c.is_hidden)return
  const hit=match(rules,ig?c.text:c.message)
  if(!hit)return
  const {rule,text}=hit
  const key=[rule.platform,account,rule.post,actor].join(':')
  if(db.has(key))return
  if(!live){log('would_send');return}
  const line=choose(cfg.publicReplies)
  const [dm,pub]=requests(rule,account,c.id,text,line)
  const clean=async()=>{
    const result=await api(pub[0]+'?fields=id&limit=1')
    return Array.isArray(result.data)&&!result.data.length&&!result.paging?.next
  }
  if(!await clean()){db.claim(key);log('skip_existing_reply');return}
  if(!db.reserve(cfg)){log('limit');return 'limit'}
  if(!db.claim(key))return
  log('dm_attempt')
  const sent=await api(...dm)
  need(sent.message_id,'DM unconfirmed. Inspect inbox before any retry')
  log('dm_sent')
  if(!rule.publicReply)return
  if(!await clean()){log('skip_existing_reply');return}
  if(!db.reserve(cfg)){log('public_limit');return 'limit'}
  const result=await api(...pub)
  need(result.id,'Public reply unconfirmed')
  log('public_sent')
}
