import assert from 'node:assert/strict'
import {mkdir,writeFile,rm} from 'node:fs/promises'
import {createServer} from 'vite'
import react from '@vitejs/plugin-react'
import {chromium} from 'playwright'
const folder='.cat-avatar-smoke'
await mkdir(folder,{recursive:true});await mkdir('test-results/cat',{recursive:true})
await writeFile(folder+'/index.html','<html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="./main.tsx"></script></html>')
await writeFile(folder+'/main.tsx',`
import React,{useState}from'react';import{createRoot}from'react-dom/client';import'../src/index.css';import'../src/apps/meditation/FeedAuthor.css';import'../src/apps/meditation/PixelAvatar.css';import'../src/apps/meditation/SanctuaryCommunity.css';import'../src/apps/meditation/SanctuaryCompact.css';import{PixelAvatar}from'../src/apps/meditation/PixelAvatar';import{FeedAuthorAvatar}from'../src/apps/meditation/FeedAuthor';import{AvatarEditor}from'../src/apps/meditation/AvatarEditor';import{normalizeAvatar}from'../src/apps/meditation/sanctuaryCommunity'
const profile=normalizeAvatar({name:'AI 고양이',gender:'male',skin:1,hair:0,shirt:4,pants:3,accessory:1,hairStyle:3,topStyle:1})
function Demo(){const[editing,setEditing]=useState(false),[uid,setUid]=useState('ai02');return <main style={{padding:24,background:'var(--moa-canvas)'}}><h1>AI 전용 고양이 아바타</h1><div style={{display:'flex',gap:16,flexWrap:'wrap'}}>{[0,45,90,180,270].map(angle=><section key={angle} style={{position:'relative',width:160,height:285,border:'1px solid var(--moa-border)',borderRadius:16}}><small>{angle}°</small><div style={{position:'absolute',left:'50%',top:255}}><PixelAvatar uid="ai02" profile={profile} facing={angle} moving={false} seated={false} scale={3}/></div></section>)}</div><div style={{display:'flex',gap:16,flexWrap:'wrap'}}>{['standing','sitting','kneeling'].map(pose=><section key={pose} data-demo-pose={pose} style={{position:'relative',width:160,height:250}}><small>{pose}</small><div style={{position:'absolute',left:'50%',top:225}}><PixelAvatar uid="ai02" profile={profile} facing={335} moving={pose==='standing'} seated={false} pose={pose} scale={2.5}/></div></section>)}<section style={{position:'relative',width:160,height:250}}><small>일반 사용자 · 같은 설정</small><div style={{position:'absolute',left:'50%',top:225}}><PixelAvatar uid="ordinary" profile={profile} facing={335} moving={false} seated={false} scale={2.5}/></div></section><section style={{position:'relative',width:160,height:250}}><small>여성 고양이</small><div style={{position:'absolute',left:'50%',top:225}}><PixelAvatar uid="ai03" profile={{...profile,gender:'female'}} facing={335} moving={false} seated={false} scale={2.5}/></div></section></div><div data-portrait="small" style={{width:32,height:32}}><FeedAuthorAvatar photo={{id:'example',ownerUid:'ai02',authorName:'AI',imageUrl:'',caption:'',selectedDate:''}} profile={profile}/></div><div className="faith-author-heading" data-portrait="large"><FeedAuthorAvatar photo={{id:'example',ownerUid:'ai02',authorName:'AI',imageUrl:'',caption:'',selectedDate:''}} profile={profile}/></div><button onClick={()=>{setUid('ai02');setEditing(true)}}>AI 편집</button><button onClick={()=>{setUid('ordinary');setEditing(true)}}>일반 편집</button>{editing&&<AvatarEditor uid={uid} profile={profile} onClose={()=>setEditing(false)} onSave={async value=>{window.saved=value}}/>}</main>}
createRoot(document.getElementById('root')).render(<Demo/>)
`)
const server=await createServer({configFile:false,root:process.cwd(),plugins:[react()],server:{host:'127.0.0.1',port:4191,strictPort:true}});await server.listen()
const browser=await chromium.launch({headless:true,executablePath:process.env.MOA_BROWSER_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({viewport:{width:1100,height:900}}),errors=[];page.on('pageerror',error=>errors.push(error.message));await page.goto('http://127.0.0.1:4191/'+folder+'/index.html')
 await page.locator('[data-cat=true]').first().waitFor()
 await page.screenshot({path:'test-results/cat/rotation-and-poses.png',fullPage:true})
 assert.equal(await page.locator('.faith-author-avatar [data-cat=true]').count(),2)
 for(const size of ['small','large']){
  const outer=await page.locator('[data-portrait='+size+'] .faith-author-avatar').boundingBox()
  const face=await page.locator('[data-portrait='+size+'] .pixel-cat-face').boundingBox()
  assert.ok(face.y>=outer.y&&face.y+face.height<=outer.y+outer.height,'cat eyes visible inside '+size+' portrait')
 }

 await page.getByRole('button',{name:'AI 편집',exact:true}).click()
 const dialog=page.getByRole('dialog',{name:'나의 캐릭터'})
 await dialog.locator('[data-cat=true]').waitFor()
 assert.equal(await dialog.getByRole('combobox').count(),0)
 assert.equal(await dialog.getByRole('button',{name:'아바타 랜덤 생성'}).count(),0)
 assert.equal(await dialog.getByRole('group',{name:'샘플 캐릭터 선택'}).count(),0)
 await dialog.getByRole('button',{name:'캐릭터 오른쪽으로 회전'}).click()
 await page.screenshot({path:'test-results/cat/ai-editor.png',fullPage:true})
 await dialog.getByRole('button',{name:'캐릭터 저장',exact:true}).click()
 const saved=await page.evaluate(()=>window.saved)
 assert.equal(saved.uid,undefined);assert.equal(saved.cat,undefined)
 await page.getByRole('button',{name:'일반 편집',exact:true}).click()
 await page.getByRole('dialog').getByRole('combobox',{name:/액세서리/}).waitFor()
 assert.equal(await page.getByRole('dialog').locator('[data-cat=true]').count(),0)
 assert.deepEqual(errors,[])
 console.log('Cat avatar: five rotation angles, standing/sitting/kneeling, public author badge, AI-only fixed editor preview, save without identity fields, ordinary editor excluded.')
}finally{await browser.close();await server.close();await rm(folder,{recursive:true,force:true})}
