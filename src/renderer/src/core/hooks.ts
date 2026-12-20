import { useEffect, useState } from 'react'
import type { TodayData } from '../../../shared/types'
import { api, useStore } from './store'
import { mockLive, mockToday } from './mock'

export function useToday(): TodayData | null {
  const mock = useStore((s) => s.mock)
  const [data, setData] = useState<TodayData | null>(null)
  useEffect(() => {
    let alive = true
    const load = (): void => {
      if (mock) setData(mockToday())
      else void api.getToday().then((d) => alive && setData(d))
    }
    load()
    const t = setInterval(load, 5000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [mock])
  return data
}

export function useLive() {
  const live = useStore((s) => s.live)
  const mock = useStore((s) => s.mock)
  return mock ? mockLive() : live
}

/** Relógio que atualiza a cada `ms`. */
export function useNow(ms = 1000): number {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}
