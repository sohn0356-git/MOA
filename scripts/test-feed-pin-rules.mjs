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
const post={ownerUid:'pin-writer',authorUid:'pin-writer',audience:'public',caption:'원래 글',selectedDate:'2026-12-01',createdAt:'2026-12-01T00:00:00Z'}
const record={pinnedAt:{'.sv':'timestamp'},pinnedBy:'ai02',ownerUid:'pin-writer'},path='faithFeedPins/pin-public'
await check(true,'crossPhotos/pin-public','PUT',post)
await check(false,path,'PUT',record,null)
await check(false,path,'PUT',record,'pin-writer')
await check(false,path,'PUT',record,'ai11')
await check(false,path,'PUT',{...record,pinnedBy:'ai03'},'ai02')
await check(false,path,'PUT',{...record,ownerUid:'someone-else'},'ai02')
await check(false,path,'PUT',{...record,pinnedAt:1},'ai02')
await check(false,path,'PUT',{...record,extra:true},'ai02')
await check(false,'faithFeedPins/missing-photo','PUT',record,'ai02')
await check(true,path,'PUT',record,'ai02')
const saved=await check(true,path,'GET',undefined,null)
assert.equal(saved.pinnedBy,'ai02');assert.equal(saved.ownerUid,'pin-writer');assert.equal(typeof saved.pinnedAt,'number')
assert.deepEqual(await check(true,'crossPhotos/pin-public','GET',undefined,null),post,'pin must not edit original photo/content')
await check(false,path,'DELETE',undefined,'pin-writer')
await check(true,path,'DELETE',undefined,'ai03')
await check(true,'crossPhotos/pin-private','PUT',{...post,audience:'private'})
await check(false,'faithFeedPins/pin-private','PUT',record,'ai02')
await check(true,'users/pin-writer/meditationEntries/private-source','PUT',{audience:'private'})
await check(true,'crossPhotos/stale-projection','PUT',{...post,sourceType:'devotion',sourceEntryId:'private-source'})
await check(false,'faithFeedPins/stale-projection','PUT',record,'ai02')
await check(true,path,'PUT',record,'ai02')
await check(true,'crossPhotos/pin-public','DELETE')
await check(true,path,'DELETE',undefined,'ai02')
for(const target of ['crossPhotos/pin-private','crossPhotos/stale-projection','users/pin-writer/meditationEntries/private-source'])await check(true,target,'DELETE')
console.log('Feed pin rules: AI-only pin/unpin, public-target proof, actor/owner/server-time validation, immutable source, private/deleted targets and anonymous reads passed.')
