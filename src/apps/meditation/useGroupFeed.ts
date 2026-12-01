import {useEffect,useState} from 'react'
import {onValue,ref,query,orderByChild,equalTo} from 'firebase/database'
import {getFaithDb} from '../../services/faithSession'
import type {FriendGroup} from './useFaithConnections'
import {buildPersonalFeed,type FeedPhoto} from './personalFeed'
import type {ShareableDevotion} from './devotionSharing'
export type FeedGroup={key:string;id:string;owner:string;name:string;label:string;members?:Record<string,true>}
export const groupFeedKey=(owner:string,id:string)=>owner+'/'+id
export function useGroupFeed(uid:string,friends:{uid:string;name:string}[],ownGroups:FriendGroup[]){
 const [state,setState]=useState({uid,groups:[] as FeedGroup[],photos:[] as FeedPhoto[],error:''})
 const friendKey=JSON.stringify(friends.map(f=>[f.uid,f.name]).sort())
 useEffect(()=>{let alive=true;setState({uid,groups:[],photos:[],error:''});if(!uid)return
  const groups=new Map<string,FeedGroup>(),posts=new Map<string,FeedPhoto[]>(),stops=new Map<string,()=>void>(),postStops=new Map<string,()=>void>()
  const publish=()=>{if(alive)setState({uid,groups:[...groups.values()],photos:[...posts.values()].flat(),error:''})}
  const clear=(key:string)=>{groups.delete(key);posts.delete(key);postStops.get(key)?.();postStops.delete(key);publish()}
  const off=onValue(ref(getFaithDb(),'friendGroupAccess/'+uid),snap=>{
   const desired=new Map<string,{owner:string;id:string;friend:string}>()
   for(const [owner,ids] of Object.entries(snap.val()||{})){const friend=friends.find(f=>f.uid===owner);if(!friend)continue;for(const id of Object.keys(ids as object))desired.set(groupFeedKey(owner,id),{owner,id,friend:friend.name})}
   for(const [key,stop] of stops)if(!desired.has(key)){stop();stops.delete(key);clear(key)}
   for(const [key,{owner,id,friend}] of desired)if(!stops.has(key))stops.set(key,onValue(ref(getFaithDb(),'users/'+owner+'/friendGroups/'+id),s=>{
    const group=s.val() as FriendGroup|null;if(!group?.members?.[uid]){clear(key);return}
    groups.set(key,{key,owner,id,name:group.name,label:group.name+' · '+friend,members:group.members});publish()
    if(!postStops.has(key))postStops.set(key,onValue(query(ref(getFaithDb(),'users/'+owner+'/meditationEntries'),orderByChild('groupId'),equalTo(id)),entries=>{
     const values=Object.entries(entries.val()||{}).map(([entryId,e])=>({...e as ShareableDevotion&{createdAt:string},id:entryId,authorUid:owner})).filter(e=>e.audience==='group'&&e.groupId===id)
     posts.set(key,buildPersonalFeed([],values,owner).map(photo=>({...photo,groupKey:key})));publish()
    },()=>clear(key)))
   },()=>clear(key)))
  },()=>{groups.clear();posts.clear();publish();if(alive)setState(s=>({...s,error:'친구 그룹을 불러오지 못했어요. 친구 정보를 다시 불러와주세요.'}))})
  return()=>{alive=false;off();stops.forEach(stop=>stop());postStops.forEach(stop=>stop())}
 },[uid,friendKey])
 const current=state.uid===uid?state:{groups:[],photos:[],error:''}
 return{groups:[...ownGroups.map(g=>({key:groupFeedKey(uid,g.id),id:g.id,owner:uid,name:g.name,label:g.name,members:g.members})),...current.groups],photos:current.photos,error:current.error}
}
