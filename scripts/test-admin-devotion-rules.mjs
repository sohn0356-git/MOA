import assert from 'node:assert/strict'
const base='http://127.0.0.1:9000',ns='demo-moa-default-rtdb'
function token(uid){const enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url'),now=Math.floor(Date.now()/1000);return enc({alg:'none',typ:'JWT'})+'.'+enc({sub:uid,user_id:uid,aud:'demo-moa',iss:'https://securetoken.google.com/demo-moa',iat:now,exp:now+3600,firebase:{identities:{},sign_in_provider:'custom'}})+'.'}
async function check(ok,path,method,data,uid='admin-proof-owner',admin=false){const url=new URL(base+'/'+path+'.json');url.searchParams.set('ns',ns);if(uid&&!admin)url.searchParams.set('auth',token(uid));const r=await fetch(url,{method,headers:{'Content-Type':'application/json',...(admin?{Authorization:'Bearer owner'}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})});assert.equal(r.status,ok?200:401,path+': '+await r.text())}
const owner='admin-proof-owner',path='users/'+owner+'/meditationEntries'
await check(true,path,'PUT',{private:{audience:'private',mind:'private'},group:{audience:'group',groupId:'closed-group',mind:'group'},public:{audience:'public',mind:'public'}},null,true)
await check(true,'faithDevotionAuthors/'+owner,'PUT',true,owner)
for(const uid of ['ai01','ai10']){await check(true,'faithDevotionAuthors','GET',undefined,uid);await check(true,path,'GET',undefined,uid);await check(true,path+'/private','GET',undefined,uid);await check(true,path+'/group','GET',undefined,uid);await check(false,'users/'+owner,'GET',undefined,uid);await check(false,'users/'+owner+'/profile','GET',undefined,uid);await check(false,path+'/private/mind','PUT','edited',uid);await check(false,path+'/private','DELETE',undefined,uid)}
for(const uid of ['reader','ai11',null]){await check(false,'faithDevotionAuthors','GET',undefined,uid);await check(false,path,'GET',undefined,uid);await check(false,path+'/private','GET',undefined,uid);await check(false,path+'/group','GET',undefined,uid)}
await check(false,'faithDevotionAuthors/'+owner,'PUT',true,'reader');await check(false,'faithDevotionAuthors/'+owner,'DELETE',undefined,owner)
console.log('Admin devotion rules: canonical AI UIDs read all audiences, ordinary/guest/AI-lookalike denied; no broader profile access or foreign edits/deletes, owner-only discovery registration passed.')

const grants='faithReaderGrants/', target=grants+'reader'
const grant={issuer:'ai01',since:{'.sv':'timestamp'}}
const friendship='friendRequests/reader__ai01'
await check(false,'faithAdminIssuers/ai01','PUT',true,'ai01')
await check(false,target,'PUT',grant,'ai01')
await check(true,'faithAdminIssuers/ai01','PUT',true,null,true)
await check(false,target,'PUT',grant,'ai01')
await check(true,friendship,'PUT',{from:'reader',to:'ai01',status:'accepted',updatedAt:1},null,true)
await check(false,target,'PUT',grant,'reader')
await check(true,target,'PUT',grant,'ai01')
await check(true,'faithDevotionAuthors','GET',undefined,'reader')
await check(true,path,'GET',undefined,'reader')
await check(false,path+'/private/mind','PUT','edit','reader')
await check(false,grants+'other','PUT',grant,'reader')
await check(false,target,'DELETE',undefined,'ai02')
await check(true,friendship,'DELETE',undefined,null,true)
await check(false,path,'GET',undefined,'reader')
await check(true,friendship,'PUT',{from:'reader',to:'ai01',status:'accepted',updatedAt:{'.sv':'timestamp'}},null,true)
await check(false,path,'GET',undefined,'reader')
await check(true,target,'DELETE',undefined,'ai01')
await check(true,target,'PUT',grant,'ai01')
await check(true,target,'DELETE',undefined,'ai01')
await check(false,path,'GET',undefined,'reader')
await check(true,friendship,'DELETE',undefined,null,true)
await check(true,'faithAdminIssuers/ai01','DELETE',undefined,null,true)
const reverse='friendRequests/ai10__reader'
await check(true,reverse,'PUT',{from:'ai10',to:'reader',status:'accepted',updatedAt:1},null,true)
const reverseGrant={issuer:'ai10',since:{'.sv':'timestamp'}}
await check(false,target,'PUT',reverseGrant,'ai10')
await check(true,'faithAdminIssuers/ai10','PUT',true,null,true)
await check(true,target,'PUT',reverseGrant,'ai10')
await check(true,path+'/private','GET',undefined,'reader')
await check(true,'faithAdminIssuers/ai10','DELETE',undefined,null,true)
await check(false,path,'GET',undefined,'reader')
await check(true,target,'DELETE',undefined,null,true)
await check(true,reverse,'DELETE',undefined,null,true)
