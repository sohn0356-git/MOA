import assert from 'node:assert/strict'
const base='http://127.0.0.1:9000',ns='demo-moa-default-rtdb'
function token(uid){const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url'),now=Math.floor(Date.now()/1000);return encode({alg:'none',typ:'JWT'})+'.'+encode({sub:uid,user_id:uid,aud:'demo-moa',iss:'https://securetoken.google.com/demo-moa',iat:now,exp:now+3600,firebase:{identities:{},sign_in_provider:'custom'}})+'.'}
async function check(ok,path,method,data,uid='admin'){
 const url=new URL(base+'/'+path+'.json');url.searchParams.set('ns',ns)
 const headers={'Content-Type':'application/json'}
 if(uid==='admin')headers.Authorization='Bearer owner';else if(uid)url.searchParams.set('auth',token(uid))
 const response=await fetch(url,{method,headers,...(data===undefined?{}:{body:JSON.stringify(data)})}),body=await response.text()
 assert.equal(response.status,ok?200:401,`${method} ${path}: ${body}`)
 return JSON.parse(body)
}

await check(true,'','DELETE')
const owner='group-owner',member='group-member',outsider='group-outsider',other='other-member',stamp={'.sv':'timestamp'}
const group='users/'+owner+'/friendGroups/family',entry='users/'+owner+'/meditationEntries/one'
for(const friend of [member,other])await check(true,'friendRequests/'+owner+'__'+friend,'PUT',{from:owner,to:friend,fromName:'Owner',toName:friend,status:'accepted',createdAt:1,updatedAt:1})
await check(true,group,'PUT',{name:'가족',createdAt:stamp,members:{[member]:true}},owner)
await check(true,'users/'+owner+'/friendGroups/other','PUT',{name:'다른 그룹',createdAt:stamp,members:{[other]:true}},owner)
await check(true,entry,'PUT',{audience:'group',groupId:'family',mind:'그룹 비밀',createdAt:'2026-12-01',selectedDate:'2026-12-01'},owner)
await check(true,'users/'+owner+'/meditationEntries/private','PUT',{audience:'private',mind:'혼자만의 기록'},owner)
await check(true,'friendGroupAccess/'+member+'/'+owner+'/family','PUT',true,owner)
await check(true,'friendGroupAccess/'+member,'GET',undefined,member)
await check(false,'friendGroupAccess/'+member,'GET',undefined,outsider)
await check(false,group,'GET',undefined,outsider)
await check(false,group,'GET',undefined,other)
await check(true,group,'GET',undefined,member)
await check(false,'users/'+owner+'/friendGroups','GET',undefined,member)
await check(false,'users/'+owner+'/meditationEntries','GET',undefined,member)
await check(false,entry,'GET',undefined,outsider)
await check(false,entry,'PUT',{audience:'group',groupId:'family',mind:'forged'},member)
async function grouped(uid,id='family'){
 const url=new URL(base+'/users/'+owner+'/meditationEntries.json');url.searchParams.set('ns',ns);if(uid)url.searchParams.set('auth',token(uid));url.searchParams.set('orderBy',JSON.stringify('groupId'));url.searchParams.set('equalTo',JSON.stringify(id));return fetch(url)
}
let response=await grouped(member);assert.equal(response.status,200);assert.deepEqual(Object.keys(await response.json()),['one'])
for(const uid of [null,outsider,other])assert.equal((await grouped(uid)).status,401)
assert.equal((await grouped(member,'other')).status,401)
await check(false,'users/'+owner+'/meditationEntries/bad','PUT',{audience:'private',groupId:'family'},owner)
await check(false,'users/'+owner+'/meditationEntries/bad','PUT',{audience:'group',groupId:'missing'},owner)
await check(true,group+'/name','PUT','이름 변경',owner);assert.equal((await grouped(member)).status,200)
await check(true,entry,'PATCH',{audience:'private',groupId:''},owner);assert.equal(Object.keys(await (await grouped(member)).json()||{}).length,0)
await check(true,entry,'PATCH',{audience:'group',groupId:'family'},owner)
await check(true,group+'/members/'+member,'DELETE',undefined,owner);assert.equal((await grouped(member)).status,401)
await check(true,group+'/members/'+member,'PUT',true,owner)
await check(true,'friendRequests/'+owner+'__'+member,'DELETE',undefined,owner);assert.equal((await grouped(member)).status,401)
await check(false,group,'GET',undefined,member)
await check(true,'friendGroupAccess/'+member+'/'+owner+'/family','DELETE',undefined,owner)
console.log('Group privacy: owner/member/outsider/guest, sibling-group isolation, no broad reads/writes, private transition, rename and membership/friendship revocation passed.')
