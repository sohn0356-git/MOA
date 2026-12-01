// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {afterEach,expect,it,vi} from 'vitest'
import {ApplicationDiary} from './ApplicationDiary'
const fake=vi.hoisted(()=>({uid:'me',set:vi.fn().mockResolvedValue(undefined),remove:vi.fn().mockResolvedValue(undefined),next:null as null|((s:{val:()=>unknown})=>void)}))
vi.mock('../../services/faithSession',()=>({getFaithDb:()=>({}),getFaithAuth:()=>({currentUser:{uid:fake.uid}})}))
vi.mock('firebase/database',()=>({ref:(_:unknown,path:string)=>path,push:(path:string)=>path+'/new',set:(...args:unknown[])=>fake.set(...args),remove:(...args:unknown[])=>fake.remove(...args),serverTimestamp:()=>({'.sv':'timestamp'}),onValue:(_:unknown,cb:(s:{val:()=>unknown})=>void)=>{fake.next=cb;cb({val:()=>null});return()=>{fake.next=null}}}))
afterEach(()=>{cleanup();vi.clearAllMocks();vi.restoreAllMocks();fake.uid='me'})
it('saves a date and multiline body to the owner, edits in place, and deletes after confirmation',async()=>{
 render(<ApplicationDiary uid="me" today="2026-12-01"/>);fireEvent.click(screen.getByRole('button',{name:'일기 쓰기'}));fireEvent.change(screen.getByLabelText('적용일기 제목'),{target:{value:'작은 실천'}});fireEvent.change(screen.getByLabelText('적용일기 내용'),{target:{value:'오늘 먼저 인사했다.\n작은 실천'}});fireEvent.change(screen.getByLabelText('적용일기 날짜'),{target:{value:'2026-11-30'}});fireEvent.click(screen.getByRole('button',{name:'일기 저장'}))
 await waitFor(()=>expect(fake.set).toHaveBeenCalledWith('users/me/applicationDiary/new',{date:'2026-11-30',title:'작은 실천',body:'오늘 먼저 인사했다.\n작은 실천',createdAt:{'.sv':'timestamp'}}))
 act(()=>fake.next?.({val:()=>({one:{date:'2026-11-30',title:'기존 제목',body:'기존 내용',createdAt:1}})}));fireEvent.click(screen.getByRole('button',{name:'2026-11-30 적용일기 수정'}));fireEvent.change(screen.getByLabelText('적용일기 내용'),{target:{value:'수정한 내용'}});fireEvent.click(screen.getByRole('button',{name:'일기 저장'}));await waitFor(()=>expect(fake.set).toHaveBeenLastCalledWith('users/me/applicationDiary/one',{date:'2026-11-30',title:'기존 제목',body:'수정한 내용',createdAt:1}))
 vi.spyOn(window,'confirm').mockReturnValue(true);fireEvent.click(screen.getByRole('button',{name:'2026-11-30 적용일기 삭제'}));await waitFor(()=>expect(fake.remove).toHaveBeenCalledWith('users/me/applicationDiary/one'))
})
it('keeps failed writes editable and prevents a stale account from saving',async()=>{
 fake.set.mockRejectedValueOnce(Error('offline'));render(<ApplicationDiary uid="me" today="2026-12-01"/>);fireEvent.click(screen.getByRole('button',{name:'일기 쓰기'}));fireEvent.change(screen.getByLabelText('적용일기 제목'),{target:{value:'작은 실천'}});fireEvent.change(screen.getByLabelText('적용일기 내용'),{target:{value:'보관할 내용'}});fireEvent.click(screen.getByRole('button',{name:'일기 저장'}));await screen.findByRole('alert');expect(screen.getByLabelText('적용일기 내용')).toHaveValue('보관할 내용');fake.uid='other';fake.set.mockClear();fireEvent.click(screen.getByRole('button',{name:'일기 저장'}));expect(fake.set).not.toHaveBeenCalled()
})
it('offers login to guests and does not expose another account records',()=>{
 const view=render(<ApplicationDiary uid="me" today="2026-12-01"/>);act(()=>fake.next?.({val:()=>({one:{date:'2026-11-30',body:'비공개 기록',createdAt:1}})}));expect(screen.getByRole('heading',{name:'오늘의 실천'})).toBeVisible();view.rerender(<ApplicationDiary uid="" today="2026-12-01"/>);expect(screen.queryByText('비공개 기록')).toBeNull();expect(screen.queryByRole('button',{name:'일기 쓰기'})).toBeNull();expect(screen.getByText(/로그인 후/)).toBeVisible()
})
it('does not clear an open diary when the calendar rolls over to tomorrow',()=>{
 const view=render(<ApplicationDiary uid="me" today="2026-12-01"/>);fireEvent.click(screen.getByRole('button',{name:'일기 쓰기'}));fireEvent.change(screen.getByLabelText('적용일기 제목'),{target:{value:'작은 실천'}});fireEvent.change(screen.getByLabelText('적용일기 내용'),{target:{value:'밤에 적던 내용'}});view.rerender(<ApplicationDiary uid="me" today="2026-12-02"/>);expect(screen.getByLabelText('적용일기 내용')).toHaveValue('밤에 적던 내용');expect(screen.getByLabelText('적용일기 날짜')).toHaveValue('2026-12-01')
})
