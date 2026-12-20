import {applicationDefault,initializeApp,deleteApp} from 'firebase-admin/app'
import {getDatabase} from 'firebase-admin/database'
const projectId=process.env.FIREBASE_PROJECT_ID
if(!projectId)throw Error('Missing FIREBASE_PROJECT_ID')
const credential=applicationDefault(),databaseURL=`https://${projectId}-default-rtdb.firebaseio.com`
const app=initializeApp({credential,projectId,databaseURL})
try{
 // Discover owner keys without downloading unrelated profiles, friends or settings.
 const {access_token}=await credential.getAccessToken(),response=await fetch(databaseURL+'/users.json?shallow=true',{headers:{Authorization:'Bearer '+access_token}})
 if(!response.ok)throw Error('Unable to list devotion owners: '+response.status)
 const owners=Object.keys(await response.json()||{}),db=getDatabase(app),updates={}
 for(let i=0;i<owners.length;i+=10)await Promise.all(owners.slice(i,i+10).map(async uid=>{if((await db.ref('users/'+uid+'/meditationEntries').limitToFirst(1).get()).exists())updates['faithDevotionAuthors/'+uid]=true}))
 if(Object.keys(updates).length)await db.ref().update(updates)
 console.log('Devotion author index populated:',Object.keys(updates).length)
}finally{await deleteApp(app)}
