"use client"

import { useEffect, useRef } from "react"

/**
 * Hace aparecer un bloque cuando entra en pantalla (subida de 18 px y
 * opacidad), una sola vez. Se usa en bloques grandes, nunca escalonado
 * elemento por elemento. Si el navegador no tiene IntersectionObserver, se
 * muestra directo.
 */
export default function Revelar({
  children,
  className = "",
  as: Tag = "div",
}: {
  children: React.ReactNode
  className?: string
  as?: "div" | "section"
}) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.classList.add("revelar")
    if (!("IntersectionObserver" in window)) {
      el.classList.add("visto")
      return
    }
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) {
            e.target.classList.add("visto")
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Tag ref={ref as any} className={className}>
      {children}
    </Tag>
  )
}
