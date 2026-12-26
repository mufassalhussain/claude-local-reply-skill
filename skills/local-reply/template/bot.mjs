import fs from 'node:fs'
import {parseEnv} from 'node:util'
import {setTimeout as wait} from 'node:timers/promises'
import {validate,match,store,handle} from './engine.mjs'

const [command,platform,post,...sample]=process.argv.slice(2)
const log=(...args)=>console.log(new Date().toISOString(),...args)
const check=(test,msg)=>{if(!test)throw Error(msg)}
const config=()=>JSON.parse(fs.readFileSync('rules.json','utf8'))
const groups=cfg=>Map.groupBy(cfg.rules,r=>r.platform+':'+r.post)
let last
function choose(lines){
  const pool=lines.filter(x=>x!==last)
  last=pool[Math.floor(Math.random()*pool.length)]||lines[0]
  return last
}
async function main(){
  if(!['check','preview','discover','doctor','once','run'].includes(command)){
    console.log('node bot.mjs check | preview <platform> <post> <comment> | discover | doctor | once | run')
    return
  }
  const cfg=config()
  validate(cfg)
  if(command==='check')return log('Valid rules:',cfg.rules.length)
  if(command==='preview'){
    const hit=match(groups(cfg).get(platform+':'+post)||[],sample.join(' '))
    if(!hit)return log('No match')
    return log('Private:',hit.text,'\nPublic after success:',hit.rule.publicReply?choose(cfg.publicReplies):'disabled')
  }
  const e=parseEnv(fs.readFileSync('.env','utf8'))
  check(/^v\d+\.\d+$/.test(e.GRAPH_VERSION)&&/^\d+$/.test(e.PAGE_ID)&&e.PAGE_TOKEN,'Check GRAPH_VERSION, PAGE_ID and PAGE_TOKEN in .env')
  check(['true','false'].includes(e.LIVE),'Set LIVE to true or false')
  const live=e.LIVE==='true' && command==='run'
  const api=async(path,body)=>{
    check(!body||live,'Writes blocked in preview')
    const response=await fetch('https://graph.facebook.com/'+e.GRAPH_VERSION+'/'+path,{
      method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(20000),
      headers:{Authorization:'Bearer '+e.PAGE_TOKEN,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined
    })
    const data=await response.json()
    if(!response.ok||data.error)throw Error('Meta HTTP '+response.status+' code '+(Number(data.error?.code)||0)+' subcode '+(Number(data.error?.error_subcode)||0))
    return data
  }
  const me=await api('me?fields=id')
  check(me.id===e.PAGE_ID,'Page token identity mismatch')
  if(e.IG_ID){
    check(/^\d+$/.test(e.IG_ID),'Invalid IG_ID')
    const page=await api('me?fields=instagram_business_account')
    check(page.instagram_business_account?.id===e.IG_ID,'Instagram account not linked to this Page')
  }
  if(command==='discover'){
    for(const [label,path] of [['facebook','me/published_posts?fields=id,created_time,permalink_url'],...(e.IG_ID?[['instagram',e.IG_ID+'/media?fields=id,timestamp,permalink']]:[])]){
      const result=await api(path+'&limit=25')
      for(const x of result.data)console.log(label,x.id,x.timestamp||x.created_time,x.permalink||x.permalink_url)
    }
    return
  }
  const db=store('state')
  const jobs=[]
  for(const [label,rules] of groups(cfg)){
    const {platform,post}=rules[0],ig=platform==='instagram'
    const account=ig?e.IG_ID:e.PAGE_ID
    check(account,'Set IG_ID or remove Instagram rules')
    check(!live||rules.every(r=>!/(^|\.)example\.(org|com|net)$/.test(new URL(r.link).hostname)),'Replace example destinations')
    if(ig)check((await api(post+'?fields=owner')).owner?.id===account,'Media owner mismatch')
    else check(post.startsWith(account+'_')&&(await api(post+'?fields=from')).from?.id===account,'Page post owner mismatch')
    const fields=ig?'id,from,text,timestamp,hidden':'id,from,message,created_time,is_hidden'
    const path=post+'/comments?fields='+fields+'&limit=50'
    check(Array.isArray((await api(path)).data),'Cannot read comments')
    log('Read access verified',label)
    jobs.push({rules,account,path,label})
  }
  if(command==='doctor')return log('Read checks passed. Write permissions still need a controlled test.')
  for(const j of jobs)j.start=live?db.start('start:'+j.account+':'+j.label):Date.now()-6.5*86400000
  log(live?'LIVE':'PREVIEW')
  do{
    for(const j of jobs){
      let path=j.path
      for(let page=0;page<3;page++){
        const result=await api(path)
        for(const c of result.data){
          const status=await handle({...j,c,live,db,cfg,api,choose,log:event=>log(j.label,event)})
          if(status==='limit')return log('Local budget reached. Review before restarting.')
        }
        const after=result.paging?.cursors?.after
        if(!after||!result.paging?.next)break
        path=j.path+'&after='+encodeURIComponent(after)
        if(page===2)log(j.label,'page limit reached')
      }
    }
    log('Poll complete')
    if(command==='once')return
    await wait(60000)
  }while(true)
}
main().catch(err=>{
  const message=String(err.message)
  const safe=/^(Meta HTTP|Page token|Instagram account|Invalid IG_ID|Set IG_ID|Set LIVE|Check |Provide |Unknown |Duplicate |Use |Shorten |Replace |Media owner|Page post|Cannot read|DM unconfirmed|Public reply|Missing |Invalid send)/.test(message)
  console.error('Stopped:',safe?message:'Check files, JSON, storage and network. '+err.name)
  process.exitCode=1
})
