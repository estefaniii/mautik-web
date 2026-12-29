"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import Image from "next/image"
import type { Product } from "@/types/product"
import { Share2, Minus, Plus, ShoppingCart, Check, ChevronDown, Truck, MapPin, RotateCcw, ShieldCheck, MessageCircle } from "lucide-react"
import VisorZoom from "@/components/producto/visor-zoom"
import { enlaceWhatsapp } from "@/lib/contacto"
import ProductCard from "@/components/product-card"
import { useToast } from "@/hooks/use-toast"
import { useCart } from "@/context/cart-context"
import { useAuth } from "@/context/auth-context"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import ProductRecommendations from "@/components/product-recommendations"
import { Skeleton } from "@/components/ui/skeleton"

// Tipo para productos de la API
interface ApiProduct {
  id: string
  name: string
  description: string
  price: number
  originalPrice?: number
  category: string
  images: string[]
  stock: number
  featured?: boolean
  isNew?: boolean
  specifications?: Record<string, any>
  sku?: string
  discount?: number
}

function mapearProducto(apiProduct: ApiProduct): Product {
  return {
    id: apiProduct.id,
    name: apiProduct.name,
    price: apiProduct.price,
    originalPrice: typeof apiProduct.originalPrice === 'number' ? apiProduct.originalPrice : apiProduct.price,
    description: typeof apiProduct.description === 'string' ? apiProduct.description : '',
    images: Array.isArray(apiProduct.images) && apiProduct.images.length > 0 ? apiProduct.images : ['/placeholder.jpg'],
    category: typeof apiProduct.category === 'string' ? apiProduct.category : '',
    stock: typeof apiProduct.stock === 'number' ? apiProduct.stock : 0,
    featured: apiProduct.featured || false,
    isNew: apiProduct.isNew || false,
    discount: apiProduct.discount || 0, // Usar el descuento manual configurado
    attributes: apiProduct.specifications ? Object.entries(apiProduct.specifications).map(([key, value]) => ({
      name: key.charAt(0).toUpperCase() + key.slice(1),
      value: String(value)
    })) : [],
    details: apiProduct.specifications ? Object.entries(apiProduct.specifications).map(([key, value]) => ({
      name: key.charAt(0).toUpperCase() + key.slice(1),
      value: String(value)
    })) : [],
    sku: typeof apiProduct.sku === 'string' ? apiProduct.sku : '',
  }
}

// Función para limpiar referencias a productos eliminados del localStorage

interface FichaProps {
  productId: string
  /** Producto ya leído en el servidor: la foto y el precio pintan sin esperar al fetch. */
  inicial?: ApiProduct | null
}

export default function FichaCliente({ productId, inicial }: FichaProps) {
  const router = useRouter()
  const { toast } = useToast()
  const { addToCart } = useCart()
  const { user } = useAuth()

  const [quantity, setQuantity] = useState(1)
  const [anadido, setAnadido] = useState(false)
  const [selectedImage, setSelectedImage] = useState(0)
  const [product, setProduct] = useState<Product | null>(() => (inicial ? mapearProducto(inicial) : null))
  const [loading, setLoading] = useState(!inicial)
  const [error, setError] = useState<string | null>(null)
  const [stockMessage, setStockMessage] = useState<string | null>(null)
  const prevStockRef = useRef(product?.stock || 0)

  // Función para mapear productos de la API al formato esperado
  const mapApiProductToProduct = mapearProducto

  const cleanDeletedProductReferences = (deletedProductId: string) => {
    try {
      // Limpiar de favoritos
      const user = JSON.parse(localStorage.getItem('mautik_user') || '{}')
      const favoritesKey = user.id ? `mautik_favorites_${user.id}` : 'mautik_favorites_temp'
      const favorites = JSON.parse(localStorage.getItem(favoritesKey) || '[]')
      const cleanedFavorites = favorites.filter((fav: any) => fav.id !== deletedProductId)
      localStorage.setItem(favoritesKey, JSON.stringify(cleanedFavorites))

      // Limpiar del carrito
      const cartKey = user.id ? `mautik_cart_${user.id}` : 'mautik_cart_temp'
      const cart = JSON.parse(localStorage.getItem(cartKey) || '[]')
      const cleanedCart = cart.filter((item: any) => item.id !== deletedProductId)
      localStorage.setItem(cartKey, JSON.stringify(cleanedCart))

    } catch (error) {
      console.error('Error cleaning localStorage references:', error)
    }
  }

  // Cargar producto específico y productos relacionados
  useEffect(() => {
    let isMounted = true

    const fetchProduct = async () => {
      // Ya vino del servidor: no hace falta pedirlo otra vez.
      if (inicial) return
      try {
        if (!isMounted) return
        
        setLoading(true)
        setError(null)
        
        const response = await fetch(`/api/products/${productId}`)
        
        if (!isMounted) return
        
        if (!response.ok) {
          if (response.status === 404) {
            cleanDeletedProductReferences(productId)
            setError("Producto no encontrado")
            setLoading(false)
            return
          }
          /*
            503 = la base no contesta. NO se limpia la referencia del producto
            ni se dice "no encontrado": la pieza existe, lo que falla es la
            tienda. Decirle a la clienta que el producto no existe cuando en
            realidad es un problema nuestro la manda a buscar a otro lado.
          */
          if (response.status === 503) {
            setError("La tienda está con un problema técnico. Vuelve a intentarlo en unos minutos.")
            setLoading(false)
            return
          }
          throw new Error(`HTTP error! status: ${response.status}`)
        }
        
        const data = await response.json()
        
        if (!isMounted) return
        
        if (!data || !data.product) {
          throw new Error("No data received")
        }
        
        const mappedProduct = mapApiProductToProduct(data.product)
        setProduct(mappedProduct)
        
        // Fetch related products
      } catch (error) {
        if (!isMounted) return
        let errorToUse = error instanceof Error ? error : new Error(typeof error === 'string' ? error : JSON.stringify(error));
        console.error("❌ Fetch error details:", errorToUse)
        if (errorToUse instanceof Error && errorToUse.message === 'NEXT_NOT_FOUND') {
          cleanDeletedProductReferences(productId)
          setError("Producto no encontrado")
        } else {
          setError("Error al cargar el producto")
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchProduct()

    return () => {
      isMounted = false
    }
  }, [productId, inicial])

  // Polling para actualizar stock cada 20 segundos
  useEffect(() => {
    /*
      Sondeo de stock cada 2 minutos y SOLO con la pestaña a la vista.

      Antes era cada 20 segundos y seguía corriendo con la pestaña de fondo:
      una clienta que dejaba el carrito abierto toda la tarde generaba 180
      consultas por hora, por cada producto del carrito. En el plan gratis de
      Neon eso se paga en horas de base despierta, que es justo lo que agotó
      la cuota y tumbó la tienda. Dos minutos alcanza de sobra para avisar que
      algo se agotó.
    */
    const interval = setInterval(async () => {
      if (typeof document !== 'undefined' && document.hidden) return
      try {
        if (!product) return
        const res = await fetch(`/api/products/${product.id}`)
        if (res.ok) {
          const data = await res.json()
          const stockNuevo = data.product?.stock ?? data.stock
          if (typeof stockNuevo === 'number' && stockNuevo !== product.stock) {
            data.stock = stockNuevo
            setProduct((prev: any) => ({ ...prev, stock: data.stock }))
            if (data.stock < prevStockRef.current) {
              setStockMessage('El stock ha bajado, actualiza tu selección.')
            }
            prevStockRef.current = data.stock
          }
        }
      } catch {}
    }, 120000)
    return () => clearInterval(interval)
  }, [product?.id, product?.stock])

  // Validar stock antes de añadir al carrito o comprar
  const fetchLatestStock = async () => {
    if (!product) return 0
    const res = await fetch(`/api/products/${product.id}`)
    if (res.ok) {
      const data = await res.json()
      if (typeof data.product?.stock === 'number') data.stock = data.product.stock
      if (typeof data.stock === 'number') {
        if (data.stock !== product.stock) {
          setProduct((prev: any) => ({ ...prev, stock: data.stock }))
          if (data.stock < quantity) {
            setQuantity(data.stock)
            setStockMessage('El stock ha cambiado, ajustamos tu selección.')
          }
          return data.stock
        }
        return data.stock
      }
    }
    return product.stock
  }

  const handleAddToCartWithStockCheck = async () => {
    const latestStock = await fetchLatestStock()
    if (latestStock < quantity) {
      setStockMessage('No hay suficiente stock disponible.')
      return
    }
    setStockMessage(null)
    handleAddToCart()
  }

  const handleBuyNowWithStockCheck = async () => {
    const latestStock = await fetchLatestStock()
    if (latestStock < quantity) {
      setStockMessage('No hay suficiente stock disponible.')
      return
    }
    setStockMessage(null)
    handleBuyNow()
  }

  if (loading) {
    return (
      <div className="bg-background min-h-screen py-8">
        <div className="container mx-auto px-4">
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="md:flex">
              <div className="md:w-1/2 p-6">
                <Skeleton className="h-[400px] w-full mb-4" />
                <div className="flex gap-2">
                  {[...Array(4)].map((_, i) => (
                    <Skeleton key={i} className="h-20 w-20" />
                  ))}
                </div>
              </div>
              <div className="md:w-1/2 p-6">
                <Skeleton className="h-8 w-3/4 mb-4" />
                <Skeleton className="h-6 w-1/2 mb-4" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-3/4 mb-6" />
                <Skeleton className="h-12 w-full mb-4" />
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="bg-background min-h-screen py-8">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-purple-50 mb-4">{error || "Producto no encontrado"}</h1>
            <p className="text-gray-600 dark:text-purple-100/70 mb-6">El producto que buscas no existe o ha sido eliminado.</p>
            <Button onClick={() => router.push('/shop')}>
              Volver a la tienda
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const requireAuth = () => {
    if (!user) {
      toast({
        title: "Inicia sesión",
        description: "Debes iniciar sesión para continuar.",
        variant: "destructive",
      })
      router.push(`/login?callbackUrl=/product/${product.id}`)
      return false
    }
    return true
  }

  /*
    Agregar al carrito no pide sesión: antes te sacaba a /login en el acto,
    que es la forma más rápida de perder una venta. La sesión se pide en el
    checkout, que es donde hace falta de verdad.
  */
  const handleAddToCart = () => {
    addToCart({
      ...product,
      quantity,
      attributes: product.attributes || [],
      stock: product.stock,
    })

    toast({
      title: "Producto añadido",
      description: `${product.name} se ha añadido a tu carrito.`,
    })
    setAnadido(true)
    window.setTimeout(() => setAnadido(false), 1800)
  }

  const compartir = async () => {
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title: `${product.name} · Mautik`, url })
        return
      }
      await navigator.clipboard.writeText(url)
      toast({ title: "Enlace copiado", description: "Ya puedes pegarlo donde quieras." })
    } catch {
      /* La clienta cerró el menú de compartir: no es un error. */
    }
  }

  const categoriaBaja = (product.category || "").toLowerCase()
  const esBisuteria = ["pulseras", "collares", "anillos", "aretes"].includes(categoriaBaja)
  const cuidados = esBisuteria
    ? [
        "Quítatela para bañarte, nadar o hacer ejercicio.",
        "Ponte el perfume y la crema antes, no encima de la pieza.",
        "Guárdala seca y separada de otras para que no se enrede.",
      ]
    : [
        "Lávala a mano con agua fría y jabón suave, sin restregar.",
        "Sécala acostada y a la sombra. Nada de secadora.",
        "Los ojos y detalles son piezas pequeñas: lejos de bebés menores de 3 años.",
      ]
  const enlaceEncargo = enlaceWhatsapp(
    `¡Hola Mautik! Me gusta «${product.name}» y la quiero personalizada (color o tamaño): `
  )


  const handleBuyNow = () => {
    if (!requireAuth()) return
    addToCart({
      ...product,
      quantity,
      attributes: product.attributes || [],
      stock: product.stock,
    })
    router.push("/cart")
  }

  const incrementQuantity = () => {
    setQuantity((prev) => (prev < product.stock ? prev + 1 : prev))
  }

  const decrementQuantity = () => {
    if (quantity > 1) {
      setQuantity((prev) => prev - 1)
    }
  }

  return (
    <>
      <div className="bg-background min-h-screen py-8">
        <div className="container mx-auto px-4">
          {/* Breadcrumbs */}
          <Breadcrumb className="mb-6">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/">Inicio</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="/shop">Tienda</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href={`/shop?category=${product.category}`}>{product.category}</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink className="text-purple-800 font-medium">{product.name}</BreadcrumbLink>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          {/*
            Misma superficie y mismas esquinas que las tarjetas de la tienda.
            Antes era `bg-white dark:bg-card` con `rounded-lg`: en modo
            oscuro quedaba de un gris azulado distinto al resto y las esquinas
            no coincidian con nada mas de la app.
          */}
          <div className="overflow-hidden rounded-3xl bg-card shadow-[0_2px_16px_rgba(24,10,48,0.10)] ring-1 ring-purple-100/70 dark:ring-purple-300/15">
            <div className="md:flex">
              {/* Product Images */}
              <div className="md:w-1/2 p-6">
                {/*
                  Proporcion 3:4, la misma en la que estan tomadas todas las
                  fotos, con `object-cover`: asi la pieza llena el cuadro sin
                  recortarse. Antes era una caja fija de 400px de alto con
                  `object-contain`, o sea la pieza chica y flotando en el
                  medio con franjas vacias a los lados.
                */}
                <VisorZoom
                  fotos={product.images}
                  indice={selectedImage}
                  onCambiar={setSelectedImage}
                  alt={
                    product.images.length > 1
                      ? `${product.name}, vista ${selectedImage + 1} de ${product.images.length}`
                      : product.name
                  }
                >
                  {product.isNew && (
                    <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-[#F3E8FF] px-3 py-1 text-xs font-semibold text-[#2E1065]">Nuevo</span>
                  )}
                  {(product.discount ?? 0) > 0 && (
                    <span className="pointer-events-none absolute right-4 top-4 rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white">-{product.discount ?? 0}%</span>
                  )}
                </VisorZoom>

                {/*
                  Miniaturas: solo si hay más de una foto. Con una sola se
                  dibujaba igual un botón suelto debajo de la imagen, que no
                  hacía nada y parecía un error.
                */}
                {product.images.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Fotos del producto">
                    {product.images.map((image, index) => (
                      <button
                        key={image || index}
                        type="button"
                        onClick={() => setSelectedImage(index)}
                        aria-pressed={selectedImage === index}
                        aria-label={`Ver foto ${index + 1} de ${product.images.length}`}
                        className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition-colors ${
                          selectedImage === index
                            ? "border-purple-800 dark:border-purple-400"
                            : "border-gray-200 hover:border-purple-300 dark:border-white/10"
                        }`}
                      >
                        <Image
                          src={image || "/placeholder.jpg"}
                          alt=""
                          fill
                          className="object-cover"
                          sizes="80px"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Details */}
              <div className="md:w-1/2 p-6 md:p-8">
                <div className="flex justify-between items-start">
                  <div>
                    <h1 className="font-display text-3xl font-bold text-purple-900 dark:text-purple-200 mb-2">{product.name}</h1>
                    {/*
                      Etiquetas en pastilla, las mismas que en la tarjeta de la
                      tienda: la clienta viene de ahi y encuentra lo mismo.
                    */}
                    <div className="mb-1 flex flex-wrap gap-1.5">
                      {product.category && (
                        <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-medium text-purple-900 dark:bg-purple-400/15 dark:text-purple-100">
                          {product.category.charAt(0).toUpperCase() + product.category.slice(1).toLowerCase()}
                        </span>
                      )}
                      {/* "Hecho a mano" salía en todos los productos sin
                          distinguir ninguno; se quitó también acá para que las
                          dos vistas digan lo mismo. Queda el origen, que sí
                          aporta. */}
                      <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-medium text-purple-900 dark:bg-purple-400/15 dark:text-purple-100">
                        La Chorrera, Panamá
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={compartir}
                      title="Compartir"
                      aria-label="Compartir esta pieza"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-purple-800 transition-colors hover:bg-purple-50 dark:text-purple-200 dark:hover:bg-white/10"
                    >
                      <Share2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div className="my-6">
                  <div className="flex items-baseline gap-2 mb-4">
                    {(product.discount ?? 0) > 0 ? (
                      <>
                        <span className="text-3xl font-bold text-purple-800">
                          ${(product.price * (1 - (product.discount ?? 0) / 100)).toFixed(2)}
                        </span>
                        <span className="text-xl text-gray-500 line-through">${product.price.toFixed(2)}</span>
                      </>
                    ) : (
                      <span className="text-3xl font-bold text-purple-800">${product.price.toFixed(2)}</span>
                    )}
                  </div>
                  <p className="text-gray-700 dark:text-purple-100/80 mb-6">{product.description}</p>

                  {/* Product Attributes */}
                  <div className="space-y-4 mb-6">
                    {product.attributes && product.attributes.length > 0 && (
                      <ul>
                        {product.attributes.map((attr: { name: string; value: string }) => (
                          <li key={attr.name}>{attr.name}: {attr.value}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Quantity Selector */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-6">
                    <span className="font-medium text-gray-700 dark:text-purple-100/80">Cantidad:</span>
                    <div className="flex items-center rounded-full border border-gray-300 dark:border-white/15">
                      <button
                        onClick={decrementQuantity}
                        aria-label="Quitar una"
                        className="inline-flex h-11 w-11 items-center justify-center text-purple-800 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-800/30 transition-colors"
                        disabled={quantity <= 1 || product.stock === 0}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-8 px-2 text-center text-gray-900 dark:text-purple-50" aria-live="polite">{quantity}</span>
                      <button
                        onClick={incrementQuantity}
                        aria-label="Agregar una"
                        className="inline-flex h-11 w-11 items-center justify-center text-purple-800 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-800/30 transition-colors"
                        disabled={quantity >= product.stock || product.stock === 0}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <span className="text-sm text-gray-500 dark:text-purple-100/60">{product.stock} disponibles</span>
                    {/*
                      El aviso, solo cuando de verdad se toca el techo y hay
                      más de una unidad. Antes la condicion era
                      `quantity >= product.stock`, que con stock 1 se cumple en
                      cuanto se abre la ficha: las piezas únicas salían con un
                      texto rojo de error sin que nadie hubiera tocado nada.
                    */}
                    {product.stock === 1 ? (
                      <span className="ml-2 rounded-full bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-800 dark:bg-purple-400/15 dark:text-purple-200">
                        Pieza única
                      </span>
                    ) : quantity >= product.stock ? (
                      <span className="ml-2 text-xs text-amber-600 dark:text-amber-400">
                        Es todo lo que queda
                      </span>
                    ) : null}
                  </div>

                  {/* Mensaje de stock actualizado */}
                  {stockMessage && (
                    <div className="text-xs text-red-500 mb-2">{stockMessage}</div>
                  )}

                  {/* Action Buttons: lado a lado solo cuando la columna tiene ancho (lg) */}
                  <div className="flex flex-col gap-3 lg:flex-row">
                    <Button
                      onClick={handleAddToCartWithStockCheck}
                      className={`h-12 flex-1 rounded-full bg-purple-800 text-base hover:bg-purple-900 ${anadido ? "boton-anadido" : ""}`}
                      disabled={product.stock === 0}
                    >
                      {anadido ? (
                        <><Check className="mr-2 h-5 w-5" /> Añadido</>
                      ) : (
                        <><ShoppingCart className="mr-2 h-5 w-5" /> Añadir al carrito</>
                      )}
                    </Button>
                    <Button
                      onClick={handleBuyNowWithStockCheck}
                      variant="outline"
                      className="h-12 flex-1 rounded-full border-purple-800 text-base text-purple-800 transition-colors hover:bg-purple-100 dark:border-purple-300 dark:text-purple-300 dark:hover:bg-purple-800/30"
                      disabled={product.stock === 0}
                    >
                      Comprar ahora
                    </Button>
                  </div>

                  {/* Encargo: la misma pieza a su gusto, por WhatsApp con el nombre ya escrito. */}
                  <a
                    href={enlaceEncargo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 flex min-h-11 items-center gap-2 text-sm font-medium text-purple-800 hover:text-purple-950 dark:text-purple-200 dark:hover:text-white"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    {product.stock === 0 ? "Se agotó. Pídela por encargo" : "¿En otro color o tamaño? Pídela a tu gusto"}
                  </a>

                  {/* Confianza: iconos sin recuadro, con el detalle en el tooltip. */}
                  <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-purple-100 pt-5 text-sm text-gray-700 dark:border-white/10 dark:text-purple-100/80">
                    <li className="flex items-center gap-2" title="Uno Express a todo Panamá, desde $6.50">
                      <Truck className="h-4 w-4 shrink-0 text-purple-700 dark:text-purple-300" aria-hidden /> Envío a todo Panamá
                    </li>
                    <li className="flex items-center gap-2" title="Entrega personal en La Chorrera por $1.50">
                      <MapPin className="h-4 w-4 shrink-0 text-purple-700 dark:text-purple-300" aria-hidden /> La Chorrera $1.50
                    </li>
                    <li className="flex items-center gap-2" title="Paga con PayPal, también con tarjeta sin cuenta">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-purple-700 dark:text-purple-300" aria-hidden /> Pago seguro
                    </li>
                    <li className="flex items-center gap-2" title="Cambios y devoluciones en 14 días, salvo encargos personalizados">
                      <RotateCcw className="h-4 w-4 shrink-0 text-purple-700 dark:text-purple-300" aria-hidden /> Cambios en 14 días
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Desplegables: cuidados, envío y detalles. La descripción ya está arriba. */}
            <div className="divide-y divide-purple-100 border-t border-purple-100 px-6 dark:divide-white/10 dark:border-white/10 md:px-8">
              <details className="desplegable group py-1" open>
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold text-purple-900 dark:text-purple-100">
                  Cómo cuidarla <ChevronDown className="h-5 w-5" aria-hidden />
                </summary>
                <div className="pb-4">
                  <ul className="space-y-1.5 text-gray-700 dark:text-purple-100/80">
                    {cuidados.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              </details>
              <details className="desplegable group py-1">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold text-purple-900 dark:text-purple-100">
                  Envío y cambios <ChevronDown className="h-5 w-5" aria-hidden />
                </summary>
                <div className="pb-4 text-gray-700 dark:text-purple-100/80">
                  <ul className="space-y-1.5">
                    <li>Si está en stock, sale en 1 a 3 días hábiles.</li>
                    <li>Uno Express a todo Panamá, desde $6.50. En La Chorrera, entrega personal por $1.50.</li>
                    <li>Cambios y devoluciones en 14 días. Los encargos personalizados no tienen devolución.</li>
                  </ul>
                </div>
              </details>
              {product.details && product.details.length > 0 && (
                <details className="desplegable group py-1">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold text-purple-900 dark:text-purple-100">
                    Detalles <ChevronDown className="h-5 w-5" aria-hidden />
                  </summary>
                  <div className="grid gap-2 pb-4 md:grid-cols-2">
                    {product.details.map((detail, index) => (
                      <div key={index} className="flex">
                        <span className="w-32 font-medium text-gray-700 dark:text-purple-100/80">{detail.name}:</span>
                        <span className="text-gray-600 dark:text-purple-100/60">{detail.value}</span>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          </div>

          <ProductRecommendations category={product.category} excludeId={String(product.id)} />
        </div>
      </div>
    </>
  )
}
