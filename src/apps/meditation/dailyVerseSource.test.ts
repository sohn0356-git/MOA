// @vitest-environment jsdom
import {beforeEach,afterEach,it,expect,vi} from 'vitest'
import {loadDailyVerse,isDatedVerse} from './dailyVerseSource'
const date='2026-12-01',payload={date,range:['고린도후서',6,1,1],verses:[{number:1,text:'오늘의 말씀'}]}
beforeEach(()=>localStorage.clear())
afterEach(()=>vi.useRealTimers())
it('recovers a cached SDK miss using an independent REST read',async()=>{
 const request=vi.fn().mockImplementation(async(url:string)=>({ok:true,json:async()=>url.includes('firebaseio')?payload:{...payload,date:'2026-11-30'}}))
 expect(await loadDailyVerse(date,async()=>null,request)).toEqual(payload)
 expect(request).toHaveBeenCalledWith(expect.stringContaining('/2026/1201.json'),expect.objectContaining({cache:'no-store'}))
 const primary=vi.fn();expect(await loadDailyVerse(date,primary,request)).toEqual(payload);expect(primary).not.toHaveBeenCalled()
})
it('uses the dated Git snapshot during a database outage and ignores the wrong date',async()=>{
 const request=vi.fn().mockImplementation(async(url:string)=>({ok:true,json:async()=>url.includes('raw.githubusercontent')?payload:{...payload,date:'2026-11-30'}}))
 expect(await loadDailyVerse(date,async()=>{throw Error('offline')},request)).toEqual(payload)
 expect(isDatedVerse({...payload,verses:[]},date)).toBe(false)
 expect(isDatedVerse({...payload,date:'2026-11-30'},date)).toBe(false)
})
it('asks the on-demand repair endpoint for the current Korean date only',async()=>{
 vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-30T23:00:00Z'))
 const request=vi.fn().mockImplementation(async(url:string)=>({ok:true,json:async()=>url.includes('cloudfunctions.net')?payload:null}))
 expect(await loadDailyVerse(date,async()=>null,request)).toEqual(payload)
 expect(request.mock.calls.some(([url])=>url.includes('cloudfunctions.net'))).toBe(true)
 localStorage.clear();request.mockClear()
 expect(await loadDailyVerse('2026-11-29',async()=>null,request)).toBeNull()
 expect(request.mock.calls.some(([url])=>url.includes('cloudfunctions.net'))).toBe(false)
})
it('does not let a stalled SDK query block independent sources forever',async()=>{
 vi.useFakeTimers()
 const task=loadDailyVerse(date,()=>new Promise(()=>{}),vi.fn().mockResolvedValue({ok:true,json:async()=>payload}))
 await vi.advanceTimersByTimeAsync(4000)
 expect(await task).toEqual(payload)
})
