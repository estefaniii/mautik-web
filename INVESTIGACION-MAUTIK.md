# Investigación: qué tienen las mejores tiendas artesanales y Mautik no (28-dic-2026)

## Fuentes revisadas

| Marca | URL | Qué tomar |
|---|---|---|
| Wool and the Gang | https://www.woolandthegang.com | Franja de confianza (envío, pago seguro), centro de contenido con la historia de la marca |
| We Are Knitters | https://www.weareknitters.com | Nivel y horas en cada tarjeta («Easy 12h»), segunda foto al pasar el mouse, carrito con textos claros sobre envío |
| Lilleliis (amigurumi) | https://www.lilleliis.com | Página de encargos con plazo claro (2 a 5 semanas), bio «Who am I?», cifras verdaderas desde 2009 |
| Pica Pau / Yan Schenkel | https://www.picapauyan.com | Bio en primera persona, primeros planos cálidos de los personajes |
| Coutumes (Awwwards) | https://www.coutumes.com | Material en la tarjeta, agotado visible con «Notify me», garantía y devoluciones en carrito y pie, páginas de oficio |
| Almada Label (Awwwards) | https://almadalabel.com | «Material & Care» y «Our Production», carrito vacío que lleva a piezas clave |
| Polène (Awwwards) | https://www.polene-paris.com | Foto girada en la tarjeta, video corto arriba en la ficha, envío y devoluciones en el pie |
| Google, datos de producto | https://developers.google.com/search/docs/appearance/structured-data/merchant-listing | Product + Offer con `shippingDetails` (tarifa, destino, `handlingTime`) y `hasMerchantReturnPolicy` |

No cargaron: Lauren Aston Designs (no respondió), Etsy y Jellycat (bloquean robots). Tumbleweed Lane no existe con ese nombre.

## Lo que Mautik no tenía

1. **Zoom de textura** en la ficha: el punto del tejido es lo que justifica el precio.
2. **Cuidados** por tipo de pieza (tejido o bisutería).
3. **Encargo personalizado** con pasos y plazo claros, y un botón con el nombre del producto ya escrito.
4. **«Hecho por»** en la portada: quién teje y desde cuándo.
5. **Confianza junto al botón de compra**: envío, entrega local, pago y cambios.
6. **Datos estructurados completos**: tarifa de envío, tiempo de preparación y política de devoluciones.
7. **Ficha rápida**: la foto aparecía a los 4,2 s en celular porque se pedía por fetch.

## Implementado el 28-dic-2026

- Ficha leída en el servidor (`app/product/[id]/page.tsx` + `ficha-cliente.tsx`): la foto viene en el HTML.
- `components/producto/visor-zoom.tsx`: zoom 2,2× que sigue el cursor; en celular, toque para acercar y deslizar para cambiar de foto.
- Desplegables «Cómo cuidarla», «Envío y cambios» y «Detalles» en lugar de las pestañas que repetían la descripción.
- Fila de confianza con iconos sin recuadro y tooltip; enlace de encargo por WhatsApp; botón «Compartir» que ahora funciona; botón de carrito que confirma «Añadido».
- Portada: `components/taller-encargos.tsx` (taller, Estéfani desde 2021, encargos en 3 pasos), sin pastillas ni «BUSCA POR».
- JSON-LD con envío $6.50, preparación de 1 a 3 días y devoluciones en 14 días (datos de `lib/shipping.ts` y términos).
- Drawer móvil que entra entero con la curva de panel (patrón de Luma) y velo que se funde.
- Todo respeta `prefers-reduced-motion`.

## Para después (necesita material de Estéfani)

- Foto macro del punto y video corto del tejido para las fichas estrella.
- Horas de tejido por pieza («~6 h») como etiqueta en la tarjeta: hace falta el dato real de cada producto.
- Galería de clientas usando sus piezas (con permiso), en lugar de reseñas.
- «Avísame cuando vuelva» en piezas agotadas.
