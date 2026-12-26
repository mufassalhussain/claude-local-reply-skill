import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {handle,match,validate,store} from './engine.mjs'
const sample=()=>JSON.parse(fs.readFileSync(new URL('rules.example.json',import.meta.url)))
test('whole words, punctuation, opt out, Unicode, scoped collisions',()=>{
  const cfg=sample()
  validate(cfg)
  assert.match(match(cfg.rules,'Guide!').text,/https:\/\/example.org\/guide/)
  assert.equal(match(cfg.rules,'guidelines'),undefined)
  assert.equal(match(cfg.rules,'STOP guide'),undefined)
  cfg.rules[0].keywords.push('자료')
  assert.ok(match(cfg.rules,'자료 🙌'))
  cfg.rules.push(cfg.rules[0])
  assert.throws(()=>validate(cfg),/Duplicate/)
})
for(const platform of ['instagram','facebook']){
  for(const scenario of ['success','existing','failure','preview','owner','old','hidden','no actor','public off','limit','new reply','timeout']){
    test(platform+' '+scenario,async t=>{
      const cfg=sample(),rule=cfg.rules.find(r=>r.platform===platform)
      const dir=fs.mkdtempSync(join(tmpdir(),'local-reply-'))
      t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
      const account='123456789', posts=[], ig=platform==='instagram'
      const comment=ig?'1234':'987654321_1234'
      const c={id:comment,from:{id:'22'},[ig?'timestamp':'created_time']:new Date().toISOString(),[ig?'text':'message']:'GUIDE'}
      if(scenario==='owner')c.from.id=account
      if(scenario==='no actor')delete c.from
      if(scenario==='hidden')c[ig?'hidden':'is_hidden']=true
      if(scenario==='public off')rule.publicReply=false
      if(scenario==='limit')cfg.hourlyLimit=1
      const api=async(path,body)=>{
        if(!body)return {data:scenario==='existing'||(scenario==='new reply'&&posts.length)?[{id:'42'}]:[]}
        posts.push([path,body])
        if(scenario==='timeout')throw Error('timeout')
        if(scenario==='failure')return {}
        return posts.length===1?{message_id:'ok'}:{id:'reply'}
      }
      const run=()=>handle({rules:[rule],account,c,start:scenario==='old'?Date.now()+10000:0,live:scenario!=='preview',db:store(dir),cfg,api,choose:lines=>lines[0],log:()=>{}})
      if(['failure','timeout'].includes(scenario))await assert.rejects(run())
      else await run()
      await run()
      const expected=scenario==='success'?2:['failure','timeout','public off','limit','new reply'].includes(scenario)?1:0
      assert.equal(posts.length,expected)
      if(expected){
        assert.equal(posts[0][0],account+'/messages')
        assert.deepEqual(posts[0][1].recipient,{comment_id:comment})
        assert.ok(posts[0][1].message.text.includes(rule.link))
      }
      if(expected===2)assert.deepEqual(posts[1],[comment+(ig?'/replies':'/comments'),{message:cfg.publicReplies[0]}])
    })
  }
}
