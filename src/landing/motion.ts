import { useEffect, useRef, useState, type RefObject } from 'react'

export function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(() =>
    typeof window === 'undefined' ? false : reducedMotion(),
  )
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduce(media.matches)
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  return reduce
}

export function useScrollProgress() {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])
  return progress
}

export function useActiveSection(ids: string[]) {
  const [active, setActive] = useState('')
  const key = ids.join(',')
  useEffect(() => {
    const list = key.split(',').filter(Boolean)
    let frame = 0
    const compute = () => {
      frame = 0
      const nodes = list
        .map((id) => document.getElementById(id))
        .filter((node): node is HTMLElement => Boolean(node))
      if (!nodes.length) return

      // Clear active pill while comfortably at the top Hero section
      const firstTop = nodes[0].getBoundingClientRect().top
      if (firstTop > window.innerHeight * 0.65) {
        setActive('')
        return
      }

      // If scrolled to the very bottom, activate the last section
      const nearBottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24
      if (nearBottom) {
        setActive(nodes[nodes.length - 1].id)
        return
      }

      const pivot = window.innerHeight * 0.32
      let current = nodes[0].id
      for (const node of nodes) {
        if (node.getBoundingClientRect().top <= pivot) {
          current = node.id
        }
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(compute)
    }
    compute()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [key])
  return active
}

export function useReveal<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const items = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (!items.length) return
    if (reducedMotion() || typeof IntersectionObserver === 'undefined') {
      items.forEach((item) => item.classList.add('is-in'))
      return
    }
    root.classList.add('js')

    const revealVisible = () => {
      const cutoff = window.innerHeight * 1.04
      for (const item of items) {
        if (item.classList.contains('is-in')) continue
        const rect = item.getBoundingClientRect()
        if (rect.top <= cutoff && rect.bottom >= 0) {
          item.classList.add('is-in')
        }
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in')
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.01, rootMargin: '0px 0px 40px 0px' },
    )
    items.forEach((item) => observer.observe(item))
    revealVisible()

    let frame = 0
    const onScroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0
          revealVisible()
        })
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])
  return ref
}

export function scrollToId(id: string) {
  const node = document.getElementById(id)
  if (!node) return
  node.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
}

export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })
}
