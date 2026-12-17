import assert from 'node:assert/strict'
import {mkdir,writeFile,rm} from 'node:fs/promises'
import {createServer} from 'vite'
import react from '@vitejs/plugin-react'
import {chromium} from 'playwright'
import path from 'node:path'
const folder='.faith-home-fold-smoke',base='http://127.0.0.1:9000',ns='demo-moa-default-rtdb'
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
 await admin('crossPhotos','PUT',Object.fromEntries(Array.from({length:6},(_,i)=>['tile-'+i,{...original,caption:'홈 사진 '+i,createdAt:new Date(now-i*1000).toISOString()}])))
 await admin('lunchPraiseTracks','PUT',{'2020-01-01':{videoId:'abcdefghijk'}})
 const page=await browser.newPage({viewport:{width:390,height:850},isMobile:true,hasTouch:true}),errors=[],videos=[];page.on('pageerror',error=>errors.push(error.message))
 await page.route(/moa-gj|raw\.githubusercontent\.com|cloudfunctions\.net/,route=>route.abort());await page.route(/youtube\.com\/embed/,route=>{videos.push(route.request().url());return route.abort()})
 await page.goto(`http://127.0.0.1:4190/${folder}/index.html?actor=home-viewer`)
 const feed=()=>page.getByRole('navigation',{name:'MOA'}).getByRole('button',{name:'피드',exact:true})
 await (await feed()).click();await page.locator('.faith-gallery-tile').first().waitFor()
 assert.equal(await page.getByTitle('오늘의 찬송 추천 YouTube 영상').count(),0);assert.equal(videos.length,0)
 const tiles=page.locator('.faith-gallery-tile'),boxes=await Promise.all([0,1,2,3].map(i=>tiles.nth(i).boundingBox()));assert.ok(boxes.slice(0,3).every(b=>Math.abs(b.y-boxes[0].y)<1));assert.ok(boxes[3].y>boxes[0].y)
 await page.screenshot({path:'test-results/feed-pins/home-three-columns.png',fullPage:false})
 await page.getByRole('button',{name:'오찬추 펼치기'}).click();await page.getByTitle('오늘의 찬송 추천 YouTube 영상').waitFor({state:'attached'});assert.ok((await page.getByTitle('오늘의 찬송 추천 YouTube 영상').getAttribute('src')).includes('autoplay=1'))
 await page.waitForTimeout(200);assert.equal(videos.length,1)
 await page.getByRole('button',{name:'오찬추 접기'}).click();assert.equal(await page.getByTitle('오늘의 찬송 추천 YouTube 영상').count(),0)
 await page.getByRole('button',{name:'오찬추 펼치기'}).click();await page.getByTitle('오늘의 찬송 추천 YouTube 영상').waitFor({state:'attached'})
 await page.getByRole('navigation',{name:'MOA'}).getByRole('button',{name:'묵상',exact:true}).click();await (await feed()).click();assert.equal(await page.getByTitle('오늘의 찬송 추천 YouTube 영상').count(),0);assert.equal(await page.getByRole('button',{name:'오찬추 펼치기'}).getAttribute('aria-expanded'),'false')
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[])
 console.log('Home: three tiles per row, praise collapsed with no video request, explicit expand/autoplay, collapse removes player, tab return collapsed, no overflow/runtime errors passed.')
}finally{await browser.close();await server.close();await rm(folder,{recursive:true,force:true})}
