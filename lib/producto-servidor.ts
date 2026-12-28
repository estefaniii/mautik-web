import { cache } from "react";
import { prisma } from "@/lib/db";

/**
 * Producto leído del lado del servidor, una sola vez por petición.
 *
 * El layout de la ficha (metadatos y JSON-LD) y la página (primer pintado)
 * piden el mismo producto: con `cache` de React la consulta a Neon se hace una
 * sola vez. Si la base no contesta devuelve null y la ficha cae a su carga en
 * el navegador, como antes.
 */
export const productoServidor = cache(async (id: string) => {
  try {
    return await prisma.product.findUnique({ where: { id } });
  } catch {
    return null;
  }
});
