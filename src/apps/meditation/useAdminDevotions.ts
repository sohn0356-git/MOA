import {useEffect,useState,useCallback} from 'react'
import {onValue,ref} from 'firebase/database'
import {getFaithDb} from '../../services/faithSession'
import {canReadAllDevotions} from './adminDevotions'
import {buildPersonalFeed,type FeedPhoto} from './personalFeed'
import type {ShareableDevotion} from './devotionSharing'
import {groupFeedKey,type FeedGroup} from './useGroupFeed'
export function useAdminDevotions(uid:string,enabled:boolean){
 const allowed=enabled&&canReadAllDevotions({uid}),[attempt,setAttempt]=useState(0)
 const [state,setState]=useState({uid:'',photos:[] as FeedPhoto[],groups:[] as FeedGroup[],loading:false,error:''})
 useEffect(()=>{let alive=true;setState({uid,photos:[],groups:[],loading:allowed,error:''});if(!allowed)return
  const db=getFaithDb(),posts=new Map<string,FeedPhoto[]>(),stops=new Map<string,()=>void>(),pending=new Set<string>();let error=''
  const publish=()=>{if(!alive)return;const photos=[...posts.values()].flat(),groups=new Map<string,FeedGroup>();for(const photo of photos)if(photo.audience==='group'&&photo.groupId&&photo.ownerUid){const key=groupFeedKey(photo.ownerUid,photo.groupId);groups.set(key,{key,id:photo.groupId,owner:photo.ownerUid,name:photo.groupName||'친구 그룹',label:(photo.groupName||'친구 그룹')+' · '+(photo.authorName||'이웃')})}setState({uid,photos,groups:[...groups.values()],loading:pending.size>0,error})}
  const off=onValue(ref(db,'faithDevotionAuthors'),snap=>{
   const ids=new Set(Object.entries(snap.val()||{}).filter(([,value])=>value===true).map(([owner])=>owner))
   for(const [owner,stop] of stops)if(!ids.has(owner)){stop();stops.delete(owner);posts.delete(owner);pending.delete(owner)}
   for(const owner of ids)if(!stops.has(owner)){pending.add(owner);stops.set(owner,onValue(ref(db,'users/'+owner+'/meditationEntries'),entries=>{
    const values=Object.entries(entries.val()||{}).map(([id,value])=>{const entry=value as ShareableDevotion&{createdAt:string};return {...entry,id,authorUid:owner,audience:entry.audience==='public'||entry.audience==='group'?entry.audience:'private' as const}})
    posts.set(owner,buildPersonalFeed([],values,owner).map(photo=>({...photo,...(photo.audience==='group'?{groupKey:groupFeedKey(owner,photo.groupId||'')}:{})})));pending.delete(owner);publish()
   },()=>{posts.delete(owner);pending.delete(owner);error='관리자 묵상을 불러오지 못했어요.';publish()}))}publish()
  },()=>{error='관리자 묵상을 불러오지 못했어요.';pending.clear();publish()})
  return()=>{alive=false;off();stops.forEach(stop=>stop())}
 },[uid,allowed,attempt])
 const retry=useCallback(()=>setAttempt(value=>value+1),[])
 return allowed&&state.uid===uid?{...state,retry}:{photos:[] as FeedPhoto[],groups:[] as FeedGroup[],loading:allowed,error:'',retry}
}
