// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {DevotionCommentSection} from './DevotionCommentSection'
beforeEach(()=>{vi.stubGlobal('requestAnimationFrame',(callback:FrameRequestCallback)=>{callback(0);return 1});vi.stubGlobal('cancelAnimationFrame',vi.fn());HTMLElement.prototype.scrollIntoView=vi.fn()})
afterEach(()=>{cleanup();vi.unstubAllGlobals()})
const base={id:'comments',author:'서윤',count:2,loggedIn:true,draft:'함께 나눠주셔서 감사해요',onChange:vi.fn(),onSave:vi.fn().mockResolvedValue(undefined),focusVersion:1,children:<p>이전 댓글</p>}
it('reveals and focuses the author-addressed editor after existing comments and refocuses on repeated activation',()=>{
 const view=render(<DevotionCommentSection {...base}/>),input=screen.getByRole('textbox',{name:'묵상 댓글 입력'})
 expect(input).toHaveFocus();expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalled();expect(screen.getByText('서윤님에게 댓글')).toBeVisible()
 expect(input.compareDocumentPosition(screen.getByText('이전 댓글'))&Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy()
 input.blur();view.rerender(<DevotionCommentSection {...base} focusVersion={2}/>);expect(input).toHaveFocus()
})
it('locks duplicate saves and announces success only after completion',async()=>{
 let finish!:()=>void;const save=vi.fn(()=>new Promise<void>(resolve=>{finish=resolve}));render(<DevotionCommentSection {...base} onSave={save}/>);fireEvent.click(screen.getByRole('button',{name:'댓글 등록'}));expect(screen.getByRole('button',{name:'등록 중…'})).toBeDisabled();expect(save).toHaveBeenCalledOnce();finish();await waitFor(()=>expect(screen.getByRole('status')).toHaveTextContent('댓글을 남겼어요.'))
})
it('keeps draft visible on failure and offers login instead of a silent guest submit',async()=>{
 const login=vi.fn(),view=render(<DevotionCommentSection {...base} onSave={vi.fn().mockRejectedValue(Error('offline'))}/>);fireEvent.click(screen.getByRole('button',{name:'댓글 등록'}));await screen.findByRole('alert');expect(screen.getByRole('textbox')).toHaveValue(base.draft)
 view.rerender(<DevotionCommentSection {...base} loggedIn={false} onSignIn={login}/>);expect(screen.queryByRole('textbox')).toBeNull();fireEvent.click(screen.getByRole('button',{name:'로그인하고 댓글 쓰기'}));expect(login).toHaveBeenCalledOnce()
})

it('shows the selected reply recipient, preserves draft on cancel and returns to normal comments',()=>{
 const cancel=vi.fn(),view=render(<DevotionCommentSection {...base} replyTo={{id:'parent',name:'민준',body:'마음을 함께 나눠요'}} onCancelReply={cancel}/>);expect(screen.getByRole('button',{name:'답글 등록'})).toBeVisible();expect(screen.getAllByText('민준님에게 답글')).toHaveLength(2);fireEvent.click(screen.getByRole('button',{name:'답글 취소'}));expect(cancel).toHaveBeenCalledOnce();view.rerender(<DevotionCommentSection {...base}/>);expect(screen.getByRole('textbox')).toHaveValue(base.draft);expect(screen.getByRole('button',{name:'댓글 등록'})).toBeVisible()
})
