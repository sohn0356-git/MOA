// @vitest-environment jsdom
import {act,cleanup,renderHook} from '@testing-library/react'
import {afterEach,beforeEach,it,expect,vi} from 'vitest'
import {useFeedPins} from './useFeedPins'
const state=vi.hoisted(()=>({user:{uid:'ai02'} as {uid:string}|null,set:vi.fn(),remove:vi.fn(),stop:vi.fn(),fail:()=>{},reads:0}))
vi.mock('../../services/faithSession',()=>({getFaithAuth:()=>({currentUser:state.user}),getFaithDb:()=>({})}))
vi.mock('firebase/database',()=>({ref:(_db:unknown,path:string)=>path,set:(...args:unknown[])=>state.set(...args),remove:(...args:unknown[])=>state.remove(...args),serverTimestamp:()=>({'.sv':'timestamp'}),onValue:(_path:string,cb:(snapshot:{val:()=>unknown})=>void,fail:()=>void)=>{state.reads++;state.fail=fail;cb({val:()=>({post:{pinnedAt:123,ownerUid:'author',pinnedBy:'ai01'}})});return state.stop}}))
afterEach(cleanup)
beforeEach(()=>{vi.clearAllMocks();state.user={uid:'ai02'};state.set.mockResolvedValue(undefined);state.remove.mockResolvedValue(undefined);state.reads=0})
it('uses authenticated AI identity and server time to pin or remove a shared pin',async()=>{
 const {result}=renderHook(()=>useFeedPins('ai02'))
 expect(result.current.loaded).toBe(true)
 await act(async()=>result.current.toggle('new','author'))
 expect(state.set).toHaveBeenCalledWith('faithFeedPins/new',{pinnedAt:{'.sv':'timestamp'},pinnedBy:'ai02',ownerUid:'author'})
 await act(async()=>result.current.toggle('post','author'))
 expect(state.remove).toHaveBeenCalledWith('faithFeedPins/post')
})
it('rejects a regular or switched account before writing',async()=>{
 state.user={uid:'regular'}
 const {result}=renderHook(()=>useFeedPins('regular'))
 await act(async()=>result.current.toggle('post','author'))
 expect(state.set).not.toHaveBeenCalled();expect(state.remove).not.toHaveBeenCalled();expect(result.current.error).toContain('AI 계정')
 state.user={uid:'ai03'}
 await act(async()=>result.current.toggle('post','author'))
 expect(state.remove).not.toHaveBeenCalled()
})
it('recovers a cancelled initial read on focus and gives friendly mutation errors',async()=>{
 const {result}=renderHook(()=>useFeedPins('ai02'))
 act(()=>state.fail());expect(result.current.loaded).toBe(false)
 act(()=>window.dispatchEvent(new Event('focus')))
 expect(state.reads).toBe(2);expect(result.current.loaded).toBe(true)
 act(()=>state.fail());act(()=>document.dispatchEvent(new Event('visibilitychange')))
 expect(state.reads).toBe(3);expect(result.current.loaded).toBe(true)
 state.set.mockRejectedValueOnce(Error('permission_denied'))
 await act(async()=>result.current.toggle('new','author'))
 expect(result.current.error).not.toContain('permission_denied');expect(result.current.busy).toBe('')
})
