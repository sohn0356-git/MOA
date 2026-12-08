// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import {cleanup,fireEvent,render,screen} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {PassagePicker} from './PassagePicker'
beforeEach(()=>{HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')}})
afterEach(cleanup)
it('searches an exact reference and sends it without applying invalid input',()=>{
 const choose=vi.fn();render(<PassagePicker onChoose={choose} onClose={()=>{}}/>)
 expect(screen.queryByRole('textbox')).toBeNull();fireEvent.click(screen.getByRole('button',{name:'검색 열기'}));expect(screen.queryByRole('tablist',{name:'성경 구분'})).toBeNull()
 const input=screen.getByRole('textbox',{name:'성경이나 구절 검색'})
 fireEvent.change(input,{target:{value:'시편 23편'}});fireEvent.click(screen.getByRole('button',{name:'시편 23:1-6 읽기'}));expect(choose).toHaveBeenCalledWith({book:'시편',chapter:23,start:1,end:6})
 fireEvent.change(input,{target:{value:'시편 999:1'}});expect(screen.queryByRole('button',{name:/999/})).toBeNull();expect(screen.getByRole('status')).toBeVisible();expect(screen.getByRole('button',{name:'시편 23:1-6 읽기'})).toBeDisabled();fireEvent.click(screen.getByRole('button',{name:'검색 닫기'}));expect(screen.getByRole('tablist',{name:'성경 구분'})).toBeVisible();expect(screen.queryByRole('textbox')).toBeNull()
})
it('selects a book, chapter and range and keeps the end at or after start',()=>{
 const choose=vi.fn();render(<PassagePicker onChoose={choose} onClose={()=>{}}/>)
 fireEvent.click(screen.getByRole('button',{name:'요한복음'}));fireEvent.click(screen.getByRole('button',{name:'3장'}))
 fireEvent.change(screen.getByRole('combobox',{name:'시작 절'}),{target:{value:'16'}});fireEvent.change(screen.getByRole('combobox',{name:'끝 절'}),{target:{value:'21'}})
 fireEvent.click(screen.getByRole('button',{name:'요한복음 3:16-21 읽기'}));expect(choose).toHaveBeenCalledWith({book:'요한복음',chapter:3,start:16,end:21})
 fireEvent.change(screen.getByRole('combobox',{name:'시작 절'}),{target:{value:'22'}});expect(screen.getByRole('combobox',{name:'끝 절'})).toHaveValue('22')
})
