type DailyPayload={date:string;range:unknown[];verses:Array<{text:string}>}
export function isDatedVerse(value:unknown,date:string):value is DailyPayload{
 if(!value||typeof value!=='object')return false
 const payload=value as Partial<DailyPayload>
 return payload.date===date&&Array.isArray(payload.range)&&[4,5].includes(payload.range.length)&&Array.isArray(payload.verses)&&payload.verses.length>0&&payload.verses.every(verse=>typeof verse?.text==='string'&&!!verse.text.trim())
}
const CACHE='moa.scripture.day.v1:'
function remember(date:string,value:unknown){
 if(!isDatedVerse(value,date))return
 try{
  const text=JSON.stringify(value);if(text.length>200000)return
  localStorage.setItem(CACHE+date,text)
  Object.keys(localStorage).filter(key=>key.startsWith(CACHE)).sort().slice(0,-14).forEach(key=>localStorage.removeItem(key))
 }catch{/* Public scripture remains available even if local storage is full. */}
}
function deadline<T>(task:Promise<T>,ms:number){
 let timer:ReturnType<typeof setTimeout>
 return Promise.race([task,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('Scripture request timed out')),ms)})]).finally(()=>clearTimeout(timer))
}
export async function loadDailyVerse(date:string,primary:()=>Promise<unknown>,request:typeof fetch=fetch):Promise<unknown>{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return null
 try{const cached=JSON.parse(localStorage.getItem(CACHE+date)||'null');if(isDatedVerse(cached,date))return cached}catch{/* Continue with the server. */}
 let failure:unknown
 try{
  const value=await deadline(primary(),4000)
  if(Array.isArray(value)&&value.length)return value // Legacy records use the date-scoped DB path.
  if(isDatedVerse(value,date)){remember(date,value);return value}
 }catch(error){failure=error}
 const [year,month,day]=date.split('-')
 const urls=[
  `https://moa-gj-default-rtdb.firebaseio.com/verse/${year}/${month}${day}.json`,
  `${import.meta.env.BASE_URL}scripture/daily/${date}.json`,
  `https://raw.githubusercontent.com/sohn0356-git/MOA/main/public/scripture/daily/${date}.json`,
 ]
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
 if(date===today)urls.push(`https://us-central1-moa-gj.cloudfunctions.net/faithDailyScripture?date=${date}`)
 try{
  const value=await Promise.any(urls.map(async url=>{
   const response=await request(url,{cache:'no-store',signal:AbortSignal.timeout(8000)})
   if(!response.ok)throw Error('Scripture source unavailable')
   const value:unknown=await response.json()
   if(!isDatedVerse(value,date))throw Error('Scripture date or content mismatch')
   return value
  }))
  remember(date,value);return value
 }catch{if(failure)throw failure;return null}
}
