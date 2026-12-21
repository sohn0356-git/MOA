import {EmailAuthProvider,reauthenticateWithCredential,updatePassword,type User} from "firebase/auth"
import {SanctuaryDialog} from "../apps/meditation/SanctuaryDialog"
import {AppInstallTip} from '../components/AppInstallTip'
import {FriendPresenceRuntime,stopAppPresence} from '../components/FriendPresenceRuntime'
import {DevotionReminderRuntime} from '../components/DevotionReminderRuntime'
import {NotificationPermissionIntro} from '../components/NotificationPermissionIntro'
import {Mail} from 'lucide-react'
import {EmailAuthDialog} from '../components/EmailAuthDialog'
import {shouldShowInitialLaunch,markLaunchSeen} from '../lib/launchSession'
import {useCallback,useEffect,useState} from 'react'
import {AppLaunchScreen,type StartupContentState} from '../components/AppLaunchScreen'
import {MeditationApp} from '../apps/meditation/MeditationApp'
import {aiLoginAccounts} from '../data/aiAccounts'
import {AppUpdateBanner} from '../components/AppUpdateBanner'
import {useAuth} from '../hooks/useAuth'
import {useFaithActivity} from '../hooks/useFaithActivity'
import {useAppUpdate} from '../hooks/useAppUpdate'
import './FaithEntry.css'
export function AppShell(){
 const {authError,isAuthLoading,isAuthMutating,signInWithEmail,createEmailAccount,signInWithGoogle,signOutUser,user}=useAuth()
 const [initial,setInitial]=useState(shouldShowInitialLaunch),[loginOverlay,setLoginOverlay]=useState(false),[googlePending,setGooglePending]=useState(false),[deferred,setDeferred]=useState(false),[content,setContent]=useState<StartupContentState|null>(null)
 const [emailOpen,setEmailOpen]=useState(false)
 useEffect(markLaunchSeen,[])
 const activity=useFaithActivity(),activityId=activity.activityId
 const {applyUpdate,hasUpdate,isUpdating,updateError}=useAppUpdate()
 const owner=activityId||user?.uid||'guest'
 const currentContent=content?.owner===owner?content:null
 const ready=!googlePending&&!isAuthLoading&&!isAuthMutating&&!activity.isLoading&&!activity.isSwitching&&!!currentContent
 const showLaunch=(initial||loginOverlay)&&!isUpdating
 const continueLoading=useCallback(()=>{setInitial(false);setLoginOverlay(false);setDeferred(true)},[])
 useEffect(()=>{if(ready){setInitial(false);setLoginOverlay(false);setDeferred(false)}},[ready])
 async function handleGoogleSignIn(){
  setLoginOverlay(true);setGooglePending(true);setDeferred(false)
  try{await signInWithGoogle();await activity.clearActivity()}catch(error){setLoginOverlay(false);setInitial(false);throw error}finally{setGooglePending(false)}
 }
 async function handleEmailSignIn(email:string,password:string,create:boolean){
  if(create)await createEmailAccount(email,password)
  else await signInWithEmail(email,password)
  await activity.clearActivity()
 }
 useEffect(()=>{
  const normalize=()=>{if(location.hash!=='#/meditation')history.replaceState(history.state,'',location.pathname+location.search+'#/meditation')}
  normalize();window.addEventListener('hashchange',normalize);return()=>window.removeEventListener('hashchange',normalize)
 },[])
  async function handleSignOut() {
    try {
      if('serviceWorker'in navigator){try{await Promise.race([navigator.serviceWorker.getRegistration('/MOA/').then(async registration=>{await (await registration?.pushManager.getSubscription())?.unsubscribe()}),new Promise(resolve=>setTimeout(resolve,2000))])}catch{/* Sign-out must remain available offline. */}}
      await Promise.race([stopAppPresence(activityId||user?.uid||''),new Promise(resolve=>setTimeout(resolve,1000))]);await activity.clearActivity(); if (user) await signOutUser() } catch { /* The corresponding auth hook displays the failure. */ }
  }


  return (
      <>
      <FriendPresenceRuntime uid={activityId||user?.uid||''}/>
      <DevotionReminderRuntime uid={activityId||user?.uid||''}/>
      {showLaunch&&<AppLaunchScreen authReady={!isAuthLoading&&!isAuthMutating&&!googlePending} activityReady={!activity.isLoading&&!activity.isSwitching} content={currentContent} signingIn={loginOverlay} onContinue={continueLoading}/>}
      <main inert={isUpdating||showLaunch} className="app-shell app-shell-subapp app-shell-faith" aria-label="MOA 메인">
        {hasUpdate ? <AppUpdateBanner error={updateError} isUpdating={isUpdating} onUpdate={() => void applyUpdate()} /> : null}
        {deferred&&!ready&&<p className="faith-activity-progress" role="status">연결을 기다리는 동안 먼저 둘러볼 수 있어요. 준비된 내용부터 보여드릴게요.</p>}
        {authError ? <p className="faith-entry-error" role="alert">{authError}</p> : null}
        {activity.error ? <p className="faith-entry-error" role="alert">{activity.error}</p> : null}
        {activity.isLoading || activity.isSwitching ? <p role="status" className="faith-activity-progress">AI 권한을 전환하고 있습니다…</p> : null}
        <MeditationApp onStartupState={setContent} churchMember={user ? {uid:user.uid,displayName:user.displayName || user.email?.split('@')[0] || '방문자'} : null}
          churchAuthBusy={isAuthLoading || isAuthMutating}
          onChurchSignIn={async()=>{setEmailOpen(true)}}
          onActivityChange={activity.selectActivity} activityId={activityId} activityBusy={activity.isLoading || activity.isSwitching || isAuthMutating} entryActions={
          (
            <div className="faith-entry-account">
              {(!user || aiLoginAccounts.some(account => account.email === user.email)) ? <button
                className="faith-entry-google" type="button"
                disabled={isAuthLoading || isAuthMutating || activity.isLoading || activity.isSwitching || Boolean(authError?.startsWith('Firebase configuration is missing:'))}
                onClick={() => { void handleGoogleSignIn().catch(() => {}) }}
              ><span aria-hidden="true" className="faith-entry-google-mark">G</span><span>구글 로그인</span></button> : null}
              {(!user || aiLoginAccounts.some(account=>account.email===user.email))&&<button className="faith-entry-google" type="button" aria-label="이메일 로그인" title="이메일 로그인" disabled={isAuthLoading||isAuthMutating||activity.isLoading||activity.isSwitching||Boolean(authError?.startsWith('Firebase configuration is missing:'))} onClick={()=>setEmailOpen(true)}><Mail size={14} aria-hidden="true"/><span>이메일</span></button>}

            </div>
          )
        } profileActions={(user||activityId)?<>
          {user?.email && user.providerData?.some(p=>p.providerId==="password") && !aiLoginAccounts.some(a=>a.email===user.email) && <ChangePassword key={user.uid} user={user} disabled={isAuthMutating||activity.isLoading||activity.isSwitching}/>}
          <button className="faith-entry-google" type="button" disabled={isAuthMutating||activity.isLoading||activity.isSwitching} onClick={()=>void handleSignOut()}>로그아웃</button></>:null} />
      </main>
      <AppInstallTip uid={user?.uid||''} ready={!activity.isLoading&&!activity.isSwitching&&!showLaunch&&!isUpdating&&!emailOpen&&!isAuthLoading&&!isAuthMutating&&!googlePending}/>
      <NotificationPermissionIntro ready={!showLaunch&&!isUpdating&&!emailOpen&&!isAuthLoading&&!isAuthMutating&&!googlePending}/>
      {emailOpen&&<EmailAuthDialog onGoogle={()=>void handleGoogleSignIn().catch(()=>{})} error={authError} onClose={()=>setEmailOpen(false)} onSubmit={handleEmailSignIn}/>}
      </>
    )
}

function ChangePassword({user,disabled}:{user:User;disabled:boolean}){
 const [state,setState]=useState<'closed'|'editing'|'saving'|'done'>('closed')
 const [error,setError]=useState('')
 const saving=state==='saving'
 async function submit(form:HTMLFormElement){
  if(saving||!user.email||disabled)return
  const data=new FormData(form)
  const current=String(data.get('current'))
  const next=String(data.get('next'))
  if(next.length<6)return setError('새 비밀번호를 6자 이상 입력해주세요.')
  if(next!==data.get('confirm'))return setError('새 비밀번호가 서로 다릅니다.')
  if(next===current)return setError('현재 비밀번호와 다른 비밀번호를 입력해주세요.')
  setError('')
  setState('saving')
  try{
   await reauthenticateWithCredential(user,EmailAuthProvider.credential(user.email,current))
   await updatePassword(user,next)
   setState('done')
  }catch(err){
   const messages:Record<string,string>={
    'auth/invalid-credential':'현재 비밀번호를 확인해주세요.',
    'auth/wrong-password':'현재 비밀번호를 확인해주세요.',
    'auth/too-many-requests':'시도 횟수가 많습니다. 잠시 후 다시 시도해주세요.',
    'auth/network-request-failed':'인터넷 연결을 확인해주세요.',
    'auth/weak-password':'더 안전한 새 비밀번호를 입력해주세요.',
    'auth/password-does-not-meet-requirements':'새 비밀번호가 보안 기준에 맞지 않습니다.'
   }
   setError(messages[(err as {code:string}).code]||'비밀번호를 변경하지 못했습니다. 다시 로그인한 후 시도해주세요.')
   setState('editing')
  }
 }
 return <>
  <button type="button" className="faith-entry-google" disabled={disabled} onClick={()=>{setError('');setState('editing')}}>비밀번호 변경</button>
  {state!=='closed'&&<SanctuaryDialog open title="비밀번호 변경" className="faith-email-dialog" onClose={()=>{if(!saving)setState('closed')}}>
   {state==='done'?<>
    <p role="status">비밀번호가 변경되었습니다.</p>
    <button type="button" className="faith-email-submit" onClick={()=>setState('closed')}>확인</button>
   </>:<form className="faith-email-form" aria-busy={saving} onSubmit={event=>{event.preventDefault();void submit(event.currentTarget)}}>
    <input type="hidden" autoComplete="username" value={user.email||''}/>
    <label><span>현재 비밀번호</span><input required type="password" name="current" autoComplete="current-password" disabled={saving}/></label>
    <label><span>새 비밀번호 (6자 이상)</span><input required type="password" name="next" autoComplete="new-password" disabled={saving}/></label>
    <label><span>새 비밀번호 확인</span><input required type="password" name="confirm" autoComplete="new-password" disabled={saving}/></label>
    {error&&<p role="alert" className="faith-email-error">{error}</p>}
    <button type="submit" className="faith-email-submit" disabled={saving||disabled}>{saving?'변경 중…':'변경하기'}</button>
   </form>}
  </SanctuaryDialog>}
 </>
}
