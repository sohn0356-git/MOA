import {useEffect,useId,useRef,useState} from 'react'
import {Download,Share2,SquarePlus,MoreVertical,Smartphone,X} from 'lucide-react'
import './AppInstallTip.css'
type InstallPrompt=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>}
export const INSTALL_TIP_PREFIX='moa.install-tip.v1:'
const dismissed=new Set<string>()
export function installPlatform(device:{userAgent:string;platform?:string;maxTouchPoints?:number}){
 if(/iPhone|iPad|iPod/i.test(device.userAgent)||device.platform==='MacIntel'&&(device.maxTouchPoints||0)>1)return 'ios'
 return /Android/i.test(device.userAgent)?'android':null
}
function standalone(){return !!navigator.standalone||!!window.matchMedia?.('(display-mode: standalone)').matches||!!window.matchMedia?.('(display-mode: fullscreen)').matches||!!window.matchMedia?.('(display-mode: minimal-ui)').matches}
function seen(uid:string){if(dismissed.has(uid))return true;for(const storage of ['localStorage','sessionStorage'] as const)try{if(window[storage].getItem(INSTALL_TIP_PREFIX+uid)==='1')return true}catch{/* Storage can be unavailable in private browsing. */}return false}
function remember(uid:string){dismissed.add(uid);try{localStorage.setItem(INSTALL_TIP_PREFIX+uid,'1')}catch{try{sessionStorage.setItem(INSTALL_TIP_PREFIX+uid,'1')}catch{/* Remember for this page session. */}}}
export function AppInstallTip({uid,ready}:{uid:string;ready:boolean}){
 const platform=installPlatform(navigator),title=useId(),body=useId(),actor=useRef(uid),lock=useRef(false);actor.current=uid
 const [installed,setInstalled]=useState(standalone),[prompt,setPrompt]=useState<InstallPrompt|null>(null),[blocked,setBlocked]=useState(true),[settled,setSettled]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[,refresh]=useState(0)
 useEffect(()=>{
  const capture=(event:Event)=>{if(platform!=='android')return;event.preventDefault();setPrompt(event as InstallPrompt)}
  const done=()=>{setInstalled(true);setPrompt(null)}
  const media=window.matchMedia?.('(display-mode: standalone)'),change=()=>{if(standalone())done()}
  window.addEventListener('beforeinstallprompt',capture);window.addEventListener('appinstalled',done);media?.addEventListener?.('change',change)
  return()=>{window.removeEventListener('beforeinstallprompt',capture);window.removeEventListener('appinstalled',done);media?.removeEventListener?.('change',change)}
 },[platform])
 useEffect(()=>{if(!platform||!uid||installed){setBlocked(true);return}const update=()=>setBlocked(!!document.querySelector('dialog[open],[role="dialog"][aria-modal="true"]'));update();const observer=new MutationObserver(update);observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','aria-modal']});return()=>observer.disconnect()},[platform,uid,installed])
 useEffect(()=>{setSettled(false);setError('');if(!ready||!uid||blocked||installed||!platform||seen(uid))return;const timer=window.setTimeout(()=>setSettled(true),800);return()=>clearTimeout(timer)},[ready,uid,blocked,installed,platform])
 const visible=ready&&!!uid&&!installed&&!blocked&&settled&&!!platform&&!seen(uid)
 function close(){if(busy)return;remember(uid);refresh(value=>value+1)}
 useEffect(()=>{if(!visible)return;const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')close()};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape)},[visible,busy,uid])
 async function install(){if(!prompt||lock.current)return;const owner=uid,event=prompt;lock.current=true;setBusy(true);setError('');setPrompt(null);try{await event.prompt();const result=await event.userChoice;if(result.outcome==='accepted'){remember(owner);setInstalled(true);refresh(value=>value+1)}}catch{if(actor.current===owner)setError('브라우저 메뉴에서 설치할 수 있어요.')}finally{lock.current=false;setBusy(false)}}
 if(!visible)return null
 const inApp=/KAKAOTALK|Instagram|FBAN|FBAV|NAVER|DaumApps|; wv\)/i.test(navigator.userAgent),safariNeeded=platform==='ios'&&(/CriOS|FxiOS|EdgiOS|GSA\//i.test(navigator.userAgent)||inApp)
 return <aside className="moa-install-tip" role="dialog" aria-modal="false" aria-labelledby={title} aria-describedby={body} aria-live="polite"><header><span className="moa-install-tip-icon"><Smartphone size={22} aria-hidden="true"/></span><div><h2 id={title}>모아를 홈 화면에 추가해보세요</h2><p>앱처럼 바로 열 수 있어요.</p></div><button type="button" className="moa-install-tip-close" aria-label="설치 안내 닫기" disabled={busy} onClick={close}><X size={18}/></button></header><div id={body}>{platform==='ios'?<><p className="moa-install-tip-browser">{safariNeeded?'Safari에서 MOA를 열어주세요.':'iPhone · iPad'}</p><ol><li><Share2 size={17} aria-hidden="true"/><span>Safari의 <strong>공유</strong> 버튼을 눌러요.</span></li><li><SquarePlus size={17} aria-hidden="true"/><span><strong>홈 화면에 추가 → 추가</strong>를 선택해요.</span></li></ol></>:<><p className="moa-install-tip-browser">{inApp?'Chrome에서 MOA를 열어주세요.':'Android'}</p><ol><li><MoreVertical size={17} aria-hidden="true"/><span>브라우저의 <strong>⋮ 메뉴</strong>를 열어요.</span></li><li><Download size={17} aria-hidden="true"/><span><strong>앱 설치</strong> 또는 <strong>홈 화면에 추가</strong>를 선택해요.</span></li></ol></>}</div>{error&&<p role="status" className="moa-install-tip-error">{error}</p>}<footer>{prompt&&!inApp?<><button type="button" disabled={busy} onClick={close}>나중에</button><button type="button" disabled={busy} onClick={()=>void install()}><Download size={16}/>{busy?'설치 확인 중…':'앱 설치'}</button></>:<button type="button" disabled={busy} onClick={close}>{busy?'설치 확인 중…':'확인했어요'}</button>}</footer></aside>
}
