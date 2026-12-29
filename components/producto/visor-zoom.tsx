"use client"

import { useRef, useState } from "react"
import Image from "next/image"

/**
 * Foto principal de la ficha con zoom de textura.
 *
 * En computadora, al pasar el mouse la foto se agranda 2,2 veces siguiendo el
 * cursor, para ver el punto del tejido. En celular, un toque acerca y otro
 * aleja; deslizar de lado cambia de foto. Solo se anima `transform`.
 */
export default function VisorZoom({
  fotos,
  indice,
  onCambiar,
  alt,
  children,
}: {
  fotos: string[]
  indice: number
  onCambiar: (i: number) => void
  alt: string
  children?: React.ReactNode
}) {
  const caja = useRef<HTMLDivElement>(null)
  const inicioX = useRef<number | null>(null)
  const [zoom, setZoom] = useState(false)
  const [origen, setOrigen] = useState("50% 50%")
  // La versión grande solo se pide la primera vez que alguien acerca: no pesa en la carga.
  const [hd, setHd] = useState(false)
  if (zoom && !hd) setHd(true)

  const mover = (e: React.PointerEvent) => {
    const r = caja.current?.getBoundingClientRect()
    if (!r) return
    const x = ((e.clientX - r.left) / r.width) * 100
    const y = ((e.clientY - r.top) / r.height) * 100
    setOrigen(`${x.toFixed(1)}% ${y.toFixed(1)}%`)
  }

  const total = fotos.length
  const ir = (paso: number) => {
    if (total < 2) return
    setZoom(false)
    onCambiar((indice + paso + total) % total)
  }

  return (
    <div
      ref={caja}
      className={`group relative mb-4 aspect-[3/4] w-full touch-pan-y select-none overflow-hidden rounded-3xl bg-purple-50/60 dark:bg-purple-950/30 ${
        zoom ? "cursor-zoom-out" : "cursor-zoom-in"
      }`}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") {
          mover(e)
          setZoom(true)
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setZoom(false)
      }}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse" || zoom) mover(e)
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") inicioX.current = e.clientX
      }}
      onPointerUp={(e) => {
        if (e.pointerType === "mouse") return
        const dx = inicioX.current === null ? 0 : e.clientX - inicioX.current
        inicioX.current = null
        if (Math.abs(dx) > 40 && !zoom) return ir(dx < 0 ? 1 : -1)
        mover(e)
        setZoom((z) => !z)
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") ir(1)
        if (e.key === "ArrowLeft") ir(-1)
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          setZoom((z) => !z)
        }
      }}
      tabIndex={0}
      role="img"
      aria-label={`${alt}. Toca para acercar${total > 1 ? "; desliza o usa las flechas para cambiar de foto" : ""}.`}
    >
      <Image
        key={fotos[indice]}
        src={fotos[indice] || "/placeholder.jpg"}
        alt={alt}
        fill
        priority={indice === 0}
        quality={80}
        sizes="(max-width: 768px) 100vw, 50vw"
        className="visor-foto object-cover"
        style={{ transformOrigin: origen, transform: zoom ? "scale(2.2)" : "scale(1)" }}
        draggable={false}
      />
      {hd && (
        <Image
          key={`hd-${fotos[indice]}`}
          src={fotos[indice] || "/placeholder.jpg"}
          alt=""
          aria-hidden
          fill
          quality={80}
          sizes="1280px"
          className="visor-foto pointer-events-none object-cover"
          style={{ transformOrigin: origen, transform: zoom ? "scale(2.2)" : "scale(1)" }}
          draggable={false}
        />
      )}

      {total > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
          {fotos.map((f, i) => (
            <span
              key={f + i}
              className={`h-1.5 w-1.5 rounded-full bg-white transition-[transform,opacity] duration-300 ${
                i === indice ? "scale-150 opacity-100" : "opacity-60"
              }`}
            />
          ))}
        </div>
      )}
      {children}
    </div>
  )
}
