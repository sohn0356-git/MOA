import assert from 'node:assert/strict'
import {mkdir,writeFile,rm} from 'node:fs/promises'
import {createServer} from 'vite'
import react from '@vitejs/plugin-react'
import {chromium} from 'playwright'
import path from 'node:path'
const folder='.faith-pin-smoke',base='http://127.0.0.1:9000',ns='demo-moa-default-rtdb'
async function admin(target,method,data){const response=await fetch(`${base}/${target}.json?ns=${ns}`,{method,headers:{Authorization:'Bearer owner','Content-Type':'application/json'},...(data===undefined?{}:{body:JSON.stringify(data)})});assert.ok(response.ok,await response.clone().text());return response.json()}
const now=Date.now(),owner='pin-author'
const original={ownerUid:owner,authorUid:owner,authorName:'이웃',audience:'public',imageUrl:'/icons/chapel-v1-192.png',selectedDate:'2026-12-01',expiresAt:new Date(now+86400000).toISOString()}
const photos={'pin-new':{...original,caption:'새로운 묵상',createdAt:new Date(now-60000).toISOString()},'pin-old':{...original,caption:'먼저 작성한 묵상',createdAt:new Date(now-120000).toISOString()}}
await admin('','DELETE');await admin('crossPhotos','PUT',photos)
await mkdir(folder,{recursive:true});await mkdir('test-results/feed-pins',{recursive:true})
await writeFile(folder+'/index.html','<html lang="ko"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="./main.tsx"></script></html>')
await writeFile(folder+'/firebase.ts',`
import {initializeApp} from 'firebase/app';import {getDatabase,connectDatabaseEmulator,ref,set,serverTimestamp} from 'firebase/database';import {getStorage} from 'firebase/storage'
const uid=new URLSearchParams(location.search).get('actor')||'pin-viewer'
const app=initializeApp({apiKey:'demo-key',projectId:'demo-moa',authDomain:'localhost',storageBucket:'demo-moa.appspot.com',databaseURL:'https://demo-moa-default-rtdb.firebaseio.com'}),db=getDatabase(app)
connectDatabaseEmulator(db,'127.0.0.1',9000,{mockUserToken:{sub:uid,user_id:uid}})
const auth={currentUser:{uid,email:uid+'@demo.test',displayName:uid},app}
export const getFaithAuth=()=>auth,getFirebaseAuth=()=>auth,getFaithDb=()=>db,getRealtimeDb=()=>db,getFirebaseApp=()=>app,getFaithStorage=()=>getStorage(app),getFirebaseStorage=()=>getStorage(app),getFirebaseConfigError=()=>null,getMissingFirebaseConfigKeys=()=>[],isFirebaseConfigured=()=>true,getAiActivityAuth=()=>auth,setFaithAiActivity=()=>{}
window.forcePin=async()=>{try{await set(ref(db,'faithFeedPins/pin-old'),{pinnedAt:serverTimestamp(),pinnedBy:uid,ownerUid:'pin-author'});return 'allowed'}catch(error){return error.code}}
`)
await writeFile(folder+'/main.tsx',`import React from 'react';import{createRoot}from'react-dom/client';import'../src/index.css';import{MeditationApp}from'../src/apps/meditation/MeditationApp';createRoot(document.getElementById('root')).render(<MeditationApp/>)`)
const shim=path.resolve(folder,'firebase.ts')
const server=await createServer({configFile:false,root:process.cwd(),plugins:[react()],resolve:{alias:[{find:/.*services\/faithSession$/,replacement:shim},{find:/.*services\/firebase$/,replacement:shim}]},server:{host:'127.0.0.1',port:4190,strictPort:true}})
await server.listen()
const browser=await chromium.launch({headless:true,executablePath:process.env.MOA_BROWSER_PATH||'/usr/bin/chromium'})
try{
 const errors=[],make=async actor=>{
  const context=await browser.newContext({viewport:{width:390,height:850}})
  await context.route(/moa-gj|raw\.githubusercontent\.com|cloudfunctions\.net/,route=>route.abort())
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await page.goto(`http://127.0.0.1:4190/${folder}/index.html?actor=${actor}`)
  await page.getByRole('button',{name:'피드',exact:true}).click();await page.getByRole('button',{name:/묵상 보기: 새로운 묵상/}).waitFor();return {context,page}
 }
 const ai=await make('ai02'),viewer=await make('pin-viewer')
 await ai.page.getByRole('button',{name:/묵상 보기: 먼저 작성한 묵상/}).click()
 await ai.page.getByLabel('더보기',{exact:true}).click()
 const pin=ai.page.getByRole('button',{name:'날짜 상단에 고정',exact:true});await pin.click()
 await ai.page.getByRole('button',{name:'고정 해제',exact:true}).waitFor()
 await viewer.page.waitForFunction(()=>document.querySelector('.faith-gallery-item button')?.getAttribute('aria-label')?.includes('먼저 작성한 묵상'))
 assert.equal(await viewer.page.getByRole('img',{name:'고정된 묵상',exact:true}).count(),1)
 assert.notEqual(await viewer.page.evaluate(()=>window.forcePin()),'allowed')
 await viewer.page.reload();await viewer.page.getByRole('button',{name:'피드',exact:true}).click()
 await viewer.page.waitForFunction(()=>document.querySelector('.faith-gallery-item button')?.getAttribute('aria-label')?.includes('먼저 작성한 묵상'))
 await viewer.page.getByRole('button',{name:/묵상 보기: 먼저 작성한 묵상/}).click()
 assert.equal(await viewer.page.getByLabel('더보기',{exact:true}).count(),0)
 await viewer.page.getByRole('button',{name:'묵상 닫기'}).click()
 await viewer.page.screenshot({path:'test-results/feed-pins/viewer-pinned.png',fullPage:true})
 await ai.page.getByRole('button',{name:'고정 해제',exact:true}).click()
 await viewer.page.waitForFunction(()=>document.querySelector('.faith-gallery-item button')?.getAttribute('aria-label')?.includes('새로운 묵상'))
 assert.equal(await viewer.page.getByRole('img',{name:'고정된 묵상',exact:true}).count(),0)
 assert.deepEqual(await admin('crossPhotos','GET'),photos)
 assert.deepEqual(errors,[])
 console.log('Two emulator browser clients: AI pins/unpins another author, viewer updates live and after reload, ordinary forged write denied, owner actions hidden, original posts unchanged.')
 await ai.context.close();await viewer.context.close()
}finally{await browser.close();await server.close();await rm(folder,{recursive:true,force:true})}
