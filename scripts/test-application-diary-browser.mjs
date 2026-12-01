import assert from 'node:assert/strict'
import {mkdir,writeFile,rm} from 'node:fs/promises'
import {createServer} from 'vite'
import react from '@vitejs/plugin-react'
import {chromium} from 'playwright'
import path from 'node:path'
const folder='.faith-diary-smoke',base='http://127.0.0.1:9000',ns='demo-moa-default-rtdb'
async function admin(target,method,data){const response=await fetch(`${base}/${target}.json?ns=${ns}`,{method,headers:{Authorization:'Bearer owner','Content-Type':'application/json'},...(data===undefined?{}:{body:JSON.stringify(data)})});assert.ok(response.ok,await response.clone().text());return response.json()}
const owner='group-writer',member='group-reader'
await admin('','DELETE')
await admin('friendRequests/'+owner+'__'+member,'PUT',{from:owner,to:member,fromName:'작성자',toName:'친구',status:'accepted',createdAt:1,updatedAt:1})
await admin('users/'+owner+'/friendGroups/family','PUT',{name:'가족',createdAt:1,members:{[member]:true}})
await admin('friendGroupAccess/'+member+'/'+owner+'/family','PUT',true)
await admin('crossPhotos/member-public','PUT',{ownerUid:member,authorUid:member,authorName:'친구',audience:'public',caption:'구성원의 전체 공개 묵상',imageUrl:'',selectedDate:'2026-12-01',createdAt:'2026-12-01T00:00:00Z'})
await admin('users/'+owner+'/meditationEntries/shared','PUT',{authorUid:owner,authorName:'작성자',audience:'group',groupId:'family',groupName:'가족',mind:'우리 가족만의 묵상',apply:'',prayer:'',reference:'요한복음 13:34',verseText:'서로 사랑하라',selectedDate:'2026-12-01',selectedVerseNumbers:[34],createdAt:'2026-12-01T00:00:00Z',theme:'사랑'})
await mkdir(folder,{recursive:true});await mkdir('test-results/application-diary',{recursive:true})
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
const server=await createServer({configFile:false,root:process.cwd(),plugins:[react()],resolve:{alias:[{find:/.*services\/faithSession$/,replacement:shim},{find:/.*services\/firebase$/,replacement:shim}]},server:{host:'127.0.0.1',port:4190,strictPort:true}})
await server.listen()
const browser=await chromium.launch({headless:true,executablePath:process.env.MOA_BROWSER_PATH||'/usr/bin/chromium'})
try{
 const errors=[],make=async actor=>{
  const context=await browser.newContext({viewport:{width:390,height:850}})
  await context.route(/moa-gj|raw\.githubusercontent\.com|cloudfunctions\.net/,route=>route.abort())
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await page.goto('http://127.0.0.1:4190/'+folder+'/index.html?actor='+actor)
  const nav=page.getByRole('navigation',{name:'MOA'});await nav.getByRole('button',{name:'묵상',exact:true}).click();await page.getByRole('navigation',{name:'묵상과 적용일기'}).getByRole('button',{name:'적용일기',exact:true}).click();return{page,context}
 }
 const writer=await make(owner),reader=await make(member)
 assert.equal(await writer.page.getByRole('tab',{name:'함께 기도'}).count(),0)
 await writer.page.getByRole('button',{name:'일기 쓰기'}).click();await writer.page.getByLabel('적용일기 제목').fill('먼저 건넨 안부');await writer.page.getByLabel('적용일기 날짜').fill('2026-11-30');await writer.page.getByLabel('적용일기 내용').fill('먼저 안부를 물었다.\n작은 적용의 기록');await writer.page.getByRole('button',{name:'일기 저장',exact:true}).click()
 await writer.page.getByRole('button',{name:'2026-11-30 적용일기 수정',exact:true}).waitFor()
 assert.equal(await reader.page.getByText('먼저 안부를 물었다.',{exact:false}).count(),0)
 await writer.page.reload();await writer.page.getByRole('navigation',{name:'MOA'}).getByRole('button',{name:'묵상',exact:true}).click();await writer.page.getByRole('navigation',{name:'묵상과 적용일기'}).getByRole('button',{name:'적용일기',exact:true}).click()
 await writer.page.getByRole('button',{name:'2026-11-30 적용일기 수정',exact:true}).click();assert.equal(await writer.page.getByLabel('적용일기 제목').inputValue(),'먼저 건넨 안부');await writer.page.getByLabel('적용일기 제목').fill('이어가는 실천');await writer.page.getByLabel('적용일기 내용').fill('실천을 이어갔다.');await writer.page.getByRole('button',{name:'일기 저장',exact:true}).click();await writer.page.locator('.application-diary-entry p').filter({hasText:'실천을 이어갔다.'}).waitFor()
 await writer.page.getByRole('button',{name:'일기 쓰기',exact:true}).waitFor();await writer.page.getByRole('heading',{name:'이어가는 실천',exact:true}).waitFor();assert.equal(await writer.page.locator('.application-diary-entry').first().evaluate(node=>getComputedStyle(node).borderRadius),'2px');await writer.page.screenshot({path:'test-results/application-diary/mobile.png',fullPage:true})
 assert.equal(await writer.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
 await writer.page.getByRole('navigation',{name:'MOA'}).getByRole('button',{name:'내 기록',exact:true}).click()
 await writer.page.getByRole('tab',{name:'적용',exact:true}).click()
 await writer.page.getByRole('heading',{name:'이어가는 실천',exact:true}).waitFor()
 assert.equal(await writer.page.getByRole('tab',{name:'기도',exact:true}).count(),0)
 assert.equal(await writer.page.getByRole('region',{name:'주간 달력'}).count(),0)
 await writer.page.waitForFunction(()=>document.querySelector('.faith-profile-counts>div:nth-child(3) strong')?.textContent==='1')
 writer.page.on('dialog',dialog=>dialog.accept());await writer.page.getByRole('button',{name:'2026-11-30 적용일기 삭제',exact:true}).click();await writer.page.locator('.application-diary-entry p').filter({hasText:'실천을 이어갔다.'}).waitFor({state:'hidden'})
 assert.deepEqual(errors,[]);console.log('Application diary: renamed navigation, date/body create, private accounts, reload persistence, edit/delete and mobile layout passed.')
}finally{await browser.close();await server.close();await rm(folder,{recursive:true,force:true})}
