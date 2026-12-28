import FichaCliente from "./ficha-cliente"
import { productoServidor } from "@/lib/producto-servidor"

/**
 * La ficha se pinta con el producto ya leído en el servidor.
 *
 * Antes la página entera era un componente cliente que pedía el producto por
 * fetch al montar: en celular la foto principal aparecía a los 4,2 s (LCP)
 * porque primero bajaba el JavaScript, después se consultaba la API y recién
 * ahí se pedía la imagen. Ahora la foto viene en el HTML.
 *
 * Un producto oculto no se pasa: el componente lo pide a la API, que solo se
 * lo entrega a la administración.
 */
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const p = await productoServidor(id)
  const inicial =
    p && p.visible
      ? {
          id: p.id,
          name: p.name,
          description: p.description,
          price: p.price,
          originalPrice: p.originalPrice ?? undefined,
          category: p.category,
          images: p.images,
          stock: p.stock,
          featured: p.featured,
          isNew: p.isNew,
          sku: p.sku,
          discount: p.discount ?? 0,
        }
      : null

  return <FichaCliente productId={id} inicial={inicial} />
}

export const revalidate = 300
