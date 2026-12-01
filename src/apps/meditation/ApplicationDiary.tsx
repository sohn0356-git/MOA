import {useEffect,useRef,useState} from 'react'
import {CalendarDays,Plus,Pencil,Trash2} from 'lucide-react'
import {onValue,ref,push,set,remove,serverTimestamp} from 'firebase/database'
import {getFaithAuth,getFaithDb} from '../../services/faithSession'
import './ApplicationDiary.css'
type Entry={id:string;date:string;title?:string;body:string;createdAt:number}
export function ApplicationDiary({uid,today}:{uid:string;today:string}){
 const [state,setState]=useState({uid,items:[] as Entry[],loaded:!uid}),[editing,setEditing]=useState<string|null>(null),[date,setDate]=useState(today),[title,setTitle]=useState(''),[body,setBody]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const owner=useRef(uid);owner.current=uid
 useEffect(()=>{setState({uid,items:[],loaded:!uid});setEditing(null);setTitle('');setBody('');setDate(today);setError('');if(!uid)return;let alive=true
  const off=onValue(ref(getFaithDb(),'users/'+uid+'/applicationDiary'),snapshot=>{if(alive)setState({uid,items:Object.entries(snapshot.val()||{}).map(([id,e])=>({...e as Omit<Entry,'id'>,id})).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt),loaded:true})},()=>{if(alive)setError('적용일기를 불러오지 못했습니다. 연결을 확인해주세요.')})
  return()=>{alive=false;off()}
 },[uid])
 const items=state.uid===uid?state.items:[]
 const guard=()=>!!uid&&getFaithAuth().currentUser?.uid===uid
 async function save(){if(busy||!guard()||!title.trim()||!body.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(date))return;const actor=uid;setBusy(true);setError('')
  try{const target=editing?ref(getFaithDb(),'users/'+uid+'/applicationDiary/'+editing):push(ref(getFaithDb(),'users/'+uid+'/applicationDiary'));await set(target,{date,title:title.trim(),body:body.trim(),createdAt:items.find(e=>e.id===editing)?.createdAt||serverTimestamp()});if(owner.current===actor){setEditing(null);setTitle('');setBody('')}}catch{if(owner.current===actor)setError('저장하지 못했습니다. 작성 내용은 그대로 두었습니다.')}finally{setBusy(false)}
 }
 async function destroy(entry:Entry){if(busy||!guard()||!window.confirm('이 적용일기를 삭제할까요?'))return;setBusy(true);try{await remove(ref(getFaithDb(),'users/'+uid+'/applicationDiary/'+entry.id))}catch{setError('일기를 삭제하지 못했습니다. 다시 시도해주세요.')}finally{setBusy(false)}}
 return <section className="application-diary" aria-label="적용일기"><header><div><small>말씀을 삶으로</small><h3>적용일기</h3></div>{uid&&editing===null&&<button className="faith-outline-button" type="button" onClick={()=>{setDate(today);setTitle('');setBody('');setEditing('')}}><Plus size={16}/>일기 쓰기</button>}</header>
  {!uid?<p className="faith-panel">로그인 후 나만의 적용일기를 기록할 수 있어요.</p>:<>
  {editing!==null&&<form className="faith-panel application-diary-form" onSubmit={e=>{e.preventDefault();void save()}}><label className="faith-field"><span>날짜</span><input aria-label="적용일기 날짜" type="date" required value={date} disabled={busy} onChange={e=>setDate(e.target.value)}/></label><label className="faith-field"><span>제목</span><input aria-label="적용일기 제목" required maxLength={100} value={title} disabled={busy} placeholder="오늘의 작은 실천" onChange={e=>setTitle(e.target.value)}/></label><label className="faith-field"><span>내용</span><textarea aria-label="적용일기 내용" autoFocus required maxLength={20000} rows={6} value={body} disabled={busy} placeholder="말씀을 어떻게 실천했나요? 작은 경험도 남겨보세요." onChange={e=>setBody(e.target.value)}/></label><div className="application-diary-actions"><button className="faith-text-button" disabled={busy} type="button" onClick={()=>{setEditing(null);setTitle('');setBody('')}}>취소</button><button className="faith-primary" disabled={busy||!title.trim()||!body.trim()||!date} type="submit">{busy?'저장 중…':'일기 저장'}</button></div><small>나에게만 보이는 기록이에요.</small></form>}
  {!state.loaded?<p role="status">적용일기를 불러오고 있어요.</p>:!items.length&&editing===null?<p className="faith-panel">오늘 실천한 작은 한 걸음을 기록해보세요.</p>:<div className="application-diary-board">{items.map(entry=><article className="application-diary-entry" key={entry.id}><header><time dateTime={entry.date}><CalendarDays size={15}/>{entry.date.replaceAll('-','. ')}</time><div><button type="button" aria-label={entry.date+' 적용일기 수정'} disabled={busy} onClick={()=>{setEditing(entry.id);setDate(entry.date);setTitle(entry.title||'');setBody(entry.body)}}><Pencil size={15}/></button><button type="button" aria-label={entry.date+' 적용일기 삭제'} disabled={busy} onClick={()=>void destroy(entry)}><Trash2 size={15}/></button></div></header><h4>{entry.title||'오늘의 실천'}</h4><p>{entry.body}</p></article>)}</div>}
  </>}{error&&<p role="alert">{error}</p>}
 </section>
}

export function useApplicationDiaryCount(uid:string,enabled:boolean){
 const [state,setState]=useState({uid,count:0})
 useEffect(()=>{if(!uid||!enabled)return;let alive=true;const off=onValue(ref(getFaithDb(),'users/'+uid+'/applicationDiary'),snapshot=>{if(alive)setState({uid,count:Object.keys(snapshot.val()||{}).length})},()=>{if(alive)setState({uid,count:0})});return()=>{alive=false;off()}},[uid,enabled])
 return state.uid===uid?state.count:0
}
