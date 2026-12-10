import {useEffect,useRef,useState,type ReactNode} from 'react'
import {CommentComposer} from '../../components/CommentComposer'
import './DevotionCommentSection.css'
export function DevotionCommentSection({id,author,count,loggedIn,draft,onChange,onSave,onSignIn,focusVersion,children}:{id:string;author:string;count:number;loggedIn:boolean;draft:string;onChange:(value:string)=>void;onSave:()=>Promise<void>;onSignIn?:()=>void;focusVersion:number;children:ReactNode}){
 const area=useRef<HTMLElement>(null),locked=useRef(false),alive=useRef(true)
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('')
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
 useEffect(()=>{const frame=requestAnimationFrame(()=>{const target=area.current?.querySelector<HTMLElement>(loggedIn?'textarea':'button');target?.focus({preventScroll:true});target?.scrollIntoView({block:'center',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})});return()=>cancelAnimationFrame(frame)},[focusVersion,loggedIn])
 async function save(){if(locked.current||!draft.trim())return;locked.current=true;setBusy(true);setError('');setMessage('');try{await onSave();if(alive.current)setMessage('댓글을 남겼어요.')}catch{if(alive.current)setError('댓글을 등록하지 못했어요. 내용을 보관했으니 다시 시도해주세요.')}finally{locked.current=false;if(alive.current)setBusy(false)}}
 return <section ref={area} id={id} className="faith-devotion-comments" aria-label="묵상 댓글"><h4>댓글 <span>{count}</span></h4>{loggedIn?<CommentComposer label={author+'님에게 댓글'} fieldLabel="묵상 댓글 입력" placeholder="따뜻한 마음을 나눠주세요" value={draft} onChange={value=>{setMessage('');onChange(value)}} onSave={()=>void save()} actionLabel={busy?'등록 중…':'댓글 등록'} disabled={busy} maxLength={2000}/>:<div className="faith-devotion-comment-login"><p>로그인 후 댓글을 남길 수 있어요.</p><button type="button" onClick={onSignIn}>로그인하고 댓글 쓰기</button></div>}{error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}{children}</section>
}
