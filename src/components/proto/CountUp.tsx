'use client'

import { useRef, useEffect, useState } from 'react'

interface CountUpProps {
  end: number
  suffix?: string
  duration?: number
  className?: string
  style?: React.CSSProperties
}

function easeOutQuart(t: number) {
  return 1 - Math.pow(1 - t, 4)
}

export function CountUp({ end, suffix = '', duration = 900, className, style }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const [value, setValue] = useState(0)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setValue(end)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          setStarted(true)
          observer.unobserve(el)
        }
      },
      { rootMargin: '-40px', threshold: 0.1 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [end, started])

  useEffect(() => {
    if (!started) return
    let raf: number
    const startTime = performance.now()

    function tick(now: number) {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const easedProgress = easeOutQuart(progress)
      setValue(Math.round(easedProgress * end))
      if (progress < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [started, end, duration])

  return (
    <span ref={ref} className={className} style={style}>
      {value}{suffix}
    </span>
  )
}
