import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const src = fileURLToPath(new URL('./template/', import.meta.url))
const dest = path.resolve(process.argv[2] || 'reply-bot')
if (fs.existsSync(dest)) throw Error('Choose a new directory. Existing installs are never overwritten.')
fs.mkdirSync(dest, { recursive: true, mode: 0o700 })
for (const file of ['bot.mjs','engine.mjs','test.mjs','compose.yaml','rules.example.json','.env.example','.gitignore']) {
  fs.copyFileSync(path.join(src,file), path.join(dest,file), fs.constants.COPYFILE_EXCL)
}
for (const [from,to] of [['.env.example','.env'],['rules.example.json','rules.json']]) {
  fs.writeFileSync(path.join(dest,to), fs.readFileSync(path.join(src,from)), {flag:'wx',mode:0o600})
}
fs.mkdirSync(path.join(dest,'state'), {mode:0o700})
console.log('Created', dest, 'in preview mode. Run node --test test.mjs inside it.')
