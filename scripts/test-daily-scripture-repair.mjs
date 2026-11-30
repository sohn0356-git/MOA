import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {stripTypeScriptTypes} from 'node:module'
import vm from 'node:vm'
import {parseDatedBible} from '../functions/src/dailyScriptureSource.mjs'
const code=stripTypeScriptTypes(await readFile(new URL('../functions/src/dailyScripture.ts',import.meta.url),'utf8')).replace(/^import .*$/gm,'').replaceAll('export ','')
const date='2026-12-01',payload={date,range:['고린도후서',6,1,1],verses:[{number:1,text:'오늘의 말씀'}]}
const html=`<script>var qtDate='${date}'</script><h1><span>고린도후서 6:1</span></h1><div class="bible"><table><tr><th>1</th><td>오늘의 말씀</td></tr></table></div><div class="amen">`
function setup({cached=null,wrongDate=false}={}){
 const writes=[],requests=[]
 class Clock extends Date{constructor(value){super(value??'2026-11-30T23:00:00Z')}}
 const context=vm.createContext({process:{env:{GCLOUD_PROJECT:'demo-moa'}},Intl,Date:Clock,Map,Promise,AbortSignal,parseDatedBible,console:{error(){}},
 TextDecoder:class{decode(){return wrongDate?html.replaceAll(date,'2026-11-30'):html}},
 v1:{region:()=>({runWith:()=>({https:{onRequest:handler=>handler}})})},
 getDatabaseWithUrl:()=>({ref:path=>({get:async()=>({val:()=>cached}),set:async value=>writes.push({path,value})})}),
 fetch:async url=>{requests.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(0)}}})
 vm.runInContext(code+'\nglobalThis.api={faithDailyScripture,koreaToday}',context)
 async function call(query={},method='GET'){
  const response={statusCode:200,headers:{},set(k,v){this.headers[k]=v;return this},status(code){this.statusCode=code;return this},json(value){this.body=value;return this},send(value){this.body=value;return this}}
  await context.api.faithDailyScripture({query,method},response);return response
 }
 return {call,writes,requests,api:context.api}
}
{
 const h=setup();const [a,b]=await Promise.all([h.call(),h.call()])
 assert.equal(a.statusCode,200);assert.equal(b.statusCode,200);assert.equal(a.body.date,date)
 assert.equal(h.requests.length,1);assert.equal(h.writes.length,1);assert.equal(h.writes[0].path,'verse/2026/1201')
 assert.equal(a.headers['Access-Control-Allow-Origin'],'*')
 assert.equal(h.api.koreaToday(new Date('2026-11-30T15:00:00Z')),date)
}
{
 const h=setup({cached:payload});assert.equal((await h.call()).statusCode,200);assert.equal(h.requests.length,0);assert.equal(h.writes.length,0)
 assert.equal((await h.call({date:'2026-11-30'})).statusCode,400)
 assert.equal((await h.call({},'POST')).statusCode,405)
 assert.equal((await h.call({},'OPTIONS')).statusCode,204)
}
{
 const h=setup({wrongDate:true});assert.equal((await h.call()).statusCode,503);assert.equal(h.writes.length,0)
}
console.log('Daily repair: Korean date rollover, cache hit, missing-day repair, concurrent coalescing, CORS, method/date restrictions and wrong-source protection passed.')
