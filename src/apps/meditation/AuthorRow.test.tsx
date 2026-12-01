// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import {render,screen,cleanup,fireEvent} from '@testing-library/react'
import {afterEach,it,expect,vi} from 'vitest'
import {AuthorRow} from './MeditationApp'
afterEach(cleanup)
it('allows pinning another author without exposing their edit/delete actions',()=>{
 const pin=vi.fn()
 render(<AuthorRow name="이웃" canManage={false} onEdit={vi.fn()} onDelete={vi.fn()} onPin={pin}/>)
 fireEvent.click(screen.getByLabelText('더보기'))
 fireEvent.click(screen.getByRole('button',{name:'날짜 상단에 고정'}))
 expect(pin).toHaveBeenCalledOnce()
 expect(screen.queryByRole('button',{name:'수정'})).toBeNull();expect(screen.queryByRole('button',{name:'삭제'})).toBeNull()
})
it('keeps owner controls and disables repeated pin requests while saving',()=>{
 render(<AuthorRow name="내 글" canManage onEdit={vi.fn()} onDelete={vi.fn()} onPin={vi.fn()} pinned pinBusy/>)
 fireEvent.click(screen.getByLabelText('더보기'))
 expect(screen.getByRole('button',{name:'수정'})).toBeInTheDocument()
 expect(screen.getByRole('button',{name:'삭제'})).toBeInTheDocument()
 expect(screen.getByRole('button',{name:'고정 해제'})).toBeDisabled()
})
