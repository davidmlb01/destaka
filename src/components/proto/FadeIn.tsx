'use client'

import { useRef, useEffect, useState, type ReactNode } from 'react'

interface FadeInProps {
  children: ReactNode
  className?: string
  delay?: number
  /** translateY distance in px (0 = fade only) */
  rise?: number
  /** duration in ms */
  duration?: number
  /** once: true = only animate once */
  once?: boolean
  /** IntersectionObserver rootMargin */
  margin?: string
  as?: 'div' | 'section' | 'span'
}

export function FadeIn({
  children,
  className = '',
  delay = 0,
  rise = 8,
  duration = 500,
  once = true,
  margin = '-80px',
  as: Tag = 'div',
}: FadeInProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          if (once) observer.unobserve(el)
        }
      },
      { rootMargin: margin, threshold: 0.01 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [once, margin])

  return (
    <Tag
      ref={ref as never}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : `translateY(${rise}px)`,
        transition: `opacity ${duration}ms cubic-bezier(0.23,1,0.32,1) ${delay}ms, transform ${duration}ms cubic-bezier(0.23,1,0.32,1) ${delay}ms`,
        willChange: visible ? 'auto' : 'opacity, transform',
      }}
    >
      {children}
    </Tag>
  )
}
