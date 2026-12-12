import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const source=await readFile('functions/lib/faithNotifications.js','utf8'),start=source.indexOf('export const faithCommentNotice ='),end=source.indexOf('export const faithLikeNotice',start)
const records={},sent=[]
const handler=new Function('dbTrigger','database','publish',source.slice(start,end).replace('export const faithCommentNotice =','return '))({ref:()=>({onCreate:fn=>fn})},()=>({ref:path=>({get:async()=>({val:()=>records[path]})})}),async(uid,_event,notice)=>{if(uid&&uid!==notice.actorUid)sent.push({uid,...notice})})
const context={eventId:'event',params:{photoId:'post',commentId:'reply'}},snap=value=>({val:()=>value})
records['crossPhotos/post']={ownerUid:'alice'};records['crossPhotoComments/post/parent']={authorUid:'bob'}
await handler(snap({authorUid:'eve',authorName:'Eve',body:'함께해요',parentCommentId:'parent'}),context)
assert.deepEqual(sent.map(n=>[n.uid,n.kind]),[['bob','reply'],['alice','comment']]);assert.equal(sent[0].title,'댓글에 답글이 달렸어요');assert.equal(sent[0].sourceId,'reply')
sent.length=0;records['crossPhotoComments/post/parent']={authorUid:'alice'}
await handler(snap({authorUid:'eve',body:'답글',parentCommentId:'parent'}),context);assert.deepEqual(sent.map(n=>[n.uid,n.kind]),[['alice','reply']])
sent.length=0;await handler(snap({authorUid:'alice',body:'내 답글',parentCommentId:'parent'}),context);assert.equal(sent.length,0)
console.log('Reply backend: original commenter and distinct post author receive correct notices; no duplicate recipient or self notification; source linkage retained for push/inbox deduplication.')
