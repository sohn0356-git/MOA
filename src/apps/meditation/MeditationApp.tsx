import {useAdminDevotions} from './useAdminDevotions'
import {useReaderAccess,ReaderControls} from './ReaderAccess'
import {mergeAdminDevotions} from './adminDevotions'
import {CollapsiblePraise} from './CollapsiblePraise'
import {threadComments} from './commentThreads'
import {DevotionCommentSection} from './DevotionCommentSection'
import './PassagePicker.css'
import {loadFreePassage,passageReference,parsePassage,type FreePassage} from './freePassage'
const PassagePicker=lazy(()=>import('./PassagePicker').then(module=>({default:module.PassagePicker})))
import {ApplicationDiary,useApplicationDiaryCount} from './ApplicationDiary'
import {buildGroupGallery} from './groupGallery'
import {useGroupFeed} from './useGroupFeed'
import {SharedDevotionCaption,sharedReadingDate} from './SharedDevotionCaption'
import {CommentComposer} from '../../components/CommentComposer'
import {publishFaithActivity} from './publishFaithActivity'
import {FaithNotificationCenter} from './FaithNotificationCenter'
import {FaithReminderSettings} from './FaithReminderSettings'
import {ConnectionHub,NotificationSwitches} from './FaithConnections'
import {useFaithConnections,useNotificationPreferences} from './useFaithConnections'
import './FaithFlow.css'
import {cleanScriptureQuote} from './scriptureText'
import {FeedAuthorAvatar,FeedAuthorDialog,SyncedAuthorAvatar,useFeedAuthorAvatars,authorUid} from './FeedAuthor'
import {canUploadFaithPhoto} from './aiPhotoAccess'
import {normalizeAvatar,type AvatarProfile} from './sanctuaryCommunity'
import type {StartupContentState} from '../../components/AppLaunchScreen'
import {normalizeLunchPraiseTracks,type LunchPraiseTrack} from './dailyPraise'
import {useDailyPraise} from './useDailyPraise'
import { Church } from 'lucide-react'
import {ProfileAvatarCard} from './ProfileAvatarCard'
const SanctuaryTab = lazy(() => import('./SanctuaryTab').then(module => ({default: module.SanctuaryTab})))
import type { SanctuaryMember } from './sanctuaryState'
import { SharedDevotionImageEditor } from './SharedDevotionImageEditor'
import { buildPersonalFeed } from './personalFeed'
import { FirebaseError } from 'firebase/app'
import { get, onValue, push, ref, remove, runTransaction, serverTimestamp, set, update } from 'firebase/database'
import { deleteObject, getDownloadURL, ref as storageRef, uploadBytesResumable, type UploadTask } from 'firebase/storage'
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link2, Save } from 'lucide-react'
import { FaithGallery } from './FaithGallery'
import {groupGalleryDates,galleryPinTime} from './galleryDates'
import {useFeedPins} from './useFeedPins'
import {readPublicFeedCache,writePublicFeedCache} from './publicFeedCache'
import { useDevotionDraft, type DevotionDraft } from './useDevotionDraft'
import { normalizeFeedGroup, DEFAULT_FEED_GROUP } from './feedGroups'
import spriteUrl from '../../assets/faith/icons-sprite.svg?url'
import './QuestionAnswers.css'
import './FaithSocial.css'
import { DevotionImage, DevotionImagePicker } from './DevotionImagePicker'
import { isDevotionImage } from './devotionImage'
import { deleteSharedDevotion, persistSharedDevotion } from './devotionSharing'
import { useScripturePlan } from './useScripturePlan'
import {loadDailyVerse} from './dailyVerseSource'
const SuggestionsApp = lazy(() => import('../../features/improvements/SuggestionsApp').then(module => ({default: module.SuggestionsApp})))
import { requestDraftNavigation } from '../../features/improvements/useSuggestionDraft'
import { aiLoginAccounts } from '../../data/aiAccounts'
import { getFaithAuth as getFirebaseAuth, getFaithStorage as getFirebaseStorage, getFaithDb as getRealtimeDb } from '../../services/faithSession'
import { mergeFaithRecords } from './faithRecords'
import { normalizeDevotionFields, normalizeVerseNumbers } from './devotionEditing'
import { FaithIcon, type FaithIconName } from './FaithIcon'
import {
  extractHashTags,
  getRelatedQuestions,
  getTagSuggestions,
  extractYouTubeVideoId,
  getYouTubeEmbedUrl,
  normalizeFaithTags,
} from './faithUtils'

const LOCAL_STORAGE_KEY = 'moa.meditation.entries.v4'

type Audience = 'private' | 'public' | 'group'
type FaithTab = 'feed' | 'devotion' | 'prayer' | 'church' | 'qna' | 'profile'
type DevotionView = 'read' | 'write' | 'records' | 'detail' | 'edit'
type FeedView = 'list' | 'write'
type PrayerView = 'list' | 'write' | 'detail'
type QnaView = 'list' | 'write' | 'detail'
type ScriptureLanguage = 'ko' | 'en' | 'ja'
type PrayerFilter = 'together' | 'mine'
type QuestionFilter = 'latest' | 'waiting' | 'mine' | 'improvements'

type VerseKey = number | string

type Verse = {
  chapter?: number
  number: VerseKey
  text: string
}

type ScripturePlan = {
  date: string
  isRemote?: boolean
  title: string
  reference: string
  theme: string
  question: string
  verses: Verse[]
}

type FirebaseVerseRange = [unknown, unknown, unknown, unknown?, unknown?]

type FirebaseVersePayload = {
  date?: unknown
  range?: FirebaseVerseRange
  sourceUrl?: unknown
  translation?: unknown
  verses?: unknown
}

type ScriptureCache = {
  translation?: string
  chapters?: Record<string, Record<string, string>>
}

type MeditationEntry = {
 groupId?:string;
  authorPixelAvatar?:AvatarProfile
  photoUrl?:string
  photoStoragePath?:string
  groupName?: string
  activityId?: string
  crossImage?: string
  id: string
  apply: string
  applyDone?: boolean
  authorAvatarUrl?: string
  authorName?: string
  authorUid?: string
  audience: Audience
  bookmarked?: boolean
  createdAt: string
  mind: string
  mood?: string
  prayer?: string
  reference: string
  selectedDate: string
  selectedVerseNumbers: VerseKey[]
  theme: string
  verseText: string
}

type CrossPhoto = {
 groupId?:string;groupKey?:string;
  authorPixelAvatar?:AvatarProfile
  audience?: Audience
  groupName?: string
  activityId?: string
  sourceType?: 'devotion'
  sourceEntryId?: string
  id: string
  authorAvatarUrl?: string
  authorName?: string
  authorUid?: string
  caption: string
  commentCount?: number
  createdAt: string
  expiresAt?: string
  imageUrl: string
  objectPosition?: string
  ownerUid?: string
  publicId?: string
  prayerCount?: number
  selectedDate: string
  storagePath: string
  updatedAt?: string
}

type CrossPhotoComment = {
  parentCommentId?:string;replyToUid?:string;replyToName?:string
  activityId?: string
  id: string
  authorAvatarUrl?: string
  authorName: string
  authorUid: string
  body: string
  createdAt: string
}

type PrayerComment = {
  activityId?: string
  id: string
  authorAvatarUrl?: string
  authorName: string
  authorUid: string
  body: string
  createdAt: string
  updatedAt?: string
}

type QuestionAnswer = {
  activityId?: string
  id: string
  authorAvatarUrl?: string
  authorName: string
  authorUid: string
  body: string
  createdAt: string
  updatedAt?: string
}

type PrayerRequest = {
  activityId?: string
  id: string
  authorAvatarUrl?: string
  authorName?: string
  authorUid?: string
  body: string
  commentCount?: number
  createdAt: string
  isAnswered: boolean
  prayerCount?: number
  reactedByMe?: boolean
  title: string
}

type FaithQuestion = {
  activityId?: string
  legacyId?: string
  id: string
  answerCount?: number
  authorAvatarUrl?: string
  authorName?: string
  authorUid?: string
  body: string
  createdAt: string
  tags: string[]
  title: string
}

type ProfileRecordTab = 'devotion' | 'friends' | 'prayer' | 'qna'

type FaithProfile = {
  avatarUrl: string
  bio: string
  displayName: string
}

type UploadStage = 'idle' | 'preparing' | 'ready' | 'uploading' | 'saving' | 'success' | 'error' | 'canceled'

type UploadProgressState = {
  error?: string
  file?: File
  metrics: Partial<Record<'decodeMs' | 'resizeMs' | 'uploadMs' | 'urlMs' | 'saveMs' | 'refreshMs', number>> & {
    originalBytes?: number
    optimizedBytes?: number
  }
  percent: number
  stage: UploadStage
}

type ImageTarget = {
  cropSquare?: boolean
  filePrefix: string
  maxDimension: number
  quality: number
}

const idleUploadState: UploadProgressState = { metrics: {}, percent: 0, stage: 'idle' }

const scripturePlans: ScripturePlan[] = [
  {
    date: '2026-10-02',
    title: '삶으로 드리는 예배',
    reference: '로마서 12:1-2',
    theme: '헌신',
    question: '오늘 하나님께 다시 맡겨야 할 생각과 습관은 무엇인가요?',
    verses: [
      {
        number: 1,
        text: '그러므로 형제들아 내가 하나님의 모든 자비하심으로 너희를 권하노니 너희 몸을 하나님이 기뻐하시는 거룩한 산 제물로 드리라 이는 너희가 드릴 영적 예배니라.',
      },
      {
        number: 2,
        text: '너희는 이 세대를 본받지 말고 오직 마음을 새롭게 함으로 변화를 받아 하나님의 선하시고 기뻐하시고 온전하신 뜻이 무엇인지 분별하도록 하라.',
      },
    ],
  },
  {
    date: '2026-10-03',
    title: '평안을 맡기는 기도',
    reference: '빌립보서 4:6-7',
    theme: '평안',
    question: '염려 대신 기도로 바꿔야 할 일은 무엇인가요?',
    verses: [
      { number: 6, text: '아무 것도 염려하지 말고 다만 모든 일에 기도와 간구로 너희 구할 것을 감사함으로 하나님께 아뢰라.' },
      { number: 7, text: '그리하면 모든 지각에 뛰어난 하나님의 평강이 그리스도 예수 안에서 너희 마음과 생각을 지키시리라.' },
    ],
  },
  {
    date: '2026-10-04',
    title: '주 안에 거하기',
    reference: '요한복음 15:4-5',
    theme: '동행',
    question: '열매보다 먼저 주님 안에 머물러야 할 영역은 어디인가요?',
    verses: [
      {
        number: 4,
        text: '내 안에 거하라 나도 너희 안에 거하리라 가지가 포도나무에 붙어 있지 아니하면 스스로 열매를 맺을 수 없음 같이 너희도 내 안에 있지 아니하면 그러하리라.',
      },
      {
        number: 5,
        text: '나는 포도나무요 너희는 가지라 그가 내 안에, 내가 그 안에 거하면 사람이 열매를 많이 맺나니 나를 떠나서는 너희가 아무 것도 할 수 없음이라.',
      },
    ],
  },
  {
    date: '2026-10-05',
    title: '새 힘을 얻는 기다림',
    reference: '이사야 40:29-31',
    theme: '회복',
    question: '내 힘으로 버티던 자리에서 무엇을 기다림으로 바꿀 수 있나요?',
    verses: [
      { number: 29, text: '피곤한 자에게는 능력을 주시며 무능한 자에게는 힘을 더하시나니' },
      { number: 30, text: '소년이라도 피곤하며 곤비하며 장정이라도 넘어지며 쓰러지되' },
      {
        number: 31,
        text: '오직 여호와를 앙망하는 자는 새 힘을 얻으리니 독수리가 날개치며 올라감 같을 것이요 달음박질하여도 곤비하지 아니하겠고 걸어가도 피곤하지 아니하리로다.',
      },
    ],
  },
]

const knownPassageText: Record<string, Verse[]> = Object.fromEntries(scripturePlans.map((plan) => [plan.reference, plan.verses]))
const scriptureBookCachePromises = new Map<string, Promise<ScriptureCache | null>>()
const scriptureLanguageOptions: Array<{ id: ScriptureLanguage; label: string; translation: string }> = [
  { id: 'ko', label: '한국어', translation: '개역개정' },
  { id: 'en', label: 'English', translation: 'World English Bible' },
  { id: 'ja', label: '日本語', translation: 'Japanese Bungo-yaku' },
]
const READING_PREFERENCES_KEY='moa.faith.scripture-reading.v2'
function readingPreferences():ScriptureLanguage[]{
 try{const value=JSON.parse(localStorage.getItem(READING_PREFERENCES_KEY)||'null');const selected=scriptureLanguageOptions.filter(o=>Array.isArray(value)&&value.includes(o.id)).map(o=>o.id);return selected.length?selected:['ko','en']}catch{return ['ko','en']}
}
const parallelVerseKey=(v:Verse,multi=false)=>multi?(String(v.number).includes(':')?String(v.number):`${v.chapter??'?'}:${v.number}`):String(v.number).split(':').at(-1)!
const scriptureBookSlugs: Record<string, string> = {
  창세기: 'genesis',
  출애굽기: 'exodus',
  레위기: 'leviticus',
  민수기: 'numbers',
  신명기: 'deuteronomy',
  여호수아: 'joshua',
  사사기: 'judges',
  룻기: 'ruth',
  사무엘상: '1-samuel',
  사무엘하: '2-samuel',
  열왕기상: '1-kings',
  열왕기하: '2-kings',
  역대상: '1-chronicles',
  역대하: '2-chronicles',
  에스라: 'ezra',
  느헤미야: 'nehemiah',
  에스더: 'esther',
  욥기: 'job',
  시편: 'psalms',
  잠언: 'proverbs',
  전도서: 'ecclesiastes',
  아가: 'song-of-songs',
  이사야: 'isaiah',
  예레미야: 'jeremiah',
  예레미야애가: 'lamentations',
  에스겔: 'ezekiel',
  다니엘: 'daniel',
  호세아: 'hosea',
  요엘: 'joel',
  아모스: 'amos',
  오바댜: 'obadiah',
  요나: 'jonah',
  미가: 'micah',
  나훔: 'nahum',
  하박국: 'habakkuk',
  스바냐: 'zephaniah',
  학개: 'haggai',
  스가랴: 'zechariah',
  말라기: 'malachi',
  마태복음: 'matthew',
  마가복음: 'mark',
  누가복음: 'luke',
  요한복음: 'john',
  사도행전: 'acts',
  로마서: 'romans',
  고린도전서: '1-corinthians',
  고린도후서: '2-corinthians',
  갈라디아서: 'galatians',
  에베소서: 'ephesians',
  빌립보서: 'philippians',
  골로새서: 'colossians',
  데살로니가전서: '1-thessalonians',
  데살로니가후서: '2-thessalonians',
  디모데전서: '1-timothy',
  디모데후서: '2-timothy',
  디도서: 'titus',
  빌레몬서: 'philemon',
  히브리서: 'hebrews',
  야고보서: 'james',
  베드로전서: '1-peter',
  베드로후서: '2-peter',
  요한일서: '1-john',
  요한이서: '2-john',
  요한삼서: '3-john',
  유다서: 'jude',
  요한계시록: 'revelation',
}

const tabs: Array<{ id: FaithTab; icon: FaithIconName; label: string }> = [
  { id: 'feed', icon: 'home', label: '피드' },
  { id: 'devotion', icon: 'scripture', label: '묵상' },
  { id: 'church', icon: 'brand-mark', label: '예배당' },
  { id: 'qna', icon: 'question', label: '질문' },
  { id: 'profile', icon: 'user', label: '내 기록' },
]
const DAY_MS = 24 * 60 * 60 * 1000
const AI_MODE_STORAGE_KEY = 'moa.faith.aiMode'
const aiAuthors = aiLoginAccounts.map((account) => ({
  displayName: account.displayName,
  uid: account.accountId,
}))
const aiAuthorIds = new Set<string>(aiAuthors.map((author) => author.uid))

function getTodayKey() {
  return getKstDateKey()
}

function getKstDateKey(value = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Asia/Seoul',
    year: 'numeric',
  }).formatToParts(value)

  return `${parts.find((part) => part.type === 'year')?.value ?? '1970'}-${parts.find((part) => part.type === 'month')?.value ?? '01'}-${parts.find((part) => part.type === 'day')?.value ?? '01'}`
}

function getKstDateParts(value: string) {
  const date = new Date(`${value}T00:00:00+09:00`)
  return {
    day: Number(value.slice(8, 10)),
    month: Number(value.slice(5, 7)),
    weekday: new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', weekday: 'short' }).format(date),
    year: Number(value.slice(0, 4)),
  }
}

function addDaysToKstDateKey(value: string, days: number) {
  const date = new Date(`${value}T12:00:00+09:00`)
  date.setUTCDate(date.getUTCDate() + days)
  return getKstDateKey(date)
}

function getWeekStartDateKey(value: string) {
  const date = new Date(`${value}T12:00:00+09:00`)
  const weekdayIndex = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', weekday: 'short' }).format(date),
  )
  return addDaysToKstDateKey(value, -(weekdayIndex < 0 ? 0 : weekdayIndex))
}

function createLocalId() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function formatDateTime(value: string | number | undefined) {
  const date = new Date(value ?? '')

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function formatRelativeTime(value: string | number | undefined) {
  const date = new Date(value ?? '')

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const diffMs = Date.now() - date.getTime()
  const absMs = Math.abs(diffMs)
  const formatter = new Intl.RelativeTimeFormat('ko-KR', { numeric: 'auto' })

  if (absMs < 60 * 1000) {
    return '방금 전'
  }

  if (absMs < 60 * 60 * 1000) {
    return formatter.format(-Math.round(diffMs / (60 * 1000)), 'minute')
  }

  if (absMs < 24 * 60 * 60 * 1000) {
    return formatter.format(-Math.round(diffMs / (60 * 60 * 1000)), 'hour')
  }

  if (absMs < 7 * 24 * 60 * 60 * 1000) {
    return formatter.format(-Math.round(diffMs / (24 * 60 * 60 * 1000)), 'day')
  }

  return new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric' }).format(date)
}

function getTimestamp(value: string | number | undefined) {
  const date = new Date(value ?? '')
  return Number.isNaN(date.getTime()) ? 0 : date.getTime()
}

function getPhotoExpiresAt(photo: CrossPhoto) {
  const expiresAt = getTimestamp(photo.expiresAt)
  const createdAt = getTimestamp(photo.createdAt)
  return expiresAt || (createdAt ? createdAt + DAY_MS : 0)
}

function isPhotoPublic(photo: CrossPhoto, nowMs: number) {
  if (photo.audience && photo.audience !== 'public') return false
  const createdAt = getTimestamp(photo.createdAt)
  if (photo.sourceType === 'devotion') return Boolean(createdAt && createdAt <= nowMs)
  const expiresAt = getPhotoExpiresAt(photo)
  return Boolean(createdAt && expiresAt && createdAt <= nowMs && nowMs < expiresAt)
}

function formatDateLabel(value: string) {
  const date = new Date(`${value}T00:00:00+09:00`)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat('ko-KR', {
    day: 'numeric',
    month: 'long',
    timeZone: 'Asia/Seoul',
    weekday: 'short',
  }).format(date)
}

function formatShortDateLabel(value: string) {
  const date = new Date(`${value}T00:00:00+09:00`)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat('ko-KR', {
    day: 'numeric',
    month: 'long',
    timeZone: 'Asia/Seoul',
  }).format(date)
}

function getEntryTitle(entry: MeditationEntry) {
  return entry.mind.trim().split('\n')[0] || entry.apply.trim().split('\n')[0] || entry.reference
}

function getCharacterCount(value: string) {
  return Array.from(value).length
}

function getQuestionTitle(question: FaithQuestion) {
  return question.title.trim() || question.body.trim().split('\n')[0] || '신앙 질문'
}

function getAudienceLabel(audience: Audience) {
  if (audience === 'group') {
    return '그룹 공개'
  }

  if (audience === 'public') {
    return '전체 공개'
  }

  return '나만 보기'
}

function loadLocalEntries(): MeditationEntry[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(LOCAL_STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((entry) => entry && typeof entry === 'object' && typeof entry.id === 'string').map(entry => ({ ...entry, ...normalizeDevotionFields(entry, getTodayKey()) })) as MeditationEntry[] : []
  } catch {
    return []
  }
}

function saveLocalEntries(entries: MeditationEntry[]) {
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(entries))
}

function getPlanForDate(date: string) {
  const exactPlan = scripturePlans.find((plan) => plan.date === date)

  if (exactPlan) {
    return exactPlan
  }

  const seed = date.split('-').join('')
  return scripturePlans[Number(seed) % scripturePlans.length]
}

function getRangeParts(range: FirebaseVerseRange) {
  const [bookValue, chapterValue, startValue, endOrChapterValue, endVerseValue] = range
  const book = typeof bookValue === 'string' ? bookValue : ''
  const startChapter = Number(chapterValue)
  const startVerse = Number(startValue)
  const endChapter = endVerseValue === undefined ? startChapter : Number(endOrChapterValue)
  const endVerse = endVerseValue === undefined ? Number(endOrChapterValue ?? startValue) : Number(endVerseValue)

  if (!book || !Number.isFinite(startChapter) || !Number.isFinite(startVerse) || !Number.isFinite(endChapter) || !Number.isFinite(endVerse)) {
    return null
  }

  return { book, endChapter, endVerse, startChapter, startVerse }
}

function buildReference(book: string, startChapter: number, startVerse: number, endChapter: number, endVerse: number) {
  if (startChapter === endChapter) {
    return `${book} ${startChapter}:${startVerse === endVerse ? startVerse : `${startVerse}-${endVerse}`}`
  }

  return `${book} ${startChapter}:${startVerse}-${endChapter}:${endVerse}`
}

function getVerseKey(chapter: number, verseNumber: number, startChapter: number, endChapter: number): VerseKey {
  return startChapter === endChapter ? verseNumber : `${chapter}:${verseNumber}`
}

function getVerseDisplayNumber(verse: Verse) {
  return String(verse.number)
}

function normalizeFirebaseVerses(value: unknown): Verse[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const verses = value
    .map((item) => {
      if (!item || typeof item !== 'object') {
        return null
      }

      const verse = item as Record<string, unknown>
      const rawNumber = verse.number
      const number = typeof rawNumber === 'string' ? rawNumber.trim() : Number(rawNumber)
      const chapter = Number(verse.chapter)
      const text = typeof verse.text === 'string' ? verse.text.trim() : ''
      const validNumber = typeof number === 'string' ? number.length > 0 : Number.isFinite(number)
      if (!validNumber || !text) {
        return null
      }

      const normalizedVerse: Verse = { number, text }

      if (Number.isFinite(chapter)) {
        normalizedVerse.chapter = chapter
      }

      return normalizedVerse
    })
    .filter((item): item is Verse => item !== null)

  return verses.length ? verses : null
}

function normalizeFirebaseRange(value: unknown): FirebaseVerseRange | null {
  if (!Array.isArray(value)) {
    return null
  }

  const [book, chapter, start, endOrChapter, endVerse] = value
  return endVerse === undefined ? [book, chapter, start, endOrChapter] : [book, chapter, start, endOrChapter, endVerse]
}

async function loadScriptureBook(language: ScriptureLanguage, book: string) {
  const slug = scriptureBookSlugs[book]

  if (!slug) {
    return null
  }

  const cacheKey = `${language}:${slug}`
  const existingPromise = scriptureBookCachePromises.get(cacheKey)

  if (existingPromise) {
    return existingPromise
  }

  const promise = fetch(`${import.meta.env.BASE_URL}scripture/${language}/${slug}.json`, { cache: 'no-cache',signal:AbortSignal.timeout(10000) })
    .then((response) => response.ok ? response.json() as Promise<ScriptureCache> : null)
    .catch(() => null)
    .then(cache=>{if(!cache)scriptureBookCachePromises.delete(cacheKey);return cache})

  scriptureBookCachePromises.set(cacheKey, promise)
  return promise
}

async function getScriptureVersesFromCache(language: ScriptureLanguage, range: FirebaseVerseRange) {
  const parts = getRangeParts(range)

  if (!parts) {
    return null
  }

  const { book, endChapter, endVerse, startChapter, startVerse } = parts
  const cache = await loadScriptureBook(language, book)
  const verses: Verse[] = []

  for (let chapter = startChapter; chapter <= endChapter; chapter += 1) {
    const chapterVerses = cache?.chapters?.[String(chapter)]

    if (!chapterVerses) {
      scriptureBookCachePromises.delete(`${language}:${scriptureBookSlugs[book]}`)
      return null
    }

    const verseNumbers = Object.keys(chapterVerses)
      .map(Number)
      .filter(Number.isFinite)
      .sort((first, second) => first - second)
    const from = chapter === startChapter ? startVerse : verseNumbers[0]
    const to = chapter === endChapter ? endVerse : verseNumbers[verseNumbers.length - 1]

    if (!Number.isFinite(from) || !Number.isFinite(to)) {
      return null
    }

    for (let verseNumber = from; verseNumber <= to; verseNumber += 1) {
      const text = chapterVerses[String(verseNumber)]

      if (!text) {
        scriptureBookCachePromises.delete(`${language}:${scriptureBookSlugs[book]}`)
        return null
      }

      verses.push({
        chapter,
        number: getVerseKey(chapter, verseNumber, startChapter, endChapter),
        text,
      })
    }
  }

  return verses
}

function planFromFirebaseRange(date: string, range: FirebaseVerseRange, remoteVerses?: Verse[] | null, translation?: string) {
  const parts = getRangeParts(range)

  if (!parts) {
    return null
  }

  const { book, endChapter, endVerse, startChapter, startVerse } = parts
  const reference = buildReference(book, startChapter, startVerse, endChapter, endVerse)
  const verses = remoteVerses ?? knownPassageText[reference] ?? null

  if (!verses?.length) {
    return null
  }

  return {
    date,
    isRemote: true,
    title: '오늘의 본문',
    reference,
    theme: translation ? `Firebase 말씀 · ${translation}` : 'Firebase 말씀',
    question: '오늘 이 본문에서 붙잡아야 할 한 문장은 무엇인가요?',
    verses,
  } satisfies ScripturePlan
}

async function fetchFirebasePlan(date: string, language: ScriptureLanguage) {
  const [year, month, day] = date.split('-')
  const value = await loadDailyVerse(date,async()=>(await get(ref(getRealtimeDb(), `verse/${year}/${month}${day}`))).val()) as FirebaseVerseRange[] | FirebaseVersePayload | null

  if (!value) {
    return null
  }

  if (Array.isArray(value)) {
    const range = normalizeFirebaseRange(value[0])
    const verses = range ? await getScriptureVersesFromCache(language, range) : null
    const translation = scriptureLanguageOptions.find((option) => option.id === language)?.translation
    const plan = range && (language==='ko'||verses?.length) ? planFromFirebaseRange(date, range, verses, translation) : null

    if (range && !plan) {
      const parts = getRangeParts(range)
      const reference = parts ? buildReference(parts.book, parts.startChapter, parts.startVerse, parts.endChapter, parts.endVerse) : '선택한'
      throw new Error(`${reference} 본문 캐시가 배포본에 없습니다.`)
    }

    return plan
  }

  const range = normalizeFirebaseRange(value.range)
  const verses = language === 'ko' ? normalizeFirebaseVerses(value.verses) : null
  const translation = typeof value.translation === 'string' ? value.translation : undefined
  const cachedVerses = verses?.length ? null : range ? await getScriptureVersesFromCache(language, range) : null

  const plan = range && (language==='ko'||cachedVerses?.length) ? planFromFirebaseRange(date, range, verses ?? cachedVerses, language==='ko'?translation:scriptureLanguageOptions.find(o=>o.id===language)?.translation) : null

  if (range && !plan) {
    const parts = getRangeParts(range)
    const reference = parts ? buildReference(parts.book, parts.startChapter, parts.startVerse, parts.endChapter, parts.endVerse) : '선택한'
    throw new Error(`${reference} 본문을 DB와 배포 캐시에서 찾지 못했습니다.`)
  }

  return plan
}

async function fetchReadingPlan(key:string,language:ScriptureLanguage){
 if(!key.startsWith('free|'))return fetchFirebasePlan(key,language)
 const {date,passage}=JSON.parse(key.slice(5)) as {date:string;passage:FreePassage}
 const data=await loadFreePassage(language,passage)
 return{date,isRemote:true,title:'자유 묵상',reference:passageReference(passage),theme:data.translation,question:'이 말씀에서 마음에 남는 것은 무엇인가요?',verses:data.verses} satisfies ScripturePlan
}

function getSelectedVerses(plan: ScripturePlan, selectedVerseNumbers: VerseKey[]) {
  const numbers = normalizeVerseNumbers(selectedVerseNumbers)
  const selectedSet = new Set(numbers)
  return numbers.length ? plan.verses.filter((verse) => selectedSet.has(verse.number)) : []
}

function getSelectedVerseText(plan: ScripturePlan, selectedVerseNumbers: VerseKey[]) {
  const verses = getSelectedVerses(plan, selectedVerseNumbers)
  return verses.map((verse) => verse.text).join('\n\n')
}

function getUserEntriesPath(userId: string) {
  return `users/${userId}/meditationEntries`
}

function getUserCrossPhotosPath(userId: string) {
  return `users/${userId}/crossPhotos`
}

function getUserFaithProfilePath(userId: string) {
  return `users/${userId}/faithProfile`
}

function getPublicCrossPhotosPath() {
  return 'crossPhotos'
}

function getUserPrayerRequestsPath(userId: string) {
  return `users/${userId}/prayerRequests`
}

function getUserPrayerCommentsPath(userId: string, prayerId: string) {
  return `users/${userId}/prayerComments/${prayerId}`
}

function getUserPrayerReactionsPath(userId: string, prayerId: string) {
  return `users/${userId}/prayerReactions/${prayerId}`
}

function getUserFaithQuestionsPath(userId: string) {
  return `users/${userId}/faithQuestions`
}

function getUserQuestionAnswersPath(userId: string, questionId: string) {
  return `users/${userId}/questionAnswers/${questionId}`
}

function getQuestionPath(question: FaithQuestion) {
  return question.legacyId
    ? `${getUserFaithQuestionsPath(question.authorUid || '')}/${question.legacyId}`
    : `faithQuestions/${question.id}`
}

function getQuestionAnswersPath(question: FaithQuestion) {
  return question.legacyId
    ? getUserQuestionAnswersPath(question.authorUid || '', question.legacyId)
    : `faithQuestionAnswers/${question.id}`
}

function getUserCrossPhotoCommentsPath(userId: string, photoId: string) {
  return `users/${userId}/crossPhotoComments/${photoId}`
}

function getUserCrossPhotoReactionsPath(userId: string, photoId: string) {
  return `users/${userId}/crossPhotoReactions/${photoId}`
}

function getPublicCrossPhotoCommentsPath(photoId: string) {
  return `crossPhotoComments/${photoId}`
}

function getPublicCrossPhotoReactionsPath(photoId: string) {
  return `crossPhotoReactions/${photoId}`
}

function mapList<T extends { id: string; createdAt?: string }>(value: Record<string, Omit<T, 'id'>> | null) {
  return value
    ? Object.entries(value)
        .map(([id, item]) => ({ ...item, id }) as T)
        .sort((first, second) => Date.parse(second.createdAt ?? '') - Date.parse(first.createdAt ?? ''))
    : []
}

function getDefaultProfile(user: ReturnType<typeof getFirebaseAuth>['currentUser']): FaithProfile {
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'MOA 친구'

  return {
    avatarUrl: user?.photoURL || '',
    bio: '오늘도 말씀과 일상을 기록합니다.',
    displayName,
  }
}

function getAiDevotionEntries(date: string, plan: ScripturePlan): MeditationEntry[] {
  return aiAuthors.map((author, authorIndex) => {
    // Reuse the five sample templates for every configured AI account.
    const index = authorIndex % 5
    return {
      id: `ai-entry-${date}-${author.uid}`,
      apply: [
        '오늘 만나는 한 사람에게 먼저 안부를 묻기',
        '결정하기 전 짧게 기도하고 기록하기',
        '미뤄둔 감사 한 가지를 직접 표현하기',
        '걱정을 적고 맡기는 기도로 바꾸기',
        '말씀 한 문장을 잠금화면 메모로 남기기',
      ][index],
      applyDone: false,
      audience: 'public',
      authorName: author.displayName,
      authorUid: author.uid,
      createdAt: new Date(`${date}T0${Math.min(index + 6, 9)}:20:00+09:00`).toISOString(),
      mind: [
        '성전은 하루에 세워지지 않았지만, 다윗은 오늘 할 수 있는 준비를 아끼지 않았습니다. 내게 맡겨진 작은 순종도 다음 세대를 위한 재료가 될 수 있음을 봅니다.',
        '하나님이 허락하신 평안은 멈춤이 아니라 다음 순종을 가능하게 하는 힘입니다. 오늘은 조급함보다 준비의 마음을 택하겠습니다.',
        '말씀 앞에서 내 역할과 한계를 구분하게 됩니다. 내가 직접 완성하지 못해도 하나님은 이어서 세우십니다.',
        '다윗의 준비는 보이지 않는 헌신이었습니다. 사람의 인정이 없어도 하나님 앞에서 충분한 하루를 살고 싶습니다.',
        '강하고 담대하라는 말씀이 결과보다 동행에 근거한다는 점이 남습니다. 오늘의 불안을 하나씩 하나님께 맡깁니다.',
      ][index],
      prayer: '주님, 오늘 제게 맡겨진 자리에서 조용하지만 실제적인 순종을 하게 해주세요.',
      reference: plan.reference,
      selectedDate: date,
      selectedVerseNumbers: plan.verses[index % Math.max(plan.verses.length, 1)] ? [plan.verses[index % plan.verses.length].number] : [],
      theme: `AI 묵상 · ${plan.theme}`,
      verseText: plan.verses[index % Math.max(plan.verses.length, 1)]?.text ?? '',
    }
  })
}

function getAiPrayerRequests(date: string): PrayerRequest[] {
  return aiAuthors.map((author, authorIndex) => {
    // Reuse the five sample templates for every configured AI account.
    const index = authorIndex % 5
    return {
      id: `ai-prayer-${date}-${author.uid}`,
      authorName: author.displayName,
      authorUid: author.uid,
      body: [
        '오늘 말씀을 읽는 사람들이 부담보다 초대의 마음으로 하루를 시작하도록 함께 기도해 주세요.',
        '각자의 자리에서 미뤄둔 화해와 연락을 시작할 용기를 위해 기도합니다.',
        '불안한 마음을 혼자 붙들지 않고 하나님께 맡기는 하루가 되도록 기도해 주세요.',
        '가정과 일터에서 말이 부드러워지고 판단보다 경청이 먼저 나오도록 기도합니다.',
        '작은 순종을 가볍게 여기지 않고 꾸준히 이어가도록 함께 기도해 주세요.',
      ][index],
      commentCount: 0,
      createdAt: new Date(`${date}T1${index}:10:00+09:00`).toISOString(),
      isAnswered: false,
      prayerCount: 12 - index,
      title: ['말씀으로 시작하는 하루', '화해를 시작할 용기', '불안을 맡기는 기도', '부드러운 말과 경청', '작은 순종의 지속'][index],
    }
  })
}

function getAiFaithQuestions(date: string): FaithQuestion[] {
  return aiAuthors.map((author, authorIndex) => {
    // Reuse the five sample templates for every configured AI account.
    const index = authorIndex % 5
    return {
      id: `ai-question-${date}-${author.uid}`,
      answerCount: index % 2,
      authorName: author.displayName,
      authorUid: author.uid,
      body: [
        '하나님이 맡기신 준비와 내가 집착하는 통제는 어떻게 구분할 수 있을까요?',
        '매일 묵상이 의무처럼 느껴질 때 다시 마음을 회복하는 방법이 궁금합니다.',
        '기도 응답이 늦어질 때 믿음으로 기다린다는 것은 실제로 어떤 모습일까요?',
        '공동체 안에서 조언과 판단의 경계는 어디에 있다고 보시나요?',
        '적용을 작게 정하는 것이 믿음의 소극적인 태도는 아닐까요?',
      ][index],
      createdAt: new Date(`${date}T1${index}:40:00+09:00`).toISOString(),
      tags: [['순종', '준비'], ['묵상', '회복'], ['기도', '기다림'], ['공동체', '분별'], ['적용', '습관']][index],
      title: ['준비와 통제의 차이', '묵상이 의무처럼 느껴질 때', '기다림의 실제 모습', '조언과 판단의 경계', '작은 적용도 충분할까요'][index],
    }
  })
}

function Avatar({
  name,
  size = 'post',
  uid,
}: {
  name: string
  uid?:string
  size?: 'comment' | 'header' | 'post' | 'profile'
  src?: string
}) {
  return <span className={`faith-avatar faith-avatar-${size}`}>{uid?<SyncedAuthorAvatar uid={uid} name={name}/>:<FeedAuthorAvatar photo={{id:name,authorName:name,imageUrl:'',caption:'',selectedDate:''}}/>}</span>
}

export function AuthorRow({
  avatarUrl,uid,
  canManage = false,
  name,
  onDelete,
  onEdit,
  onPin,pinned=false,pinBusy=false,
  time,
}: {
  avatarUrl?: string
  uid?:string
  canManage?: boolean
  name: string
  onDelete?: () => void
  onEdit?: () => void
  onPin?:()=>void
  pinned?:boolean
  pinBusy?:boolean
  time?: string
}) {
  return (
    <div className="faith-author-row">
      <Avatar uid={uid} name={name} src={avatarUrl} />
      <div>
        <strong>{name}</strong>
        {time ? <time>{time}</time> : null}
      </div>
      {canManage||onPin ? (
        <details className="faith-more-menu">
          <summary aria-label="더보기"><Icon name="more" /></summary>
          <div>
            {canManage&&onEdit ? <button type="button" onClick={onEdit}>수정</button> : null}
            {canManage&&onDelete ? <button type="button" onClick={onDelete}>삭제</button> : null}
            {onPin?<button type="button" disabled={pinBusy} aria-busy={pinBusy} onClick={onPin}>{pinned?'고정 해제':'날짜 상단에 고정'}</button>:null}
          </div>
        </details>
      ) : <span aria-hidden="true" />}
    </div>
  )
}

function Icon({ name, label, className }: { name: FaithIconName; label?: string; className?: string }) {
  return <FaithIcon className={className ?? 'faith-icon'} label={label} name={name} spriteUrl={spriteUrl} />
}

function FaithBrandMark() {
  return (
    <svg aria-hidden="true" className="faith-brand-mark" viewBox="0 0 256 256">
      <path d="M104 60c-14-2-29 6-33 23L47 174c-5 18 3 27 20 27h30c13 0 17-6 18-18l5-105c1-10-5-17-16-18Z" />
      <path d="M152 60c14-2 29 6 33 23l24 91c5 18-3 27-20 27h-30c-13 0-17-6-18-18l-5-105c-1-10 5-17 16-18Z" />
    </svg>
  )
}

function EmptyState({ children }: { children: string }) {
  return <p className="faith-empty">{children}</p>
}

function StatusLine({ error, status }: { error: string; status: string }) {
  return (
    <>
      {error ? <p className="faith-alert faith-alert-error" role="alert">{error}</p> : null}
      {status ? <p className="faith-alert faith-alert-success" role="status">{status}</p> : null}
    </>
  )
}

function formatBytes(bytes?: number) {
  if (!bytes) {
    return '0KB'
  }

  return `${Math.round(bytes / 102.4) / 10}KB`
}

function supportsWebP() {
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  return canvas.toDataURL('image/webp').startsWith('data:image/webp')
}

function canvasToBlob(canvas: HTMLCanvasElement | OffscreenCanvas, type: string, quality: number) {
  if ('convertToBlob' in canvas) {
    return canvas.convertToBlob({ quality, type })
  }

  return new Promise<Blob>((resolve, reject) => {
    ;(canvas as HTMLCanvasElement).toBlob((blob) => {
      if (blob) {
        resolve(blob)
      } else {
        reject(new Error('이미지를 압축하지 못했습니다.'))
      }
    }, type, quality)
  })
}

async function decodeImage(file: File) {
  if ('createImageBitmap' in window) {
    return createImageBitmap(file, { imageOrientation: 'from-image' })
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error('이미지를 읽지 못했습니다.'))
      element.src = objectUrl
    })
    return image
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

async function prepareImageForUpload(file: File, target: ImageTarget) {
  const start = performance.now()
  const decoded = await decodeImage(file)
  const decodeMs = performance.now() - start
  const sourceWidth = decoded.width
  const sourceHeight = decoded.height
  const side = target.cropSquare ? Math.min(sourceWidth, sourceHeight) : null
  const scale = target.cropSquare
    ? Math.min(1, target.maxDimension / (side || target.maxDimension))
    : Math.min(1, target.maxDimension / Math.max(sourceWidth, sourceHeight))
  const width = Math.max(1, Math.round((target.cropSquare ? side ?? sourceWidth : sourceWidth) * scale))
  const height = Math.max(1, Math.round((target.cropSquare ? side ?? sourceHeight : sourceHeight) * scale))
  const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(width, height) : document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null

  if (!context) {
    throw new Error('이미지 처리 컨텍스트를 만들지 못했습니다.')
  }

  const sourceX = target.cropSquare ? Math.max(0, Math.floor((sourceWidth - (side ?? sourceWidth)) / 2)) : 0
  const sourceY = target.cropSquare ? Math.max(0, Math.floor((sourceHeight - (side ?? sourceHeight)) / 2)) : 0
  const sourceSizeW = target.cropSquare ? side ?? sourceWidth : sourceWidth
  const sourceSizeH = target.cropSquare ? side ?? sourceHeight : sourceHeight
  context.drawImage(decoded, sourceX, sourceY, sourceSizeW, sourceSizeH, 0, 0, width, height)
  if ('close' in decoded && typeof decoded.close === 'function') {
    decoded.close()
  }

  const resizeStart = performance.now()
  const contentType = supportsWebP() ? 'image/webp' : 'image/jpeg'
  const blob = await canvasToBlob(canvas, contentType, target.quality)
  const extension = contentType === 'image/webp' ? 'webp' : 'jpg'
  const optimizedFile = new File([blob], `${target.filePrefix}-${createLocalId()}.${extension}`, {
    lastModified: Date.now(),
    type: contentType,
  })

  return {
    file: optimizedFile,
    metrics: {
      decodeMs,
      optimizedBytes: optimizedFile.size,
      originalBytes: file.size,
      resizeMs: performance.now() - resizeStart,
    },
    previewUrl: URL.createObjectURL(optimizedFile),
  }
}

function runResumableUpload(task: UploadTask, onProgress: (percent: number) => void) {
  const start = performance.now()

  return new Promise<{ uploadMs: number }>((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => {
        const percent = snapshot.totalBytes ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100) : 0
        onProgress(percent)
      },
      reject,
      () => resolve({ uploadMs: performance.now() - start }),
    )
  })
}

function UploadProgress({
  disabled,
  onCancel,
  onRetry,
  state,
}: {
  disabled?: boolean
  onCancel?: () => void
  onRetry?: () => void
  state: UploadProgressState
}) {
  if (state.stage === 'idle') {
    return null
  }

  const label =
    state.stage === 'preparing' ? '사진 준비 중'
      : state.stage === 'ready' ? `사진 준비 완료 ${formatBytes(state.metrics.originalBytes)} -> ${formatBytes(state.metrics.optimizedBytes)}`
        : state.stage === 'uploading' ? `업로드 중 ${state.percent}%`
          : state.stage === 'saving' ? '저장 중'
            : state.stage === 'success' ? '업로드 완료'
              : state.stage === 'canceled' ? '업로드가 취소되었습니다.'
                : state.error ?? '업로드 실패'

  return (
    <div className="faith-upload-progress" role="status" aria-live="polite">
      <div>
        <span>{label}</span>
        {state.stage === 'uploading' ? <strong>{state.percent}%</strong> : null}
      </div>
      <progress max={100} value={state.stage === 'uploading' ? state.percent : state.stage === 'success' ? 100 : 0} />
      <small>
        원본 {formatBytes(state.metrics.originalBytes)} · 최적화 {formatBytes(state.metrics.optimizedBytes)}
        {state.metrics.uploadMs ? ` · 전송 ${Math.round(state.metrics.uploadMs)}ms` : ''}
      </small>
      <div className="faith-upload-actions">
        {state.stage === 'uploading' && onCancel ? <button type="button" onClick={onCancel}>취소</button> : null}
        {(state.stage === 'error' || state.stage === 'canceled') && onRetry ? <button disabled={disabled} type="button" onClick={onRetry}>재시도</button> : null}
      </div>
    </div>
  )
}

export function MeditationApp({ entryActions, profileActions, activityId = '', activityBusy = false, onStartupState, churchMember = null, churchAuthBusy = false, onChurchSignIn }: { entryActions?: ReactNode; profileActions?: ReactNode; activityId?: string; activityBusy?: boolean; onActivityChange?: (id: string) => Promise<unknown>; onStartupState?: (state:StartupContentState)=>void; churchMember?: SanctuaryMember | null; churchAuthBusy?: boolean; onChurchSignIn?: () => Promise<unknown> } = {}) {
  const readingFinishRef=useRef<HTMLDivElement|null>(null)
  const [readingFinishVisible,setReadingFinishVisible]=useState(false)
  const recordListRef = useRef<HTMLDivElement | null>(null)
  const feedLoadMoreRef = useRef<HTMLDivElement | null>(null)
  const questionTagInputRef = useRef<HTMLInputElement | null>(null)
  const [activeTab, setActiveTab] = useState<FaithTab>('church')
  const [devotionView, setDevotionView] = useState<DevotionView>('read')
  const [openedAuthor,setOpenedAuthor]=useState<CrossPhoto|null>(null)
  const [feedView, setFeedView] = useState<FeedView>('list')
  const [prayerView, setPrayerView] = useState<PrayerView>('list')
  const [qnaView, setQnaView] = useState<QnaView>('list')
  const [currentTodayKey, setCurrentTodayKey] = useState(getTodayKey)
  const [selectedDate, setSelectedDate] = useState(getTodayKey)
  const [customPassage,setCustomPassage]=useState<FreePassage|null>(null),[passagePickerOpen,setPassagePickerOpen]=useState(false),[composerReference,setComposerReference]=useState(''),[composerTheme,setComposerTheme]=useState('')
  const readingKey=customPassage?'free|'+JSON.stringify({date:selectedDate,passage:customPassage}):selectedDate
  const [readingLanguages,setReadingLanguages]=useState<ScriptureLanguage[]>(readingPreferences)
  const scriptureLanguage=readingLanguages[0]
  const comparisonLanguage=readingLanguages[1]??(scriptureLanguage==='ko'?'en':'ko')
  const thirdLanguage=readingLanguages[2]??'ja'
  const [savedVerseQuote,setSavedVerseQuote]=useState<string|null>(null)
  const [selectedVerseNumbers, setSelectedVerseNumbers] = useState<VerseKey[]>([])
  const [isVerseSheetOpen, setIsVerseSheetOpen] = useState(false)
  const [isDateSheetOpen, setIsDateSheetOpen] = useState(false)
  const [isLanguageMenuOpen, setIsLanguageMenuOpen] = useState(false)
  const [fontScale, setFontScale] = useState(() => Number(window.localStorage.getItem('moa.faith.fontScale') ?? 1) || 1)
  const { remotePlan, isLoading: isPlanLoading, error: planError, isFallback: isFallbackPlan, retry: retryPlan } = useScripturePlan(readingKey, scriptureLanguage, fetchReadingPlan)
  const canLoadTranslations=activeTab==='devotion'&&!isPlanLoading&&!isFallbackPlan&&!!remotePlan
  const comparison=useScripturePlan(readingKey,comparisonLanguage,fetchReadingPlan,readingLanguages.length>1&&canLoadTranslations)
  const third=useScripturePlan(readingKey,thirdLanguage,fetchReadingPlan,readingLanguages.length>2&&canLoadTranslations)
  const parallelMultipleChapters=/:\d+-\d+:/.test(remotePlan?.reference||'')
  const comparisonGroups=[{language:comparisonLanguage,result:comparison,enabled:readingLanguages.length>1},{language:thirdLanguage,result:third,enabled:readingLanguages.length>2}].filter(g=>g.enabled).map(g=>{
   const aligned=!!remotePlan&&!!g.result.remotePlan&&!g.result.isLoading&&!g.result.isFallback&&g.result.remotePlan.date===remotePlan.date&&g.result.remotePlan.reference===remotePlan.reference
   return{...g,aligned,verses:new Map((aligned?g.result.remotePlan!.verses:[]).map(v=>[parallelVerseKey(v,parallelMultipleChapters),v.text]))}
  })
  const readingBusy=isPlanLoading||comparisonGroups.some(g=>g.result.isLoading)||!!customPassage&&isFallbackPlan
  useEffect(()=>{try{localStorage.setItem(READING_PREFERENCES_KEY,JSON.stringify(readingLanguages))}catch{}},[readingLanguages])
  function toggleReadingLanguage(language:ScriptureLanguage){setReadingLanguages(current=>{
   if(current.includes(language)&&current.length===1)return current
   const next=current.includes(language)?current.filter(l=>l!==language):[...current,language]
   return scriptureLanguageOptions.filter(o=>next.includes(o.id)).map(o=>o.id)
  })}
  const composerOwner = useRef('')
  const [groupId,setGroupId]=useState('')
  const [groupName, setGroupName] = useState(DEFAULT_FEED_GROUP)
  const [feedScope, setFeedScope] = useState<'public' | 'mine'>('public')
  const [selectedFeedGroup, setSelectedFeedGroup] = useState('')
  const [mind, setMind] = useState('')
  const [devotionImage, setDevotionImage] = useState('')
  const [isDevotionImagePreparing, setIsDevotionImagePreparing] = useState(false)
  const [apply, setApply] = useState('')
  const [prayerText, setPrayerText] = useState('')
  const [legacyPrayerOpen,setLegacyPrayerOpen]=useState(false)
  const [audience, setAudience] = useState<Audience>('public')
  const [bookmarked, setBookmarked] = useState(false)
  const [entries, setEntries] = useState<MeditationEntry[]>(loadLocalEntries)
  const [isSaving, setIsSaving] = useState(false)
  const [selectedEntryId, setSelectedEntryId] = useState('')
  const [editingEntry, setEditingEntry] = useState<MeditationEntry | null>(null)
  const skipVerseReset = useRef(false)
  const [searchTerm, setSearchTerm] = useState('')
  const filterBookmarked = false
  const [statusMessage, setStatusMessage] = useState('')
  const [crossPhotos, setCrossPhotos] = useState<CrossPhoto[]>([])
  const [publicFeedPhotos, setPublicFeedPhotos] = useState<CrossPhoto[]>(()=>readPublicFeedCache<CrossPhoto>())
  const [publicFeedState,setPublicFeedState]=useState<'loading'|'ready'|'error'>('loading')
  const [feedAttempt,setFeedAttempt]=useState(0)
  const [visibleFeedCount, setVisibleFeedCount] = useState(8)
  const [crossCaption, setCrossCaption] = useState('')
  const [crossFile, setCrossFile] = useState<File | null>(null)
  const [crossPreviewUrl, setCrossPreviewUrl] = useState('')
  const [crossUploadState, setCrossUploadState] = useState<UploadProgressState>(idleUploadState)
  const [editingPhotoFile, setEditingPhotoFile] = useState<File | null>(null)
  const [editingPhotoPreviewUrl, setEditingPhotoPreviewUrl] = useState('')
  const [editingPhotoUploadState, setEditingPhotoUploadState] = useState<UploadProgressState>(idleUploadState)
  const [photoFitMode, setPhotoFitMode] = useState<'cover' | 'contain'>('contain')
  const [photoPositionX, setPhotoPositionX] = useState(50)
  const [photoPositionY, setPhotoPositionY] = useState(50)
  const [isPhotoUploading, setIsPhotoUploading] = useState(false)
  const photoUploadTaskRef = useRef<UploadTask | null>(null)
  const editingPhotoUploadTaskRef = useRef<UploadTask | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [photoReactionMap, setPhotoReactionMap] = useState<Record<string, boolean>>({})
  const [publicPhotoReactionMap, setPublicPhotoReactionMap] = useState<Record<string, boolean>>({})
  const [photoComments, setPhotoComments] = useState<Record<string, CrossPhotoComment[]>>({})
  const [publicPhotoComments, setPublicPhotoComments] = useState<Record<string, CrossPhotoComment[]>>({})
  const [expandedPhotoId, setExpandedPhotoId] = useState(''),[photoCommentFocus,setPhotoCommentFocus]=useState(0),[photoReplyTargets,setPhotoReplyTargets]=useState<Record<string,CrossPhotoComment|null>>({})
  const [photoCommentDrafts, setPhotoCommentDrafts] = useState<Record<string, string>>({})
  const [prayerRequests, setPrayerRequests] = useState<PrayerRequest[]>([])
  const [prayerFilter, setPrayerFilter] = useState<PrayerFilter>('together')
  const [prayerReactionMap, setPrayerReactionMap] = useState<Record<string, boolean>>({})
  const [prayerComments, setPrayerComments] = useState<Record<string, PrayerComment[]>>({})
  const [selectedPrayerId, setSelectedPrayerId] = useState('')
  const [prayerTitle, setPrayerTitle] = useState('')
  const [prayerBody, setPrayerBody] = useState('')
  const [editingPrayerId, setEditingPrayerId] = useState('')
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({})
  const [publicFaithQuestions, setPublicFaithQuestions] = useState<FaithQuestion[]>([])
  const [legacyFaithQuestions, setLegacyFaithQuestions] = useState<FaithQuestion[]>([])
  const [questionFilter, setQuestionFilter] = useState<QuestionFilter>('latest')
  const [questionTitle, setQuestionTitle] = useState('')
  const [questionBody, setQuestionBody] = useState('')
  const [editingQuestionId, setEditingQuestionId] = useState('')
  const [questionTagInput, setQuestionTagInput] = useState('')
  const [selectedQuestionTags, setSelectedQuestionTags] = useState<string[]>([])
  const [publicQuestionAnswers, setPublicQuestionAnswers] = useState<Record<string, QuestionAnswer[]>>({})
  const [legacyQuestionAnswers, setLegacyQuestionAnswers] = useState<Record<string, QuestionAnswer[]>>({})
  const questionAnswers = useMemo(() => ({ ...publicQuestionAnswers, ...legacyQuestionAnswers }), [publicQuestionAnswers, legacyQuestionAnswers])
  const faithQuestions = useMemo(() => [...publicFaithQuestions, ...legacyFaithQuestions].map(question => ({
    ...question, answerCount: questionAnswers[question.id]?.length ?? 0,
  })), [publicFaithQuestions, legacyFaithQuestions, questionAnswers])
  const [isQuestionMutating, setIsQuestionMutating] = useState(false)
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({})
  const [editingAnswer, setEditingAnswer] = useState<{ answerId: string; questionId: string } | null>(null)
  const [selectedQuestionId, setSelectedQuestionId] = useState('')
  const [qnaSearch, setQnaSearch] = useState('')
  const [qnaTagFilter, setQnaTagFilter] = useState('')
  const [isComposingTag, setIsComposingTag] = useState(false)
  const [lunchPraiseTracks, setLunchPraiseTracks] = useState<LunchPraiseTrack[]>([])
  const [isTrackLoading, setIsTrackLoading] = useState(true)
  const [profileRecordTab, setProfileRecordTab] = useState<ProfileRecordTab>('devotion')
  const [expandedProfileQuestionId, setExpandedProfileQuestionId] = useState('')
  const [selectedProfilePhotoId, setSelectedProfilePhotoId] = useState('')
  const [selectedFeedPhotoId, setSelectedFeedPhotoId] = useState('')
  const [editingFeedPhotoId, setEditingFeedPhotoId] = useState('')
  const [editingPhotoCaption, setEditingPhotoCaption] = useState('')
  const [editingPhotoGroup, setEditingPhotoGroup] = useState(DEFAULT_FEED_GROUP)
  const [faithProfile, setFaithProfile] = useState<FaithProfile | null>(null)
  const profileOwner = useRef<string | null>(null)
  const [isSettingsSheetOpen, setIsSettingsSheetOpen] = useState(false)
  const [isLicenseOpen, setIsLicenseOpen] = useState(false)
  const [licenseText, setLicenseText] = useState('')
  const [isAiMode, setIsAiMode] = useState(false)
  const [startupData,setStartupData]=useState({owner:'',entries:false,feed:false})
  const [syncState, setSyncState] = useState<'local' | 'syncing' | 'synced' | 'error'>('local')
  const [errorMessage, setErrorMessage] = useState('')
  const plan = useMemo(() => remotePlan ?? (customPassage?{...getPlanForDate(selectedDate),reference:passageReference(customPassage),title:'자유 묵상',verses:[]}:getPlanForDate(selectedDate)), [remotePlan, selectedDate,customPassage])
  const aiDevotionEntries = useMemo(() => getAiDevotionEntries(selectedDate, plan), [plan, selectedDate])
  const aiPrayerRequests = useMemo(() => getAiPrayerRequests(selectedDate), [selectedDate])
  const aiFaithQuestions = useMemo(() => getAiFaithQuestions(selectedDate), [selectedDate])
  const visibleEntries = useMemo(() => (
    isAiMode ? mergeFaithRecords(entries, aiDevotionEntries) : entries
  ), [aiDevotionEntries, entries, isAiMode])
  const visiblePrayerRequests = useMemo(() => (
    isAiMode ? mergeFaithRecords(prayerRequests, aiPrayerRequests) : prayerRequests
  ), [aiPrayerRequests, isAiMode, prayerRequests])
  const visibleFaithQuestions = useMemo(() => (
    isAiMode ? mergeFaithRecords(faithQuestions, aiFaithQuestions) : faithQuestions
  ), [aiFaithQuestions, faithQuestions, isAiMode])
  const selectedVerses = useMemo(() => getSelectedVerses(plan, selectedVerseNumbers), [plan, selectedVerseNumbers])
  const liveSelectedVerseText = readingLanguages.length>1&&comparisonGroups.some(g=>g.aligned)?selectedVerses.map(v=>[`${getVerseDisplayNumber(v)} ${v.text}`,...comparisonGroups.filter(g=>g.aligned).map(g=>g.verses.get(parallelVerseKey(v,parallelMultipleChapters))||'이 절의 본문이 없습니다.')].join('\n')).join('\n\n'):getSelectedVerseText(plan,selectedVerseNumbers)
  const selectedVerseText = savedVerseQuote??liveSelectedVerseText
  const currentUser = getFirebaseAuth().currentUser
  useEffect(()=>{setPhotoCommentDrafts({});setExpandedPhotoId('');setPhotoReplyTargets({})},[currentUser?.uid])
  const currentProfile = profileOwner.current === currentUser?.uid ? faithProfile ?? getDefaultProfile(currentUser) : getDefaultProfile(currentUser)
  const canUploadPhoto=canUploadFaithPhoto(currentUser)
  const activeIdentity = aiLoginAccounts.find(account => account.accountId === activityId)
  const authorName = activeIdentity?.displayName || currentProfile.displayName
  const authorAvatarUrl = activeIdentity ? '' : currentProfile.avatarUrl
  const applicationDiaryCount=useApplicationDiaryCount(currentUser?.uid||'',activeTab==='profile')
  const social=useFaithConnections(currentUser?.uid||'',authorName)
  const groupFeed=useGroupFeed(currentUser?.uid||'',social.friends,social.groups)
  const isAdminReader=useReaderAccess(social),adminFeed=useAdminDevotions(currentUser?.uid||'',isAdminReader&&activeTab==='feed')
  const readableGroups=[...groupFeed.groups,...adminFeed.groups.filter(group=>!groupFeed.groups.some(g=>g.key===group.key))]
  const notificationPreferences=useNotificationPreferences(currentUser?.uid||'')
  const canSave = devotionView === 'edit' ? Boolean(mind.trim() || apply.trim() || prayerText.trim()) : Boolean(mind.trim())
  const mindCharacterCount = getCharacterCount(mind)
  const selectedEntry = devotionView === 'edit' && editingEntry ? editingEntry : visibleEntries.find((entry) => entry.id === selectedEntryId) ?? null
  const draftOwner = currentUser?.uid || 'guest'
  const editorOpen = useRef(false)
  editorOpen.current = devotionView === 'write' || devotionView === 'edit'
  const draftActive = composerOwner.current === draftOwner && (devotionView === 'write' || devotionView === 'edit')
  const draftStore = useDevotionDraft(draftOwner, draftActive, {
    mode: devotionView === 'edit' ? 'edit' : 'write',
    entryId: devotionView === 'edit' ? selectedEntryId : '',
    source: devotionView === 'edit' && editingEntry ? { ...editingEntry } : undefined,
    values: {
      groupId,mind, apply, prayer: prayerText, audience, bookmarked, crossImage: devotionImage, selectedDate, selectedVerseNumbers,
      reference: devotionView === 'edit' ? editingEntry?.reference || plan.reference : composerReference||plan.reference,
      theme: devotionView === 'edit' ? editingEntry?.theme || plan.theme : composerTheme||plan.theme,
      verseText: selectedVerseNumbers.length ? selectedVerseText : editingEntry?.verseText || '', groupName,
    },
  }, isDevotionImagePreparing)
  useEffect(() => {
    setSelectedFeedGroup('');setFeedScope('public')
  },[draftOwner])
  function restoreDraft(record: DevotionDraft) {
    if (record.owner !== draftOwner) return
    const source = entries.find(entry => entry.id === record.entryId) || record.source as MeditationEntry | undefined
    if (record.mode === 'edit' && (!source || source.authorUid && source.authorUid !== currentUser?.uid)) {
      setErrorMessage('이 계정에서 수정할 수 있는 원본 묵상을 찾지 못했습니다. 임시저장은 보관했습니다.'); return
    }
    draftStore.activate(record); composerOwner.current = draftOwner
    const values = record.values
    setComposerReference(values.reference);setComposerTheme(values.theme)
    if(['개역한글','World English Bible','文語訳'].includes(values.theme))setCustomPassage(parsePassage(values.reference));else setCustomPassage(null)
    setEditingEntry(record.mode === 'edit' ? source! : null); setSelectedEntryId(record.entryId)
    skipVerseReset.current = selectedDate !== values.selectedDate
    setSavedVerseQuote(values.verseText)
    setSelectedDate(values.selectedDate); setSelectedVerseNumbers(values.selectedVerseNumbers)
    setMind(values.mind); setApply(values.apply); setPrayerText(values.prayer)
    setDevotionImage(values.crossImage); setIsDevotionImagePreparing(false)
    setGroupId(values.groupId||'');setAudience(values.audience); setBookmarked(values.bookmarked); setGroupName(values.groupName)
    setErrorMessage(''); setStatusMessage('임시저장한 묵상을 복원했습니다.')
    setActiveTab('devotion'); setDevotionView(record.mode)
  }
  const todayKey = currentTodayKey
  const allQuestionTags = useMemo(() => normalizeFaithTags(visibleFaithQuestions.flatMap((question) => question.tags)), [visibleFaithQuestions])
  const tagSuggestions = useMemo(
    () => getTagSuggestions(allQuestionTags, questionTagInput, selectedQuestionTags),
    [allQuestionTags, questionTagInput, selectedQuestionTags],
  )
  const relatedQuestions = useMemo(
    () => getRelatedQuestions(visibleFaithQuestions, '', selectedQuestionTags).slice(0, 4),
    [selectedQuestionTags, visibleFaithQuestions],
  )
  const publicCrossPhotos = useMemo(() => {
    const photosByPublicKey = new Map<string, CrossPhoto>()

    publicFeedPhotos.forEach((photo) => {
      photosByPublicKey.set(`${photo.ownerUid ?? ''}:${photo.publicId ?? photo.id}`, photo)
    })

    crossPhotos.forEach((photo) => {
      const publicKey = `${currentUser?.uid ?? ''}:${photo.publicId ?? photo.id}`

      if (!photosByPublicKey.has(publicKey)) {
        photosByPublicKey.set(publicKey, { ...photo, ownerUid: currentUser?.uid, publicId: photo.publicId ?? photo.id })
      }
    })

    return Array.from(photosByPublicKey.values())
      .filter((photo) => isPhotoPublic(photo, nowMs))
      .sort((first, second) => getTimestamp(second.createdAt) - getTimestamp(first.createdAt))
  }, [crossPhotos, currentUser?.uid, nowMs, publicFeedPhotos])
  const standaloneProfilePhotos=crossPhotos.filter(photo=>!photo.sourceEntryId||!entries.some(entry=>entry.id===photo.sourceEntryId))
  const ownFeedPhotos = useMemo(() => buildPersonalFeed([...publicCrossPhotos, ...crossPhotos], entries, currentUser?.uid), [publicCrossPhotos, crossPhotos, entries, currentUser?.uid])
  const feedPins=useFeedPins(currentUser?.uid||'')
  const allReadableFeedPhotos=useMemo(()=>isAdminReader?mergeAdminDevotions(publicCrossPhotos,adminFeed.photos):publicCrossPhotos,[isAdminReader,publicCrossPhotos,adminFeed.photos])
  const selectedPrivateGroup=readableGroups.find(g=>g.key===selectedFeedGroup)
  const galleryPhotos: CrossPhoto[] = feedScope==='mine'?ownFeedPhotos:selectedPrivateGroup?buildGroupGallery(selectedPrivateGroup,publicCrossPhotos,[...groupFeed.photos,...adminFeed.photos.filter(p=>p.groupKey===selectedPrivateGroup.key)],ownFeedPhotos,currentUser?.uid||''):selectedFeedGroup?[]:allReadableFeedPhotos
  const visibleGalleryPhotos=useMemo(()=>groupGalleryDates(galleryPhotos.filter(p=>feedScope==='mine'||!!selectedPrivateGroup||!selectedFeedGroup||normalizeFeedGroup(p.groupName)===selectedFeedGroup),visibleFeedCount,feedPins.pins).flatMap(group=>group.photos),[galleryPhotos,feedScope,selectedFeedGroup,visibleFeedCount,feedPins.pins])
  const feedAuthorAvatars=useFeedAuthorAvatars([...(openedAuthor?[openedAuthor]:[]),...visibleGalleryPhotos],currentUser?.uid||'')
  const publicGroupNames = readableGroups.map(g=>g.key)
  const selectedProfilePhoto = crossPhotos.find((photo) => photo.id === selectedProfilePhotoId) ?? null
  const selectedFeedPhoto = allReadableFeedPhotos.find((photo) => (photo.publicId ?? photo.id) === selectedFeedPhotoId) ?? null
  const editingFeedPhoto = galleryPhotos.find((photo) => (photo.publicId ?? photo.id) === editingFeedPhotoId) ?? null
  const selectedPrayer = visiblePrayerRequests.find((request) => request.id === selectedPrayerId) ?? null
  const selectedQuestion = visibleFaithQuestions.find((question) => question.id === selectedQuestionId) ?? null
  const selectedQuestionAnswers = selectedQuestion ? (questionAnswers[selectedQuestion.id] ?? []) : []
  const filteredEntries = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()

    return visibleEntries.filter((entry) => {
      const searchable = `${entry.reference} ${entry.theme} ${entry.verseText} ${entry.mind} ${entry.apply} ${entry.prayer ?? ''}`.toLowerCase()
      return (!query || searchable.includes(query)) && (!filterBookmarked || entry.bookmarked)
    })
  }, [filterBookmarked, searchTerm, visibleEntries])
  const filteredQuestions = useMemo(() => {
    const query = qnaSearch.trim().toLowerCase()

    return visibleFaithQuestions.filter((question) => {
      if (question.legacyId && questionFilter !== 'mine') return false
      const matchesQuery = !query || `${question.title} ${question.body} ${question.tags.join(' ')}`.toLowerCase().includes(query)
      const matchesTag = !qnaTagFilter || question.tags.includes(qnaTagFilter)
      const matchesMode =
        questionFilter === 'latest' ||
        (questionFilter === 'waiting' && Number(question.answerCount ?? 0) === 0) ||
        (questionFilter === 'mine' && question.authorUid === currentUser?.uid)
      return matchesQuery && matchesTag && matchesMode
    })
  }, [currentUser?.uid, qnaSearch, qnaTagFilter, questionFilter, visibleFaithQuestions])
  const filteredPrayerRequests = useMemo(() => (
    visiblePrayerRequests.filter((request) => prayerFilter === 'together' || request.authorUid === currentUser?.uid)
  ), [currentUser?.uid, prayerFilter, visiblePrayerRequests])
  const weekDateKeys = useMemo(() => {
    const startDateKey = getWeekStartDateKey(selectedDate)
    return Array.from({ length: 7 }).map((_, index) => addDaysToKstDateKey(startDateKey, index))
  }, [selectedDate])
  const weekMonthLabel = useMemo(() => {
    const first = getKstDateParts(weekDateKeys[0] ?? selectedDate)
    return `${first.year}년 ${first.month}월`
  }, [selectedDate, weekDateKeys])
  const lunchPraise = useDailyPraise(lunchPraiseTracks,todayKey)
  const [isPraiseFormOpen, setIsPraiseFormOpen] = useState(false)
  const [praiseUrl, setPraiseUrl] = useState('')
  const [praiseSaving, setPraiseSaving] = useState(false)
  const [praiseFeedback, setPraiseFeedback] = useState('')
  const canEditPraise = Boolean(currentUser)

  async function savePraiseToLibrary() {
    if (!canEditPraise || praiseSaving || activityBusy) return
    const videoId = extractYouTubeVideoId(praiseUrl)
    if (!videoId || !/^https?:\/\//i.test(praiseUrl.trim())) {
      setPraiseFeedback('올바른 YouTube 영상 URL을 입력해 주세요.')
      return
    }
    setPraiseSaving(true)
    setPraiseFeedback('')
    try {
      const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}`
      await set(ref(getRealtimeDb(), `lunchPraiseTracks/${todayKey}`), {
        youtubeUrl, videoId, updatedAt: serverTimestamp(),
      })
      setPraiseUrl('')
      setIsPraiseFormOpen(false)
      setPraiseFeedback('찬송 목록에 저장했습니다. 매일 추천 곡을 이 목록에서 골라요.')
    } catch {
      setPraiseFeedback('찬송을 저장하지 못했습니다. 로그인 상태와 연결을 확인해 주세요.')
    } finally {
      setPraiseSaving(false)
    }
  }
  const lunchPraiseEmbedUrl = lunchPraise ? getYouTubeEmbedUrl(lunchPraise.videoId || lunchPraise.youtubeUrl) : null
  const selectedDateLabel = useMemo(() => {
    const date = new Date(`${selectedDate}T00:00:00+09:00`)
    if (Number.isNaN(date.getTime())) return selectedDate
    return new Intl.DateTimeFormat('ko-KR', {
      day: 'numeric',
      month: 'long',
      timeZone: 'Asia/Seoul',
      weekday: 'short',
    }).format(date).replace(/요일$/, '')
  }, [selectedDate])
  const photoPreviewUrl = crossPreviewUrl

  useEffect(() => {
    setEditingPhotoCaption((selectedProfilePhoto ?? selectedFeedPhoto ?? editingFeedPhoto)?.caption ?? '')
    setEditingPhotoGroup(normalizeFeedGroup((selectedProfilePhoto ?? selectedFeedPhoto ?? editingFeedPhoto)?.groupName))
  }, [editingFeedPhoto?.groupName, selectedFeedPhoto?.groupName, selectedProfilePhoto?.groupName, editingFeedPhoto?.caption, editingFeedPhoto?.id, selectedFeedPhoto?.caption, selectedFeedPhoto?.id, selectedProfilePhoto?.caption, selectedProfilePhoto?.id])

  useEffect(() => {
    return () => {
      if (crossPreviewUrl) {
        URL.revokeObjectURL(crossPreviewUrl)
      }
    }
  }, [crossPreviewUrl])

  useEffect(() => {
    return () => {
      if (editingPhotoPreviewUrl) {
        URL.revokeObjectURL(editingPhotoPreviewUrl)
      }
    }
  }, [editingPhotoPreviewUrl])

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60 * 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    window.localStorage.setItem('moa.faith.fontScale', String(fontScale))
  }, [fontScale])

  useEffect(() => {
    window.localStorage.setItem(AI_MODE_STORAGE_KEY, String(isAiMode))
  }, [isAiMode])

  useEffect(() => {
    setVisibleFeedCount(8)
  }, [galleryPhotos.length])

  useEffect(() => {
    const target = feedLoadMoreRef.current

    if (!target || visibleFeedCount >= galleryPhotos.length) {
      return undefined
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisibleFeedCount((count) => Math.min(count + 6, galleryPhotos.length))
      }
    }, { rootMargin: '300px 0px' })

    observer.observe(target)
    return () => observer.disconnect()
  }, [galleryPhotos.length, visibleFeedCount, activeTab, feedView, selectedFeedGroup, feedScope])

  useEffect(() => {
    const refreshToday = () => {
      const nextToday = getTodayKey()
      setCurrentTodayKey((previousToday) => {
        if (previousToday !== nextToday && !editorOpen.current) {
          setSelectedDate((date) => date === previousToday ? nextToday : date)
        }
        return nextToday
      })
    }

    const timer = window.setInterval(refreshToday, 60 * 1000)
    window.addEventListener('focus', refreshToday)
    document.addEventListener('visibilitychange', refreshToday)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshToday)
      document.removeEventListener('visibilitychange', refreshToday)
    }
  }, [])

  useEffect(() => {
    if (!isLicenseOpen || licenseText) {
      return
    }

    void fetch(`${import.meta.env.BASE_URL}licenses/NanumSquareNeo-OFL.txt`)
      .then((response) => response.text())
      .then(setLicenseText)
      .catch(() => setLicenseText('라이선스 전문을 불러오지 못했습니다.'))
  }, [isLicenseOpen, licenseText])

  useEffect(() => {
    if (skipVerseReset.current) { skipVerseReset.current = false; return }
    setSelectedVerseNumbers([])
    setSavedVerseQuote(null)
    setCustomPassage(null)
  }, [selectedDate])


  useEffect(()=>{onStartupState?.({owner:startupData.owner,entries:startupData.entries,feed:startupData.feed,scripture:!isPlanLoading})},[onStartupState,startupData,isPlanLoading])
  function markStartup(part:'entries'|'feed',owner:string){setStartupData(s=>s.owner===owner&&!s[part]?{...s,[part]:true}:s)}

  useEffect(() => {
    setStartupData({owner:currentUser?.uid||'guest',entries:!currentUser,feed:false})
    if (!currentUser) {
      setSyncState('local')
      setEntries(current => current.filter(entry => !entry.authorUid))
      setEditingEntry(null)
      setDevotionView('read')
      return undefined
    }

    setEntries([])
    setEditingEntry(null)
    setSelectedEntryId('')
    setDevotionView('read')
    setSyncState('syncing')
    return onValue(
      ref(getRealtimeDb(), getUserEntriesPath(currentUser.uid)),
      (snapshot) => {
        const remoteEntries = mapList<MeditationEntry>(snapshot.val()).map(entry => ({ ...entry, authorUid: entry.authorUid || currentUser.uid, ...normalizeDevotionFields(entry, getTodayKey()) }))
        setEntries(remoteEntries)
        try { saveLocalEntries(remoteEntries) } catch { /* The Firebase record remains saved if the device cache is full. */ }
        setSyncState('synced')
        markStartup('entries',currentUser.uid)
      },
      (error) => {
        setSyncState('error')
        markStartup('entries',currentUser.uid)
        setErrorMessage(error.message)
      },
    )
  }, [currentUser?.uid])

  useEffect(() => {
    if (!currentUser) {
      setCrossPhotos([])
      setPhotoReactionMap({})
      setPhotoComments({})
      setPrayerRequests([])
      setLegacyFaithQuestions([])
      setPublicFaithQuestions([])
      setPublicQuestionAnswers({})
      setLegacyQuestionAnswers({})
      setFaithProfile(null)
      return undefined
    }

    setCrossPhotos([])
    setPhotoReactionMap({})
    setPhotoComments({})
    setPrayerRequests([])
    setPrayerComments({})
    setPrayerReactionMap({})
    setLegacyFaithQuestions([])
    setLegacyQuestionAnswers({})
    setFaithProfile(null)
    setPrayerView('list')
    setQnaView('list')
    const db = getRealtimeDb()
    const subscriptions = [
      onValue(ref(db, getUserCrossPhotosPath(currentUser.uid)), (snapshot) => setCrossPhotos(mapList<CrossPhoto>(snapshot.val()).map(photo => ({ ...photo, ownerUid: currentUser.uid })))),
      onValue(ref(db, getUserFaithProfilePath(currentUser.uid)), (snapshot) => {
        profileOwner.current = currentUser.uid
        const value = snapshot.val() as Partial<FaithProfile> | null
        const fallback = getDefaultProfile(currentUser)
        const nextProfile = {
          avatarUrl: typeof value?.avatarUrl === 'string' ? value.avatarUrl : fallback.avatarUrl,
          bio: typeof value?.bio === 'string' ? value.bio : fallback.bio,
          displayName: typeof value?.displayName === 'string' ? value.displayName : fallback.displayName,
        }
        setFaithProfile(nextProfile)
      }),
      onValue(ref(db, `users/${currentUser.uid}/crossPhotoReactions`), (snapshot) => {
        const value = snapshot.val() as Record<string, Record<string, boolean>> | null
        setPhotoReactionMap(
          Object.fromEntries(Object.entries(value ?? {}).map(([photoId, reactions]) => [photoId, Boolean(reactions[currentUser.uid])])),
        )
      }),
      onValue(ref(db, `users/${currentUser.uid}/crossPhotoComments`), (snapshot) => {
        const value = snapshot.val() as Record<string, Record<string, Omit<CrossPhotoComment, 'id'>>> | null
        const comments = Object.fromEntries(
          Object.entries(value ?? {}).map(([photoId, items]) => [photoId, mapList<CrossPhotoComment>(items)]),
        )
        setPhotoComments(comments)
      }),
      onValue(ref(db, getUserPrayerRequestsPath(currentUser.uid)), (snapshot) => setPrayerRequests(mapList<PrayerRequest>(snapshot.val()))),
      onValue(ref(db, `users/${currentUser.uid}/prayerReactions`), (snapshot) => {
        const value = snapshot.val() as Record<string, Record<string, boolean>> | null
        setPrayerReactionMap(
          Object.fromEntries(Object.entries(value ?? {}).map(([prayerId, reactions]) => [prayerId, Boolean(reactions[currentUser.uid])])),
        )
      }),
      onValue(ref(db, `users/${currentUser.uid}/prayerComments`), (snapshot) => {
        const value = snapshot.val() as Record<string, Record<string, Omit<PrayerComment, 'id'>>> | null
        const comments = Object.fromEntries(
          Object.entries(value ?? {}).map(([prayerId, items]) => [prayerId, mapList<PrayerComment>(items)]),
        )
        setPrayerComments(comments)
      }),
      onValue(ref(db, getUserFaithQuestionsPath(currentUser.uid)), (snapshot) => {
        const questions = mapList<FaithQuestion>(snapshot.val()).map((question) => ({
          ...question,
          legacyId: question.id,
          id: `legacy_${question.id}`,
          authorUid: currentUser.uid,
          tags: normalizeFaithTags(question.tags ?? []),
        }))
        setLegacyFaithQuestions(questions)
      }),
      onValue(ref(db, `users/${currentUser.uid}/questionAnswers`), (snapshot) => {
        const value = snapshot.val() as Record<string, Record<string, Omit<QuestionAnswer, 'id'>>> | null
        setLegacyQuestionAnswers(
          Object.fromEntries(Object.entries(value ?? {}).map(([questionId, items]) => [`legacy_${questionId}`, mapList<QuestionAnswer>(items)])),
        )
      }),
    ]

    return () => subscriptions.forEach((unsubscribe) => unsubscribe())
  }, [currentUser?.uid])

  useEffect(() => {
    if (!currentUser) return
    const db = getRealtimeDb()
    const onError = () => setErrorMessage('공개 질문 게시판을 불러오지 못했습니다. 연결 상태를 확인해 주세요.')
    const stopQuestions = onValue(ref(db, 'faithQuestions'), snapshot => {
      setPublicFaithQuestions(mapList<FaithQuestion>(snapshot.val()).map(question => ({
        ...question, tags: normalizeFaithTags(question.tags ?? []),
      })))
    }, onError)
    const stopAnswers = onValue(ref(db, 'faithQuestionAnswers'), snapshot => {
      const value = snapshot.val() as Record<string, Record<string, Omit<QuestionAnswer, 'id'>>> | null
      setPublicQuestionAnswers(Object.fromEntries(Object.entries(value ?? {}).map(([id, answers]) => [id, mapList<QuestionAnswer>(answers)])))
    }, onError)
    return () => { stopQuestions(); stopAnswers() }
  }, [currentUser?.uid])

  useEffect(() => {
    if (syncState !== 'synced') {
      try { saveLocalEntries(entries) } catch { setErrorMessage('기기 저장 공간이 부족합니다. 저장 공간을 확보한 뒤 다시 시도해주세요.') }
    }
  }, [entries, syncState])

  useEffect(() => {
    setPublicFeedState('loading')
    setIsTrackLoading(true)
    const unsubscribeTracks = onValue(
      ref(getRealtimeDb(), 'lunchPraiseTracks'),
      (snapshot) => {
        setLunchPraiseTracks(normalizeLunchPraiseTracks(snapshot.val()))
        setIsTrackLoading(false)
      },
      () => {
        setLunchPraiseTracks([])
        setIsTrackLoading(false)
      },
    )

    const unsubscribePublicPhotos = onValue(
      ref(getRealtimeDb(), getPublicCrossPhotosPath()),
      (snapshot) => {const photos=mapList<CrossPhoto>(snapshot.val());setPublicFeedPhotos(photos);writePublicFeedCache(photos);setPublicFeedState('ready');markStartup('feed',currentUser?.uid||'guest')},
      () => {setPublicFeedState('error')},
    )

    const unsubscribePublicPhotoComments = onValue(ref(getRealtimeDb(), 'crossPhotoComments'), (snapshot) => {
      const value = snapshot.val() as Record<string, Record<string, Omit<CrossPhotoComment, 'id'>>> | null
      setPublicPhotoComments(
        Object.fromEntries(Object.entries(value ?? {}).map(([photoId, items]) => [photoId, mapList<CrossPhotoComment>(items)])),
      )
    })

    const unsubscribePublicPhotoReactions = onValue(ref(getRealtimeDb(), 'crossPhotoReactions'), (snapshot) => {
      const value = snapshot.val() as Record<string, Record<string, boolean>> | null
      setPublicPhotoReactionMap(
        Object.fromEntries(Object.entries(value ?? {}).map(([photoId, reactions]) => [photoId, Boolean(currentUser?.uid && reactions[currentUser.uid])])),
      )
    })

    return () => {
      unsubscribeTracks()
      unsubscribePublicPhotos()
      unsubscribePublicPhotoComments()
      unsubscribePublicPhotoReactions()
    }
  }, [currentUser?.uid,feedAttempt])

  function handleTabChange(tab: FaithTab) {
    if (tab !== activeTab && !requestDraftNavigation()) return
    setActiveTab(tab)
    setErrorMessage('')
    setStatusMessage('')
    if (tab === 'feed') {
      setFeedView('list')
    } else if (tab === 'prayer') {
      setLegacyPrayerOpen(false)
      setPrayerView('list')
    } else if (tab === 'qna') {
      setQnaView('list')
    } else if (tab === 'devotion') {
      setDevotionView('read')
    }
  }

  async function handleCrossFileSelected(file?: File | null) {
    if (!file) {
      setCrossFile(null)
      setCrossUploadState(idleUploadState)
      setCrossPreviewUrl('')
      return
    }

    setCrossUploadState({ metrics: { originalBytes: file.size }, percent: 0, stage: 'preparing' })
    setErrorMessage('')

    try {
      const result = await prepareImageForUpload(file, {
        filePrefix: 'cross',
        maxDimension: 1600,
        quality: 0.8,
      })
      setCrossFile(result.file)
      setCrossPreviewUrl(result.previewUrl)
      setCrossUploadState({ file: result.file, metrics: result.metrics, percent: 0, stage: 'ready' })
    } catch (error) {
      setCrossFile(null)
      setCrossPreviewUrl(URL.createObjectURL(file))
      setCrossUploadState({
        error: error instanceof Error ? error.message : '사진을 준비하지 못했습니다.',
        metrics: { originalBytes: file.size },
        percent: 0,
        stage: 'error',
      })
    }
  }

  async function handleEditingPhotoFileSelected(file?: File | null) {
    if (!file) {
      setEditingPhotoFile(null)
      setEditingPhotoPreviewUrl('')
      setEditingPhotoUploadState(idleUploadState)
      return
    }

    setEditingPhotoUploadState({ metrics: { originalBytes: file.size }, percent: 0, stage: 'preparing' })
    setErrorMessage('')

    try {
      const result = await prepareImageForUpload(file, {
        filePrefix: 'cross-edit',
        maxDimension: 1600,
        quality: 0.8,
      })
      setEditingPhotoFile(result.file)
      setEditingPhotoPreviewUrl(result.previewUrl)
      setEditingPhotoUploadState({ file: result.file, metrics: result.metrics, percent: 0, stage: 'ready' })
    } catch (error) {
      setEditingPhotoFile(null)
      setEditingPhotoPreviewUrl(URL.createObjectURL(file))
      setEditingPhotoUploadState({
        error: error instanceof Error ? error.message : '사진을 준비하지 못했습니다.',
        metrics: { originalBytes: file.size },
        percent: 0,
        stage: 'error',
      })
    }
  }

  function cancelPhotoUpload() {
    void photoUploadTaskRef.current?.cancel()
    setCrossUploadState((state) => ({ ...state, percent: 0, stage: 'canceled' }))
    setIsPhotoUploading(false)
  }

  function cancelEditingPhotoUpload() {
    void editingPhotoUploadTaskRef.current?.cancel()
    setEditingPhotoUploadState((state) => ({ ...state, percent: 0, stage: 'canceled' }))
  }

  function isStoragePathShared(path: string, exceptPhotoId?: string) {
    return crossPhotos.some((photo) => photo.id !== exceptPhotoId && photo.storagePath === path)
  }

  function toggleVerse(verseNumber: VerseKey) {
    setSavedVerseQuote(null)
    setSelectedVerseNumbers((currentNumbers) =>
      currentNumbers.includes(verseNumber)
        ? currentNumbers.filter((number) => number !== verseNumber)
        : [...currentNumbers, verseNumber],
    )
  }

  useEffect(()=>{
    setReadingFinishVisible(false)
    const node=readingFinishRef.current
    if(!node||typeof IntersectionObserver==='undefined')return
    const navHeight=node.closest('.faith-screen')?.querySelector('.faith-bottom-nav')?.getBoundingClientRect().height||72
    const observer=new IntersectionObserver(([entry])=>setReadingFinishVisible(entry.isIntersecting),{rootMargin:`0px 0px -${Math.max(0,navHeight-1)}px 0px`,threshold:0})
    observer.observe(node.querySelector('button')||node)
    return()=>observer.disconnect()
  },[activeTab,devotionView])

  function renderPhotoComments(photo:CrossPhoto,close:()=>void){
    const photoKey=photo.publicId??photo.id,comments=publicPhotoComments[photoKey]??photoComments[photoKey]??[],target=photoReplyTargets[photoKey]
    return <DevotionCommentSection key={'comments:'+photoKey} id={'faith-photo-comments-'+photoKey} author={photo.authorName||'작성자'} count={comments.length} loggedIn={!!currentUser} draft={photoCommentDrafts[photoKey]??''} onChange={value=>setPhotoCommentDrafts(drafts=>({...drafts,[photoKey]:value}))} onSave={()=>handlePhotoCommentSave(photoKey)} focusVersion={photoCommentFocus} onSignIn={()=>{close();void onChurchSignIn?.()}} replyTo={target?{id:target.id,name:target.authorName,body:target.body}:undefined} onCancelReply={()=>{setPhotoReplyTargets(targets=>({...targets,[photoKey]:null}));setPhotoCommentFocus(n=>n+1)}}><PhotoComments comments={comments} currentUserId={currentUser?.uid} onReply={comment=>{setPhotoReplyTargets(targets=>({...targets,[photoKey]:comment}));setPhotoCommentFocus(n=>n+1)}} onDelete={comment=>void handleDeletePhotoComment(photoKey,comment)} onUpdate={comment=>void handlePhotoCommentUpdate(photoKey,comment)}/></DevotionCommentSection>
  }

  function startWriting() {
    if(readingBusy)return
    setComposerReference(plan.reference);setComposerTheme(plan.theme)
    setSavedVerseQuote(liveSelectedVerseText)
    draftStore.activate(); composerOwner.current = draftOwner
    setGroupName(DEFAULT_FEED_GROUP);setGroupId(selectedPrivateGroup?.owner===currentUser?.uid?selectedPrivateGroup?.id||'':'')
    setEditingEntry(null)
    setDevotionImage('')
    setIsDevotionImagePreparing(false)
    setMind('')
    setApply('')
    setPrayerText('')
    setAudience(selectedPrivateGroup?.owner===currentUser?.uid?'group':'public')
    setBookmarked(false)
    setDevotionView('write')
    requestAnimationFrame(()=>{const editor=document.getElementById('write-title');editor?.scrollIntoView?.({block:'start'});editor?.focus({preventScroll:true})})
  }

  function startEdit(entry: MeditationEntry) {
    if (entry.authorUid && entry.authorUid !== currentUser?.uid) {
      setErrorMessage('이 묵상은 작성한 로그인 계정에서만 수정할 수 있습니다.')
      return
    }
    draftStore.activate(); composerOwner.current = draftOwner
    setGroupName(normalizeFeedGroup(entry.groupName))
    const draft = { ...entry, ...normalizeDevotionFields(entry, selectedDate) }
    setActiveTab('devotion')
    setEditingEntry(draft)
    skipVerseReset.current = selectedDate !== draft.selectedDate
    setErrorMessage('')

    setSelectedEntryId(entry.id)
    setSelectedDate(draft.selectedDate)
    setSelectedVerseNumbers(draft.selectedVerseNumbers)
    setSavedVerseQuote(draft.verseText)
    setDevotionImage(isDevotionImage(draft.crossImage) ? draft.crossImage : '')
    setIsDevotionImagePreparing(false)
    setMind(draft.mind)
    setApply(draft.apply)
    setPrayerText(draft.prayer ?? '')
    setGroupId(draft.groupId||'');setAudience(draft.audience)
    setBookmarked(Boolean(draft.bookmarked))
    setDevotionView('edit')
    requestAnimationFrame(() => {
      const editor = document.getElementById('write-title')
      editor?.scrollIntoView?.({ block: 'start' })
      editor?.focus({ preventScroll: true })
    })
  }

  async function openSharedDevotionEditor(photo: CrossPhoto) {
    if (!currentUser && !photo.ownerUid && photo.sourceEntryId) {
      const local = entries.find(entry => entry.id === photo.sourceEntryId && !entry.authorUid)
      if (local) startEdit(local)
      return
    }
    if (!currentUser || photo.ownerUid !== currentUser.uid || !photo.sourceEntryId) {
      setErrorMessage('작성한 로그인 계정에서만 수정할 수 있습니다.')
      return
    }
    const cached = entries.find(entry => entry.id === photo.sourceEntryId)
    if (cached) { startEdit(cached); return }
    try {
      const snapshot = await get(ref(getRealtimeDb(), getUserEntriesPath(currentUser.uid) + '/' + photo.sourceEntryId))
      if (getFirebaseAuth().currentUser?.uid !== currentUser.uid) return
      const value = snapshot.val() as Omit<MeditationEntry, 'id'> | null
      if (!value) { setErrorMessage('원본 묵상을 찾을 수 없습니다. 새로고침 후 다시 확인해주세요.'); return }
      const entry = { ...value, id: photo.sourceEntryId }
      setEntries(current => [...current.filter(item => item.id !== entry.id), entry])
      startEdit(entry)
    } catch { setErrorMessage('묵상을 불러오지 못했습니다. 다시 시도해주세요.') }
  }

  async function ownAvatarSnapshot(uid:string){try{const snapshot=await get(ref(getRealtimeDb(),'sanctuary/avatars/'+uid));return snapshot.val()?normalizeAvatar(snapshot.val()):undefined}catch{return undefined}}
  async function handleSaveEntry() {
    if(audience==='group'&&!social.groups.some(g=>g.id===groupId)){setErrorMessage('공유할 친구 그룹을 선택해주세요.');return}
    if (audience !== 'private' && !currentUser) { setErrorMessage('피드에 올리려면 먼저 로그인해주세요.'); return }
    if (!canSave || isSaving || isDevotionImagePreparing || activityBusy) {
      return
    }

    const entry: MeditationEntry = {
      groupId:audience==='group'?groupId:'',groupName:audience==='group'?(social.groups.find(g=>g.id===groupId)?.name||''):normalizeFeedGroup(groupName),
      ...(isDevotionImage(devotionImage) ? { crossImage: devotionImage } : {}),
      id: createLocalId(),
      apply: apply.trim(),
      applyDone: false,
      authorAvatarUrl,
      authorName,
      activityId,
      authorUid: currentUser?.uid,
      audience,
      bookmarked,
      createdAt: new Date().toISOString(),
      mind: mind.trim(),
      prayer: prayerText.trim(),
      reference: composerReference||plan.reference,
      selectedDate,
      selectedVerseNumbers,
      theme: composerTheme||plan.theme,
      verseText: selectedVerseText,
    }

    setIsSaving(true)
    setErrorMessage('')
    setStatusMessage('')

    try {
      const avatar=currentUser?await ownAvatarSnapshot(currentUser.uid):undefined
      if(avatar)entry.authorPixelAvatar=avatar
      let savedEntry = entry

      if (currentUser) {
        const entryRef = push(ref(getRealtimeDb(), getUserEntriesPath(currentUser.uid)))
        savedEntry = { ...entry, id: entryRef.key ?? entry.id }
        await persistSharedDevotion(currentUser.uid, savedEntry, {
          ...savedEntry, id: null, createdAtMs: serverTimestamp(),
        }, async id => (await get(ref(getRealtimeDb(), getPublicCrossPhotosPath() + '/' + id))).val(),
        updates => update(ref(getRealtimeDb()), updates))
      } else {
        const nextEntries = [entry, ...entries]
        saveLocalEntries(nextEntries)
        setEntries(nextEntries)
      }

      if ((getFirebaseAuth().currentUser?.uid || 'guest') !== draftOwner) return
      draftStore.clear()
      setMind('')
      setApply('')
      setPrayerText('')
      setSelectedEntryId(savedEntry.id)
      setDevotionView('detail')
      if (audience === 'public') { setNowMs(Date.now()); setActiveTab('feed'); setFeedView('list'); setVisibleFeedCount(8) }
      setStatusMessage(audience === 'public' ? '묵상을 피드에 공유했습니다.' : '묵상을 저장했습니다.')
    } catch (error) {
      setErrorMessage(error instanceof FirebaseError ? error.message : '저장하지 못했습니다. 작성 내용은 그대로 두었습니다.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleUpdateEntry() {
    if(audience==='group'&&!social.groups.some(g=>g.id===groupId)){setErrorMessage('공유할 친구 그룹을 선택해주세요.');return}
    if (audience !== 'private' && !currentUser) { setErrorMessage('피드에 올리려면 먼저 로그인해주세요.'); return }
    if (!selectedEntry || !canSave || isSaving || isDevotionImagePreparing) {
      return
    }

    const updatedEntry: MeditationEntry = {
      ...selectedEntry,
      groupId:audience==='group'?groupId:'',groupName:audience==='group'?(social.groups.find(g=>g.id===groupId)?.name||''):normalizeFeedGroup(groupName),
      crossImage: isDevotionImage(devotionImage) ? devotionImage : '',
      apply: apply.trim(),
      audience,
      bookmarked,
      mind: mind.trim(),
      prayer: prayerText.trim(),
      selectedVerseNumbers,
      verseText: selectedVerseNumbers.length ? selectedVerseText : selectedEntry.verseText,
    }

    setIsSaving(true)
    setErrorMessage('')
    setStatusMessage('')

    try {
      if (currentUser) {
        await persistSharedDevotion(currentUser.uid, updatedEntry, {
          ...updatedEntry, id: null, updatedAt: new Date().toISOString(), updatedAtMs: serverTimestamp(),
        }, async id => (await get(ref(getRealtimeDb(), getPublicCrossPhotosPath() + '/' + id))).val(),
        updates => update(ref(getRealtimeDb()), updates))
      } else {
        const nextEntries = entries.map((entry) => entry.id === selectedEntry.id ? updatedEntry : entry)
        saveLocalEntries(nextEntries)
        setEntries(nextEntries)
      }

      if ((getFirebaseAuth().currentUser?.uid || 'guest') !== draftOwner) return
      draftStore.clear()
      setEntries(current => current.map(entry => entry.id === updatedEntry.id ? updatedEntry : entry))
      setEditingEntry(null)
      setSelectedEntryId(updatedEntry.id)
      setDevotionView('detail')
      setNowMs(Date.now())
      setStatusMessage(audience === 'public' ? '묵상과 공유 피드 내용을 함께 수정했습니다.' : '수정 내용을 저장했습니다.')
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : '수정 내용을 저장하지 못했습니다. 작성 내용은 그대로 두었습니다.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteEntry(entry: MeditationEntry) {
    if (entry.authorUid && entry.authorUid !== currentUser?.uid) {
      return
    }

    if (!window.confirm(`${formatDateLabel(entry.selectedDate)}의 묵상 기록을 삭제할까요?`)) {
      return
    }

    if (currentUser) {
      try {
        await deleteSharedDevotion(currentUser.uid, entry.id,
          async id => (await get(ref(getRealtimeDb(), getPublicCrossPhotosPath() + '/' + id))).val(),
          updates => update(ref(getRealtimeDb()), updates))
      } catch { setErrorMessage('묵상과 공유 글을 삭제하지 못했습니다. 다시 시도해주세요.'); return }
    } else {
      setEntries((currentEntries) => currentEntries.filter((currentEntry) => currentEntry.id !== entry.id))
    }

    setDevotionView('records')
    setSelectedEntryId('')
  }

  async function handleApplyDone(entry: MeditationEntry, applyDone: boolean) {
    if (currentUser && syncState === 'synced') {
      await update(ref(getRealtimeDb(), `${getUserEntriesPath(currentUser.uid)}/${entry.id}`), { applyDone })
    } else {
      setEntries((currentEntries) => currentEntries.map((item) => item.id === entry.id ? { ...item, applyDone } : item))
    }
  }

  async function handlePhotoUpload() {
    if (!canUploadFaithPhoto(currentUser) || !currentUser || !crossFile || isPhotoUploading) {
      return
    }

    setIsPhotoUploading(true)
    setErrorMessage('')

    try {
      const extension = crossFile.type === 'image/webp' ? 'webp' : 'jpg'
      const path = `users/${currentUser.uid}/photos/cross-${todayKey}-${createLocalId()}.${extension}`
      const uploadTask = uploadBytesResumable(storageRef(getFirebaseStorage(), path), crossFile, {
        cacheControl: 'public,max-age=31536000,immutable',
        contentType: crossFile.type,
      })
      photoUploadTaskRef.current = uploadTask
      setCrossUploadState((state) => ({ ...state, percent: 0, stage: 'uploading' }))
      const uploadMetrics = await runResumableUpload(uploadTask, (percent) => {
        setCrossUploadState((state) => ({ ...state, percent, stage: 'uploading' }))
      })
      setCrossUploadState((state) => ({ ...state, metrics: { ...state.metrics, ...uploadMetrics }, percent: 100, stage: 'saving' }))
      const urlStart = performance.now()
      const imageUrl = await getDownloadURL(uploadTask.snapshot.ref)
      setCrossUploadState((state) => ({ ...state, metrics: { ...state.metrics, urlMs: performance.now() - urlStart } }))
      const entryRef=push(ref(getRealtimeDb(),getUserEntriesPath(currentUser.uid)))
      const avatar=await ownAvatarSnapshot(currentUser.uid)
      const entry:MeditationEntry={id:entryRef.key||createLocalId(),mind:crossCaption.trim()||'사진으로 남긴 묵상',apply:'',prayer:'',verseText:'',reference:'',selectedDate:todayKey,selectedVerseNumbers:[],theme:'사진 묵상',createdAt:new Date().toISOString(),audience:'public',bookmarked:false,applyDone:false,authorUid:currentUser.uid,authorName,authorAvatarUrl,activityId:currentUser.uid,groupName:normalizeFeedGroup(groupName),photoUrl:imageUrl,photoStoragePath:path,...(avatar?{authorPixelAvatar:avatar}:{})}
      if(getFirebaseAuth().currentUser?.uid!==currentUser.uid)throw new Error('계정이 바뀌었습니다. 현재 계정으로 다시 시도해주세요.')
      const saveStart=performance.now()
      await persistSharedDevotion(currentUser.uid,entry,{...entry,id:null,createdAtMs:serverTimestamp()},async id=>(await get(ref(getRealtimeDb(),getPublicCrossPhotosPath()+'/'+id))).val(),updates=>update(ref(getRealtimeDb()),updates))
      setNowMs(Date.now())
      setCrossUploadState((state) => ({ ...state, metrics: { ...state.metrics, saveMs: performance.now() - saveStart }, percent: 100, stage: 'success' }))
      setCrossCaption('')
      setCrossFile(null)
      setCrossPreviewUrl('')
      setPhotoPositionX(50)
      setPhotoPositionY(50)
      setFeedView('list')
    } catch (error) {
      setErrorMessage(error instanceof Error ? `사진 업로드에 실패했습니다: ${error.message}` : '사진 업로드에 실패했습니다.')
      setCrossUploadState((state) => ({ ...state, error: error instanceof Error ? error.message : '사진 업로드에 실패했습니다.', stage: 'error' }))
    } finally {
      photoUploadTaskRef.current = null
      setIsPhotoUploading(false)
    }
  }

  async function handlePhotoPrayerToggle(photo: CrossPhoto) {
    if (!currentUser || !isPhotoPublic(photo, nowMs)) {
      return
    }

    const db = getRealtimeDb()
    const photoId = photo.publicId ?? photo.id
    const ownerUid = photo.ownerUid ?? photo.authorUid ?? currentUser.uid
    const usesPublicPhoto = Boolean(photo.ownerUid || photo.publicId)
    const reactionRef = ref(db, `${usesPublicPhoto ? getPublicCrossPhotoReactionsPath(photoId) : getUserCrossPhotoReactionsPath(currentUser.uid, photo.id)}/${currentUser.uid}`)
    const previous = Boolean((usesPublicPhoto ? publicPhotoReactionMap : photoReactionMap)[photoId])

    setCrossPhotos((currentPhotos) =>
      currentPhotos.map((item) =>
        item.id === photo.id
          ? { ...item, prayerCount: Math.max(0, (item.prayerCount ?? 0) + (previous ? -1 : 1)) }
          : item,
      ),
    )

    try {
      const result = await runTransaction(reactionRef, (currentValue) => currentValue ? null : true)
      const didReact = Boolean(result.snapshot.val())
      if(didReact&&usesPublicPhoto)await publishFaithActivity({kind:'like',ownerUid,actorUid:currentUser.uid,actorName:authorName,targetId:photoId,sourceId:currentUser.uid},{db:getRealtimeDb(),uid:getFirebaseAuth().currentUser?.uid}).catch(()=>{})
      const delta = didReact === previous ? 0 : didReact ? 1 : -1

      if (delta !== 0) {
        await runTransaction(ref(db, `${usesPublicPhoto ? getPublicCrossPhotosPath() : getUserCrossPhotosPath(currentUser.uid)}/${photoId}/prayerCount`), (currentValue) =>
          Math.max(0, Number(currentValue ?? 0) + delta),
        )

        if (usesPublicPhoto && ownerUid === currentUser.uid) {
          await runTransaction(ref(db, `${getUserCrossPhotosPath(currentUser.uid)}/${photo.id}/prayerCount`), (currentValue) =>
            Math.max(0, Number(currentValue ?? 0) + delta),
          )
        }
      }
    } catch (error) {
      setCrossPhotos((currentPhotos) => currentPhotos.map((item) => item.id === photo.id ? photo : item))
      setErrorMessage(error instanceof Error ? error.message : '사진 기도 반응을 저장하지 못했습니다.')
    }
  }

  async function handlePhotoCommentSave(photoId: string) {
    if (!currentUser) throw Error('로그인 후 댓글을 남길 수 있어요.')

    const photo = crossPhotos.find((item) => item.id === photoId)
      ?? publicFeedPhotos.find((item) => (item.publicId ?? item.id) === photoId)
    const body = (photoCommentDrafts[photoId] ?? '').trim()

    if (!photo || !body || !isPhotoPublic(photo, nowMs)) {
      throw Error('댓글을 등록할 묵상을 확인해주세요.')
    }

    const usesPublicPhoto = Boolean(photo.ownerUid || photo.publicId)
    const publicId = photo.publicId ?? photo.id
    const ownerUid = photo.ownerUid ?? photo.authorUid ?? currentUser.uid
    const replyTarget=photoReplyTargets[photoId]
    let replyMeta:Partial<CrossPhotoComment>={}
    if(replyTarget){
      const parent=(await get(ref(getRealtimeDb(),`${usesPublicPhoto?getPublicCrossPhotoCommentsPath(publicId):getUserCrossPhotoCommentsPath(currentUser.uid,photoId)}/${replyTarget.id}`))).val() as CrossPhotoComment|null
      if(!parent?.authorUid)throw Error('답글을 달 댓글이 삭제되었습니다.')
      replyMeta={parentCommentId:replyTarget.id,replyToUid:parent.authorUid,replyToName:parent.authorName||'이웃'}
    }
    const commentRef = push(ref(getRealtimeDb(), usesPublicPhoto ? getPublicCrossPhotoCommentsPath(publicId) : getUserCrossPhotoCommentsPath(currentUser.uid, photoId)))
    await set(commentRef, {
      ...replyMeta,authorAvatarUrl,
      authorName,
      activityId,
      authorUid: currentUser.uid,
      body,
      createdAt: new Date().toISOString(),
      createdAtMs: serverTimestamp(),
    })
    setPhotoCommentDrafts(drafts=>(drafts[photoId]??'').trim()===body?{...drafts,[photoId]:''}:drafts)
    setPhotoReplyTargets(targets=>targets[photoId]?.id===replyTarget?.id?{...targets,[photoId]:null}:targets)
    await Promise.allSettled([
      ...(usesPublicPhoto&&commentRef.key&&replyMeta.replyToUid?[publishFaithActivity({kind:'reply',ownerUid:replyMeta.replyToUid,actorUid:currentUser.uid,actorName:authorName,targetId:publicId,sourceId:commentRef.key},{db:getRealtimeDb(),uid:getFirebaseAuth().currentUser?.uid})]:[]),
      ...(usesPublicPhoto&&commentRef.key&&replyMeta.replyToUid!==ownerUid?[publishFaithActivity({kind:'comment',ownerUid,actorUid:currentUser.uid,actorName:authorName,targetId:publicId,sourceId:commentRef.key},{db:getRealtimeDb(),uid:getFirebaseAuth().currentUser?.uid})]:[]),
      runTransaction(ref(getRealtimeDb(),`${usesPublicPhoto?getPublicCrossPhotosPath():getUserCrossPhotosPath(currentUser.uid)}/${usesPublicPhoto?publicId:photoId}/commentCount`),value=>Number(value??0)+1),
      ...(usesPublicPhoto&&ownerUid===currentUser.uid&&photo.sourceType!=='devotion'?[runTransaction(ref(getRealtimeDb(),`${getUserCrossPhotosPath(currentUser.uid)}/${photo.id}/commentCount`),value=>Number(value??0)+1)]:[]),
    ])
  }

  async function handleDeletePhotoComment(photoId: string, comment: CrossPhotoComment) {
    if (!currentUser || comment.authorUid !== currentUser.uid) {
      return
    }

    const photo = crossPhotos.find((item) => item.id === photoId)
      ?? publicFeedPhotos.find((item) => (item.publicId ?? item.id) === photoId)
    const usesPublicPhoto = Boolean(photo?.ownerUid || photo?.publicId)
    const publicId = photo?.publicId ?? photoId
    const ownerUid = photo?.ownerUid ?? currentUser.uid

    await remove(ref(getRealtimeDb(), `${usesPublicPhoto ? getPublicCrossPhotoCommentsPath(publicId) : getUserCrossPhotoCommentsPath(currentUser.uid, photoId)}/${comment.id}`))
    await runTransaction(ref(getRealtimeDb(), `${usesPublicPhoto ? getPublicCrossPhotosPath() : getUserCrossPhotosPath(currentUser.uid)}/${usesPublicPhoto ? publicId : photoId}/commentCount`), (currentValue) =>
      Math.max(0, Number(currentValue ?? 0) - 1),
    )

    if (usesPublicPhoto && ownerUid === currentUser.uid && photo && photo.sourceType!=='devotion') {
      await runTransaction(ref(getRealtimeDb(), `${getUserCrossPhotosPath(currentUser.uid)}/${photo.id}/commentCount`), (currentValue) =>
        Math.max(0, Number(currentValue ?? 0) - 1),
      )
    }
  }

  async function handlePhotoCaptionUpdate(photo: CrossPhoto) {
    if (!currentUser || photo.ownerUid !== currentUser.uid || !photo.id) {
      return
    }

    const caption = editingPhotoCaption.trim()
    let imageUrl = photo.imageUrl
    let storagePath = photo.storagePath
    const previousStoragePath = photo.storagePath

    try {
      if (editingPhotoFile && !canUploadFaithPhoto(currentUser)) throw new Error('사진 업로드는 AI 계정만 할 수 있습니다.')
      if (editingPhotoFile) {
        const extension = editingPhotoFile.type === 'image/webp' ? 'webp' : 'jpg'
        const path = `users/${currentUser.uid}/photos/cross-edit-${todayKey}-${createLocalId()}.${extension}`
        const uploadTask = uploadBytesResumable(storageRef(getFirebaseStorage(), path), editingPhotoFile, {
          cacheControl: 'public,max-age=31536000,immutable',
          contentType: editingPhotoFile.type,
        })
        editingPhotoUploadTaskRef.current = uploadTask
        setEditingPhotoUploadState((state) => ({ ...state, percent: 0, stage: 'uploading' }))
        const uploadMetrics = await runResumableUpload(uploadTask, (percent) => {
          setEditingPhotoUploadState((state) => ({ ...state, percent, stage: 'uploading' }))
        })
        setEditingPhotoUploadState((state) => ({ ...state, metrics: { ...state.metrics, ...uploadMetrics }, percent: 100, stage: 'saving' }))
        const urlStart = performance.now()
        imageUrl = await getDownloadURL(uploadTask.snapshot.ref)
        storagePath = path
        setEditingPhotoUploadState((state) => ({ ...state, metrics: { ...state.metrics, urlMs: performance.now() - urlStart } }))
      }

      const updatedAt = new Date().toISOString()
      const updates: Record<string, string | number> = {
        [`${getUserCrossPhotosPath(currentUser.uid)}/${photo.id}/groupName`]: normalizeFeedGroup(editingPhotoGroup),
        [`${getUserCrossPhotosPath(currentUser.uid)}/${photo.id}/caption`]: caption,
        [`${getUserCrossPhotosPath(currentUser.uid)}/${photo.id}/imageUrl`]: imageUrl,
        [`${getUserCrossPhotosPath(currentUser.uid)}/${photo.id}/storagePath`]: storagePath,
        [`${getUserCrossPhotosPath(currentUser.uid)}/${photo.id}/updatedAt`]: updatedAt,
        [`${getUserCrossPhotosPath(currentUser.uid)}/${photo.id}/updatedAtMs`]: Date.now(),
      }

      if (photo.publicId) {
        updates[`${getPublicCrossPhotosPath()}/${photo.publicId}/caption`] = caption
        updates[`${getPublicCrossPhotosPath()}/${photo.publicId}/imageUrl`] = imageUrl
        updates[`${getPublicCrossPhotosPath()}/${photo.publicId}/storagePath`] = storagePath
        updates[`${getPublicCrossPhotosPath()}/${photo.publicId}/updatedAt`] = updatedAt
        updates[`${getPublicCrossPhotosPath()}/${photo.publicId}/updatedAtMs`] = Date.now()
      }

      await update(ref(getRealtimeDb()), updates)
      setEditingPhotoUploadState((state) => ({ ...state, percent: 100, stage: 'success' }))
      setEditingPhotoFile(null)
      setEditingPhotoPreviewUrl('')
      setEditingFeedPhotoId('')
      setSelectedFeedPhotoId('')
      setSelectedProfilePhotoId('')

      if (editingPhotoFile && previousStoragePath && previousStoragePath !== storagePath && !isStoragePathShared(previousStoragePath, photo.id)) {
        await deleteObject(storageRef(getFirebaseStorage(), previousStoragePath)).catch(() => undefined)
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? `사진 수정에 실패했습니다: ${error.message}` : '사진 수정에 실패했습니다.')
      setEditingPhotoUploadState((state) => ({ ...state, error: error instanceof Error ? error.message : '사진 수정에 실패했습니다.', stage: 'error' }))
    } finally {
      editingPhotoUploadTaskRef.current = null
    }
  }

  async function handlePhotoDelete(photo: CrossPhoto) {
    if (photo.sourceType === 'devotion') {
      const entry = entries.find(item => item.id === photo.sourceEntryId)
      if (entry && photo.ownerUid === currentUser?.uid) await handleDeleteEntry(entry)
      else setErrorMessage('묵상 원본을 불러온 뒤 다시 시도해주세요.')
      return
    }
    if (!currentUser || photo.ownerUid !== currentUser.uid || !window.confirm('이 묵상 사진 기록을 삭제할까요?')) {
      return
    }

    const updates: Record<string, null> = {
      [`${getUserCrossPhotosPath(currentUser.uid)}/${photo.id}`]: null,
      [`${getUserCrossPhotoCommentsPath(currentUser.uid, photo.id)}`]: null,
      [`${getUserCrossPhotoReactionsPath(currentUser.uid, photo.id)}`]: null,
    }

    if (photo.publicId) {
      updates[`${getPublicCrossPhotosPath()}/${photo.publicId}`] = null
      updates[`${getPublicCrossPhotoCommentsPath(photo.publicId)}`] = null
      updates[`${getPublicCrossPhotoReactionsPath(photo.publicId)}`] = null
    }

    await update(ref(getRealtimeDb()), updates)

    if (photo.storagePath && !isStoragePathShared(photo.storagePath, photo.id)) {
      await deleteObject(storageRef(getFirebaseStorage(), photo.storagePath)).catch(() => undefined)
    }

    setSelectedProfilePhotoId('')
    setSelectedFeedPhotoId('')
  }

  async function handlePrayerSave() {
    if (!currentUser || (!prayerTitle.trim() && !prayerBody.trim())) {
      return
    }

    if (editingPrayerId) {
      await update(ref(getRealtimeDb(), `${getUserPrayerRequestsPath(currentUser.uid)}/${editingPrayerId}`), {
        body: prayerBody.trim(),
        title: prayerTitle.trim() || '기도제목',
        updatedAt: new Date().toISOString(),
        updatedAtMs: serverTimestamp(),
      })
      setEditingPrayerId('')
      setPrayerTitle('')
      setPrayerBody('')
      setPrayerView('detail')
      return
    }

    const prayerRef = push(ref(getRealtimeDb(), getUserPrayerRequestsPath(currentUser.uid)))
    await set(prayerRef, {
      authorAvatarUrl,
      authorName,
      activityId,
      authorUid: currentUser.uid,
      body: prayerBody.trim(),
      commentCount: 0,
      createdAt: new Date().toISOString(),
      createdAtMs: serverTimestamp(),
      isAnswered: false,
      prayerCount: 0,
      title: prayerTitle.trim() || '기도제목',
    })
    setPrayerTitle('')
    setPrayerBody('')
    setPrayerView('list')
  }

  function startPrayerEdit(request: PrayerRequest) {
    setLegacyPrayerOpen(true);setSelectedPrayerId(request.id);setActiveTab('prayer')
    if (request.authorUid !== currentUser?.uid) return
    setEditingPrayerId(request.id)
    setPrayerTitle(request.title)
    setPrayerBody(request.body)
    setPrayerView('write')
  }

  async function handlePrayerDelete(request: PrayerRequest) {
    if (!currentUser || request.authorUid !== currentUser.uid || !window.confirm('기도 제목을 삭제할까요?')) return
    await remove(ref(getRealtimeDb(), `${getUserPrayerRequestsPath(currentUser.uid)}/${request.id}`))
    await remove(ref(getRealtimeDb(), getUserPrayerCommentsPath(currentUser.uid, request.id)))
    await remove(ref(getRealtimeDb(), getUserPrayerReactionsPath(currentUser.uid, request.id)))
    setSelectedPrayerId('')
    setPrayerView('list')
  }

  async function handlePrayerToggle(request: PrayerRequest) {
    if (!currentUser) {
      return
    }

    const db = getRealtimeDb()
    const reactionRef = ref(db, `${getUserPrayerReactionsPath(currentUser.uid, request.id)}/${currentUser.uid}`)
    const previous = Boolean(prayerReactionMap[request.id])

    setPrayerRequests((currentRequests) =>
      currentRequests.map((item) =>
        item.id === request.id
          ? { ...item, prayerCount: Math.max(0, (item.prayerCount ?? 0) + (previous ? -1 : 1)) }
          : item,
      ),
    )

    try {
      const result = await runTransaction(reactionRef, (currentValue) => currentValue ? null : true)
      const didReact = Boolean(result.snapshot.val())
      const delta = didReact === previous ? 0 : didReact ? 1 : -1

      if (delta !== 0) {
        await runTransaction(ref(db, `${getUserPrayerRequestsPath(currentUser.uid)}/${request.id}/prayerCount`), (currentValue) =>
          Math.max(0, Number(currentValue ?? 0) + delta),
        )
      }
    } catch (error) {
      setPrayerRequests((currentRequests) => currentRequests.map((item) => item.id === request.id ? request : item))
      setErrorMessage(error instanceof Error ? error.message : '기도 반응을 저장하지 못했습니다.')
    }
  }

  async function handleCommentSave(prayerId: string) {
    if (!currentUser) {
      return
    }

    const body = (commentDrafts[prayerId] ?? '').trim()

    if (!body) {
      return
    }

    const commentRef = push(ref(getRealtimeDb(), getUserPrayerCommentsPath(currentUser.uid, prayerId)))
    await set(commentRef, {
      authorAvatarUrl,
      authorName,
      activityId,
      authorUid: currentUser.uid,
      body,
      createdAt: new Date().toISOString(),
      createdAtMs: serverTimestamp(),
    })
    await runTransaction(ref(getRealtimeDb(), `${getUserPrayerRequestsPath(currentUser.uid)}/${prayerId}/commentCount`), (currentValue) =>
      Number(currentValue ?? 0) + 1,
    )
    setCommentDrafts((currentDrafts) => ({ ...currentDrafts, [prayerId]: '' }))
  }

  async function handleDeleteComment(prayerId: string, comment: PrayerComment) {
    if (!currentUser || comment.authorUid !== currentUser.uid) {
      return
    }

    await remove(ref(getRealtimeDb(), `${getUserPrayerCommentsPath(currentUser.uid, prayerId)}/${comment.id}`))
    await runTransaction(ref(getRealtimeDb(), `${getUserPrayerRequestsPath(currentUser.uid)}/${prayerId}/commentCount`), (currentValue) =>
      Math.max(0, Number(currentValue ?? 0) - 1),
    )
  }

  async function handleUpdateComment(prayerId: string, comment: PrayerComment) {
    if (!currentUser || comment.authorUid !== currentUser.uid) {
      return
    }

    const body = window.prompt('댓글을 수정하세요.', comment.body)?.trim()
    if (!body || body === comment.body) {
      return
    }

    await update(ref(getRealtimeDb(), `${getUserPrayerCommentsPath(currentUser.uid, prayerId)}/${comment.id}`), {
      body,
      updatedAt: new Date().toISOString(),
      updatedAtMs: serverTimestamp(),
    })
  }

  async function runQuestionMutation(action: () => Promise<void>) {
    if (isQuestionMutating) return
    setIsQuestionMutating(true)
    setErrorMessage('')
    try { await action() }
    catch { setErrorMessage('질문·답변을 저장하지 못했습니다. 작성 권한과 연결 상태를 확인해 주세요.') }
    finally { setIsQuestionMutating(false) }
  }

  async function handleQuestionSave() {
    if (!currentUser || (!questionTitle.trim() && !questionBody.trim())) return
    await runQuestionMutation(async () => {
      const tags = normalizeFaithTags([...selectedQuestionTags, ...extractHashTags(questionTagInput)])
      if (editingQuestionId) {
        const question = faithQuestions.find(item => item.id === editingQuestionId)
        if (!question || question.authorUid !== currentUser.uid) throw new Error('Not the question author')
        await update(ref(getRealtimeDb(), getQuestionPath(question)), {
          body: questionBody.trim(), tags, title: questionTitle.trim() || '신앙 질문',
          updatedAt: new Date().toISOString(), updatedAtMs: serverTimestamp(),
        })
      } else {
        await set(push(ref(getRealtimeDb(), 'faithQuestions')), {
          authorAvatarUrl, authorName, authorUid: currentUser.uid,
          body: questionBody.trim(), createdAt: new Date().toISOString(), createdAtMs: serverTimestamp(),
          tags, title: questionTitle.trim() || '신앙 질문',
        })
      }
      setQnaView(editingQuestionId ? 'detail' : 'list')
      setEditingQuestionId('')
      setQuestionTitle(''); setQuestionBody(''); setQuestionTagInput(''); setSelectedQuestionTags([])
    })
  }

  function startQuestionEdit(question: FaithQuestion) {
    if (question.authorUid !== currentUser?.uid) return
    setEditingQuestionId(question.id)
    setQuestionTitle(question.title); setQuestionBody(question.body)
    setSelectedQuestionTags(question.tags); setQuestionTagInput(''); setQnaView('write')
  }

  async function handleQuestionDelete(question: FaithQuestion) {
    if (!currentUser || question.authorUid !== currentUser.uid || !window.confirm('질문과 답변을 모두 삭제할까요?')) return
    await runQuestionMutation(async () => {
      await update(ref(getRealtimeDb()), {
        [getQuestionPath(question)]: null, [getQuestionAnswersPath(question)]: null,
      })
      setSelectedQuestionId(''); setQnaView('list')
    })
  }

  async function handleAnswerSave(question: FaithQuestion) {
    if (!currentUser) return
    const body = (answerDrafts[question.id] ?? '').trim()
    if (!body) return
    await runQuestionMutation(async () => {
      const path = getQuestionAnswersPath(question)
      if (editingAnswer?.questionId === question.id) {
        const answer = questionAnswers[question.id]?.find(item => item.id === editingAnswer.answerId)
        if (!answer || answer.authorUid !== currentUser.uid) throw new Error('Not the answer author')
        await update(ref(getRealtimeDb(), `${path}/${answer.id}`), {
          body, updatedAt: new Date().toISOString(), updatedAtMs: serverTimestamp(),
        })
        setEditingAnswer(null)
      } else {
        await set(push(ref(getRealtimeDb(), path)), {
          authorAvatarUrl, authorName, authorUid: currentUser.uid, body,
          createdAt: new Date().toISOString(), createdAtMs: serverTimestamp(),
        })
      }
      setAnswerDrafts(drafts => ({ ...drafts, [question.id]: '' }))
    })
  }

  async function handleAnswerDelete(question: FaithQuestion, answer: QuestionAnswer) {
    if (!currentUser || answer.authorUid !== currentUser.uid || !window.confirm('답변을 삭제할까요?')) return
    await runQuestionMutation(async () => {
      await remove(ref(getRealtimeDb(), `${getQuestionAnswersPath(question)}/${answer.id}`))
    })
  }

  async function handlePhotoCommentUpdate(photoId: string, comment: CrossPhotoComment) {
    if (!currentUser || comment.authorUid !== currentUser.uid) {
      return
    }

    const photo = crossPhotos.find((item) => item.id === photoId)
      ?? publicFeedPhotos.find((item) => (item.publicId ?? item.id) === photoId)
    const usesPublicPhoto = Boolean(photo?.ownerUid || photo?.publicId)
    const publicId = photo?.publicId ?? photoId
    const body = window.prompt('댓글을 수정하세요.', comment.body)?.trim()

    if (!body || body === comment.body) {
      return
    }

    await update(ref(getRealtimeDb(), `${usesPublicPhoto ? getPublicCrossPhotoCommentsPath(publicId) : getUserCrossPhotoCommentsPath(currentUser.uid, photoId)}/${comment.id}`), {
      body,
      updatedAt: new Date().toISOString(),
      updatedAtMs: serverTimestamp(),
    })
  }

  function addQuestionTag(tag: string, options?: { keepFocus?: boolean }) {
    const normalizedTag = normalizeFaithTags([tag])[0]

    if (!normalizedTag) {
      setQuestionTagInput('')
      return
    }

    setSelectedQuestionTags((currentTags) => normalizeFaithTags([...currentTags, normalizedTag]))
    setQuestionTagInput('')
    if (options?.keepFocus) {
      window.requestAnimationFrame(() => questionTagInputRef.current?.focus())
    }
  }

  function handleTagKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (isComposingTag || event.nativeEvent.isComposing) {
      return
    }

    if (event.key === 'Enter') {
      event.preventDefault()
      addQuestionTag(questionTagInput, { keepFocus: true })
    } else if (event.key === 'Escape') {
      setQuestionTagInput('')
    }
  }

  function renderHeaderTitle() {
    if (activeTab === 'church') return '예배당'
    if (activeTab === 'devotion') return '묵상'
    if (activeTab === 'prayer') return '적용일기'
    if (activeTab === 'qna') return '질문'
    return '내 기록'
  }

  return (
    <section className="sub-app faith-screen faith-social" data-church-active={activeTab === 'church'}>
      <header className="faith-header">
        {activeTab === 'feed' || (activeTab === 'qna' && qnaView === 'list') ? (
          <div className="faith-title faith-title-brand">
            <FaithBrandMark />
            <h2>MOA</h2>
          </div>
        ) : activeTab === 'qna' && qnaView === 'write' ? (
          <div className="faith-title">
            <button aria-label="질문 목록으로" className="faith-icon-button" type="button" onClick={() => setQnaView(editingQuestionId ? 'detail' : 'list')}>
              <Icon name="back" />
            </button>
            <h2>{editingQuestionId ? '질문 수정' : '질문 작성'}</h2>
          </div>
        ) : activeTab === 'prayer' && prayerView === 'detail' ? (
          <div className="faith-title">
            <button aria-label="기도 목록으로" className="faith-icon-button" type="button" onClick={() => setPrayerView('list')}>
              <Icon name="back" />
            </button>
            <h2>기도</h2>
          </div>
        ) : activeTab === 'qna' && qnaView === 'detail' ? (
          <div className="faith-title">
            <button aria-label="질문 목록으로" className="faith-icon-button" type="button" onClick={() => setQnaView('list')}>
              <Icon name="back" />
            </button>
            <h2>질문</h2>
          </div>
        ) : (
          <div className="faith-title">
            <h2>{renderHeaderTitle()}</h2>
          </div>
        )}

        {entryActions}
        {activeTab==='profile'&&profileActions}
        {activeTab === 'qna' && qnaView === 'write' ? (
          <button className="faith-text-button" type="button" onClick={() => setQnaView(editingQuestionId ? 'detail' : 'list')}>취소</button>
        ) : entryActions ? (
          activeTab === 'profile' ? <button aria-label="설정" className="faith-icon-button" type="button" onClick={() => setIsSettingsSheetOpen(true)}><Icon name="settings"/></button> : null
        ) : (
          <div className="faith-header-actions">
            <button
              aria-label={isAiMode ? 'AI 모드 끄기' : 'AI 모드 켜기'}
              aria-pressed={isAiMode}
              className="faith-ai-toggle"
              title={isAiMode ? 'AI 모드 끄기' : 'AI 모드 켜기'}
              type="button"
              onClick={() => setIsAiMode((enabled) => !enabled)}
            >
              <span>AI</span>
            </button>
            {activeTab === 'profile' ? (
              <button aria-label="설정" className="faith-icon-button" type="button" onClick={() => setIsSettingsSheetOpen(true)}>
                <Icon name="settings" />
              </button>
            ) : (
              <button aria-label="내 기록 보기" className="faith-avatar-button" type="button" onClick={() => {
                setActiveTab('profile')
              }}>
                <Avatar uid={churchMember?.uid||currentUser?.uid} name={authorName} size="header" src={authorAvatarUrl} />
              </button>
            )}
          </div>
        )}
        {activeTab==='feed'&&<FaithNotificationCenter social={social} preferences={notificationPreferences.values} onFriends={()=>{if(!requestDraftNavigation())return;handleTabChange('profile');setProfileRecordTab('friends')}} onOpen={notice=>{if(!requestDraftNavigation())return;if(notice.kind==='image'&&notice.entryId){handleTabChange('devotion');setSelectedEntryId(notice.entryId);setDevotionView('detail')}else if(notice.kind==='intercession')handleTabChange('church');else if(notice.kind==='reminder')handleTabChange('devotion');else{handleTabChange('feed');setSelectedFeedPhotoId(notice.targetId);if(notice.kind==='comment'||notice.kind==='reply'){setExpandedPhotoId(notice.targetId);setPhotoCommentFocus(n=>n+1)}}}}/>}
      </header>

      <main className="faith-content" inert={activityBusy}>
        <StatusLine error={errorMessage} status={statusMessage} />
        {draftActive && (draftStore.savedAt || draftStore.error) && <div className="faith-draft-status" data-error={Boolean(draftStore.error)} role={draftStore.error ? 'alert' : 'status'}>{draftStore.error || '자동 임시저장됨 · ' + new Date(draftStore.savedAt!).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</div>}
        {!draftActive && !activityBusy && draftStore.drafts.length > 0 && <aside className="faith-draft-recovery" aria-label="묵상 임시저장">
          <strong>임시저장한 묵상 {draftStore.drafts.length}개</strong><p>이 기기에 보관한 작성 내용을 이어서 쓸 수 있어요.</p>
          <button className="faith-outline-button" type="button" onClick={() => restoreDraft(draftStore.drafts[0])}>최근 묵상 이어쓰기</button>
          <details><summary>보관된 임시저장 보기</summary><ul>{draftStore.drafts.map(record => <li key={record.id}><span>{record.values.mind.slice(0, 45) || '작성 중인 묵상'} · {new Date(record.updatedAt).toLocaleString('ko-KR')}</span><br />
            <button type="button" onClick={() => restoreDraft(record)}>복원</button><button type="button" onClick={() => { if (window.confirm('이 임시저장을 삭제할까요?')) draftStore.discard(record.id) }}>임시저장 삭제</button></li>)}</ul></details>
        </aside>}

        {activeTab === 'feed' ? (
          <section className="faith-stack">
            {feedView === 'write' ? (
              <section className="faith-compose-screen" aria-labelledby="photo-write-title">
                <div className="faith-section-head">
                  <h3 id="photo-write-title">사진 올리기</h3>
                  <button className="faith-text-button" type="button" onClick={() => setFeedView('list')}>취소</button>
                </div>
                <p className="faith-muted">묵상하며 들었던 마음을 사진으로 남겨보세요.</p>
                <label className="faith-file-field">
                  {photoPreviewUrl ? (
                    <img alt="" src={photoPreviewUrl} data-fit={photoFitMode} style={{ objectPosition: `${photoPositionX}% ${photoPositionY}%` }} />
                  ) : (
                    <Icon name="photo" />
                  )}
                  <span>{crossFile ? '사진 변경' : '사진 선택'}</span>
                  <input accept="image/jpeg,image/png,image/webp" type="file" onChange={(event) => void handleCrossFileSelected(event.target.files?.[0] ?? null)} />
                </label>
                {photoPreviewUrl ? (
                  <>
                    <div className="faith-segment" aria-label="사진 미리보기 방식">
                      <button aria-pressed={photoFitMode === 'cover'} type="button" onClick={() => setPhotoFitMode('cover')}>채워 보기</button>
                      <button aria-pressed={photoFitMode === 'contain'} type="button" onClick={() => setPhotoFitMode('contain')}>전체 보기</button>
                    </div>
                    <div className="faith-position-controls">
                      <label><span>좌우 위치</span><input max={100} min={0} type="range" value={photoPositionX} onChange={(event) => setPhotoPositionX(Number(event.target.value))} /></label>
                      <label><span>상하 위치</span><input max={100} min={0} type="range" value={photoPositionY} onChange={(event) => setPhotoPositionY(Number(event.target.value))} /></label>
                    </div>
                  </>
                ) : null}
                <label className="faith-field">
                  <span>짧은 문장</span>
                  <textarea maxLength={80} rows={4} value={crossCaption} onChange={(event) => setCrossCaption(event.target.value)} />
                </label>

                <button className="faith-primary" disabled={!canUploadPhoto || !crossFile || isPhotoUploading} type="button" onClick={() => void handlePhotoUpload()}>
                  {isPhotoUploading ? '업로드 중' : '피드에 올리기'}
                </button>
                <UploadProgress
                  disabled={!crossFile || isPhotoUploading}
                  onCancel={cancelPhotoUpload}
                  onRetry={() => void handlePhotoUpload()}
                  state={crossUploadState}
                />
              </section>
            ) : (
              <>
                <FaithGallery allLabel={isAdminReader?'전체 글':'전체 공개'} pins={feedPins.pins} loading={isAdminReader&&adminFeed.loading||(feedScope==='public'?publicFeedState==='loading':!startupData.entries)} error={isAdminReader&&adminFeed.error?adminFeed.error:selectedPrivateGroup?groupFeed.error:feedScope==='public'&&publicFeedState==='error'?'피드에 연결하지 못했어요.':undefined} onRetry={()=>{setFeedAttempt(value=>value+1);adminFeed.retry()}} renderAuthor={photo=>authorUid(photo)?<button type="button" className="faith-gallery-author" aria-label={(photo.authorName||'이웃')+' 작성자 보기'} onClick={()=>setOpenedAuthor(photo)}><FeedAuthorAvatar photo={photo} profile={feedAuthorAvatars[authorUid(photo)]}/></button>:null} photos={galleryPhotos} groups={publicGroupNames} groupLabels={Object.fromEntries(readableGroups.map(g=>[g.key,g.label]))} managedGroups selectedGroup={feedScope === 'mine' ? '' : selectedFeedGroup}
                  view={feedScope} onViewChange={scope => { setFeedScope(scope); setVisibleFeedCount(8) }}
                  onSelectGroup={group => { setSelectedFeedGroup(group); setVisibleFeedCount(8) }} onAddGroup={name=>{void social.createGroup(name).catch(()=>setErrorMessage('그룹을 만들지 못했습니다. 친구 탭에서 다시 시도해주세요.'))}}
                  limit={visibleFeedCount} sentinelRef={feedLoadMoreRef} header={<>                <CollapsiblePraise>
                  <div className="faith-praise-tools">
                    {canEditPraise && (
                      <button className="faith-icon-button" type="button" aria-label="찬송 URL 등록"
                        title="찬송 URL 등록" aria-expanded={isPraiseFormOpen}
                        onClick={() => setIsPraiseFormOpen(open => !open)}>
                        <Link2 size={18} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {canEditPraise && isPraiseFormOpen && (
                    <form onSubmit={event => { event.preventDefault(); void savePraiseToLibrary() }}>
                      <label className="faith-field">
                        <span>YouTube 영상 URL</span>
                        <input type="url" required value={praiseUrl} onChange={event => setPraiseUrl(event.currentTarget.value)}
                          placeholder="https://www.youtube.com/watch?v=…" disabled={praiseSaving} />
                      </label>
                      <button className="faith-icon-attach" type="submit" aria-label="찬송 URL 저장" title="찬송 URL 저장" disabled={praiseSaving || !praiseUrl.trim()}><Save aria-hidden="true" /></button>
                    </form>
                  )}
                  {praiseFeedback && <p role="status">{praiseFeedback}</p>}
                  {isTrackLoading ? (
                    <EmptyState>영상을 불러오고 있습니다.</EmptyState>
                  ) : lunchPraiseEmbedUrl ? (
                    <>
                      <iframe key={`${todayKey}:${lunchPraiseEmbedUrl}`}
                        allow="autoplay; accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="faith-youtube"
                        referrerPolicy="strict-origin-when-cross-origin"
                        src={`${lunchPraiseEmbedUrl}?autoplay=1&mute=0&playsinline=1`}
                        title="오늘의 찬송 추천 YouTube 영상"
                      />
                    </>
                  ) : (
                    <p className="faith-muted">재생할 수 있는 찬송이 아직 없습니다. 찬송 URL을 등록해 주세요.</p>
                  )}
                </CollapsiblePraise>

</>}
                  renderDetail={(photo, close) => {
                        const photoKey = photo.publicId ?? photo.id
                        const comments = publicPhotoComments[photoKey] ?? photoComments[photoKey] ?? []
                        const reacted = Boolean(publicPhotoReactionMap[photoKey] ?? photoReactionMap[photoKey])

                        return (
                          <article className="faith-photo-slide" key={photoKey}>
                            <AuthorRow
                              uid={photo.ownerUid||photo.authorUid} avatarUrl={photo.authorAvatarUrl}
                              name={photo.authorName || authorName}
                              time={formatRelativeTime(photo.createdAt)}
                              canManage={!!currentUser&&photo.ownerUid === currentUser.uid}
                              onPin={canUploadPhoto&&!!(photo.ownerUid||photo.authorUid)&&(!photo.audience||photo.audience==='public')?()=>void feedPins.toggle(photoKey,photo.ownerUid||photo.authorUid||''):undefined}
                              pinned={!!galleryPinTime(photo,feedPins.pins)} pinBusy={!feedPins.loaded||feedPins.busy===photoKey}
                              onDelete={() => void handlePhotoDelete(photo)}
                              onEdit={() => {
                                if (photo.sourceType === 'devotion') {
                                  close(); void openSharedDevotionEditor(photo)
                                  return
                                }
                                close(); setEditingFeedPhotoId(photoKey)
                                setEditingPhotoCaption(photo.caption)
                                setEditingPhotoFile(null)
                                setEditingPhotoPreviewUrl('')
                                setEditingPhotoUploadState(idleUploadState)
                              }}
                            />
                            {canUploadPhoto&&feedPins.error&&(!feedPins.errorId||feedPins.errorId===photoKey)?<p className="faith-pin-error" role="alert">{feedPins.error}</p>:null}
                            {photo.sourceType === 'devotion' ? <p className="faith-muted">{photo.audience==='group'?'친구 그룹 묵상':photo.audience && photo.audience !== 'public' ? '나만 보기 묵상' : '공유 묵상'} · {formatDateLabel(photo.selectedDate)}</p> : null}
                            {photo.sourceType === 'devotion' && currentUser && photo.ownerUid === currentUser.uid ? (
                              <button className="faith-outline-button" type="button" onClick={() => { close(); void openSharedDevotionEditor(photo) }}>
                                <Icon name="edit" />{photo.imageUrl ? '묵상 사진 변경 · 묵상 수정' : '묵상 사진 추가 · 묵상 수정'}
                              </button>
                            ) : null}
                            {canUploadPhoto && photo.sourceType === 'devotion' && currentUser && photo.ownerUid && photo.sourceEntryId && (!photo.audience || photo.audience === 'public') ? (
                              <SharedDevotionImageEditor key={currentUser.uid + ':' + photoKey} actorUid={currentUser.uid}
                                target={{ ownerUid: photo.ownerUid, sourceEntryId: photo.sourceEntryId, publicId: photoKey }} image={photo.imageUrl} disabled={activityBusy}
                                onSaved={image => {
                                  setPublicFeedPhotos(photos => photos.map(item => (item.publicId ?? item.id) === photoKey ? { ...item, imageUrl: image } : item))
                                  if (photo.ownerUid === currentUser.uid) setEntries(items => items.map(item => item.id === photo.sourceEntryId ? { ...item, crossImage: image } : item))
                                  setStatusMessage('공개 묵상의 사진을 수정했습니다.')
                                }} />
                            ) : null}
                            {photo.imageUrl ? <div className="faith-photo-frame">

                                <img alt={photo.sourceType === 'devotion' ? '묵상에 첨부한 사진' : photo.caption || '오늘의 묵상 사진'} src={photo.imageUrl} style={{ objectPosition: photo.objectPosition ?? '50% 50%' }} />
                            </div> : null}
                            {photo.caption ? photo.sourceType==='devotion'?<SharedDevotionCaption key={photoKey} text={photo.caption} onRead={sharedReadingDate(photo.selectedDate)?()=>{
                              if(!requestDraftNavigation())return
                              close();setCustomPassage(null);setSelectedDate(photo.selectedDate);setSelectedVerseNumbers([]);setSavedVerseQuote(null)
                              setActiveTab('devotion');setDevotionView('read');setErrorMessage('');setStatusMessage('')
                              window.scrollTo({top:0,behavior:'instant'})
                            }:undefined}/>:<FeedCaption text={photo.caption}/> : null}
                            {photo.audience && photo.audience !== 'public' ? null : <ReactionRow
                              commentCount={comments.length || photo.commentCount || 0}
                              commentsExpanded={expandedPhotoId===photoKey} commentsId={'faith-photo-comments-'+photoKey}
                              onComment={() => {setPhotoReplyTargets(targets=>({...targets,[photoKey]:null}));setExpandedPhotoId(photoKey);setPhotoCommentFocus(value=>value+1)}}
                              onPrayer={() => void handlePhotoPrayerToggle(photo)}
                              prayerCount={photo.prayerCount ?? 0}
                              pressed={reacted}
                            />}
                            {(!photo.audience || photo.audience === 'public') && expandedPhotoId === photoKey ? renderPhotoComments(photo,close) : null}
                          </article>
                        )
}}
                />
                {canUploadPhoto&&<button aria-label="묵상 사진 올리기" className="faith-photo-fab" type="button" onClick={() => { setGroupName(DEFAULT_FEED_GROUP);setGroupId(selectedPrivateGroup?.owner===currentUser?.uid?selectedPrivateGroup?.id||'':''); setFeedView('write') }}>
                  <Icon name="photo" />
                </button>}
              </>
            )}
          </section>
        ) : null}

        {activeTab === 'church' ? <Suspense fallback={<p role="status" className="faith-helper">예배당을 준비하고 있어요.</p>}><SanctuaryTab chapelNotifications={notificationPreferences.loaded&&notificationPreferences.values.chapel} member={churchMember} authBusy={churchAuthBusy} onSignIn={onChurchSignIn}
          scripture={{reference:plan.reference,text:plan.verses[0]?.text || ''}}
          onRead={() => handleTabChange('devotion')} /></Suspense> : null}
        {(activeTab === 'devotion' || activeTab === 'prayer') ? <nav className="faith-spiritual-switch" aria-label="묵상과 적용일기">
          <button type="button" aria-pressed={activeTab === 'devotion'} onClick={() => handleTabChange('devotion')}><Icon name="scripture"/>묵상</button>
          <button type="button" aria-pressed={activeTab === 'prayer'} onClick={() => handleTabChange('prayer')}><Icon name="edit"/>적용일기</button>
        </nav> : null}

        {activeTab === 'devotion' ? (
          <section className="faith-stack">
            {passagePickerOpen&&<Suspense fallback={<p role="status">본문 선택을 준비하고 있어요.</p>}><PassagePicker initial={customPassage} onClose={()=>setPassagePickerOpen(false)} onChoose={value=>{setCustomPassage(value);setSelectedVerseNumbers([]);setSavedVerseQuote(null);setDevotionView('read');setPassagePickerOpen(false)}}/></Suspense>}
            <div className="faith-devotion-top">
              <div className="faith-date-line">
                <Icon name="calendar" />
                <button aria-label={`날짜 선택, 현재 ${selectedDateLabel}`} type="button" onClick={() => setIsDateSheetOpen(true)}>
                  <span>{selectedDateLabel}</span>
                  <Icon name="chevron-right" />
                </button>
                {selectedDate !== todayKey ? <button className="faith-text-button" type="button" onClick={() => setSelectedDate(todayKey)}>오늘</button> : null}
              </div>
              <div className="faith-underline-tabs" role="tablist" aria-label="묵상 보기">
                <button aria-selected={devotionView !== 'records'} role="tab" type="button" onClick={() => setDevotionView('read')}>말씀</button>
                <button aria-selected={devotionView === 'records'} role="tab" type="button" onClick={() => setDevotionView('records')}>내 묵상</button>
              </div>
            </div>

            {devotionView === 'read' ? (
              <section className="faith-reading" data-has-selection={selectedVerseNumbers.length>0} aria-labelledby="scripture-title">
                <div className="faith-scripture-head">
                  <div>
                    <div className="faith-passage-heading"><h3 id="scripture-title">{plan.reference}</h3><button className="faith-passage-change" type="button" aria-haspopup="dialog" onClick={()=>setPassagePickerOpen(true)}>본문 변경<Icon name="chevron-right"/></button></div>
                    <div className="faith-passage-meta">{customPassage?<button className="faith-passage-return" type="button" onClick={()=>{setCustomPassage(null);setSelectedDate(todayKey);setSelectedVerseNumbers([]);setSavedVerseQuote(null)}}>오늘 본문으로</button>:<p>{plan.title}</p>}</div>
                  </div>
                  <div className="faith-reading-tools">
                    <button aria-label="글자 크기" className="faith-tool-button" type="button" onClick={() => setFontScale((value) => value >= 1.15 ? 0.95 : Math.min(1.15, value + 0.05))}>
                      <Icon name="font-size" />
                    </button>
                    <div className="faith-language-menu">
                      <button aria-label="말씀 언어 선택" aria-expanded={isLanguageMenuOpen} type="button" onClick={() => setIsLanguageMenuOpen((open) => !open)}>
                        {readingLanguages.map(l=>({ko:'한글',en:'영어',ja:'일본어'}[l])).join(' + ')} ▾
                      </button>
                      {isLanguageMenuOpen ? (
                        <div role="menu">
                          {scriptureLanguageOptions.map((option) => (
                            <button aria-checked={readingLanguages.includes(option.id)} disabled={readingLanguages.length===1&&readingLanguages.includes(option.id)} key={option.id} role="menuitemcheckbox" title={option.translation} type="button" onClick={()=>toggleReadingLanguage(option.id)}><span aria-hidden="true">{readingLanguages.includes(option.id)?'✓':'＋'}</span> {option.label}</button>
                          ))}
                          <button type="button" role="menuitem" onClick={()=>setIsLanguageMenuOpen(false)}>선택 완료</button>
                        </div>
                      ) : null}
                    </div>
                    <button className="faith-text-button" type="button" disabled={readingBusy} onClick={startWriting}>
                      묵상 쓰기
                    </button>
                  </div>
                </div>
                {!isFallbackPlan&&comparisonGroups.filter(g=>g.result.isLoading||!isPlanLoading&&!g.aligned).map(group=><div key={group.language}>
                 {group.result.isLoading&&<p className="faith-helper" role="status">{scriptureLanguageOptions.find(o=>o.id===group.language)?.label} 본문을 불러오고 있습니다.</p>}
                 {!isPlanLoading&&!group.result.isLoading&&!group.aligned&&<div className="faith-parallel-notice" role="status">{scriptureLanguageOptions.find(o=>o.id===group.language)?.label}의 같은 날짜·범위 본문을 불러오지 못했습니다. <button type="button" className="faith-text-button" onClick={group.result.retry}>{scriptureLanguageOptions.find(o=>o.id===group.language)?.label} 본문 다시 불러오기</button></div>}
                </div>)}
                {isFallbackPlan ? (
                  <div className="faith-alert faith-alert-error" role="status">
                    <strong>{customPassage?'본문을 불러오지 못했어요':'예시 대체 본문'}</strong>
                    {!customPassage&&<p>{selectedDate} · {scriptureLanguageOptions.find(option => option.id === scriptureLanguage)?.label} 말씀을 확인하지 못해 한국어 예시 본문을 표시합니다.</p>}
                    <p>{planError}</p>
                    <button className="faith-text-button" type="button" disabled={isPlanLoading} onClick={() => { setSelectedVerseNumbers([]); retryPlan() }}>{customPassage?'본문 다시 불러오기':'선택한 날짜 말씀 다시 불러오기'}</button>
                  </div>
                ) : null}
                <div className="faith-verse-list" style={{ fontSize: `${17 * fontScale}px` }}>
                  {isPlanLoading ? (
                    <EmptyState>말씀을 불러오고 있습니다.</EmptyState>
                  ) : (
                    plan.verses.map((verse) => (
                      <button
                        aria-pressed={selectedVerseNumbers.includes(verse.number)}
                        className={selectedVerseNumbers.includes(verse.number) ? 'is-selected' : undefined}
                        key={verse.number}
                        type="button"
                        onClick={() => toggleVerse(verse.number)}
                      >
                        <sup>{getVerseDisplayNumber(verse)}</sup>
                        <span className="faith-verse-pair"><span lang={isFallbackPlan?'ko':scriptureLanguage}>{verse.text}</span>{comparisonGroups.filter(g=>g.aligned).map(group=><span key={group.language} className="faith-verse-translation" lang={group.language}>{group.verses.get(parallelVerseKey(verse,parallelMultipleChapters))||'이 절의 본문이 없습니다.'}</span>)}</span>
                      </button>
                    ))
                  )}
                </div>
                <p className="faith-question-line">{plan.question}</p>
                <div ref={readingFinishRef} className="faith-reading-finish"><span>{selectedVerseNumbers.length?`${selectedVerseNumbers.length}개 구절을 담았어요`:'읽은 말씀을 마음에 담아보세요'}</span><button className="faith-primary" type="button" disabled={readingBusy} onClick={startWriting}>묵상하기<Icon name="edit"/></button></div>
                {selectedVerseNumbers.length>0&&<button className="faith-selection-next" data-hidden={readingFinishVisible} aria-hidden={readingFinishVisible} tabIndex={readingFinishVisible?-1:0} aria-label="선택한 말씀으로 묵상하기" title="선택한 말씀으로 묵상하기" type="button" disabled={readingBusy||readingFinishVisible} onClick={startWriting}><Icon name="edit"/><span>{selectedVerseNumbers.length}</span></button>}
              </section>
            ) : null}

            {devotionView === 'write' || devotionView === 'edit' ? (
              <section className="faith-panel" aria-labelledby="write-title">
                <div className="faith-section-head">
                  <div>
                    <h3 id="write-title" tabIndex={-1} style={{ scrollMarginTop: 100 }}>{devotionView === 'edit' ? '묵상 수정' : '묵상 작성'}</h3>
                    <p>{devotionView==='edit'?editingEntry?.reference||plan.reference:composerReference||plan.reference} · {getAudienceLabel(audience)}</p>
                  </div>
                  <button className="faith-text-button" type="button" onClick={() => setDevotionView(devotionView === 'edit' ? 'detail' : 'read')}>취소</button>
                </div>
                <section className={selectedVerseText || (devotionView === 'edit' && selectedEntry?.verseText) ? 'faith-focus' : 'faith-verse-empty'}>
                  {selectedVerseText || (devotionView === 'edit' && selectedEntry?.verseText) ? (
                    <>
                      <div className="faith-section-head">
                        <span>마음에 남은 말씀</span>
                        <button className="faith-text-button" type="button" onClick={() => setIsVerseSheetOpen(true)}>다시 선택</button>
                      </div>
                      <div className="faith-selected-verses"><p className="faith-selected-quote">{cleanScriptureQuote(selectedVerseText||selectedEntry?.verseText||'')}</p></div>
                    </>
                  ) : (
                    <>
                      <Icon name="scripture" />
                      <strong>마음에 남은 말씀을 골라보세요</strong>
                      <p>선택한 구절만 여기에 담겨요</p>
                      <button className="faith-primary" type="button" onClick={() => setIsVerseSheetOpen(true)}>말씀 선택</button>
                    </>
                  )}
                </section>
                <label className="faith-field">
                  <span>묵상 메모</span>
                  <div className="faith-textarea-wrap">
                    <textarea rows={6} value={mind} onChange={(event) => { draftStore.flush({ mind: event.target.value }); setMind(event.target.value) }} />
                    <em aria-live="polite">{mindCharacterCount.toLocaleString('ko-KR')}자</em>
                  </div>
                </label>
                {canUploadPhoto?<DevotionImagePicker value={devotionImage} onChange={setDevotionImage} onBusyChange={setIsDevotionImagePreparing} disabled={isSaving}/>:<DevotionImage value={devotionImage}/>}
                <label className="faith-field"><span>공개 범위</span><select aria-label="묵상 공개 범위" value={audience==='group'?'group:'+groupId:audience} onChange={event=>{const value=event.target.value;if(value.startsWith('group:')){setAudience('group');setGroupId(value.slice(6))}else{setAudience(value as Audience);setGroupId('')}}}>
                  <option value="private">나만 보기</option><option value="public">전체 공개</option>{social.groups.map(group=><option key={group.id} value={'group:'+group.id}>{group.name}</option>)}
                </select></label><p className="faith-helper">{audience==='group'?'선택한 그룹의 친구와 관리자만 볼 수 있습니다.':audience==='public'?'전체 공개 피드에 게시됩니다.':'다른 일반 사용자에게는 숨겨지며, 관리자도 열람할 수 있습니다.'}</p>
                <button className="faith-primary" disabled={!canSave || isSaving || isDevotionImagePreparing || activityBusy} type="button" onClick={() => void (devotionView === 'edit' ? handleUpdateEntry() : handleSaveEntry())}>
                  {isSaving ? '저장 중' : audience === 'public' ? '저장하고 피드에 공유' : '저장'}
                </button>
              </section>
            ) : null}

            {devotionView === 'records' ? (
              <section className="faith-panel" aria-labelledby="records-title">
                <div className="faith-section-head">
                  <h3 id="records-title">날짜별 묵상</h3>
                </div>
                <div className="faith-search-row">
                  <label>
                    <Icon name="search" />
                    <input placeholder="묵상 내용이나 성경 구절 검색" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
                  </label>
                </div>
                <div className="faith-record-list" ref={recordListRef}>
                  {filteredEntries.length ? filteredEntries.map((entry) => (
                    <article className="faith-record-row" key={entry.id}>
                      <button type="button" onClick={() => {
                        setSelectedEntryId(entry.id)
                        setDevotionView('detail')
                      }}>
                        <time>{formatDateLabel(entry.selectedDate)}</time>
                        <strong>{getEntryTitle(entry)}</strong>
                        <span>{entry.reference}{entry.authorName ? ` · ${entry.authorName}` : ''}</span>
                      </button>
                      {entry.apply && (!entry.authorUid || entry.authorUid === currentUser?.uid) ? (
                        <button
                          aria-pressed={Boolean(entry.applyDone)}
                          className="faith-apply-check"
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            void handleApplyDone(entry, !entry.applyDone)
                          }}
                        >
                          <span><Icon name="check" /></span>
                          <em>{entry.applyDone ? '실천 완료' : '실천 전'}</em>
                        </button>
                      ) : null}
                    </article>
                  )) : <EmptyState>{visibleEntries.length ? '검색 조건에 맞는 묵상이 없습니다.' : '저장된 묵상이 없습니다.'}</EmptyState>}
                </div>
              </section>
            ) : null}

            {devotionView === 'detail' && selectedEntry ? (
              <article className="faith-detail">
                <div className="faith-section-head">
                  <button className="faith-text-button" type="button" onClick={() => setDevotionView('records')}>목록</button>
                  {(!selectedEntry.authorUid || selectedEntry.authorUid === currentUser?.uid) ? (
                    <div className="faith-icon-group">
                      <button aria-label="묵상 수정" className="faith-outline-button" type="button" onClick={() => startEdit(selectedEntry)}><Icon name="edit" />수정</button>
                      <button aria-label="묵상 삭제" className="faith-icon-button" type="button" onClick={() => void handleDeleteEntry(selectedEntry)}><Icon name="close" /></button>
                    </div>
                  ) : <span />}
                </div>
                <time>{formatDateLabel(selectedEntry.selectedDate)}</time>
                <h3>{getEntryTitle(selectedEntry)}</h3>
                <p className="faith-muted">{selectedEntry.reference} · {selectedEntry.authorName ?? authorName} · {getAudienceLabel(selectedEntry.audience)}</p>
                <blockquote className="faith-selected-quote">{cleanScriptureQuote(selectedEntry.verseText)}</blockquote>
                {!isDevotionImage(selectedEntry.crossImage)&&selectedEntry.photoUrl&&<figure className="faith-devotion-image"><img src={selectedEntry.photoUrl} alt="묵상에 올린 사진"/></figure>}
                <DevotionImage value={selectedEntry.crossImage}/>
                {(!selectedEntry.authorUid || selectedEntry.authorUid === currentUser?.uid) ? <button className="faith-outline-button" type="button" onClick={() => { startEdit(selectedEntry); setAudience('public') }}>피드에 올리기</button> : null}
                {selectedEntry.apply ? <section><h4>오늘의 적용</h4><p>{selectedEntry.apply}</p></section> : null}
                {selectedEntry.prayer ? <section><h4>나의 기도</h4><p>{selectedEntry.prayer}</p></section> : null}
                {selectedEntry.mind ? <section><h4>묵상 메모</h4><p>{selectedEntry.mind}</p></section> : null}
              </article>
            ) : null}
          </section>
        ) : null}

        {activeTab==='prayer'&&!legacyPrayerOpen?<ApplicationDiary key={currentUser?.uid||'guest'} uid={currentUser?.uid||''} today={todayKey}/>:null}
        {activeTab === 'prayer' && legacyPrayerOpen ? (
          <section className="faith-stack">
            {prayerView === 'detail' && selectedPrayer ? (
              <article className="faith-detail">
                <div className="faith-section-head">
                  <span />
                  {selectedPrayer.authorUid === currentUser?.uid ? (
                    <div className="faith-icon-group">
                      <button aria-label="기도 수정" className="faith-icon-button" type="button" onClick={() => startPrayerEdit(selectedPrayer)}><Icon name="edit" /></button>
                      <button aria-label="기도 삭제" className="faith-icon-button" type="button" onClick={() => void handlePrayerDelete(selectedPrayer)}><Icon name="close" /></button>
                    </div>
                  ) : null}
                </div>
                <AuthorRow uid={selectedPrayer.authorUid} avatarUrl={selectedPrayer.authorAvatarUrl} name={selectedPrayer.authorName || authorName} time={formatRelativeTime(selectedPrayer.createdAt)} />
                <h3>{selectedPrayer.title}</h3>
                {selectedPrayer.body ? <p>{selectedPrayer.body}</p> : null}
                <ReactionRow
                  commentCount={prayerComments[selectedPrayer.id]?.length ?? selectedPrayer.commentCount ?? 0}
                  onComment={() => undefined}
                  onPrayer={() => void handlePrayerToggle(selectedPrayer)}
                  prayerCount={selectedPrayer.prayerCount ?? 0}
                  pressed={Boolean(prayerReactionMap[selectedPrayer.id])}
                />
                <PrayerComments
                  comments={prayerComments[selectedPrayer.id] ?? []}
                  currentUserId={currentUser?.uid}
                  draft={commentDrafts[selectedPrayer.id] ?? ''}
                  onDelete={(comment) => void handleDeleteComment(selectedPrayer.id, comment)}
                  onDraftChange={(value) => setCommentDrafts((drafts) => ({ ...drafts, [selectedPrayer.id]: value }))}
                  onSave={() => void handleCommentSave(selectedPrayer.id)}
                  onUpdate={(comment) => void handleUpdateComment(selectedPrayer.id, comment)}
                />
              </article>
            ) : prayerView === 'write' ? (
              <section className="faith-panel">
                <div className="faith-section-head">
                  <h3>{editingPrayerId ? '기도 수정' : '기도제목 작성'}</h3>
                  <button className="faith-text-button" type="button" onClick={() => setPrayerView(editingPrayerId ? 'detail' : 'list')}>취소</button>
                </div>
                <label className="faith-field"><span>제목</span><input value={prayerTitle} onChange={(event) => setPrayerTitle(event.target.value)} /></label>
                <label className="faith-field"><span>내용</span><textarea rows={6} value={prayerBody} onChange={(event) => setPrayerBody(event.target.value)} /></label>
                <button className="faith-primary" disabled={!currentUser || (!prayerTitle.trim() && !prayerBody.trim())} type="button" onClick={() => void handlePrayerSave()}>{editingPrayerId ? '수정 저장' : '올리기'}</button>
              </section>
            ) : (
              <>
              <div className="faith-underline-tabs" role="tablist" aria-label="기도 필터">
                <button aria-selected={prayerFilter === 'together'} role="tab" type="button" onClick={() => setPrayerFilter('together')}>함께 기도</button>
                <button aria-selected={prayerFilter === 'mine'} role="tab" type="button" onClick={() => setPrayerFilter('mine')}>내 기도</button>
              </div>
              <div className="faith-list">
                {filteredPrayerRequests.length ? filteredPrayerRequests.map((request) => (
                  <article className="faith-prayer-post" key={request.id}>
                    <AuthorRow
                      uid={request.authorUid} avatarUrl={request.authorAvatarUrl}
                      name={request.authorName || authorName}
                      time={formatRelativeTime(request.createdAt)}
                    />
                    <button className="faith-row-link" type="button" onClick={() => {
                      setSelectedPrayerId(request.id)
                      setPrayerView('detail')
                    }}>
                      <h3>{request.title}</h3>
                      <Icon name="chevron-right" />
                    </button>
                    <ReactionRow
                      commentCount={prayerComments[request.id]?.length ?? request.commentCount ?? 0}
                      onComment={() => {
                        setSelectedPrayerId(request.id)
                        setPrayerView('detail')
                      }}
                      onPrayer={() => void handlePrayerToggle(request)}
                      prayerCount={request.prayerCount ?? 0}
                      pressed={Boolean(prayerReactionMap[request.id])}
                    />
                  </article>
                )) : <EmptyState>{prayerFilter === 'mine' ? '작성한 기도가 없습니다.' : '등록된 기도제목이 없습니다.'}</EmptyState>}
              </div>
              <button aria-label="기도 작성" className="faith-write-fab" type="button" onClick={() => setPrayerView('write')}>
                <Icon name="edit" />
              </button>
              </>
            )}
          </section>
        ) : null}

        {activeTab === 'qna' ? (
          <section className="faith-stack">
            {qnaView === 'detail' && selectedQuestion ? (
              <article className="faith-detail">
                <div className="faith-section-head">
                  <span />
                  {selectedQuestion.authorUid === currentUser?.uid ? (
                    <div className="faith-icon-group">
                      <button aria-label="질문 수정" className="faith-icon-button" type="button" onClick={() => startQuestionEdit(selectedQuestion)}><Icon name="edit" /></button>
                      <button aria-label="질문 삭제" className="faith-icon-button" type="button" onClick={() => void handleQuestionDelete(selectedQuestion)}><Icon name="close" /></button>
                    </div>
                  ) : null}
                </div>
                <AuthorRow uid={selectedQuestion.authorUid} avatarUrl={selectedQuestion.authorAvatarUrl} name={selectedQuestion.authorName || authorName} time={formatRelativeTime(selectedQuestion.createdAt)} />
                <h3>{selectedQuestion.title}</h3>
                <p>{selectedQuestion.body}</p>
                <div className="faith-tags">{selectedQuestion.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
                <section className="faith-comments" aria-label="답변">
                  <h4>답변 {selectedQuestionAnswers.length}</h4>
                  {selectedQuestion.answerCount && selectedQuestion.answerCount !== selectedQuestionAnswers.length ? (
                    <p className="faith-inline-empty">저장된 답변 수와 목록을 동기화했습니다.</p>
                  ) : null}
                  {selectedQuestionAnswers.length ? selectedQuestionAnswers.map((answer) => (
                    <article className={aiAuthorIds.has(answer.authorUid) ? 'faith-ai-answer' : undefined} key={answer.id}>
                      <Avatar uid={answer.authorUid} name={answer.authorName} size="comment" src={answer.authorAvatarUrl} />
                      <div>
                        <div className="faith-answer-author">
                          <strong>{answer.authorName}</strong>
                          {aiAuthorIds.has(answer.authorUid) ? <span className="faith-ai-answer-badge">✦ AI 답변</span> : null}
                          <time>{formatRelativeTime(answer.createdAt)}</time>
                        </div>
                        <p>{answer.body}</p>
                      </div>
                      {answer.authorUid === currentUser?.uid ? (
                        <div className="faith-mini-actions">
                          <button type="button" onClick={() => {
                            setEditingAnswer({ answerId: answer.id, questionId: selectedQuestion.id })
                            setAnswerDrafts((drafts) => ({ ...drafts, [selectedQuestion.id]: answer.body }))
                          }}>수정</button>
                          <button type="button" onClick={() => void handleAnswerDelete(selectedQuestion, answer)}>삭제</button>
                        </div>
                      ) : null}
                    </article>
                  )) : <p className="faith-inline-empty">아직 답변이 없습니다.</p>}
                  <CommentComposer label="답변" value={answerDrafts[selectedQuestion.id] ?? ''} onChange={value=>setAnswerDrafts(drafts=>({...drafts,[selectedQuestion.id]:value}))} placeholder="답변을 남겨주세요" maxLength={20000} disabled={isQuestionMutating||selectedQuestion.id.startsWith('ai-question-')} actionLabel="답변 등록" onSave={()=>void handleAnswerSave(selectedQuestion)}/>

                </section>
              </article>
            ) : qnaView === 'write' ? (
              <section className="faith-panel faith-qna-compose">
                <p className="faith-helper">{faithQuestions.find(item => item.id === editingQuestionId)?.legacyId ? '기존 비공개 질문을 수정합니다. 다른 사용자에게 공개되지 않습니다.' : '새 질문과 답변은 로그인한 모든 사용자가 볼 수 있습니다.'}</p>
                <label className="faith-field"><span>제목</span><input placeholder="궁금한 내용을 한 줄로 적어주세요" value={questionTitle} onChange={(event) => setQuestionTitle(event.target.value)} /></label>
                <label className="faith-field"><span>내용</span><textarea placeholder="질문의 상황을 조금 더 알려주세요" rows={6} value={questionBody} onChange={(event) => setQuestionBody(event.target.value)} /></label>
                <div className="faith-tag-editor">
                  <span className="faith-label">해시태그</span>
                  <div className="faith-tags">
                    {selectedQuestionTags.map((tag) => (
                      <button aria-label={`#${tag} 삭제`} className="faith-tag-chip is-selected" key={tag} type="button" onClick={() => setSelectedQuestionTags((tags) => tags.filter((item) => item !== tag))}>
                        #{tag}
                        <Icon name="close" />
                      </button>
                    ))}
                  </div>
                  <label className="faith-field">
                    <input
                      ref={questionTagInputRef}
                      autoComplete="off"
                      placeholder="# 없이 입력"
                      value={questionTagInput}
                      onChange={(event) => setQuestionTagInput(event.target.value)}
                      onCompositionEnd={() => setIsComposingTag(false)}
                      onCompositionStart={() => setIsComposingTag(true)}
                      onKeyDown={handleTagKeyDown}
                    />
                  </label>
                  <p className="faith-helper">입력 후 Enter로 태그를 추가하세요</p>
                  {tagSuggestions.length ? (
                    <div className="faith-suggestions" role="listbox">
                      {tagSuggestions.map((tag) => (
                        <button key={tag} role="option" type="button" onClick={() => addQuestionTag(tag, { keepFocus: true })}>
                          #{tag}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
                <section className="faith-related">
                  <h4>같은 태그 질문</h4>
                  {relatedQuestions.length ? relatedQuestions.map((question) => <p key={question.id}>{question.title}</p>) : <p className="faith-inline-empty">같은 태그의 기존 질문이 없습니다.</p>}
                </section>
                <button className="faith-primary" disabled={isQuestionMutating || !currentUser || (!questionTitle.trim() && !questionBody.trim())} type="button" onClick={() => void handleQuestionSave()}>{editingQuestionId ? '수정 저장' : '질문 올리기'}</button>
              </section>
            ) : (
              <>
                <div className="faith-underline-tabs" role="tablist" aria-label="질문 필터">
                  <button aria-selected={questionFilter === 'latest'} role="tab" type="button" onClick={() => { if (questionFilter === 'latest' || requestDraftNavigation()) setQuestionFilter('latest') }}>최신</button>
                  <button aria-selected={questionFilter === 'waiting'} role="tab" type="button" onClick={() => { if (questionFilter === 'waiting' || requestDraftNavigation()) setQuestionFilter('waiting') }}>답변 기다리는 질문</button>
                  <button aria-selected={questionFilter === 'mine'} role="tab" type="button" onClick={() => { if (questionFilter === 'mine' || requestDraftNavigation()) setQuestionFilter('mine') }}>내 질문</button>
                  <button aria-selected={questionFilter === 'improvements'} role="tab" type="button" onClick={() => { if (questionFilter === 'improvements' || requestDraftNavigation()) setQuestionFilter('improvements') }}>앱 개선</button>
                </div>
                {questionFilter === 'improvements' ? <Suspense fallback={<p role="status">게시판을 준비하고 있어요.</p>}><SuggestionsApp embedded /></Suspense> : (
                  <>
                <div className="faith-qna-search">
                  <Icon name="search" />
                  <input placeholder="질문이나 #태그 검색" value={qnaSearch} onChange={(event) => setQnaSearch(event.target.value)} />
                  {qnaSearch ? (
                    <button aria-label="검색어 지우기" type="button" onClick={() => setQnaSearch('')}><Icon name="close" /></button>
                  ) : null}
                </div>
                <div className="faith-tags">
                  <button className="faith-tag-chip" aria-pressed={!qnaTagFilter} type="button" onClick={() => setQnaTagFilter('')}>전체</button>
                  {allQuestionTags.map((tag) => <button className="faith-tag-chip" aria-pressed={qnaTagFilter === tag} key={tag} type="button" onClick={() => setQnaTagFilter((current) => current === tag ? '' : tag)}>#{tag}</button>)}
                </div>

                <div className="faith-list">
                  {filteredQuestions.length ? filteredQuestions.map((question) => (
                    <article className="faith-question-post" key={question.id}>
                      <AuthorRow
                        uid={question.authorUid} avatarUrl={question.authorAvatarUrl}
                        name={question.authorName || authorName}
                        time={formatRelativeTime(question.createdAt)}
                      />
                      <button className="faith-row-link" type="button" onClick={() => {
                        setSelectedQuestionId(question.id)
                        setQnaView('detail')
                      }}><h3>{question.title}</h3><Icon name="chevron-right" /></button>
                      {question.legacyId ? <small>이전 비공개 질문 · 나만 보기</small> : null}
                      <p className="faith-clamp">{question.body}</p>
                      <div className="faith-tags">{question.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
                      <div className="faith-question-actions"><Icon name="comment" /><span>답변 {questionAnswers[question.id]?.length ?? 0}</span></div>
                    </article>
                  )) : <EmptyState>{visibleFaithQuestions.length ? '조건에 맞는 질문이 없습니다.' : '아직 올라온 질문이 없습니다.'}</EmptyState>}
                </div>
                <button aria-label="질문 작성" className="faith-write-fab" type="button" onClick={() => setQnaView('write')}>
                  <Icon name="edit" />
                </button>
                  </>
                )}
              </>
            )}
          </section>
        ) : null}

        {activeTab === 'profile' ? (
          <section className="faith-stack">
            <ProfileAvatarCard member={churchMember} authBusy={churchAuthBusy} onSignIn={onChurchSignIn}/>
            <div className="faith-profile-counts" aria-label="기록 수">
              <div><strong>{entries.length+standaloneProfilePhotos.length}</strong><span>묵상</span></div>
              <div><strong>{social.friends.length}</strong><span>친구</span></div>
              <div><strong>{applicationDiaryCount}</strong><span>적용</span></div>
              <div><strong>{faithQuestions.filter((item) => item.authorUid === currentUser?.uid || !item.authorUid).length}</strong><span>질문</span></div>
            </div>
            {profileRecordTab!=='friends'&&profileRecordTab!=='prayer'&&<section className="faith-week-panel" aria-label="주간 달력">
              <div className="faith-week-head">
                <button aria-label="이전 주" className="faith-icon-button" type="button" onClick={() => setSelectedDate(addDaysToKstDateKey(selectedDate, -7))}>
                  <Icon name="back" />
                </button>
                <strong>{weekMonthLabel}</strong>
                <button aria-label="다음 주" className="faith-icon-button" type="button" onClick={() => setSelectedDate(addDaysToKstDateKey(selectedDate, 7))}>
                  <Icon name="chevron-right" />
                </button>
              </div>
              <div className="faith-week">
                {weekDateKeys.map((dateKey) => {
                  const parts = getKstDateParts(dateKey)
                  const count = entries.filter((entry) => entry.selectedDate === dateKey).length+standaloneProfilePhotos.filter(photo=>photo.selectedDate===dateKey).length

                  return (
                    <button aria-pressed={dateKey === selectedDate} key={dateKey} type="button" onClick={() => setSelectedDate(dateKey)}>
                      <span>{parts.weekday}</span>
                      <strong>{parts.day}</strong>
                      <em>{count > 0 ? '•' : ''}</em>
                    </button>
                  )
                })}
              </div>
            </section>}
            <section className="faith-panel">
              <div className="faith-tabs" role="tablist" aria-label="내 기록 필터">
                {([
                  ['devotion', '묵상'],
                  ['friends', '친구'],
                  ['prayer', '적용'],
                  ['qna', '질문'],
                ] as Array<[ProfileRecordTab, string]>).map(([id, label]) => (
                  <button aria-selected={profileRecordTab === id} key={id} role="tab" type="button" onClick={() => setProfileRecordTab(id)}>{label}</button>
                ))}
              </div>
              {profileRecordTab === 'devotion' ? (
                <>
                  <div className="faith-record-list">
                    {entries.filter((entry) => entry.selectedDate === selectedDate).map((entry) => (
                      <article className="faith-record-row" key={entry.id}>
                        <button type="button" onClick={() => {
                          setActiveTab('devotion')
                          setSelectedEntryId(entry.id)
                          setDevotionView('detail')
                        }}>
                          <time>{formatDateLabel(entry.selectedDate)}</time>
                          {(isDevotionImage(entry.crossImage)||entry.photoUrl)&&<img className="faith-record-photo" src={isDevotionImage(entry.crossImage)?entry.crossImage:entry.photoUrl} alt="묵상 사진"/>}
                          <strong>{getEntryTitle(entry)}</strong>
                          <span>{entry.reference}</span>
                        </button>
                        {entry.apply ? (
                          <button
                            aria-pressed={Boolean(entry.applyDone)}
                            className="faith-apply-check"
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              void handleApplyDone(entry, !entry.applyDone)
                            }}
                          >
                            <span><Icon name="check" /></span>
                            <em>{entry.applyDone ? '실천 완료' : '실천 전'}</em>
                          </button>
                        ) : null}
                      </article>
                    ))}
                    {entries.every((entry) => entry.selectedDate !== selectedDate)&&standaloneProfilePhotos.every(photo=>photo.selectedDate!==selectedDate) ? <EmptyState>{`${formatShortDateLabel(selectedDate)}에는 묵상 기록이 없어요`}</EmptyState> : null}
                  </div>
                </>
              ) : null}
              {profileRecordTab === 'devotion'&&standaloneProfilePhotos.some(photo=>photo.selectedDate===selectedDate) ? (
                  <div className="faith-photo-grid">
                    {standaloneProfilePhotos.filter(photo=>photo.selectedDate===selectedDate).map((photo) => (
                      <button aria-label={`${formatDateTime(photo.createdAt)} 묵상 사진 보기`} key={photo.id} type="button" onClick={() => setSelectedProfilePhotoId(photo.id)}>
                        <img alt="" src={photo.imageUrl} />
                      </button>
                    ))}
                  </div>
              ) : null}
              {profileRecordTab==='friends'&&<ConnectionHub kind="inline" social={social} notifications={social.unread} enabled={notificationPreferences.loaded&&notificationPreferences.values.friends} onSignIn={onChurchSignIn}/>}
              {profileRecordTab==='friends'&&<ReaderControls social={social}/>}
              {profileRecordTab==='prayer'?<ApplicationDiary key={currentUser?.uid||'guest'} uid={currentUser?.uid||''} today={todayKey}/>:null}
              {profileRecordTab === 'qna' ? (
                <div className="faith-record-list">
                  {faithQuestions.filter((question) => question.authorUid === currentUser?.uid || !question.authorUid).length ? faithQuestions.filter((question) => question.authorUid === currentUser?.uid || !question.authorUid).map((question) => (
                    <article className="faith-record-row faith-expand-row" key={question.id}>
                      <button type="button" onClick={() => setExpandedProfileQuestionId((currentId) => currentId === question.id ? '' : question.id)}>
                        <time>{formatDateTime(question.createdAt)}</time>
                        <strong>{getQuestionTitle(question)}</strong>
                        <span>답변 {questionAnswers[question.id]?.length ?? 0}</span>
                      </button>
                      <div className="faith-tags">{question.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
                      {expandedProfileQuestionId === question.id ? (
                        <section className="faith-inline-detail">
                          {question.body ? <p>{question.body}</p> : null}
                          <div className="faith-detail-actions">
                            <button className="faith-outline-button" type="button" onClick={() => startQuestionEdit(question)}><Icon name="edit" /> 수정</button>
                            <button className="faith-danger-button" type="button" onClick={() => void handleQuestionDelete(question)}><Icon name="close" /> 삭제</button>
                          </div>
                        </section>
                      ) : null}
                    </article>
                  )) : <EmptyState>작성한 질문이 없습니다.</EmptyState>}
                </div>
              ) : null}
            </section>
          </section>
        ) : null}
      {openedAuthor&&<FeedAuthorDialog photo={openedAuthor} photos={allReadableFeedPhotos} profile={feedAuthorAvatars[authorUid(openedAuthor)]} viewerUid={currentUser?.uid||''} onClose={()=>setOpenedAuthor(null)} onSignIn={onChurchSignIn} social={social}/>}
      </main>

      {isDateSheetOpen ? (
        <div className="faith-sheet-backdrop" role="presentation" onClick={() => setIsDateSheetOpen(false)}>
          <section
            aria-labelledby="date-sheet-title"
            aria-modal="true"
            className="faith-date-sheet"
            role="dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="faith-section-head">
              <div>
                <h3 id="date-sheet-title">날짜 선택</h3>
                <p>{weekMonthLabel}</p>
              </div>
              <button aria-label="날짜 선택 닫기" className="faith-icon-button" type="button" onClick={() => setIsDateSheetOpen(false)}>
                <Icon name="close" />
              </button>
            </div>
            <div className="faith-week-head">
              <button aria-label="이전 주" className="faith-icon-button" type="button" onClick={() => setSelectedDate(addDaysToKstDateKey(selectedDate, -7))}>
                <Icon name="back" />
              </button>
              <strong>{weekMonthLabel}</strong>
              <button aria-label="다음 주" className="faith-icon-button" type="button" onClick={() => setSelectedDate(addDaysToKstDateKey(selectedDate, 7))}>
                <Icon name="chevron-right" />
              </button>
            </div>
            <div className="faith-week faith-week-picker">
              {weekDateKeys.map((dateKey) => {
                const parts = getKstDateParts(dateKey)
                return (
                  <button
                    aria-current={dateKey === todayKey ? 'date' : undefined}
                    aria-pressed={dateKey === selectedDate}
                    key={dateKey}
                    type="button"
                    onClick={() => {
                      setSelectedDate(dateKey)
                      setIsDateSheetOpen(false)
                    }}
                  >
                    <span>{parts.weekday}</span>
                    <strong>{parts.day}</strong>
                    <em>{dateKey === todayKey ? '오늘' : ''}</em>
                  </button>
                )
              })}
            </div>
            <label className="faith-field faith-date-native">
              <span>먼 날짜 선택</span>
              <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} />
            </label>
          </section>
        </div>
      ) : null}

      {isVerseSheetOpen ? (
        <div className="faith-sheet-backdrop" role="presentation" onClick={() => setIsVerseSheetOpen(false)}>
          <section
            aria-labelledby="verse-sheet-title"
            aria-modal="true"
            className="faith-verse-sheet"
            role="dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="faith-section-head">
              <div>
                <h3 id="verse-sheet-title">말씀 선택</h3>
                <p>{plan.reference}</p>
              </div>
              <button aria-label="말씀 선택 닫기" className="faith-icon-button" type="button" onClick={() => setIsVerseSheetOpen(false)}>
                <Icon name="close" />
              </button>
            </div>
            <div className="faith-verse-picker">
              {plan.verses.map((verse) => {
                const selected = selectedVerseNumbers.includes(verse.number)

                return (
                  <button aria-pressed={selected} key={verse.number} type="button" onClick={() => toggleVerse(verse.number)}>
                    <span>{selected ? <Icon name="check" /> : null}</span>
                    <sup>{getVerseDisplayNumber(verse)}</sup>
                    <em>{verse.text}</em>
                  </button>
                )
              })}
            </div>
            <div className="faith-sheet-action">
              <span>{selectedVerseNumbers.length}개 선택</span>
              <button className="faith-primary" type="button" onClick={() => setIsVerseSheetOpen(false)}>선택 완료</button>
            </div>
          </section>
        </div>
      ) : null}

      {selectedProfilePhoto ? (
        <div className="faith-sheet-backdrop" role="presentation" onClick={() => setSelectedProfilePhotoId('')}>
          <article
            aria-label="묵상 사진 상세"
            aria-modal="true"
            className="faith-photo-detail"
            role="dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <button aria-label="사진 상세 닫기" className="faith-icon-button" type="button" onClick={() => setSelectedProfilePhotoId('')}>
              <Icon name="close" />
            </button>
            <img alt={selectedProfilePhoto.caption || '묵상 사진'} src={editingPhotoPreviewUrl || selectedProfilePhoto.imageUrl} />
            <div>
              <time>{formatDateTime(selectedProfilePhoto.createdAt)}</time>
              <label className="faith-file-field faith-file-field-compact">
                <Icon name="photo" />
                <span>{editingPhotoFile ? '사진 다시 선택' : '사진 교체'}</span>
                <input disabled={!canUploadPhoto} accept="image/jpeg,image/png,image/webp" type="file" onChange={(event) => void handleEditingPhotoFileSelected(event.target.files?.[0] ?? null)} />
              </label>
              <label className="faith-field">
                <span>짧은 문장</span>
                <textarea rows={3} value={editingPhotoCaption} onChange={(event) => setEditingPhotoCaption(event.target.value)} />
              </label>
              <label className="faith-field"><span>공개 그룹</span><input maxLength={40} value={editingPhotoGroup} onChange={event => setEditingPhotoGroup(event.target.value)} placeholder="전체 공개" /></label>
              <UploadProgress
                disabled={!editingPhotoFile}
                onCancel={cancelEditingPhotoUpload}
                onRetry={() => void handlePhotoCaptionUpdate(selectedProfilePhoto)}
                state={editingPhotoUploadState}
              />
              <div className="faith-detail-actions">
                <button className="faith-outline-button" type="button" onClick={() => void handlePhotoCaptionUpdate(selectedProfilePhoto)}>
                  <Icon name="edit" /> 수정
                </button>
                <button className="faith-danger-button" type="button" onClick={() => void handlePhotoDelete(selectedProfilePhoto)}>
                  <Icon name="close" /> 삭제
                </button>
              </div>
            </div>
          </article>
        </div>
      ) : null}

      {selectedFeedPhoto ? (
        <div className="faith-sheet-backdrop" role="presentation" onClick={() => setSelectedFeedPhotoId('')}>
          <article
            aria-label="피드 사진 원본"
            aria-modal="true"
            className="faith-photo-detail"
            role="dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <button aria-label="사진 원본 닫기" className="faith-icon-button" type="button" onClick={() => setSelectedFeedPhotoId('')}>
              <Icon name="close" />
            </button>
            {selectedFeedPhoto.imageUrl ? <img alt={selectedFeedPhoto.sourceType === 'devotion' ? '묵상에 첨부한 사진' : selectedFeedPhoto.caption || '묵상 사진'} src={selectedFeedPhoto.imageUrl} /> : null}
            <div>
              <time>{formatDateTime(selectedFeedPhoto.createdAt)}</time>
              {selectedFeedPhoto.ownerUid === currentUser?.uid && selectedFeedPhoto.sourceType !== 'devotion' ? (
                <>
                  <label className="faith-field">
                    <span>짧은 문장</span>
                    <textarea rows={3} value={editingPhotoCaption} onChange={(event) => setEditingPhotoCaption(event.target.value)} />
                  </label>
              <label className="faith-field"><span>공개 그룹</span><input maxLength={40} value={editingPhotoGroup} onChange={event => setEditingPhotoGroup(event.target.value)} placeholder="전체 공개" /></label>
                  <div className="faith-detail-actions">
                    <button className="faith-outline-button" type="button" onClick={() => void handlePhotoCaptionUpdate(selectedFeedPhoto)}>
                      <Icon name="edit" /> 수정
                    </button>
                    <button className="faith-danger-button" type="button" onClick={() => void handlePhotoDelete(selectedFeedPhoto)}>
                      <Icon name="close" /> 삭제
                    </button>
                  </div>
                </>
              ) : selectedFeedPhoto.caption ? (<>
                <p style={{ whiteSpace: 'pre-wrap' }}>{selectedFeedPhoto.caption}</p>
              </>) : null}
                {(!selectedFeedPhoto.audience||selectedFeedPhoto.audience==='public')&&expandedPhotoId===(selectedFeedPhoto.publicId??selectedFeedPhoto.id)&&renderPhotoComments(selectedFeedPhoto,()=>setSelectedFeedPhotoId(''))}
            </div>
          </article>
        </div>
      ) : null}

      {editingFeedPhoto ? (
        <div className="faith-sheet-backdrop" role="presentation" onClick={() => setEditingFeedPhotoId('')}>
          <article
            aria-label="피드 사진 수정"
            aria-modal="true"
            className="faith-photo-detail"
            role="dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <button aria-label="사진 수정 닫기" className="faith-icon-button" type="button" onClick={() => setEditingFeedPhotoId('')}>
              <Icon name="close" />
            </button>
            <img alt={editingFeedPhoto.caption || '묵상 사진'} src={editingPhotoPreviewUrl || editingFeedPhoto.imageUrl} />
            <div>
              <time>{formatDateTime(editingFeedPhoto.createdAt)}</time>
              <label className="faith-file-field faith-file-field-compact">
                <Icon name="photo" />
                <span>{editingPhotoFile ? '사진 다시 선택' : '사진 교체'}</span>
                <input disabled={!canUploadPhoto} accept="image/jpeg,image/png,image/webp" type="file" onChange={(event) => void handleEditingPhotoFileSelected(event.target.files?.[0] ?? null)} />
              </label>
              <label className="faith-field">
                <span>짧은 문장</span>
                <textarea rows={3} value={editingPhotoCaption} onChange={(event) => setEditingPhotoCaption(event.target.value)} />
              </label>
              <label className="faith-field"><span>공개 그룹</span><input maxLength={40} value={editingPhotoGroup} onChange={event => setEditingPhotoGroup(event.target.value)} placeholder="전체 공개" /></label>
              <UploadProgress
                disabled={!editingPhotoFile}
                onCancel={cancelEditingPhotoUpload}
                onRetry={() => void handlePhotoCaptionUpdate(editingFeedPhoto)}
                state={editingPhotoUploadState}
              />
              <div className="faith-detail-actions">
                <button className="faith-outline-button" type="button" onClick={() => void handlePhotoCaptionUpdate(editingFeedPhoto)}>
                  <Icon name="edit" /> 저장
                </button>
                <button className="faith-danger-button" type="button" onClick={() => void handlePhotoDelete(editingFeedPhoto)}>
                  <Icon name="close" /> 삭제
                </button>
              </div>
            </div>
          </article>
        </div>
      ) : null}

      {isSettingsSheetOpen ? (
        <div className="faith-sheet-backdrop" role="presentation" onClick={() => setIsSettingsSheetOpen(false)}>
          <section className="faith-action-sheet" aria-label="설정" onClick={(event) => event.stopPropagation()}>
            <NotificationSwitches {...notificationPreferences} loggedIn={!!currentUser}/>
            <FaithReminderSettings uid={currentUser?.uid||''}/>
            <button type="button" onClick={() => {
              setIsSettingsSheetOpen(false)
              setIsLicenseOpen(true)
            }}>오픈소스 라이선스</button>
            <button type="button" onClick={() => setIsSettingsSheetOpen(false)}>취소</button>
          </section>
        </div>
      ) : null}

      {isLicenseOpen ? (
        <div className="faith-sheet-backdrop" role="presentation" onClick={() => setIsLicenseOpen(false)}>
          <section
            aria-labelledby="license-title"
            aria-modal="true"
            className="faith-license-sheet"
            role="dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="faith-section-head">
              <div>
                <h3 id="license-title">NanumSquare Neo</h3>
                <p>NAVER Corporation · SIL Open Font License 1.1</p>
              </div>
              <button aria-label="라이선스 닫기" className="faith-icon-button" type="button" onClick={() => setIsLicenseOpen(false)}>
                <Icon name="close" />
              </button>
            </div>
            <pre>{licenseText || '라이선스 전문을 불러오고 있습니다.'}</pre>
          </section>
        </div>
      ) : null}

      {activeTab === 'qna' && qnaView === 'write' ? null : (
        <nav className="faith-bottom-nav" aria-label="MOA" inert={activityBusy}>
          {tabs.map((tab) => (
            <button aria-current={activeTab === tab.id || tab.id === 'devotion' && activeTab === 'prayer' ? 'page' : undefined} data-sanctuary={tab.id === 'church' || undefined} key={tab.id} type="button" onClick={() => handleTabChange(tab.id)}>
              {tab.id === 'church' ? <span className="faith-sanctuary-nav-icon"><Church size={22} aria-hidden="true"/></span> : <Icon name={tab.icon} />}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      )}
    </section>
  )
}

function ReactionRow({
  commentCount,
  onComment,
  onPrayer,
  prayerCount,
  pressed = false,commentsExpanded,commentsId,
}: {
  commentCount: number
  onComment: () => void
  onPrayer?: () => void
  prayerCount: number
  pressed?: boolean
  commentsExpanded?:boolean;commentsId?:string
}) {
  return (
    <div className="faith-reaction-row">
      <button
        aria-label={pressed ? '기도 참여 취소' : '기도 참여'}
        aria-pressed={pressed}
        className="faith-reaction"
        disabled={!onPrayer}
        type="button"
        onClick={onPrayer}
      >
        <Icon name={pressed ? 'prayer-filled' : 'prayer'} />
        <span>{prayerCount}</span>
      </button>
      <button aria-label="댓글 보기" aria-expanded={commentsExpanded} aria-controls={commentsId} className="faith-reaction" type="button" onClick={onComment}>
        <Icon name="comment" />
        <span>댓글 {commentCount}</span>
      </button>
    </div>
  )
}

function PrayerComments({
  comments,
  currentUserId,
  draft,
  onDelete,
  onDraftChange,
  onSave,
  onUpdate,
}: {
  comments: PrayerComment[]
  currentUserId?: string
  draft: string
  onDelete: (comment: PrayerComment) => void
  onDraftChange: (value: string) => void
  onSave: () => void
  onUpdate: (comment: PrayerComment) => void
}) {
  return (
    <section className="faith-comments" aria-label="댓글">
      <h4>댓글 {comments.length}</h4>
      {comments.map((comment) => (
        <article key={comment.id}>
          <Avatar uid={comment.authorUid} name={comment.authorName} size="comment" src={comment.authorAvatarUrl} />
          <div>
            <div><strong>{comment.authorName}</strong><time>{formatRelativeTime(comment.createdAt)}</time></div>
            <p>{comment.body}</p>
          </div>
          {comment.authorUid === currentUserId ? (
            <div className="faith-mini-actions">
              <button type="button" onClick={() => onUpdate(comment)}>수정</button>
              <button type="button" onClick={() => onDelete(comment)}>삭제</button>
            </div>
          ) : null}
        </article>
      ))}
      <CommentComposer label="댓글" value={draft} onChange={onDraftChange} actionLabel="댓글 등록" onSave={onSave}/>

    </section>
  )
}

function PhotoComments({
  comments,
  currentUserId,
  onDelete,
  onUpdate,onReply,
}: {
  onReply:(comment:CrossPhotoComment)=>void
  comments: CrossPhotoComment[]
  currentUserId?: string
  onDelete: (comment: CrossPhotoComment) => void
  onUpdate: (comment: CrossPhotoComment) => void
}) {
  return (
    <section className="faith-comments" aria-label="댓글 목록">
      {threadComments(comments).map(({comment,reply}) => (
        <article key={comment.id} data-reply={reply}>
          <Avatar uid={comment.authorUid} name={comment.authorName} size="comment" src={comment.authorAvatarUrl} />
          <div>
            <div><strong>{comment.authorName}</strong><time>{formatRelativeTime(comment.createdAt)}</time></div>
            {comment.replyToName&&<small className="faith-comment-recipient">↳ {comment.replyToName}님에게</small>}<p>{comment.body}</p><button type="button" className="faith-comment-reply-button" aria-label={comment.authorName+'님 댓글에 답글'} onClick={()=>onReply(comment)}>답글</button>
          </div>
          {comment.authorUid === currentUserId ? (
            <div className="faith-mini-actions">
              <button type="button" onClick={() => onUpdate(comment)}>수정</button>
              <button type="button" onClick={() => onDelete(comment)}>삭제</button>
            </div>
          ) : null}
        </article>
      ))}


    </section>
  )
}


function FeedCaption({ text }: { text: string }) {
  if (text.length <= 180) return <p className="faith-feed-caption">{text}</p>
  return <details className="faith-feed-caption"><summary><span>{text.slice(0, 150).trimEnd()}…</span><strong>묵상 더 읽기</strong></summary><p>{text}</p></details>
}
