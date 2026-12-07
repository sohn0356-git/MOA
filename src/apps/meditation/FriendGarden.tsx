import {useGardenMemberRemoval} from './useGardenMemberRemoval'
import {GardenFriendPicker,type GardenDropPoint} from './GardenFriendPicker'
import {Plus} from 'lucide-react'
import {useEffect,useState,useRef} from 'react'
import {onValue,ref} from 'firebase/database'
import {getRealtimeDb} from '../../services/firebase'
import {normalizeAvatar,type AvatarProfile} from './sanctuaryCommunity'
import {PixelAvatar} from './PixelAvatar'
import './PixelAvatar.css'
import './FriendGarden.css'
import villageUrl from '../../assets/faith/friend-village.svg'
import {createGardenResident,advanceGardenResident,type GardenResident} from './gardenMotion'
import {useFriendOnline} from './useFriendOnline'
import {useGardenPinch,GARDEN_WORLD_RATIO} from './useGardenPinch'
import type {FriendGroup} from './useFaithConnections'
type Friend={uid:string;name:string}
export function FriendGarden({friends,uid,groups=[],onAddGroup,onAddMember,onReorder,onRemoveMember,onUnfriend}:{friends:Friend[];uid:string;groups?:FriendGroup[];onAddGroup?:()=>void;onAddMember?:(group:FriendGroup,friend:string)=>Promise<void>;onReorder?:(ids:string[])=>Promise<void>;onUnfriend?:(uid:string)=>Promise<void>;onRemoveMember?:(group:FriendGroup,friend:string)=>Promise<void>}){
 const viewportRef=useRef<HTMLDivElement>(null)
 const {zoom,onClickCapture}=useGardenPinch(viewportRef)
 const lawnRef=useRef<HTMLDivElement>(null),pickerTargetRef=useRef<HTMLDivElement>(null)
 const positionsRef=useRef<Record<string,GardenResident>>({}),elapsedRef=useRef(0),placements=useRef(new Map<string,GardenDropPoint>())
 const [drop,setDrop]=useState<{active:boolean;point:GardenDropPoint|null}>({active:false,point:null})
 const [groupId,setGroupId]=useState('')
 const activeGroup=groups.find(group=>group.id===groupId)
 const residents=[{uid,name:'나'},...friends.filter(friend=>friend.uid!==uid&&(!activeGroup||activeGroup.members?.[friend.uid]))]

 const [profiles,setProfiles]=useState<Record<string,AvatarProfile>>({}),[points,setPoints]=useState<Record<string,GardenResident>>({}),[selected,setSelected]=useState('')
 const removal=useGardenMemberRemoval({uid,group:activeGroup,friends,profiles,target:pickerTargetRef,onRemove:onRemoveMember})
 const online=useFriendOnline(residents.filter(friend=>friend.uid!==uid).map(friend=>friend.uid))
 const ids=JSON.stringify(residents.map(f=>f.uid).sort())
 const profileIds=JSON.stringify([...new Set([uid,...friends.map(f=>f.uid)])].sort())
 useEffect(()=>{let alive=true;setProfiles({});const stops=(JSON.parse(profileIds) as string[]).map(id=>onValue(ref(getRealtimeDb(),'sanctuary/avatars/'+id),snap=>{if(alive)setProfiles(p=>({...p,[id]:normalizeAvatar(snap.val(),friends.find(f=>f.uid===id)?.name)}))},()=>{}));return()=>{alive=false;stops.forEach(off=>off())}},[profileIds])
 async function place(group:FriendGroup,friend:Friend,point:GardenDropPoint){const key=group.id+'/'+friend.uid;placements.current.set(key,point);try{await onAddMember?.(group,friend.uid)}catch(error){placements.current.delete(key);throw error}}
 useEffect(()=>{
  let alive=true,frame=0,last=0,elapsed=elapsedRef.current
  setSelected('')
  const list=JSON.parse(ids) as string[],positions=Object.fromEntries(list.map(residentUid=>{
   const key=groupId+'/'+residentUid,point=placements.current.get(key),base=positionsRef.current[residentUid]||createGardenResident(Math.random,residentUid===uid,list.filter(id=>id!==uid).indexOf(residentUid))
   if(point){placements.current.delete(key);return[residentUid,{...base,...point,goalX:point.x,goalY:point.y,moving:false,phase:'rest' as const,until:elapsed+3000}]}
   return[residentUid,base]
  }))
  positionsRef.current=positions;setPoints({...positions})
  const animate=(time:number)=>{
   if(!alive)return
   frame=requestAnimationFrame(animate)
   if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){last=time;return}
   if(!last){last=time;return}const dt=(time-last)/1000;if(dt<1/30)return;last=time;elapsed+=Math.min(dt,.05)*1000;elapsedRef.current=elapsed
   const width=lawnRef.current?.clientWidth||300,height=lawnRef.current?.clientHeight||300
   let changed=false
   for(const uid of list){if(removal.isPicked(uid))continue;const next=advanceGardenResident(positions[uid],dt,width,height,elapsed);if(next!==positions[uid]){positions[uid]=next;changed=true}}
   if(changed)setPoints({...positions})
  }
  frame=requestAnimationFrame(animate)
  return()=>{alive=false;cancelAnimationFrame(frame)}
 },[ids,groupId])

 return <section className="friend-garden" aria-label="친구들의 마당" onTouchStartCapture={event=>{if(event.touches.length>1)removal.cancel()}}><div className="garden-groups" role="tablist" aria-label="친구 그룹"><button type="button" role="tab" aria-selected={!activeGroup} onClick={()=>setGroupId('')}>전체</button>{groups.map(group=><button type="button" role="tab" key={group.id} aria-selected={activeGroup?.id===group.id} onClick={event=>{setGroupId(group.id);event.currentTarget.scrollIntoView?.({block:'nearest',inline:'nearest',behavior:'smooth'})}}>{group.name}</button>)}{onAddGroup&&<button type="button" aria-label="친구 그룹 추가" onClick={onAddGroup}><Plus size={17} aria-hidden="true"/></button>}</div><div ref={pickerTargetRef} className="garden-roster-drop" data-remove-active={!!removal.drag} data-remove-over={!!removal.drag?.over}>{onAddMember&&<GardenFriendPicker onUnfriend={onUnfriend} groups={groups} onRemove={onRemoveMember} key={uid} friends={friends.filter(f=>f.uid!==uid)} profiles={profiles} group={activeGroup} viewport={viewportRef} lawn={lawnRef} onPlace={place} onReorder={onReorder} onDragState={setDrop}/>}</div><div className="garden-drop-stage" data-dragging={drop.active} data-drop-over={!!drop.point}><div className="garden-viewport" ref={viewportRef} onClickCapture={onClickCapture} tabIndex={0} aria-label="마당 둘러보기"><div className="garden-canvas" style={{width:zoom*GARDEN_WORLD_RATIO*100+'%'}}><div className="friend-garden-lawn" ref={lawnRef} style={{width:100/zoom+'%',transform:`scale(${zoom})`,backgroundImage:`url(${villageUrl})`}}>{drop.point&&<span className="garden-drop-marker" style={{left:drop.point.x+'%',top:drop.point.y+'%'}} aria-hidden="true"><Plus size={16}/></span>}{residents.map(friend=>{const point=points[friend.uid]||{x:50,y:65,facing:0,moving:false},profile=profiles[friend.uid]||normalizeAvatar(null,friend.name);return <button type="button" className="garden-friend" key={friend.uid} data-garden-pickup={!!onRemoveMember&&friend.uid!==uid&&!!activeGroup?.members?.[friend.uid]||undefined} data-picked={removal.drag?.friend.uid===friend.uid} disabled={removal.busy===friend.uid} aria-describedby={friend.uid!==uid&&activeGroup?'garden-member-removal-instructions':undefined} onPointerDown={event=>removal.start(event,friend)} onPointerMove={removal.move} onPointerUp={event=>removal.finish(event)} onPointerCancel={event=>removal.finish(event,true)} onLostPointerCapture={event=>removal.finish(event,true)} onKeyDown={event=>{if(event.key==='Escape')removal.cancel();if(event.key==='Delete'){event.preventDefault();void removal.remove(friend)}}} style={{left:point.x+'%',top:point.y+'%',zIndex:selected===friend.uid?200:Math.round(point.y)}} aria-label={friend.name+' 아바타'} aria-expanded={selected===friend.uid} onClick={()=>{if(!removal.suppressClick())setSelected(s=>s===friend.uid?'':friend.uid)}}><PixelAvatar uid={friend.uid} profile={profile} facing={point.facing} moving={point.moving} seated={false} scale={.48} label={friend.name+'의 아바타'}/>{online[friend.uid]&&<i className="garden-online" role="img" aria-label={friend.name+' 접속 중'}/>} {selected===friend.uid&&<span className="garden-name" role="status" style={point.x<25?{left:0,transform:'none'}:point.x>75?{left:'auto',right:0,transform:'none'}:undefined}>{profiles[friend.uid]?.name||friend.name}</span>}</button>})}</div></div></div></div><span id="garden-member-removal-instructions" className="faith-sr-only">친구를 위의 목록으로 끌어놓거나 Delete 키를 누르면 선택한 그룹에서 뺍니다. 친구 관계는 유지됩니다.</span>{removal.message&&<span role="status" className="faith-sr-only">{removal.message}</span>}{removal.error&&<p role="alert" className="garden-removal-error">{removal.error}</p>}{removal.ghost}</section>
}
