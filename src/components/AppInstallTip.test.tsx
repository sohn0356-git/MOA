// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {AppInstallTip,INSTALL_TIP_PREFIX,installPlatform} from './AppInstallTip'
beforeEach(()=>{localStorage.clear();sessionStorage.clear();vi.useFakeTimers();vi.spyOn(navigator,'userAgent','get').mockReturnValue('Mozilla/5.0 (iPhone) AppleWebKit Safari');vi.stubGlobal('matchMedia',vi.fn(()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()})))})
afterEach(()=>{cleanup();vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals()})
const settle=async()=>{await act(async()=>{vi.advanceTimersByTime(810)})}
it('recognizes iOS including desktop-mode iPad, Android and desktop',()=>{
 expect(installPlatform({userAgent:'Macintosh',platform:'MacIntel',maxTouchPoints:5})).toBe('ios');expect(installPlatform({userAgent:'Android Chrome'})).toBe('android');expect(installPlatform({userAgent:'Macintosh',platform:'MacIntel',maxTouchPoints:0})).toBeNull()
})
it('waits for actual login then shows iPhone steps once per account/device',async()=>{
 const view=render(<AppInstallTip uid="" ready/>);await settle();expect(screen.queryByRole('dialog')).toBeNull();view.rerender(<AppInstallTip uid="ios-once" ready/>);await settle();expect(screen.getByRole('dialog')).toHaveTextContent('Safari의');expect(screen.getByRole('dialog')).toHaveTextContent('홈 화면에 추가');fireEvent.click(screen.getByRole('button',{name:'설치 안내 닫기'}));expect(localStorage.getItem(INSTALL_TIP_PREFIX+'ios-once')).toBe('1');view.unmount();render(<AppInstallTip uid="ios-once" ready/>);await settle();expect(screen.queryByRole('dialog')).toBeNull()
})
it('does not interrupt another dialog and resumes after it closes',async()=>{
 const blocker=document.createElement('dialog');blocker.setAttribute('open','');document.body.append(blocker);render(<AppInstallTip uid="queued-ios" ready/>);await settle();expect(screen.queryByText('모아를 홈 화면에 추가해보세요')).toBeNull();await act(async()=>{blocker.remove()});await settle();expect(screen.getByRole('dialog')).toBeVisible()
})
it('suppresses installed/standalone and non-mobile sessions',async()=>{
 vi.stubGlobal('matchMedia',vi.fn(()=>({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()})));render(<AppInstallTip uid="already-app" ready/>);await settle();expect(screen.queryByRole('dialog')).toBeNull()
})
it('captures the Android prompt before login and invokes it only on install click',async()=>{
 vi.spyOn(navigator,'userAgent','get').mockReturnValue('Mozilla/5.0 Android Chrome');const view=render(<AppInstallTip uid="" ready/>),prompt=vi.fn().mockResolvedValue(undefined),event=new Event('beforeinstallprompt',{cancelable:true});Object.assign(event,{prompt,userChoice:Promise.resolve({outcome:'accepted'})});act(()=>{window.dispatchEvent(event)});expect(event.defaultPrevented).toBe(true);expect(prompt).not.toHaveBeenCalled();view.rerender(<AppInstallTip uid="android-native" ready/>);await settle();expect(screen.getByRole('dialog')).toHaveTextContent('Android');await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'앱 설치'}))});expect(prompt).toHaveBeenCalledOnce();expect(screen.queryByRole('dialog')).toBeNull();expect(localStorage.getItem(INSTALL_TIP_PREFIX+'android-native')).toBe('1')
})
it('uses manual Android steps without the native API and hides on appinstalled',async()=>{
 vi.spyOn(navigator,'userAgent','get').mockReturnValue('Mozilla/5.0 Android Chrome');render(<AppInstallTip uid="android-fallback" ready/>);await settle();expect(screen.getByRole('dialog')).toHaveTextContent('⋮ 메뉴');expect(screen.queryByRole('button',{name:'앱 설치'})).toBeNull();act(()=>{window.dispatchEvent(new Event('appinstalled'))});expect(screen.queryByRole('dialog')).toBeNull()
})
