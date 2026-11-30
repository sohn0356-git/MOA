import { useCallback, useEffect, useState } from 'react'

export function useScripturePlan<T, L extends string>(
  date: string, language: L, fetchPlan: (date: string, language: L) => Promise<T | null>, enabled = true,
) {
  const key = JSON.stringify([date, language])
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ key: string; attempt: number; plan: T | null; error: string; loading: boolean }>({
    key: '', attempt: -1, plan: null, error: '', loading: true,
  })
  useEffect(() => {
    if (!enabled) { setState({key:'',attempt:-1,plan:null,error:'',loading:false}); return }
    let active = true
    setState({ key, attempt, plan: null, error: '', loading: true })
    const load = async () => {
      try {
        const plan = await fetchPlan(date, language)
        if (active) setState({ key, attempt, plan, loading: false, error: plan ? '' : '선택한 날짜의 말씀 데이터가 없습니다.' })
      } catch {
        if (active) setState({ key, attempt, plan: null, loading: false, error: '말씀을 불러오지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.' })
      }
    }
    void load()
    return () => { active = false }
  }, [date, language, fetchPlan, key, attempt, enabled])
  const isCurrent = enabled && state.key === key && state.attempt === attempt
  const isLoading = enabled && (!isCurrent || state.loading)
  const remotePlan = isCurrent ? state.plan : null
  const retry = useCallback(() => setAttempt(value => value + 1), [])
  useEffect(()=>{
    if(!enabled||!isCurrent||isLoading||remotePlan)return
    const refresh=()=>{if(document.visibilityState!=='hidden')retry()}
    const timer=window.setInterval(refresh,60000)
    window.addEventListener('focus',refresh);window.addEventListener('online',refresh);document.addEventListener('visibilitychange',refresh)
    return()=>{clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh);document.removeEventListener('visibilitychange',refresh)}
  },[enabled,isCurrent,isLoading,remotePlan,retry])
  return { remotePlan, isLoading, error: isCurrent ? state.error : '', isFallback: enabled && !isLoading && !remotePlan, retry }
}
