import {expect,it} from 'vitest'
import {buildGroupGallery} from './groupGallery'
import type {FeedPhoto} from './personalFeed'
const group={key:'me/family',id:'family',owner:'me',name:'가족',label:'가족',members:{alice:true as const}}
const photo=(id:string,ownerUid:string,audience:FeedPhoto['audience']='public',groupId?:string):FeedPhoto=>({id,ownerUid,audience,groupId,caption:id,imageUrl:'',createdAt:'2026-12-01',selectedDate:'2026-12-01',storagePath:''})
it('combines member public posts and authorized shares from any group without unrelated authors or private records',()=>{
 const posts=buildGroupGallery(group,[photo('public','alice'),photo('stranger','bob'),photo('private','alice','private'),photo('self','me')],[photo('shared-other-group','alice','group','friends'),photo('unrelated-share','bob','group','other')],[photo('own-group','me','group','family'),photo('own-other','me','group','other'),photo('own-private','me','private')],'me')
 expect(posts.map(p=>p.id)).toEqual(['public','self','shared-other-group','own-group'])
})
it('deduplicates public identities and updates the result when a member is removed',()=>{
 const p=photo('post','alice');expect(buildGroupGallery(group,[p,p],[],[],'me')).toHaveLength(1)
 expect(buildGroupGallery({...group,members:{}},[p],[photo('share','alice','group')],[],'me')).toHaveLength(0)
})
it('includes the owner and other members in a received group and uses owner-first identity',()=>{
 const received={...group,owner:'alice',key:'alice/family',members:{me:true as const,bob:true as const}}
 expect(buildGroupGallery(received,[photo('owner','alice'),photo('member','bob'),{...photo('spoof','stranger'),authorUid:'alice'}],[],[],'me').map(p=>p.id)).toEqual(['owner','member'])
})
