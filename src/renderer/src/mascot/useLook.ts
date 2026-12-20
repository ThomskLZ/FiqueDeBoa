import { useEffect, useState, type RefObject } from 'react'

/** Vetor de -1 a 1 do mascote até o mouse, para ele seguir o cursor com os olhos. */
export function useLook(ref: RefObject<HTMLElement | null>, reach = 260): { x: number; y: number } {
  const [look, setLook] = useState({ x: 0, y: 0 })
  useEffect(() => {
    let raf = 0
    const onMove = (e: MouseEvent): void => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const r = ref.current?.getBoundingClientRect()
        if (!r) return
        const clamp = (v: number): number => Math.max(-1, Math.min(1, v))
        setLook({
          x: clamp((e.clientX - (r.left + r.width / 2)) / reach),
          y: clamp((e.clientY - (r.top + r.height * 0.45)) / reach)
        })
      })
    }
    window.addEventListener('mousemove', onMove)
    return () => {
      window.removeEventListener('mousemove', onMove)
      cancelAnimationFrame(raf)
    }
  }, [ref, reach])
  return look
}
