import assert from 'node:assert/strict'
import {mkdir,writeFile,rm} from 'node:fs/promises'
import {createServer} from 'vite'
import react from '@vitejs/plugin-react'
import {chromium} from 'playwright'
import path from 'node:path'
const folder='.faith-comment-smoke',base='http://127.0.0.1:9000',ns='demo-moa-default-rtdb'
async function admin(target,method,data){const response=await fetch(`${base}/${target}.json?ns=${ns}`,{method,headers:{Authorization:'Bearer owner','Content-Type':'application/json'},...(data===undefined?{}:{body:JSON.stringify(data)})});assert.ok(response.ok,await response.clone().text());return response.json()}
const now=Date.now(),owner='pin-author'
const original={ownerUid:owner,authorUid:owner,authorName:'서윤',sourceType:'devotion',sourceEntryId:'entry1',audience:'public',imageUrl:'',selectedDate:'2026-12-10',expiresAt:new Date(now+86400000).toISOString()}
const photos={'pin-new':{...original,caption:'새로운 묵상\n'+('오늘 말씀을 함께 나눕니다.\n'.repeat(35)),createdAt:new Date(now-60000).toISOString()}}
await admin('','DELETE');await admin('crossPhotos','PUT',photos)
await admin('users/'+owner+'/meditationEntries/entry1','PUT',{audience:'public',mind:'오늘 말씀을 함께 나눕니다',authorUid:owner})
await mkdir(folder,{recursive:true});await mkdir('test-results/devotion-comments',{recursive:true})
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
 const errors=[],make=async actor=>{
  const context=await browser.newContext({viewport:{width:390,height:850}})
  await context.route(/moa-gj|raw\.githubusercontent\.com|cloudfunctions\.net/,route=>route.abort())
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await page.goto(`http://127.0.0.1:4190/${folder}/index.html?actor=${actor}`)
  await page.getByRole('button',{name:'피드',exact:true}).click();await page.getByRole('button',{name:/묵상 보기: 새로운 묵상/}).click()
  return{context,page}
 }
 const viewer=await make('comment-reader'),page=viewer.page
 const trigger=page.getByRole('button',{name:'댓글 보기',exact:true});await trigger.click()
 const input=page.getByRole('textbox',{name:'묵상 댓글 입력'});await input.waitFor();assert.equal(await input.evaluate(node=>document.activeElement===node),true);assert.equal(await trigger.getAttribute('aria-expanded'),'true')
 await page.waitForTimeout(400);const bounds=await input.boundingBox();assert.ok(bounds.y>=0&&bounds.y+bounds.height<=850,'editor visibly revealed in dialog')
 assert.ok(await page.getByText('서윤님에게 댓글',{exact:true}).isVisible());await page.screenshot({path:'test-results/devotion-comments/reveal.png',fullPage:false})
 await input.fill('서윤님, 말씀 나눠주셔서 감사합니다.');await page.getByRole('button',{name:'댓글 등록',exact:true}).click();await page.getByText('댓글을 남겼어요.',{exact:true}).waitFor();assert.equal(await input.inputValue(),'')
 const saved=await admin('crossPhotoComments/pin-new','GET');assert.equal(Object.values(saved).length,1);assert.equal(Object.values(saved)[0].authorUid,'comment-reader')
 const notices=await admin('faithNotifications/'+owner,'GET');assert.ok(Object.values(notices||{}).some(n=>n.kind==='comment'))

 const parent=Object.values(saved)[0],parentId=Object.keys(saved)[0]
 const writer=await make(owner);await writer.page.getByRole('button',{name:'댓글 보기',exact:true}).click();await writer.page.getByText('서윤님, 말씀 나눠주셔서 감사합니다.',{exact:true}).waitFor()
 await writer.page.getByRole('button',{name:parent.authorName+'님 댓글에 답글',exact:true}).click();await writer.page.getByRole('textbox',{name:'묵상 댓글 입력'}).fill('첫 번째 답글입니다.');await writer.page.getByRole('button',{name:'답글 등록',exact:true}).click();await viewer.page.getByText('첫 번째 답글입니다.',{exact:true}).waitFor()
 assert.ok((await admin('faithNotifications/comment-reader','GET'))[Object.keys(await admin('faithNotifications/comment-reader','GET'))[0]].kind==='reply')
 const third=await make('reply-third');await third.page.getByRole('button',{name:'댓글 보기',exact:true}).click();await third.page.getByRole('button',{name:parent.authorName+'님 댓글에 답글',exact:true}).click();await third.page.getByRole('textbox',{name:'묵상 댓글 입력'}).fill('또 다른 이웃의 답글입니다.');await third.page.getByRole('button',{name:'답글 등록',exact:true}).click();await third.page.getByText('답글을 남겼어요.',{exact:true}).waitFor()
 const after=await admin('crossPhotoComments/pin-new','GET'),replies=Object.values(after).filter(c=>c.parentCommentId===parentId);assert.equal(replies.length,2);assert.ok(replies.every(c=>c.replyToUid==='comment-reader'))
 assert.equal(Object.values(await admin('faithNotifications/comment-reader','GET')).filter(n=>n.kind==='reply').length,2)
 assert.equal(Object.values(await admin('faithNotifications/'+owner,'GET')).filter(n=>n.kind==='comment').length,2)
 await viewer.page.getByText('또 다른 이웃의 답글입니다.',{exact:true}).waitFor();assert.equal(await viewer.page.locator('.faith-comments>article[data-reply=true]').count(),2)
 const inputBox=await viewer.page.getByRole('textbox',{name:'묵상 댓글 입력'}).boundingBox(),lastReply=await viewer.page.getByText('또 다른 이웃의 답글입니다.',{exact:true}).boundingBox();assert.ok(inputBox.y>=lastReply.y+lastReply.height,'composer is below existing replies')
 await viewer.page.getByRole('textbox',{name:'묵상 댓글 입력'}).scrollIntoViewIfNeeded();await viewer.page.screenshot({path:'test-results/devotion-comments/thread.png',fullPage:false})
 await viewer.page.getByRole('button',{name:'묵상 닫기',exact:true}).click();await viewer.page.getByRole('button',{name:/^알림/}).click();await viewer.page.getByRole('dialog',{name:'알림',exact:true}).getByRole('button').filter({hasText:'댓글에 답글이 달렸어요'}).first().click();await viewer.page.getByRole('dialog',{name:'피드 사진 원본',exact:true}).getByText('첫 번째 답글입니다.',{exact:true}).waitFor();assert.equal(await viewer.page.getByRole('textbox',{name:'묵상 댓글 입력'}).evaluate(node=>document.activeElement===node),true)
 await viewer.page.reload();await viewer.page.getByRole('button',{name:'피드',exact:true}).click();await viewer.page.getByRole('button',{name:/묵상 보기: 새로운 묵상/}).click();await viewer.page.getByRole('button',{name:'댓글 보기',exact:true}).click();await viewer.page.getByText('첫 번째 답글입니다.',{exact:true}).waitFor()
 viewer.page.once('dialog',dialog=>dialog.accept('감사합니다. 함께 기도해요.'));await viewer.page.getByRole('button',{name:'수정',exact:true}).click();await writer.page.getByText('감사합니다. 함께 기도해요.',{exact:true}).waitFor()
 await viewer.page.getByRole('button',{name:'삭제',exact:true}).click();await writer.page.getByText('감사합니다. 함께 기도해요.',{exact:true}).waitFor({state:'hidden'});assert.equal(Object.keys(await admin('crossPhotoComments/pin-new','GET')).length,2);await viewer.page.getByText('첫 번째 답글입니다.',{exact:true}).waitFor()
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[])
 console.log('Devotion comments: text-only long post, visible focus/reveal, author-addressed editor, persist/reload/owner realtime, notification, replies/thread placement, exact recipient and post-owner notices, inbox opening/focus, own edit/delete/orphan preservation and no overflow passed.')
}finally{await browser.close();await server.close();await rm(folder,{recursive:true,force:true})}
