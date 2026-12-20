import assert from 'node:assert/strict'
import {mkdir,writeFile,rm} from 'node:fs/promises'
import {createServer} from 'vite'
import react from '@vitejs/plugin-react'
import {chromium} from 'playwright'
import path from 'node:path'
const folder='.faith-admin-smoke',base='http://127.0.0.1:9000',ns='demo-moa-default-rtdb'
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
`)
await writeFile(folder+'/main.tsx',`import React from 'react';import{createRoot}from'react-dom/client';import'../src/index.css';import{MeditationApp}from'../src/apps/meditation/MeditationApp';createRoot(document.getElementById('root')).render(<MeditationApp/>)`)
const shim=path.resolve(folder,'firebase.ts')
const server=await createServer({configFile:false,root:process.cwd(),plugins:[{name:'smoke-root-theme',transformIndexHtml:{order:'pre',handler:async html=>html.replace('__MOA_ROOT_THEME__',await (await import('node:fs/promises')).readFile('src/assets/faith/brand.css','utf8'))}},react()],optimizeDeps:{entries:[folder+'/index.html']},resolve:{alias:[{find:/.*services\/faithSession$/,replacement:shim},{find:/.*services\/firebase$/,replacement:shim}]},server:{host:'127.0.0.1',port:4190,strictPort:true}})
await server.listen()
const browser=await chromium.launch({headless:true,executablePath:process.env.MOA_BROWSER_PATH||'/usr/bin/chromium'})
try{
 await admin('crossPhotos','PUT',{'public-card':{...original,ownerUid:'public-author',authorUid:'public-author',caption:'공개된 묵상',createdAt:new Date(now).toISOString()}})
 for(const [uid,audience,mind,groupId,groupName] of [['private-author','private','관리자만 읽는 비밀 묵상','',''],['closed-author','group','가입하지 않은 그룹 묵상','closed','닫힌 모임']]){
  await admin('users/'+uid+'/meditationEntries/entry','PUT',{authorUid:uid,authorName:'원작성자',audience,mind,apply:'',prayer:'',reference:'요한복음 3:16',verseText:'말씀',createdAt:new Date(now).toISOString(),selectedDate:'2026-12-12',groupId,groupName});await admin('faithDevotionAuthors/'+uid,'PUT',true)
 }
 const context=await browser.newContext({viewport:{width:390,height:850}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await context.route(/moa-gj|raw\.githubusercontent\.com|cloudfunctions\.net/,r=>r.abort())
 async function enter(actor){await page.goto(`http://127.0.0.1:4190/${folder}/index.html?actor=${actor}`);await page.getByRole('navigation',{name:'MOA'}).getByRole('button',{name:'피드',exact:true}).click();await page.getByRole('button',{name:/묵상 보기: 공개된 묵상/}).waitFor()}
 await enter('ai02');await page.getByRole('button',{name:/묵상 보기: .*관리자만 읽는 비밀 묵상/}).waitFor();await page.getByRole('button',{name:/묵상 보기: .*가입하지 않은 그룹 묵상/}).waitFor()
 await page.getByRole('button',{name:'책갈피 펼치기'}).click();await page.getByRole('button',{name:'닫힌 모임 · 원작성자',exact:true}).click();assert.equal(await page.locator('.faith-gallery-tile').count(),1);await page.getByRole('button',{name:/묵상 보기: .*가입하지 않은 그룹 묵상/}).waitFor();await page.getByRole('button',{name:'전체 글',exact:true}).click()
 await page.getByRole('button',{name:/묵상 보기: .*관리자만 읽는 비밀 묵상/}).click();const detail=page.getByRole('dialog',{name:'나눔 상세',exact:true});await detail.getByText(/나만 보기 묵상/).waitFor();assert.equal(await detail.getByRole('button',{name:/묵상 수정/}).count(),0);await page.screenshot({path:'test-results/feed-pins/admin-private.png',fullPage:false});await page.getByRole('button',{name:'묵상 닫기'}).click()
 assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('관리자만 읽는 비밀 묵상')),false)
 await enter('ordinary-reader');assert.equal(await page.getByRole('button',{name:/묵상 보기: .*관리자만 읽는 비밀 묵상/}).count(),0);assert.equal(await page.getByRole('button',{name:/묵상 보기: .*가입하지 않은 그룹 묵상/}).count(),0);await page.getByRole('button',{name:'책갈피 펼치기'}).click();assert.equal(await page.getByRole('button',{name:'닫힌 모임 · 원작성자',exact:true}).count(),0)
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[])
 console.log('Admin feed: private and nonmember-group source reads, group selection, read-only controls, no public-cache export, account-switch cleanup and ordinary viewer isolation passed.')
}finally{await browser.close();await server.close();await rm(folder,{recursive:true,force:true})}
