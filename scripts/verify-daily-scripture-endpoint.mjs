import assert from 'node:assert/strict'
const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
const url=`https://us-central1-${process.env.FIREBASE_PROJECT_ID}.cloudfunctions.net/faithDailyScripture?date=${date}`
const response=await fetch(url,{signal:AbortSignal.timeout(35000)})
assert.equal(response.status,200,'Repair endpoint must be live, not merely compiled')
const value=await response.json();assert.equal(value.date,date);assert.ok(value.verses?.length);console.log('Live daily scripture repair verified:',date,value.range,value.verses.length+' verses')
