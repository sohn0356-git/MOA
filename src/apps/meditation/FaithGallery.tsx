import { Images, FolderHeart, Plus, UserRound, PanelLeftClose, PanelLeftOpen, X, Pin } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode, type Ref } from 'react'
import { normalizeFeedGroup, DEFAULT_FEED_GROUP } from './feedGroups'
import './FaithGallery.css'
import {groupGalleryDates,galleryDateLabel,galleryPinTime,type GalleryPins} from './galleryDates'

type Photo = { id: string; publicId?: string; imageUrl: string; caption: string; authorName?: string; groupName?: string; selectedDate?:string;createdAt?:string;audience?:string;ownerUid?:string;authorUid?:string }
export function FaithGallery<T extends Photo>({ photos, groups, selectedGroup, onSelectGroup, onAddGroup, header, renderDetail, limit, sentinelRef, view = 'public', onViewChange,renderAuthor,loading=false,error,onRetry,pins={},groupLabels={},managedGroups=false,allLabel='전체 공개' }: {
  allLabel?:string;groupLabels?:Record<string,string>;managedGroups?:boolean;pins?:GalleryPins;loading?:boolean;error?:string;onRetry?:()=>void;
  renderAuthor?:(photo:T)=>ReactNode; photos: T[]; groups: string[]; selectedGroup: string; onSelectGroup: (group: string) => void
  onAddGroup: (group: string) => void; header: ReactNode; renderDetail: (photo: T, close: () => void) => ReactNode
  limit: number; sentinelRef: Ref<HTMLDivElement>; view?: 'public' | 'mine'; onViewChange?: (view: 'public' | 'mine') => void
}) {
  const [bookmarksOpen, setBookmarksOpen] = useState(false)
  const bookmarksId = useId()
  const [opened, setOpened] = useState('')
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const photo = photos.find(item => (item.publicId || item.id) === opened)
  const filtered = useMemo(()=>photos.filter(item => managedGroups || !selectedGroup || normalizeFeedGroup(item.groupName) === selectedGroup),[photos,selectedGroup,managedGroups])
  const dateGroups=useMemo(()=>groupGalleryDates(filtered,limit,pins),[filtered,limit,pins])
  const visiblePhotos=useMemo(()=>dateGroups.flatMap(group=>group.photos),[dateGroups])
  const allGroups = managedGroups?groups:[...new Set([DEFAULT_FEED_GROUP, ...groups.map(normalizeFeedGroup), ...photos.map(item => normalizeFeedGroup(item.groupName))])]
  const close = () => { dialog.current?.close(); setOpened('') }
  useEffect(() => {
    if (photo && !dialog.current?.open) dialog.current?.showModal()
    if (!photo && dialog.current?.open) dialog.current.close()
  }, [photo])
  return <div className="faith-gallery-layout" data-bookmarks-open={bookmarksOpen}>
    <aside className="faith-bookmark-rail">
      <button type="button" className="faith-bookmark-toggle" aria-label={bookmarksOpen ? '책갈피 접기' : '책갈피 펼치기'}
        title={bookmarksOpen ? '책갈피 접기' : '책갈피 펼치기'} aria-expanded={bookmarksOpen} aria-controls={bookmarksId}
        onClick={() => setBookmarksOpen(open => !open)}>
        {bookmarksOpen ? <PanelLeftClose aria-hidden="true" /> : <PanelLeftOpen aria-hidden="true" />}
      </button>
    <nav id={bookmarksId} hidden={!bookmarksOpen} className="faith-bookshelf" aria-label="피드 그룹">
      
      {onViewChange && <button type="button" className="faith-book-spine" aria-pressed={view === 'mine'} onClick={() => onViewChange('mine')}><span className="faith-group-avatar"><UserRound aria-hidden="true" /></span><span className="faith-group-label">내 글</span></button>}
      {['', ...allGroups].map(group => <button type="button" key={group} className="faith-book-spine" aria-pressed={view === 'public' && selectedGroup === group}
        onClick={() => { onViewChange?.('public'); onSelectGroup(group) }}><span className="faith-group-avatar">{group ? <FolderHeart aria-hidden="true" /> : <Images aria-hidden="true" />}</span><span className="faith-group-label">{group ? groupLabels[group]||group : allLabel}</span></button>)}
      <button type="button" className="faith-group-add" aria-label="피드 그룹 추가" title="피드 그룹 추가" onClick={() => setAdding(!adding)}><Plus aria-hidden="true" /></button>
    </nav>
    </aside>
    <div className="faith-gallery-body">
      {header}
      {adding && <form className="faith-group-form" onSubmit={event => { event.preventDefault(); if (!name.trim()) return; onViewChange?.('public'); onAddGroup(normalizeFeedGroup(name)); setName(''); setAdding(false) }}>
        <label>{managedGroups?'친구 그룹 이름':'공개 그룹 이름'}<input autoFocus maxLength={managedGroups?30:40} value={name} onChange={event => setName(event.target.value)} /></label>
        <button type="submit">추가</button><button type="button" onClick={() => setAdding(false)}>취소</button>
      </form>}
      {error&&<p role="alert" className="faith-gallery-empty">{error} <button type="button" onClick={onRetry}>다시 불러오기</button></p>}
      {loading&&!filtered.length&&<div role="status" aria-label="피드를 불러오는 중" className="faith-gallery-grid faith-gallery-skeleton">{Array.from({length:6},(_,index)=><div key={index} aria-hidden="true"/>)}</div>}
      <div className="faith-gallery-days">
        {dateGroups.map(group=><section className="faith-gallery-day" key={group.date||'undated'}>
          {group.date&&<h3 className="faith-gallery-date"><time dateTime={group.date}>{galleryDateLabel(group.date)}</time></h3>}
          <div className="faith-gallery-grid">
        {group.photos.map(item => <div className="faith-gallery-item" key={item.publicId || item.id}><button type="button" className="faith-gallery-tile" key={item.publicId || item.id}
          aria-label={(item.authorName || '이웃') + '의 묵상 보기: ' + item.caption.slice(0, 60)+(galleryPinTime(item,pins)?' · 고정됨':'')} onClick={() => setOpened(item.publicId || item.id)}>
          <div className="faith-gallery-art">{item.imageUrl ? <img src={item.imageUrl} alt="" loading={visiblePhotos.indexOf(item)<4?'eager':'lazy'} decoding="async" /> : <div className="faith-gallery-placeholder"><svg viewBox="0 0 100 120" aria-hidden="true"><path d="M44 10h12v34h28v12H56v54H44V56H16V44h28z" fill="currentColor" /></svg></div>}
</div>
          {galleryPinTime(item,pins)?<span className="faith-gallery-pin" role="img" aria-label="고정된 묵상"><Pin size={12} aria-hidden="true"/></span>:null}
        </button>{renderAuthor?.(item)}</div>)}
          </div>
        </section>)}
      </div>
      {!loading && !error && !filtered.length && <p className="faith-gallery-empty">{view === 'mine' ? '아직 내 글이 없어요. 내 공개 글과 나만 보기 묵상을 이곳에서 모아볼 수 있어요.' : '아직 공개 글이 없어요. 글을 올릴 때 공개 그룹을 지정해보세요.'}</p>}
      <div ref={sentinelRef} aria-hidden="true" className="faith-feed-sentinel" />
    </div>
    <dialog className="faith-gallery-dialog" ref={dialog} aria-label="나눔 상세" onClose={() => setOpened('')} onClick={event => { if (event.target === event.currentTarget) close() }}>
      <header className="faith-gallery-dialog-header"><span>묵상 나눔</span><button type="button" className="faith-gallery-close" aria-label="묵상 닫기" onClick={close}><X size={20} aria-hidden="true"/></button></header>
      <div className="faith-gallery-dialog-body">{photo && renderDetail(photo, close)}</div>
    </dialog>
  </div>
}
