import {revalidatePath, revalidateTag} from 'next/cache'
import {type NextRequest, NextResponse} from 'next/server'
import {parseBody} from 'next-sanity/webhook'

type WebhookPayload = {_type?: string; slug?: string}

// Sanity llama a esta ruta al publicar, editar o borrar un post o una categoría
// (webhook firmado con SANITY_REVALIDATE_SECRET). Vence la caché del blog para
// que el cambio se vea en la siguiente visita, sin esperar la revalidación de 1 h.
export async function POST(req: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET
  if (!secret) {
    return NextResponse.json({message: 'SANITY_REVALIDATE_SECRET no está configurado'}, {status: 500})
  }

  const {isValidSignature, body} = await parseBody<WebhookPayload>(req, secret)
  if (!isValidSignature) {
    return NextResponse.json({message: 'Firma inválida'}, {status: 401})
  }

  // Datos en caché con la etiqueta 'blog' (lib/blog.ts y lib/sanity/queries.ts).
  revalidateTag('blog', {expire: 0})
  // Páginas ya generadas: /blog, cada /blog/[slug] (incluye 404 en caché de posts nuevos) y categorías.
  revalidatePath('/blog', 'layout')
  revalidatePath('/sitemap.xml')

  return NextResponse.json({revalidated: true, type: body?._type ?? null, slug: body?.slug ?? null})
}
