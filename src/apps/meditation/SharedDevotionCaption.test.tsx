// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import {cleanup,fireEvent,render,screen} from '@testing-library/react'
import {afterEach,expect,it,vi} from 'vitest'
import {SharedDevotionCaption,sharedReadingDate,sharedScriptureParts} from './SharedDevotionCaption'
afterEach(cleanup)
const text='고린도후서 6:1\n\n1 [한글] 은혜를 헛되이 받지 말라\n1 [English] Receive not in vain\n\n묵상\n오늘의 마음\n\n기도\n감사합니다'
it('reveals the reading icon only after selecting scripture and opens on its separate action',()=>{
 const read=vi.fn();render(<SharedDevotionCaption text={text} onRead={read}/>)
 expect(screen.queryByRole('button',{name:'이 날짜의 말씀 묵상하기'})).toBeNull()
 fireEvent.click(screen.getByRole('button',{name:'공유된 말씀 선택'}));expect(read).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'이 날짜의 말씀 묵상하기'}));expect(read).toHaveBeenCalledOnce()
 fireEvent.click(screen.getByRole('button',{name:'공유된 말씀 선택'}));expect(screen.queryByRole('button',{name:'이 날짜의 말씀 묵상하기'})).toBeNull()
 expect(screen.getByText(/오늘의 마음/)).toBeVisible()
})
it('separates only the scripture from devotion/prayer and removes old language prefixes',()=>{
 const parts=sharedScriptureParts(text);expect(parts.scripture).toContain('Receive not in vain');expect(parts.scripture).not.toContain('[English]');expect(parts.scripture).not.toContain('오늘의 마음');expect(parts.body).toContain('오늘의 마음')
 expect(sharedScriptureParts('묵상\n내 마음')).toEqual({scripture:'',body:'묵상\n내 마음'})
})
it('keeps text readable without a valid reading destination and supports scripture-only posts',()=>{
 const {rerender}=render(<SharedDevotionCaption text={text}/>);expect(screen.queryByRole('button')).toBeNull();expect(screen.getByText(/은혜를 헛되이/)).toBeVisible()
 rerender(<SharedDevotionCaption text="요한복음 3:16\n하나님이 세상을 사랑하사" onRead={()=>{}}/>);expect(screen.getByRole('button',{name:'공유된 말씀 선택'})).toBeVisible()
})
it('uses the selected scripture day only, rejecting missing, malformed and impossible dates',()=>{
 expect(sharedReadingDate('2026-11-30')).toBe('2026-11-30');expect(sharedReadingDate('2024-02-29')).toBe('2024-02-29')
 for(const value of ['', '2026-02-29','2026-13-01','2026-11-31','2026-12-01T00:00:00Z'])expect(sharedReadingDate(value)).toBe('')
})
