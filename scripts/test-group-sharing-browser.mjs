import assert from 'node:assert/strict'
import {mkdir,writeFile,rm} from 'node:fs/promises'
import {createServer} from 'vite'
import react from '@vitejs/plugin-react'
import {chromium} from 'playwright'
import path from 'node:path'
const folder='.faith-group-smoke',base='http://127.0.0.1:9000',ns='demo-moa-default-rtdb'
async function admin(target,method,data){const response=await fetch(`${base}/${target}.json?ns=${ns}`,{method,headers:{Authorization:'Bearer owner','Content-Type':'application/json'},...(data===undefined?{}:{body:JSON.stringify(data)})});assert.ok(response.ok,await response.clone().text());return response.json()}
const owner='group-writer',member='group-reader'
await admin('','DELETE')
await admin('friendRequests/'+owner+'__'+member,'PUT',{from:owner,to:member,fromName:'작성자',toName:'친구',status:'accepted',createdAt:1,updatedAt:1})
await admin('users/'+owner+'/friendGroups/family','PUT',{name:'가족',createdAt:1,members:{[member]:true}})
await admin('friendGroupAccess/'+member+'/'+owner+'/family','PUT',true)
await admin('crossPhotos/member-public','PUT',{ownerUid:member,authorUid:member,authorName:'친구',audience:'public',caption:'구성원의 전체 공개 묵상',imageUrl:'',selectedDate:'2026-12-01',createdAt:'2026-12-01T00:00:00Z'})
await admin('users/'+owner+'/meditationEntries/shared','PUT',{authorUid:owner,authorName:'작성자',audience:'group',groupId:'family',groupName:'가족',mind:'우리 가족만의 묵상',apply:'',prayer:'',reference:'요한복음 13:34',verseText:'서로 사랑하라',selectedDate:'2026-12-01',selectedVerseNumbers:[34],createdAt:'2026-12-01T00:00:00Z',theme:'사랑'})
await mkdir(folder,{recursive:true});await mkdir('test-results/friend-groups',{recursive:true})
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
  await page.getByRole('navigation',{name:'MOA'}).getByRole('button',{name:'피드',exact:true}).click()
  await page.getByRole('button',{name:'책갈피 펼치기'}).click()
  return {page,context}
 }
 const writer=await make(owner),reader=await make(member),outsider=await make('group-outsider')
 await reader.page.getByRole('button',{name:'가족 · 작성자',exact:true}).click()
 await reader.page.getByRole('button',{name:/의 묵상 보기:.*우리 가족만의/}).waitFor()
 await reader.page.getByRole('button',{name:/의 묵상 보기:.*우리 가족만의/}).click();await reader.page.getByText('우리 가족만의 묵상',{exact:false}).waitFor()
 await reader.page.getByRole('button',{name:'묵상 닫기'}).click()
 assert.equal(await outsider.page.getByRole('button',{name:/가족/}).count(),0)
 await writer.page.getByRole('button',{name:'가족',exact:true}).click()
 await writer.page.getByRole('button',{name:/의 묵상 보기:.*구성원의 전체 공개/}).waitFor()
 await writer.page.getByRole('button',{name:/의 묵상 보기:.*우리 가족만의/}).click()
 await writer.page.getByRole('button',{name:'묵상 사진 추가 · 묵상 수정',exact:true}).click()
 await writer.page.getByRole('combobox',{name:'묵상 공개 범위'}).waitFor()
 assert.equal(await writer.page.getByRole('combobox',{name:'묵상 공개 범위'}).inputValue(),'group:family')
 await writer.page.getByRole('textbox',{name:/묵상 메모/}).fill('가족에게만 보이는 수정된 묵상')
 await writer.page.getByRole('button',{name:'저장',exact:true}).click()
 await writer.page.getByRole('heading',{name:'묵상 수정',exact:true}).waitFor({state:'hidden'})
 await reader.page.getByRole('button',{name:/의 묵상 보기:.*가족에게만/}).waitFor()
 await writer.page.getByRole('navigation',{name:'MOA'}).getByRole('button',{name:'내 기록',exact:true}).click()
 await writer.page.getByRole('tab',{name:'친구',exact:true}).click()
 assert.equal(await writer.page.getByRole('textbox',{name:'새 친구 그룹 이름'}).count(),0)
 await writer.page.getByRole('button',{name:'친구 그룹 추가'}).click()
 await writer.page.getByRole('textbox',{name:'새 친구 그룹 이름'}).fill('기도 친구')
 await writer.page.getByRole('button',{name:'만들기',exact:true}).click()
 await writer.page.getByRole('tab',{name:'기도 친구',exact:true}).waitFor()
 await writer.page.getByRole('navigation',{name:'MOA'}).getByRole('button',{name:'피드',exact:true}).click()
 await writer.page.getByRole('button',{name:'책갈피 펼치기'}).click()
 await writer.page.getByRole('button',{name:'기도 친구',exact:true}).waitFor()
 await reader.page.screenshot({path:'test-results/friend-groups/member-feed.png',fullPage:true})
 await admin('users/'+owner+'/friendGroups/family/members/'+member,'DELETE')
 await reader.page.waitForFunction(()=>!Array.from(document.querySelectorAll('.faith-book-spine')).some(b=>b.textContent.includes('가족')))
 assert.equal(await reader.page.getByRole('button',{name:/의 묵상 보기:/}).count(),0)
 await reader.page.reload();await reader.page.getByRole('navigation',{name:'MOA'}).getByRole('button',{name:'피드',exact:true}).click();await reader.page.getByRole('button',{name:'책갈피 펼치기'}).click()
 assert.equal(await reader.page.getByRole('button',{name:/가족/}).count(),0)
 assert.deepEqual(errors,[])
 console.log('Real browser: friend-tab plus group creation, realtime home group list, member-only detail, outsider exclusion, membership revocation and reload passed.')
}finally{await browser.close();await server.close();await rm(folder,{recursive:true,force:true})}
