import type {FeedGroup} from './useGroupFeed'
import type {FeedPhoto} from './personalFeed'
import {groupFeedKey} from './useGroupFeed'
/** Shared photos are already authorized by server subscriptions; never fetch a broader private feed here. */
export function buildGroupGallery(group:FeedGroup,publicPhotos:FeedPhoto[],sharedPhotos:FeedPhoto[],ownPhotos:FeedPhoto[],uid:string):FeedPhoto[]{
 const authors=new Set([group.owner,...Object.keys(group.members||{})])
 const owner=(photo:FeedPhoto)=>photo.ownerUid||photo.authorUid||''
 const result=new Map<string,FeedPhoto>()
 for(const photo of publicPhotos)if((!photo.audience||photo.audience==='public')&&authors.has(owner(photo)))result.set(photo.publicId||photo.id,photo)
 for(const photo of sharedPhotos)if(photo.audience==='group'&&authors.has(owner(photo)))result.set(photo.publicId||photo.id,photo)
 for(const photo of ownPhotos)if(owner(photo)===uid&&photo.audience==='group'&&groupFeedKey(uid,photo.groupId||'')===group.key)result.set(photo.publicId||photo.id,photo)
 return [...result.values()]
}
