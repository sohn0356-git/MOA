import {useEffect,useState} from 'react'
import {onValue,ref,serverTimestamp,set} from 'firebase/database'
import {getFaithDb} from '../../services/faithSession'
import type {FaithConnections} from './useFaithConnections'
import {canReadAllDevotions} from './adminDevotions'

type Grant = {issuer:string;since:number}
function useValue<T>(path:string) {
 const [result,save]=useState<{path:string;value:T|null;failed:boolean}>()
 useEffect(()=>{
  if(!path)return
  return onValue(ref(getFaithDb(),path),
   snap=>save({path,value:snap.val(),failed:false}),
   ()=>save({path,value:null,failed:true}))
 },[path])
 return result?.path===path?result:undefined
}

export function useReaderAccess(social:FaithConnections){
 const uid=social.uid
 const ai=canReadAllDevotions({uid})
 const grant=useValue<Grant>(uid&&!ai?'faithReaderGrants/'+uid:'')?.value
 const friendship=grant&&social.relationship(grant.issuer)
 const delegated=!!(grant&&friendship?.status==='accepted'&&friendship.updatedAt<=grant.since)
 return ai||delegated
}

function FriendAccess({uid,friend}:{uid:string;friend:{uid:string;name:string}}){
 const path='faithReaderGrants/'+friend.uid
 const state=useValue<Grant>(path)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const issuer=state?.value?.issuer
 const mine=issuer===uid
 async function change(){
  if(!window.confirm(friend.name+' ('+friend.uid+')'+(mine?'님의 관리자 권한을 회수할까요?':'님에게 나만 보기와 그룹 글을 포함한 모든 묵상 열람 권한을 줄까요?')))return
  setBusy(true)
  setError('')
  try{await set(ref(getFaithDb(),path),mine?null:{issuer:uid,since:serverTimestamp()})}
  catch{setError('변경하지 못했어요. 친구 관계와 권한을 확인해주세요.')}
  finally{setBusy(false)}
 }
 return <div>
  <span>{friend.name} </span>
  <button className="faith-text-button" type="button" disabled={!state||state.failed||busy||!!issuer&&!mine} onClick={()=>void change()}>
   {state?.failed?'조회 실패':busy?'처리 중…':!state?'확인 중…':mine?'관리자 권한 회수':issuer?'다른 AI가 부여함':'관리자 권한 부여'}
  </button>
  {error&&<p role="alert">{error}</p>}
 </div>
}

export function ReaderControls({social}:{social:FaithConnections}){
 const ai=canReadAllDevotions({uid:social.uid})
 const permission=useValue<boolean>(ai?'faithAdminIssuers/'+social.uid:'')
 if(!ai)return null
 const friends=social.friends.filter(friend=>!canReadAllDevotions(friend))
 return <section className="faith-week-panel">
  <h3>관리자 권한 관리</h3>
  {!permission?<p>권한 확인 중…</p>:permission.failed?<p>권한을 확인하지 못했어요.</p>:permission.value===false?<p>이 계정의 권한 부여가 중지됐어요.</p>:<>
   <p>관리자는 나만 보기와 그룹 글을 포함한 모든 묵상을 읽을 수 있어요. 친구 관계를 해제하면 열람 권한이 중단돼요.</p>
   {friends.map(friend=><FriendAccess key={social.uid+':'+friend.uid} uid={social.uid} friend={friend}/>)}
   {!friends.length&&<p>권한을 줄 수 있는 친구가 없어요.</p>}
  </>}
 </section>
}
