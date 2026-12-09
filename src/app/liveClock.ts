/**
 * The demo clock, ticking. The store's `now` only moves on demo actions (advance, jump);
 * on screen it keeps running in real time from there, so the presenter sees a live clock.
 *
 * Display only: the reducer never reads it, so state checks stay deterministic.
 * It never runs backwards, except on reset or a jump, which go back to the store's time.
 */
import { useEffect, useState } from 'react'
import { useStore } from './store'

let base: { now: string; at: number } | null = null

function shownMs(): number {
  return base ? Date.parse(base.now) + (Date.now() - base.at) : -Infinity
}

/** Called by the store on reset and on a jump: the next read starts from the store's time again. */
export function restartLiveClock() {
  base = null
}

function liveMs(storeNow: string): number {
  if (!base || base.now !== storeNow) {
    const target = Date.parse(storeNow)
    const shown = shownMs()
    // The store moved ahead of the screen: jump to it. Otherwise keep ticking from what is shown.
    base = target >= shown ? { now: storeNow, at: Date.now() } : { now: storeNow, at: Date.now() - (shown - target) }
  }
  return shownMs()
}

/** The live demo time, re-rendering every second. */
export function useLiveNow(): Date {
  const { state } = useStore()
  const [, tick] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [])
  return new Date(liveMs(state.now))
}

export type DayPart = 'morning' | 'afternoon' | 'evening'

/** Demo times are UTC, like every date in the demo. */
export function dayPart(d: Date): DayPart {
  const h = d.getUTCHours()
  return h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : 'evening'
}
