// Run from the project's mobile folder after 'node build.mjs'.
// The iOS folder is self-contained and can be opened on a Mac without Node or a server.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const root=path.dirname(fileURLToPath(import.meta.url))
const web=path.join(root,'ios/Web')
const read=file=>fs.readFileSync(path.join(root,'dist',file),'utf8')
const write=(file,text)=>fs.writeFileSync(path.join(web,file),text)
fs.mkdirSync(web,{recursive:true})
const html=read('index.html')
 .replace(/<link rel="manifest"[^>]+>/,'')
 .replace(/<link rel="icon"[^>]+>/,'')
 .replaceAll(/\?v=[a-f0-9]+/g,'')
 .replace('<script src="./app.js"', '<script src="./bank.js" defer></script><script src="./app.js"')
 .replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\' file:; style-src \'self\' file: \'unsafe-inline\'; img-src \'self\' file: data:; connect-src \'none\'; base-uri \'none\'; form-action \'none\'">')
write('index.html',html)
const data=read('bank.json')
assert(JSON.parse(data).data.length>=1856)
write('bank.js','window.study408Bundle = '+data+';\n')
for(const f of ['app.js','touch.png','app.css'])fs.copyFileSync(path.join(root,'dist',f),path.join(web,f))
for(const m of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g))assert(fs.existsSync(path.join(web,m[1])),m[1])
const assets=path.join(root,'ios/Assets.xcassets'),icons=path.join(assets,'AppIcon.appiconset')
fs.mkdirSync(icons,{recursive:true})
const info={version:1,author:'xcode'}
fs.writeFileSync(path.join(assets,'Contents.json'),JSON.stringify({info}))
fs.writeFileSync(path.join(icons,'Contents.json'),JSON.stringify({images:[{filename:'AppIcon.png',platform:'ios',idiom:'universal',size:'1024x1024'}],info}))
const icon=fs.readFileSync(path.join(icons,'AppIcon.png'))
assert.equal(icon.readUInt32BE(16),1024)
assert.equal(icon.readUInt32BE(20),1024)
assert.equal(icon[25],2)
const pbx=fs.readFileSync(path.join(root,'ios/Study408.xcodeproj/project.pbxproj'),'utf8')
const ids=pbx.match(/\b408A[0-9A-F]{20}\b/g)
assert.equal(new Set(ids).size,20)
for(const id of ids)assert(pbx.includes(id+' = {isa')||pbx.includes(id+' = {\n      isa'),id)
console.log('iOS asset checks passed, '+new Set(ids).size+' Xcode project objects; no signing or native compilation performed.')
