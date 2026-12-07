import assert from 'node:assert/strict'
import {mkdir,writeFile,rm} from 'node:fs/promises'
import {createServer} from 'vite'
import react from '@vitejs/plugin-react'
import {chromium} from 'playwright'
import path from 'node:path'
const folder='.faith-garden-drag-smoke',base='http://127.0.0.1:9000',ns='demo-moa-default-rtdb'
async function admin(target,method,data){const response=await fetch(`${base}/${target}.json?ns=${ns}`,{method,headers:{Authorization:'Bearer owner','Content-Type':'application/json'},...(data===undefined?{}:{body:JSON.stringify(data)})});assert.ok(response.ok,await response.clone().text());return response.json()}
const owner='drag-writer',member='drag-0'
await admin('','DELETE')
for(const [index,name] of ['서윤','다은','준호','지우','민서','도윤','하린','수아','지훈'].entries())await admin('friendRequests/'+owner+'__drag-'+index,'PUT',{from:owner,to:'drag-'+index,fromName:'나',toName:name,status:'accepted',createdAt:1,updatedAt:1})
await admin('users/'+owner+'/friendGroups/family','PUT',{name:'우리 모임',createdAt:1})
await admin('users/'+owner+'/friendGroups/young','PUT',{name:'청년부',createdAt:1})
await mkdir(folder,{recursive:true});await mkdir('test-results/garden-drag',{recursive:true})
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
 const errors=[],context=await browser.newContext({viewport:{width:390,height:850},isMobile:true,hasTouch:true}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message))
 await context.route(/moa-gj|raw\.githubusercontent\.com|cloudfunctions\.net/,route=>route.abort())
 await page.goto('http://127.0.0.1:4190/'+folder+'/index.html?actor='+owner)
 await page.getByRole('navigation',{name:'MOA'}).getByRole('button',{name:'내 기록',exact:true}).click();await page.getByRole('tab',{name:'친구',exact:true}).click()
 await page.getByRole('button',{name:'서윤 아바타 이동'}).waitFor();assert.equal(await page.getByRole('button',{name:'서윤 아바타 이동'}).isDisabled(),false)
 await page.getByRole('tab',{name:'우리 모임',exact:true}).click()
 await page.locator('.garden-picker').evaluate(node=>{node.style.scrollMarginTop='90px';node.scrollIntoView({block:'start'})})
 const touch=await context.newCDPSession(page),third=await page.locator('[data-friend-id="drag-2"]').boundingBox()
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:third.x+30,y:third.y+third.height-5}]})
 for(let i=1;i<=8;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:third.x+30-i*18,y:third.y+third.height-5}]})
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await page.waitForFunction(()=>document.querySelector('.garden-friend-tray').scrollLeft>0)
 assert.equal(await admin('users/'+owner+'/friendGroups/family/members/drag-2','GET'),null)
 await page.locator('.garden-friend-tray').evaluate(node=>{node.scrollLeft=0})
 async function frame(name){
  await page.locator('.garden-picker').evaluate(node=>{node.style.scrollMarginTop='90px';node.scrollIntoView({block:'start'})})
  await page.getByRole('button',{name:name+' 아바타 이동'}).scrollIntoViewIfNeeded()
  const button=await page.getByRole('button',{name:name+' 아바타 이동'}).boundingBox(),target=await page.locator('.garden-viewport').boundingBox();return{from:{x:button.x+button.width/2,y:button.y+button.height/2},to:{x:target.x+target.width*.55,y:target.y+Math.min(target.height*.35,180)}}
 }
 let p=await frame('서윤');await page.mouse.move(p.from.x,p.from.y);await page.mouse.down();await page.mouse.move(1,p.from.y,{steps:8});await page.mouse.up();assert.equal(await admin('users/'+owner+'/friendGroups/family/members/'+member,'GET'),null)
 p=await frame('서윤');await page.mouse.move(p.from.x,p.from.y);await page.mouse.down();await page.mouse.move(p.to.x,p.to.y,{steps:18});await page.locator('.garden-drop-marker').waitFor();await page.screenshot({path:'test-results/garden-drag/picking-up.png',fullPage:false});await page.mouse.up()
 await page.locator('[data-friend-id="drag-0"][data-added=true]').waitFor();await page.getByRole('button',{name:'서윤 아바타',exact:true}).waitFor();assert.equal(await admin('users/'+owner+'/friendGroups/family/members/'+member,'GET'),true);assert.equal(await admin('friendGroupAccess/'+member+'/'+owner+'/family','GET'),true)
 assert.equal(await page.getByRole('button',{name:'서윤 아바타 이동'}).isDisabled(),false)
 assert.equal(await page.locator('.garden-friend-tray').evaluate(node=>node.scrollWidth>node.clientWidth),true)
 const appearance=await page.getByRole('button',{name:'서윤 아바타 이동'}).evaluate(node=>({border:getComputedStyle(node).borderTopWidth,background:getComputedStyle(node).backgroundColor,shadow:getComputedStyle(node).boxShadow}))
 assert.deepEqual(appearance,{border:'0px',background:'rgba(0, 0, 0, 0)',shadow:'none'});assert.ok((await page.locator('.garden-picker').boundingBox()).height<100)
 await page.locator('.garden-friend-tray').evaluate(node=>{node.scrollLeft=0})
 const first=await page.getByRole('button',{name:'서윤 아바타 이동'}).boundingBox(),last=await page.getByRole('button',{name:'준호 아바타 이동'}).boundingBox()
 await page.mouse.move(first.x+29,first.y+29);await page.mouse.down();await page.mouse.move(last.x+29,last.y+29,{steps:10});await page.mouse.up()
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('.garden-tray-friend')).slice(0,3).map(node=>node.dataset.friendId).join(',')==='drag-1,drag-2,drag-0')
 assert.deepEqual((await admin('users/'+owner+'/friendOrder','GET')).slice(0,3),['drag-1','drag-2','drag-0'])
 await page.waitForFunction(()=>!document.querySelector('[data-friend-id="drag-1"] button').disabled)
 const mobileFrom=await page.getByRole('button',{name:'다은 아바타 이동'}).boundingBox(),mobileTo=await page.getByRole('button',{name:'준호 아바타 이동'}).boundingBox()
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:mobileFrom.x+29,y:mobileFrom.y+29}]})
 for(let i=1;i<=8;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:mobileFrom.x+29+(mobileTo.x-mobileFrom.x)*i/8,y:mobileFrom.y+29}]})
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('.garden-tray-friend')).slice(0,3).map(node=>node.dataset.friendId).join(',')==='drag-2,drag-1,drag-0')
 assert.equal(await admin('users/'+owner+'/friendGroups/family/members/drag-1','GET'),null)
 assert.equal(await admin('users/'+owner+'/friendGroups/family/members/'+member,'GET'),true)
 assert.equal(await page.getByText('친구 초대',{exact:true}).count(),0);assert.equal(await page.getByText('마당으로 끌기',{exact:true}).count(),0)
 await page.getByRole('button',{name:'전체보기',exact:true}).click();const dialog=page.getByRole('dialog',{name:'친구',exact:true})
 assert.equal(await dialog.locator('.garden-friend-count').innerText(),'9');assert.equal(await dialog.getByRole('searchbox',{name:'친구 이름 검색'}).getAttribute('placeholder'),null);assert.equal(await dialog.locator('.garden-friend-search svg').count(),1)
 assert.equal(await dialog.locator('.garden-all-friends').evaluate(node=>node.scrollHeight>node.clientHeight),true)
 await dialog.locator('.garden-all-friends').evaluate(node=>{node.scrollTop=300})
 await dialog.getByRole('searchbox',{name:'친구 이름 검색'}).fill('없는 이름');await dialog.getByText('검색 결과가 없어요.',{exact:true}).waitFor()
 await dialog.getByRole('searchbox',{name:'친구 이름 검색'}).fill('준호');assert.equal(await dialog.locator('.garden-modal-friend').count(),1)
 await page.screenshot({path:'test-results/garden-drag/search.png',fullPage:false})
 await dialog.getByRole('button',{name:'준호 그룹에 추가',exact:true}).click();await dialog.getByRole('button',{name:'준호 그룹에서 빼기',exact:true}).waitFor();assert.equal(await admin('users/'+owner+'/friendGroups/family/members/drag-2','GET'),true);await dialog.getByRole('button',{name:'준호 그룹에서 빼기',exact:true}).click();await dialog.getByRole('button',{name:'준호 그룹에 추가',exact:true}).waitFor();assert.equal(await admin('friendGroupAccess/drag-2/'+owner+'/family','GET'),null);await dialog.getByRole('button',{name:'친구 닫기',exact:true}).click();await dialog.waitFor({state:'hidden'})
 await page.getByRole('tab',{name:'청년부',exact:true}).click();p=await frame('다은')
 const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p.from]})
 for(let i=1;i<=14;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.from.x+(p.to.x-p.from.x)*i/14,y:p.from.y+(p.to.y-p.from.y)*i/14}]})
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.locator('[data-friend-id="drag-1"][data-added=true]').waitFor();assert.equal(await admin('users/'+owner+'/friendGroups/young/members/drag-1','GET'),true)
 await page.screenshot({path:'test-results/garden-drag/mobile.png',fullPage:false});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
 await page.reload();await page.getByRole('navigation',{name:'MOA'}).getByRole('button',{name:'내 기록',exact:true}).click();await page.getByRole('tab',{name:'친구',exact:true}).click();await page.getByRole('tab',{name:'청년부',exact:true}).click();await page.getByRole('button',{name:'다은 아바타',exact:true}).waitFor();await page.waitForFunction(()=>Array.from(document.querySelectorAll('.garden-tray-friend')).slice(0,3).map(node=>node.dataset.friendId).join(',')==='drag-2,drag-1,drag-0')
 const savedOrder=await admin('users/'+owner+'/friendOrder','GET')
 async function liftOut(mode){
  await page.locator('.garden-picker').evaluate(node=>{node.style.scrollMarginTop='90px';node.scrollIntoView({block:'start'})})
  const actor=page.getByRole('button',{name:'다은 아바타',exact:true});await actor.scrollIntoViewIfNeeded();const bounds=await actor.boundingBox(),roster=await page.locator('.garden-roster-drop').boundingBox()
  const from={x:bounds.x+bounds.width/2,y:bounds.y+bounds.height*.82},to={x:roster.x+roster.width*.45,y:Math.max(90,roster.y+roster.height*.5)}
  const before=await page.locator('.garden-viewport').evaluate(node=>({x:node.scrollLeft,y:node.scrollTop}))
  if(mode==='mouse'){await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:12});await page.screenshot({path:'test-results/garden-drag/removing.png',fullPage:false});await page.mouse.up()}
  else{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+(to.x-from.x)*i/12,y:from.y+(to.y-from.y)*i/12}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  await actor.waitFor({state:'hidden'})
  assert.equal(await admin('users/'+owner+'/friendGroups/young/members/drag-1','GET'),null)
  assert.equal(await admin('friendGroupAccess/drag-1/'+owner+'/young','GET'),null)
  assert.equal(await admin('friendRequests/'+owner+'__drag-1/status','GET'),'accepted')
  assert.deepEqual(await admin('users/'+owner+'/friendOrder','GET'),savedOrder)
  assert.deepEqual(await page.locator('.garden-viewport').evaluate(node=>({x:node.scrollLeft,y:node.scrollTop})),before)
 }
 await liftOut('mouse')
 // Add back, then remove with a real touch gesture; both paths must remain idempotent.
 p=await frame('다은');await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p.from]});for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.from.x+(p.to.x-p.from.x)*i/12,y:p.from.y+(p.to.y-p.from.y)*i/12}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.getByRole('button',{name:'다은 아바타',exact:true}).waitFor()
 await liftOut('touch')
 await page.reload();await page.getByRole('navigation',{name:'MOA'}).getByRole('button',{name:'내 기록',exact:true}).click();await page.getByRole('tab',{name:'친구',exact:true}).click();await page.getByRole('tab',{name:'청년부',exact:true}).click();assert.equal(await page.getByRole('button',{name:'다은 아바타',exact:true}).count(),0)
 await page.getByRole('tab',{name:'전체',exact:true}).click();await page.getByRole('button',{name:'다은 아바타',exact:true}).waitFor();assert.equal(await page.locator('.garden-friend[data-garden-pickup]').count(),0)
 assert.deepEqual(errors,[]);console.log('Friend garden: mouse/touch addition and reverse removal, no map pan while lifting, membership/discovery persistence, friendship/order preservation, reload and All-garden protection passed with roster/search/order regressions.')
}finally{await browser.close();await server.close();await rm(folder,{recursive:true,force:true})}
