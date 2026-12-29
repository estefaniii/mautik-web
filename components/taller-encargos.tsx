import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Hand, Package, Clock, MessageCircle, Tag, Gift } from "lucide-react"
import Revelar from "@/components/revelar"
import { enlaceWhatsapp, MARCA } from "@/lib/contacto"

/**
 * Portada: cómo nace una pieza, quién la teje y cómo se encarga.
 *
 * Es lo que tienen las tiendas artesanales que venden caro (Lilleliis, Pica
 * Pau, We Are Knitters) y Mautik no contaba en la portada: el oficio, la
 * persona detrás y el camino para pedir algo propio. Todos los datos salen de
 * las preguntas frecuentes y de /about; nada inventado.
 */
export default function TallerYEncargos() {
  return (
    <section className="bg-background pb-20 sm:pb-24">
      <div className="container mx-auto px-4">
        {/* El taller */}
        <Revelar className="grid items-center gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-12 lg:gap-20">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl bg-purple-50 dark:bg-white/5">
            <Image
              src="/taller-canasta.webp"
              alt="Amigurumis de Mautik en una canasta: oso con gorro, panda, vaquita y husky tejidos a mano"
              fill
              quality={80}
              sizes="(max-width: 768px) 100vw, 45vw"
              className="object-cover"
            />
          </div>

          <div>
            <h2 className="font-display text-3xl font-bold leading-tight text-purple-900 dark:text-purple-100 md:text-4xl lg:text-5xl">
              Tejido en La Chorrera, punto por punto
            </h2>
            <ul className="mt-7 space-y-4 text-base text-gray-700 dark:text-purple-100/80 sm:text-lg">
              <li className="flex gap-3">
                <Hand className="mt-1 h-5 w-5 shrink-0 text-purple-700 dark:text-purple-300" aria-hidden />
                Cada pieza se teje a mano, por eso no hay dos iguales.
              </li>
              <li className="flex gap-3">
                <Package className="mt-1 h-5 w-5 shrink-0 text-purple-700 dark:text-purple-300" aria-hidden />
                Lo que está en stock sale en 1 a 3 días hábiles.
              </li>
              <li className="flex gap-3">
                <Clock className="mt-1 h-5 w-5 shrink-0 text-purple-700 dark:text-purple-300" aria-hidden />
                Por encargo, de 1 a 2 semanas según el tamaño.
              </li>
            </ul>

            <div className="mt-8 flex items-center gap-4 border-t border-purple-100 pt-6 dark:border-white/10">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full">
                <Image src="/estefani.webp" alt="Estéfani Torres" fill sizes="64px" className="object-cover" />
              </div>
              <div>
                <p className="font-semibold text-purple-900 dark:text-purple-100">Lo teje Estéfani Torres, desde 2021</p>
                <Link
                  href="/about"
                  className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-purple-700 hover:text-purple-950 dark:text-purple-300 dark:hover:text-white"
                >
                  Su historia <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </Revelar>

        {/* Encargos */}
        <Revelar className="mt-20 overflow-hidden rounded-3xl bg-[#2E1065] px-6 py-10 text-white sm:mt-24 sm:px-10 sm:py-12 lg:px-14">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center lg:gap-14">
            <div>
              <h2 className="font-display text-3xl font-bold leading-tight sm:text-4xl">
                ¿Tu personaje favorito, en tus colores?
              </h2>
              <p className="mt-3 max-w-sm text-purple-100/85">Si no está en la tienda, se teje para ti.</p>
            </div>

            <div>
              <ul className="grid gap-4 sm:grid-cols-3 sm:gap-6">
                {[
                  { Icono: MessageCircle, texto: "Nos escribes tu idea o una foto" },
                  { Icono: Tag, texto: "Te decimos precio y plazo" },
                  { Icono: Gift, texto: "Se teje y te llega en 1 a 2 semanas" },
                ].map(({ Icono, texto }) => (
                  <li key={texto} className="flex items-start gap-3 sm:flex-col sm:gap-2">
                    <Icono className="mt-0.5 h-5 w-5 shrink-0 text-[#F0ABFC]" aria-hidden />
                    <span className="text-purple-50">{texto}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href={enlaceWhatsapp("¡Hola Mautik! Quiero un encargo personalizado: ")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#F3E8FF] px-7 font-semibold text-[#2E1065] transition-colors hover:bg-[#E9D5FF]"
                >
                  <MessageCircle className="h-4 w-4" /> Pedir por WhatsApp
                </a>
                <a
                  href={MARCA.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center px-2 font-medium text-purple-100 hover:text-white"
                >
                  o escríbenos en Instagram
                </a>
              </div>
            </div>
          </div>
        </Revelar>
      </div>
    </section>
  )
}
