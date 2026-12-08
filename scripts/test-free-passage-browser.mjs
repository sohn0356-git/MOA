import assert from 'node:assert/strict'
import {mkdir,writeFile,rm,readFile} from 'node:fs/promises'
import {createServer} from 'vite'
import react from '@vitejs/plugin-react'
import {chromium} from 'playwright'
const folder='.faith-passage-smoke'
await mkdir(folder,{recursive:true});await mkdir('test-results/passage',{recursive:true})
await writeFile(folder+'/index.html','<html lang="ko"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="./main.tsx"></script></html>')
await writeFile(folder+'/main.tsx',`import React from 'react';import{createRoot}from'react-dom/client';import'../src/index.css';import{MeditationApp}from'../src/apps/meditation/MeditationApp';createRoot(document.getElementById('root')).render(<MeditationApp/>)`)
const server=await createServer({configFile:false,root:process.cwd(),plugins:[{name:'smoke-root-theme',transformIndexHtml:{order:'pre',handler:async html=>html.replace('__MOA_ROOT_THEME__',await readFile('src/assets/faith/brand.css','utf8'))}},react()],optimizeDeps:{entries:[folder+'/index.html']},server:{host:'127.0.0.1',port:4192,strictPort:true}});await server.listen()
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.route(/googleapis|firebaseio|cloudfunctions|raw\.githubusercontent/,r=>r.abort())
 await page.goto('http://127.0.0.1:4192/'+folder+'/index.html')
 await page.getByRole('navigation',{name:'MOA'}).getByRole('button',{name:'묵상',exact:true}).click()
 await page.getByRole('button',{name:'본문 변경',exact:true}).click()
 const dialog=page.getByRole('dialog',{name:'본문 고르기'})
 for(const height of [640,844]){await page.setViewportSize({width:390,height});const bounds=await dialog.boundingBox();assert.ok(bounds.y>=0&&bounds.y+bounds.height<=height+1,'picker fits viewport');assert.ok(await dialog.evaluate(node=>node.scrollHeight<=node.clientHeight+1),'picker needs no outer scrolling')}
 await page.screenshot({path:'test-results/passage/picker-default.png'})
 await dialog.getByRole('button',{name:'검색 열기'}).click();assert.equal(await dialog.getByRole('tablist',{name:'성경 구분'}).count(),0);assert.equal(await dialog.getByRole('textbox',{name:'성경이나 구절 검색'}).getAttribute('placeholder'),'검색')
 await dialog.getByRole('textbox',{name:'성경이나 구절 검색'}).fill('요한복음 3:16-21')
 await page.screenshot({path:'test-results/passage/picker.png'})
 await dialog.getByRole('button',{name:'요한복음 3:16-21 읽기'}).click()
 await page.getByRole('heading',{name:'요한복음 3:16-21',exact:true}).waitFor()
 await page.getByText(/하나님이 세상을 이처럼 사랑하사/).first().waitFor()
 await page.getByText(/For God so loved/i).first().waitFor()
 assert.equal(await page.locator('.faith-verse-list>button').count(),6)
 const subtitle=await page.getByRole('button',{name:'오늘 본문으로',exact:true}).boundingBox(),write=await page.getByRole('button',{name:'묵상 쓰기',exact:true}).boundingBox();assert.ok(Math.abs(subtitle.y+subtitle.height/2-write.y-write.height/2)<2,'subtitle and write action align vertically')
 await page.locator('.faith-verse-list>button').first().click()
 await page.screenshot({path:'test-results/passage/reading.png'})
 await page.getByRole('button',{name:'묵상하기',exact:true}).click()
 await page.getByRole('heading',{name:'묵상 작성',exact:true}).waitFor()
 assert.ok((await page.locator('.faith-panel').filter({has:page.getByRole('heading',{name:'묵상 작성',exact:true})}).innerText()).includes('요한복음 3:16-21'))
 await page.reload();await page.getByRole('button',{name:'최근 묵상 이어쓰기'}).click();await page.getByRole('heading',{name:'묵상 작성',exact:true}).waitFor()
 assert.ok((await page.locator('.faith-panel').filter({has:page.getByRole('heading',{name:'묵상 작성',exact:true})}).innerText()).includes('요한복음 3:16-21'))
 await page.getByRole('button',{name:'취소',exact:true}).click();await page.getByRole('button',{name:'본문 변경',exact:true}).click()
 await page.getByRole('button',{name:'검색 열기'}).click();await page.getByRole('textbox',{name:'성경이나 구절 검색'}).fill('시편 23편');await page.getByRole('button',{name:'시편 23:1-6 읽기'}).click()
 await page.getByText(/여호와는 나의 목자시니/).first().waitFor()
 await page.getByRole('button',{name:'오늘 본문으로',exact:true}).click();await page.getByRole('button',{name:'오늘 본문으로',exact:true}).waitFor({state:'hidden'})
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[])
 console.log('Free passage mobile: search/read bilingual exact verses, selection/composer, draft reload reference, Psalms and return to daily passed.')
}finally{await browser.close();await server.close();await rm(folder,{recursive:true,force:true})}
