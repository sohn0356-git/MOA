import {applicationDefault} from 'firebase-admin/app'
import {writeFile} from 'node:fs/promises'
const project=process.env.FIREBASE_PROJECT_ID
if(!project)throw Error('FIREBASE_PROJECT_ID required')
const {access_token:token}=await applicationDefault().getAccessToken()
const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'},enabled={}
const services={
 'cloudfunctions.googleapis.com':`https://cloudfunctions.googleapis.com/v1/projects/${project}/locations/-/functions`,
 'cloudbuild.googleapis.com':`https://cloudbuild.googleapis.com/v1/projects/${project}/builds?pageSize=1`,
 'artifactregistry.googleapis.com':`https://artifactregistry.googleapis.com/v1/projects/${project}/locations/us-central1/repositories?pageSize=1`,
}
for(const [service,url] of Object.entries(services)){
 const metadata=await fetch(`https://serviceusage.googleapis.com/v1/projects/${project}/services/${service}`,{headers}),meta=await metadata.json()
 if(metadata.ok&&meta.state==='ENABLED'){enabled[service]=true;console.log(service+': ENABLED');continue}
 const actual=await fetch(url,{headers}),body=await actual.json()
 if(actual.ok){enabled[service]=true;console.log(service+': actual API accessible (metadata HTTP '+metadata.status+')');continue}
 const disabled=meta.state==='DISABLED'||JSON.stringify(body.error?.details||[]).includes('SERVICE_DISABLED')
 console.log(service+': direct API HTTP '+actual.status+'; '+(body.error?.message||meta.error?.message||'unavailable'))
 if(disabled){
  const response=await fetch(`https://serviceusage.googleapis.com/v1/projects/${project}/services/${service}:enable`,{method:'POST',headers,body:'{}'}),result=await response.json()
  console.log(service+' enable: HTTP '+response.status+' '+(result.error?.message||'requested'))
  if(!response.ok){console.error('Required setting: https://console.cloud.google.com/apis/library/'+service+'?project='+project);process.exitCode=1}
 }
}
if(process.env.SCRIPTURE_API_STATES)await writeFile(process.env.SCRIPTURE_API_STATES,JSON.stringify(enabled))
