import * as v1 from 'firebase-functions/v1'
import {getDatabaseWithUrl} from 'firebase-admin/database'
import {parseDatedBible} from './dailyScriptureSource.mjs'

const pending=new Map<string,Promise<unknown>>()
export function koreaToday(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now)
 return ['year','month','day'].map(type=>parts.find(part=>part.type===type)?.value).join('-')
}
async function resolveToday(date:string){
 const node=getDatabaseWithUrl(`https://${process.env.GCLOUD_PROJECT||'moa-gj'}-default-rtdb.firebaseio.com`).ref(`verse/${date.slice(0,4)}/${date.slice(5,7)}${date.slice(8,10)}`)
 const cached=(await node.get()).val()
 if(cached?.date===date&&Array.isArray(cached.verses)&&cached.verses.length&&Array.isArray(cached.range))return cached
 const sourceUrl=`https://www.duranno.com/qt/view/bible.asp?qtDate=${date}&d=k`
 const response=await fetch(sourceUrl,{signal:AbortSignal.timeout(15000),headers:{'user-agent':'MOA daily scripture repair'}})
 if(!response.ok)throw Error(`Source HTTP ${response.status}`)
 const html=new TextDecoder('euc-kr').decode(await response.arrayBuffer())
 const {range,verses}=parseDatedBible(html,date)
 const payload={date,range,verses,sourceUrl,translation:'개역개정'}
 await node.set(payload)
 return payload
}
// No scheduler or logged-in browser is required: a missing current day repairs on read.
export const faithDailyScripture=v1.region('us-central1').runWith({timeoutSeconds:30,maxInstances:3,memory:'256MB'}).https.onRequest(async(req,res)=>{
 res.set('Access-Control-Allow-Origin','*');res.set('Access-Control-Allow-Methods','GET, OPTIONS')
 if(req.method==='OPTIONS'){res.status(204).send('');return}
 if(req.method!=='GET'){res.status(405).send('GET required');return}
 const today=koreaToday(),date=typeof req.query.date==='string'?req.query.date:today
 if(date!==today){res.status(400).json({error:'Only the current Korean date can be repaired.'});return}
 try{
  let task=pending.get(date)
  if(!task){task=resolveToday(date);pending.set(date,task);void task.finally(()=>pending.delete(date)).catch(()=>{})}
  const payload=await task
  res.set('Cache-Control','public, max-age=60');res.status(200).json(payload)
 }catch(error){console.error('Daily scripture read repair failed',error instanceof Error?error.message:'unavailable');res.set('Cache-Control','no-store');res.status(503).json({error:'Daily scripture temporarily unavailable; retry shortly.'})}
})
