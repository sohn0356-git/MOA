// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import {set as saveFirebase} from 'firebase/database'
import { MeditationApp } from './MeditationApp'
const state = vi.hoisted(() => ({
  user: { uid: 'owner', displayName: 'Google 사용자', email: 'owner@example.com', photoURL: '' },
  entries: {} as Record<string, unknown>,
  publicPhotos: {} as Record<string, unknown>,
  ownPhotos: {} as Record<string, unknown>,
  praiseBank: {} as Record<string, unknown>,
  update: vi.fn(),
  parallelMissing:false,
  parallelMismatch:false,
  plan: { date: '2026-10-31', title: '말씀', theme: '사랑', reference: '요한복음 13:34', question: '오늘의 적용은?', verses: [{ number: 1, text: '서로 사랑하라' }] },
}))
vi.mock('../../services/firebase', () => ({
  getFirebaseAuth: () => ({ currentUser: state.user }), getRealtimeDb: () => ({}), getFirebaseStorage: () => ({}),
}))
vi.mock('../../services/faithSession', () => ({ getFaithAuth: () => ({ currentUser: state.user }), getFaithDb: () => ({}), getFaithStorage: () => ({}) }))
vi.mock('firebase/auth', () => ({ updateProfile: vi.fn() }))
vi.mock('firebase/storage', () => ({ deleteObject: vi.fn(), getDownloadURL: vi.fn(), ref: vi.fn(), uploadBytesResumable: vi.fn() }))
vi.mock('firebase/database', () => ({
  query:(path:string)=>path, orderByChild:vi.fn(),equalTo:vi.fn(),limitToLast:vi.fn(),
  ref: (_db: unknown, path = '') => path,
  onValue: (path: string, callback: (snapshot: { val: () => unknown }) => void) => {
    callback({ val: () => path === 'users/' + state.user.uid + '/meditationEntries' ? state.entries : path === 'users/' + state.user.uid + '/crossPhotos' ? state.ownPhotos : path === 'crossPhotos' ? state.publicPhotos : path === 'lunchPraiseTracks' ? state.praiseBank : null })
    return () => {}
  },
  get: vi.fn(async () => ({ val: () => null })), push: () => ({ key: 'new-entry' }),
  update: state.update, set: vi.fn(), remove: vi.fn(), runTransaction: vi.fn(), serverTimestamp: () => 123,
}))
vi.mock('./useScripturePlan', () => ({ useScripturePlan: (_date:string,language:string,_fetch:unknown,enabled=true) => ({remotePlan:!enabled||language!=='ko'&&state.parallelMissing?null:{...state.plan,reference:language!=='ko'&&state.parallelMismatch?'다른 본문':state.plan.reference,verses:state.plan.verses.map(v=>({...v,text:language==='en'?'Love one another':language==='ja'?'互いに愛し合いなさい':v.text}))},isLoading:false,error:'',isFallback:enabled&&language!=='ko'&&state.parallelMissing,retry:vi.fn()}) }))
const image = 'data:image/png;base64,AAAA'
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new Event('close')) }
  localStorage.clear()
  state.user.uid = 'owner'
  state.parallelMissing=false;state.parallelMismatch=false
  state.publicPhotos = {}
  state.ownPhotos = {}
  state.praiseBank = {}
  state.update.mockReset().mockResolvedValue(undefined)
  state.entries = { original: {
    authorUid: 'owner', authorName: 'AI 01', activityId: 'ai01',
    mind: '수정 전 묵상', apply: '오늘의 적용', prayer: '기도', audience: 'private',
    reference: '요한복음 13:34', theme: '사랑', selectedDate: '2026-10-15', createdAt: '2026-10-15T01:00:00.000Z',
    selectedVerseNumbers: [1], verseText: '서로 사랑하라', crossImage: image,
  } }
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} unobserve() {} })
})
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers() })
async function openEdit() {
  render(<MeditationApp activityId="ai03"/>)
  fireEvent.click(within(screen.getByRole('navigation', { name: 'MOA' })).getByRole('button', { name: '묵상' }))
  fireEvent.click(screen.getByRole('tab', { name: '내 묵상' }))
  fireEvent.click(await screen.findByText('수정 전 묵상'))
  fireEvent.click(screen.getByRole('button', { name: '묵상 수정' }))
  return screen.findByRole('heading', { name: '묵상 수정' })
}
describe('real devotion editing and activity authorship', () => {
  it.each([undefined, null, {}])('edits and saves a Firebase record whose empty verse list is missing (%s)', async selectedVerseNumbers => {
    const original = state.entries.original as Record<string, unknown>
    state.entries.original = { ...original, selectedVerseNumbers }
    if (selectedVerseNumbers === undefined) delete (state.entries.original as Record<string, unknown>).selectedVerseNumbers
    await openEdit()
    const memo = screen.getByRole('textbox', { name: /묵상 메모/ })
    expect((memo as HTMLTextAreaElement).value).toBe('수정 전 묵상')
    fireEvent.change(memo, { target: { value: '말씀 선택 없이 수정한 묵상' } })
    fireEvent.click(screen.getByRole('button', { name: '저장' }))
    await waitFor(() => expect(state.update).toHaveBeenCalled())
    const payload = state.update.mock.calls.find(call => call[1]['users/owner/meditationEntries/original'])![1]['users/owner/meditationEntries/original']
    expect(payload.selectedVerseNumbers).toEqual([])
    expect(payload.mind).toBe('말씀 선택 없이 수정한 묵상')
    expect(payload.verseText).toBe(original.verseText)
    expect(payload.crossImage).toBe(image)
    await waitFor(() => expect(screen.getAllByText('말씀 선택 없이 수정한 묵상').length).toBeGreaterThan(0))
  })

  it('edits an existing AI-owned devotion with the selected AI authentication UID', async () => {
    state.user.uid = 'ai03'
    state.entries.original = { ...(state.entries.original as object), authorUid: 'ai03', authorName: 'AI 03', activityId: 'ai03' }
    await openEdit()
    fireEvent.change(screen.getByRole('textbox', { name: /묵상 메모/ }), { target: { value: 'AI 03 기존 글 수정' } })
    fireEvent.click(screen.getByRole('button', { name: '저장' }))
    await waitFor(() => expect(state.update).toHaveBeenCalled())
    const payload = state.update.mock.calls.find(call => call[1]['users/ai03/meditationEntries/original'])![1]['users/ai03/meditationEntries/original']
    expect(payload.authorUid).toBe('ai03')
    expect(payload.mind).toBe('AI 03 기존 글 수정')
  })

  it('opens an older record, preserves its verse and cross picture, and immediately shows the saved edit', async () => {
    await openEdit()
    const memo = screen.getByRole('textbox', { name: /묵상 메모/ })
    expect((memo as HTMLTextAreaElement).value).toBe('수정 전 묵상')
    fireEvent.change(memo, { target: { value: '수정한 묵상 본문' } })
    fireEvent.click(screen.getByRole('button', { name: '저장' }))
    await waitFor(() => expect(state.update).toHaveBeenCalled())
    const payload = state.update.mock.calls.find(call => call[1]['users/owner/meditationEntries/original'])![1]['users/owner/meditationEntries/original']
    expect(payload.mind).toBe('수정한 묵상 본문')
    expect(payload.selectedVerseNumbers).toEqual([1])
    expect(payload.crossImage).toBe(image)
    expect(payload.authorUid).toBe('owner')
    expect(payload.activityId).toBe('ai01')
    await waitFor(() => expect(screen.queryByRole('heading', { name: '묵상 수정' })).toBeNull())
    expect(screen.getAllByText('수정한 묵상 본문').length).toBeGreaterThan(0)
  })
  it('keeps the editing draft visible when saving fails', async () => {
    await openEdit()
    state.update.mockRejectedValueOnce(new Error('저장 연결 실패'))
    fireEvent.change(screen.getByRole('textbox', { name: /묵상 메모/ }), { target: { value: '다시 저장할 묵상' } })
    fireEvent.click(screen.getByRole('button', { name: '저장' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('저장 연결 실패'))
    expect((screen.getByRole('textbox', { name: /묵상 메모/ }) as HTMLTextAreaElement).value).toBe('다시 저장할 묵상')
  })
  it('uses the selected AI activity name for a new entry without changing the authenticated owner', async () => {
    state.entries = {}
    render(<MeditationApp activityId="ai03"/>)
    fireEvent.click(within(screen.getByRole('navigation', { name: 'MOA' })).getByRole('button', { name: '묵상' }))
    fireEvent.click(screen.getByRole('button', { name: '묵상 쓰기' }))
    fireEvent.change(screen.getByRole('textbox', { name: /묵상 메모/ }), { target: { value: 'AI 03으로 쓴 묵상' } })
    fireEvent.change(screen.getByRole('combobox',{name:'묵상 공개 범위'}),{target:{value:'private'}})
    fireEvent.click(screen.getByRole('button', { name: '저장' }))
    await waitFor(() => expect(state.update).toHaveBeenCalled())
    const payload = state.update.mock.calls.find(call => call[1]['users/owner/meditationEntries/new-entry'])![1]['users/owner/meditationEntries/new-entry']
    expect(payload.authorUid).toBe('owner')
    expect(payload.activityId).toBe('ai03')
    expect(payload.authorName).toBe('AI 03')
    expect(state.user.uid).toBe('owner')
  })
})

it('selects an AI author inside the composer and blocks posting during authentication', async () => {
  const selectActivity = vi.fn().mockResolvedValue(undefined)
  render(<MeditationApp activityId="ai01" activityBusy onActivityChange={selectActivity}/>)
  fireEvent.click(within(screen.getByRole('navigation', { name: 'MOA' })).getByRole('button', { name: '묵상' }))
  fireEvent.click(screen.getByRole('button', { name: '묵상 쓰기' }))
  fireEvent.change(screen.getByRole('textbox', { name: /묵상 메모/ }), { target: { value: '보존할 초안' } })
  expect(screen.queryByRole('combobox', { name: '새 묵상 작성자' })).toBeNull()
  expect(screen.getByRole('button', { name: '저장하고 피드에 공유' })).toBeDisabled()
  expect(state.update).not.toHaveBeenCalled()
})

it('recovers actual editing fields after a reload and removes the restored draft only after successful save', async () => {
  await openEdit()
  fireEvent.change(screen.getByRole('textbox', { name: /묵상 메모/ }), { target: { value: '새로고침 직전의 묵상' } })
  fireEvent.change(screen.getByRole('combobox', { name: '묵상 공개 범위' }), { target: { value: 'private' } })
  cleanup()
  render(<MeditationApp activityId="ai03"/>)
  fireEvent.click(await screen.findByRole('button', { name: '최근 묵상 이어쓰기' }))
  expect((screen.getByRole('textbox', { name: /묵상 메모/ }) as HTMLTextAreaElement).value).toBe('새로고침 직전의 묵상')
  expect((screen.getByRole('combobox', { name: '묵상 공개 범위' }) as HTMLInputElement).value).toBe('private')
  expect(screen.getByAltText('묵상에 첨부한 사진')).toHaveAttribute('src', image)
  fireEvent.click(screen.getByRole('button', { name: '저장' }))
  await waitFor(() => expect(state.update).toHaveBeenCalled())
  await waitFor(() => expect(screen.queryByRole('heading', { name: '묵상 수정' })).toBeNull())
  expect(Object.keys(localStorage).filter(key => key.startsWith('moa.faith.devotionDraft.v1:'))).toHaveLength(0)
})

it('shows private devotions only through My posts and does not publish when filtering or reading', async () => {
  render(<MeditationApp activityId="ai03"/>)
  fireEvent.click(within(screen.getByRole('navigation',{name:'MOA'})).getByRole('button',{name:'피드'}))
  expect(screen.queryByRole('button', { name: /의 묵상 보기:/ })).toBeNull()
  expect(screen.queryByRole('button', { name: '묵상 나누기' })).toBeNull()
  expect(screen.queryByRole('navigation', { name: '피드 그룹' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '책갈피 펼치기' }))
  fireEvent.click(within(screen.getByRole('navigation', { name: '피드 그룹' })).getByRole('button', { name: '내 글' }))
  const tile = screen.getByRole('button', { name: /의 묵상 보기:/ })
  expect(tile).toHaveTextContent('')
  fireEvent.click(tile)
  expect(screen.getByText(/수정 전 묵상/)).toBeInTheDocument()
  expect(screen.getByText(/나만 보기 묵상/)).toBeInTheDocument()
  expect(state.update).not.toHaveBeenCalled()
})

it('offers image-only editing on another user’s public devotion without exposing author controls',()=>{
 state.user.uid='ai02';state.entries={}
 state.publicPhotos={devotion_alice_shared:{ownerUid:'alice',authorUid:'alice',authorName:'Alice',sourceType:'devotion',sourceEntryId:'shared',publicId:'devotion_alice_shared',imageUrl:image,caption:'Alice의 전체 공개 묵상',selectedDate:'2026-11-11',createdAt:'2026-10-15T01:00:00.000Z',storagePath:''}}
 render(<MeditationApp activityId="ai03"/>)
 fireEvent.click(within(screen.getByRole('navigation',{name:'MOA'})).getByRole('button',{name:'피드'}))
 fireEvent.click(screen.getByRole('button',{name:/Alice의 묵상 보기/}))
 expect(screen.getByRole('button',{name:'공개 묵상 사진 수정'})).toBeEnabled()
 expect(screen.queryByRole('button',{name:'묵상 수정'})).toBeNull()
 expect(screen.queryByRole('button',{name:'삭제'})).toBeNull()
 fireEvent.click(screen.getByRole('button',{name:'공개 묵상 사진 수정'}))
 expect(screen.getByRole('button',{name:'사진 수정 저장'})).toBeDisabled()
 expect(screen.getByRole('button',{name:'닫기'})).toBeInTheDocument()
 expect(state.update).not.toHaveBeenCalled()
})

it('combines devotion and prayer under one bottom tab and places the gated sanctuary in the center',async()=>{
 const login=vi.fn().mockResolvedValue(undefined)
 render(<MeditationApp activityId="ai03" onChurchSignIn={login}/>)
 const nav=screen.getByRole('navigation',{name:'MOA'})
 expect(within(nav).getByRole('button',{name:'예배당'})).toHaveAttribute('aria-current','page')
 expect(screen.getByRole('heading',{name:'로그인하고 들어오세요'})).toBeInTheDocument()
 expect(within(nav).getAllByRole('button').map(button=>button.textContent)).toEqual(['피드','묵상','예배당','질문','내 기록'])
 fireEvent.click(within(nav).getByRole('button',{name:'묵상'}))
 fireEvent.click(within(screen.getByRole('navigation',{name:'묵상과 적용일기'})).getByRole('button',{name:'적용일기'}))
 expect(screen.getByRole('region',{name:'적용일기'})).toBeInTheDocument()
 expect(screen.queryByRole('tab',{name:'함께 기도'})).toBeNull()
 expect(within(nav).getByRole('button',{name:'묵상'})).toHaveAttribute('aria-current','page')
 fireEvent.click(screen.getByRole('button',{name:'일기 쓰기'}))
 expect(screen.getByRole('textbox',{name:'적용일기 내용'})).toBeInTheDocument()
 fireEvent.click(within(nav).getByRole('button',{name:'예배당'}))
 // An AI activity UID already exists in this test; it does not bypass primary account login.
 expect(screen.getByRole('heading',{name:'로그인하고 들어오세요'})).toBeInTheDocument()
 expect(screen.queryByRole('textbox',{name:'예배당 개인 기도 메모'})).toBeNull()
 fireEvent.click(screen.getByRole('button',{name:'로그인하고 예배당 입장'}))
 await waitFor(()=>expect(login).toHaveBeenCalledOnce())
})

it('shows a playable daily praise from historical uploads when today has no entry, and keeps it after remount',async()=>{
 state.praiseBank={'2020-01-01':{videoId:'abcdefghijk'},'2021-02-03':{youtubeUrl:'https://youtu.be/lmnopqrstuv'},invalid:{youtubeUrl:'https://example.com/broken'}}
 const first=render(<MeditationApp/>)
 fireEvent.click(within(screen.getByRole('navigation',{name:'MOA'})).getByRole('button',{name:'피드'}))
 expect(screen.queryByTitle('오늘의 찬송 추천 YouTube 영상')).toBeNull();fireEvent.click(screen.getByRole('button',{name:'오찬추 펼치기'}))
 const player=await screen.findByTitle('오늘의 찬송 추천 YouTube 영상')
 const src=player.getAttribute('src')
 expect(src).toMatch(/^https:\/\/www[.]youtube[.]com\/embed\/(abcdefghijk|lmnopqrstuv)[?]/)
 expect(screen.queryByText('오늘의 찬양을 준비하고 있어요.')).toBeNull()
 fireEvent.click(screen.getByRole('button',{name:'오찬추 접기'}));expect(screen.queryByTitle('오늘의 찬송 추천 YouTube 영상')).toBeNull()
 first.unmount()
 state.praiseBank=Object.fromEntries(Object.entries(state.praiseBank).reverse())
 render(<MeditationApp/>)
 fireEvent.click(within(screen.getByRole('navigation',{name:'MOA'})).getByRole('button',{name:'피드'}))
 expect(screen.queryByTitle('오늘의 찬송 추천 YouTube 영상')).toBeNull();fireEvent.click(screen.getByRole('button',{name:'오찬추 펼치기'}))
 expect((await screen.findByTitle('오늘의 찬송 추천 YouTube 영상')).getAttribute('src')).toBe(src)
})

it('refreshes the daily player at Korean midnight even when the library has only one song',async()=>{
 vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-11-19T14:59:00Z'))
 state.praiseBank={'2020-01-01':{videoId:'abcdefghijk'}}
 render(<MeditationApp/>)
 fireEvent.click(within(screen.getByRole('navigation',{name:'MOA'})).getByRole('button',{name:'피드'}))
 fireEvent.click(screen.getByRole('button',{name:'오찬추 펼치기'}))
 const previous=await screen.findByTitle('오늘의 찬송 추천 YouTube 영상')
 vi.setSystemTime(new Date('2026-11-19T15:00:00Z'))
 fireEvent.focus(window)
 await waitFor(()=>expect(previous.isConnected).toBe(false))
 expect((await screen.findByTitle('오늘의 찬송 추천 YouTube 영상')).getAttribute('src')).toContain('/embed/abcdefghijk?')
 expect(JSON.parse(localStorage.getItem('moa.faith.dailyPraise.v1')!).day).toBe('2026-11-20')
})

it('replaces profile photo editing with the primary-account chapel avatar editor',async()=>{
 const view=render(<MeditationApp activityId="ai03"/>)
 fireEvent.click(within(screen.getByRole('navigation',{name:'MOA'})).getByRole('button',{name:'내 기록'}))
 view.rerender(<MeditationApp activityId="ai03" churchMember={{uid:'google-alice',displayName:'Alice'}}/>)
 expect(screen.getByRole('img',{name:'프로필의 내 아바타'})).toBeInTheDocument()
 expect(screen.queryByRole('button',{name:'프로필 편집'})).toBeNull()
 expect(screen.queryByRole('button',{name:'프로필 사진 변경'})).toBeNull()
 fireEvent.click(screen.getByRole('button',{name:'아바타 편집'}))
 fireEvent.click(screen.getByRole('tab',{name:'여성'}))
 fireEvent.click(screen.getByRole('button',{name:'라벤더 샘플 선택'}))
 fireEvent.click(screen.getByRole('button',{name:'캐릭터 저장'}))
 await waitFor(()=>expect(saveFirebase).toHaveBeenCalledWith('sanctuary/avatars/google-alice',expect.objectContaining({name:'Alice',gender:'female'})))
 expect(screen.getByRole('img',{name:'프로필의 내 아바타'})).toHaveAttribute('data-gender','female')
 expect(state.update).not.toHaveBeenCalled()
})

it('pairs verses in two languages and opens writing from the end with both texts',async()=>{
 render(<MeditationApp/>)
 fireEvent.click(within(screen.getByRole('navigation',{name:'MOA'})).getByRole('button',{name:'묵상'}))
 expect(screen.queryByRole('button',{name:'대조 읽기'})).toBeNull()
 expect(screen.getByRole('button',{name:'말씀 언어 선택'})).toHaveTextContent('한글 + 영어')
 expect(document.querySelector('.faith-verse-translation')).toHaveTextContent('Love one another')
 fireEvent.click(document.querySelector('.faith-verse-list button')!)
 fireEvent.click(screen.getByRole('button',{name:'묵상하기'}))
 await waitFor(()=>expect(screen.getByRole('heading',{name:'묵상 작성'})).toHaveFocus())
 expect(document.querySelector('.faith-selected-quote')).toHaveTextContent('서로 사랑하라')
 expect(document.querySelector('.faith-selected-quote')).toHaveTextContent('Love one another')
 expect(document.querySelector('.faith-selected-quote')?.textContent).not.toMatch(/\[(한국어|English)\]/)
 fireEvent.change(screen.getByRole('textbox',{name:/묵상 메모/}),{target:{value:'두 언어로 묵상한 내용'}})
 fireEvent.change(screen.getByRole('combobox',{name:'묵상 공개 범위'}),{target:{value:'private'}})
 fireEvent.click(screen.getByRole('button',{name:'저장'}))
 await waitFor(()=>expect(state.update).toHaveBeenCalled())
 const payload=state.update.mock.calls.find(c=>c[1]['users/owner/meditationEntries/new-entry'])![1]['users/owner/meditationEntries/new-entry']
 expect(payload.verseText).toContain('서로 사랑하라');expect(payload.verseText).toContain('Love one another')
})
it.each(['missing','mismatched'])('does not present a %s translation as the matching second language',kind=>{
 state.parallelMissing=kind==='missing';state.parallelMismatch=kind==='mismatched'
 render(<MeditationApp/>);fireEvent.click(within(screen.getByRole('navigation',{name:'MOA'})).getByRole('button',{name:'묵상'}))
 expect(document.querySelector('.faith-verse-translation')).toBeNull()
 expect(screen.getByText(/같은 날짜·범위 본문을/)).toBeInTheDocument()
 expect(screen.getByRole('button',{name:'English 본문 다시 불러오기'})).toBeInTheDocument()
})
it('remembers multiple selected languages and never permits an empty selection',()=>{
 const view=render(<MeditationApp/>);fireEvent.click(within(screen.getByRole('navigation',{name:'MOA'})).getByRole('button',{name:'묵상'}))
 fireEvent.click(screen.getByRole('button',{name:'말씀 언어 선택'}))
 expect(screen.getByRole('menuitemcheckbox',{name:/한국어/})).toHaveAttribute('aria-checked','true')
 expect(screen.getByRole('menuitemcheckbox',{name:/English/})).toHaveAttribute('aria-checked','true')
 fireEvent.click(screen.getByRole('menuitemcheckbox',{name:/日本語/}))
 expect(document.querySelectorAll('.faith-verse-translation')).toHaveLength(2)
 expect(document.querySelector('[lang=ja]')).toHaveTextContent('互いに愛し合いなさい')
 fireEvent.click(screen.getByRole('menuitemcheckbox',{name:/English/}))
 view.unmount();render(<MeditationApp/>);fireEvent.click(within(screen.getByRole('navigation',{name:'MOA'})).getByRole('button',{name:'묵상'}))
 expect(screen.getByRole('button',{name:'말씀 언어 선택'})).toHaveTextContent('한글 + 일본어')
 fireEvent.click(screen.getByRole('button',{name:'말씀 언어 선택'}));fireEvent.click(screen.getByRole('menuitemcheckbox',{name:/한국어/}))
 expect(screen.getByRole('menuitemcheckbox',{name:/日本語/})).toBeDisabled()
})
it('preserves a saved bilingual quotation when editing only the meditation',async()=>{
 const quote='[한국어] 서로 사랑하라\n[English] Love one another'
 state.entries.original={...state.entries.original as object,verseText:quote}
 await openEdit();expect(document.querySelector('.faith-selected-quote')?.textContent).toBe('서로 사랑하라\nLove one another');fireEvent.change(screen.getByRole('textbox',{name:/묵상 메모/}),{target:{value:'본문을 유지하는 수정'}});fireEvent.click(screen.getByRole('button',{name:'저장'}))
 await waitFor(()=>expect(state.update).toHaveBeenCalled())
 expect(state.update.mock.calls.find(c=>c[1]['users/owner/meditationEntries/original'])![1]['users/owner/meditationEntries/original'].verseText).toBe(quote)
})

it('reports the first actual scripture and entry/feed snapshots for the active content owner',async()=>{
 const status=vi.fn();render(<MeditationApp onStartupState={status}/>)
 await waitFor(()=>expect(status).toHaveBeenLastCalledWith({owner:'owner',entries:true,feed:true,scripture:true}))
})

it('uses Korean and English by default even when the old comparison preference was off',()=>{
 localStorage.setItem('moa.faith.scripture-reading.v1',JSON.stringify({primary:'ja',parallel:false}))
 render(<MeditationApp/>);fireEvent.click(within(screen.getByRole('navigation',{name:'MOA'})).getByRole('button',{name:'묵상'}))
 expect(screen.getByRole('button',{name:'말씀 언어 선택'})).toHaveTextContent('한글 + 영어')
 expect(document.querySelector('.faith-verse-translation')).toHaveTextContent('Love one another')
})

it('keeps separate verse paragraphs when selecting only Korean',()=>{
 const original=state.plan.verses
 state.plan.verses=[{number:1,text:'첫 번째 선택 말씀'},{number:2,text:'두 번째 선택 말씀'}]
 try{
  localStorage.setItem('moa.faith.scripture-reading.v2',JSON.stringify(['ko']))
  render(<MeditationApp/>)
  fireEvent.click(within(screen.getByRole('navigation',{name:'MOA'})).getByRole('button',{name:'묵상'}))
  fireEvent.click(screen.getByRole('button',{name:'말씀 언어 선택'}))
  const english=screen.getByRole('menuitemcheckbox',{name:/English/})
  if(english.getAttribute('aria-checked')==='true')fireEvent.click(english)
  fireEvent.click(screen.getByRole('button',{name:'말씀 언어 선택'}))
  document.querySelectorAll('.faith-verse-list button').forEach(button=>fireEvent.click(button))
  fireEvent.click(screen.getByRole('button',{name:'묵상하기'}))
  expect(document.querySelector('.faith-selected-quote')?.textContent).toBe('첫 번째 선택 말씀\n\n두 번째 선택 말씀')
 }finally{state.plan.verses=original}
})

it('merges photos into the devotion record tab and opens friend groups directly in a separate tab',async()=>{
 const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
 state.entries.original={...state.entries.original as object,selectedDate:date}
 state.ownPhotos={legacy:{imageUrl:image,caption:'예전 사진',selectedDate:date,createdAt:new Date().toISOString()},linked:{imageUrl:image,selectedDate:date,createdAt:new Date().toISOString(),sourceType:'devotion',sourceEntryId:'original'}}
 render(<MeditationApp/>)
 fireEvent.click(within(screen.getByRole('navigation',{name:'MOA'})).getByRole('button',{name:'내 기록'}))
 const tabs=screen.getByRole('tablist',{name:'내 기록 필터'})
 expect(within(tabs).getAllByRole('tab').map(tab=>tab.textContent)).toEqual(['묵상','친구','적용','질문'])
 expect(screen.getByText('수정 전 묵상')).toBeInTheDocument()
 expect(screen.getByRole('img',{name:'묵상 사진'})).toHaveAttribute('src',image)
 expect(screen.getAllByRole('button',{name:/묵상 사진 보기/})).toHaveLength(1)
 expect(screen.queryByRole('button',{name:/친구 관리 친구/})).toBeNull()
 fireEvent.click(within(tabs).getByRole('tab',{name:'친구'}))
 expect(screen.queryByRole('textbox',{name:'새 친구 그룹 이름'})).toBeNull()
 fireEvent.click(await screen.findByRole('button',{name:'친구 그룹 추가'}))
 expect(screen.getByRole('textbox',{name:'새 친구 그룹 이름'})).toBeInTheDocument()
 expect(screen.queryByRole('region',{name:'주간 달력'})).toBeNull()
 expect(screen.queryByRole('dialog',{name:'친구 관리'})).toBeNull()
 expect(screen.queryByText('수정 전 묵상')).toBeNull()
 fireEvent.click(within(tabs).getByRole('tab',{name:'묵상'}))
 expect(screen.getByText('수정 전 묵상')).toBeInTheDocument()
})

it('keeps the home alarm at the right edge, logout in my records and hides AI examples from settings',async()=>{
 render(<MeditationApp entryActions={<button type="button">계정</button>} profileActions={<button type="button">로그아웃</button>}/>)
 const nav=screen.getByRole('navigation',{name:'MOA'})
 fireEvent.click(within(nav).getByRole('button',{name:'피드'}))
 expect(screen.queryByRole('button',{name:'로그아웃'})).toBeNull()
 expect(document.querySelector('.faith-header')?.lastElementChild).toHaveAttribute('aria-label','알림')
 fireEvent.click(within(nav).getByRole('button',{name:'내 기록'}))
 expect(screen.getByRole('button',{name:'로그아웃'})).toBeInTheDocument()
 expect(screen.queryByRole('button',{name:'알림'})).toBeNull()
 fireEvent.click(screen.getByRole('button',{name:'설정'}))
 expect(await screen.findByRole('switch',{name:'묵상 시간 알림'})).toBeInTheDocument()
 expect(screen.getByRole('button',{name:/알림 추가/})).toBeDisabled()
 expect(screen.queryByRole('button',{name:/AI 예시 글/})).toBeNull()
})
