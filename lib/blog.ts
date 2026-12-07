import {unstable_cache} from 'next/cache'
import {client, urlFor} from './sanity/client'

type Span = {text?: string; marks?: string[]}

type SanityPost = {
  _id: string
  title: string
  slug: {current: string}
  excerpt?: string
  mainImage?: any // eslint-disable-line @typescript-eslint/no-explicit-any
  publishedAt: string
  categories?: {title: string}[]
  body?: any[] // eslint-disable-line @typescript-eslint/no-explicit-any
}

type SanityBlock = {_type: string; style?: string; children?: Span[]; rows?: {cells?: string[]}[]}

export type BlogTable = {rows: string[][]}

export type BlogSection = {
  heading: string
  text: string
  boldText?: string[]
  image?: string
  imageAlt?: string
  table?: BlogTable
}

export type BlogPost = {
  slug: string
  category: string
  title: string
  summary: string
  date: string
  readTime: string
  image?: string
  imageAlt?: string
  sections: BlogSection[]
}

const BLOCK_SCHEDULE = '[300, 80, 40, 40, 20]'

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-MX', {day: 'numeric', month: 'long', year: 'numeric'})
}

export function estimateReadTime(sections: BlogSection[]): string {
  const words = sections.reduce((total, section) => total + section.text.split(/\s+/).filter(Boolean).length, 0)
  return `${Math.max(1, Math.round(words / 200))} min`
}

function spansToText(spans: Span[] = []): string {
  return spans.map(span => span.text || '').join('')
}

// Collapses portable text into heading/paragraph sections so the existing
// page components can keep rendering the same shape.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toSections(body: any[] = []): BlogSection[] {
  const blocks = body as SanityBlock[]
  const sections: BlogSection[] = []
  let current: BlogSection | null = null

  const push = (text: string, bold: string[] = []) => {
    if (!text.trim()) return
    if (!current) {
      current = {heading: 'Introducción', text: ''}
      sections.push(current)
    }
    current.text = current.text ? `${current.text}\n\n${text}` : text
    if (bold.length) current.boldText = [...(current.boldText || []), ...bold]
  }

  for (const block of blocks) {
    if (block._type === 'block') {
      const text = spansToText(block.children)
      if (block.style && block.style.startsWith('h')) {
        current = {heading: text, text: ''}
        sections.push(current)
      } else {
        const bold = (block.children || []).filter(span => span.marks?.includes('strong') && span.text?.trim()).map(span => span.text as string)
        push(text, bold)
      }
    } else if (block._type === 'table') {
      if (!current) {
        current = {heading: 'Introducción', text: ''}
        sections.push(current)
      }
      current.table = {
        rows: (block.rows || []).map(row => row.cells || []),
      }
    }
  }
  return sections
}


// Caché compartida por todo el blog: se renueva cada hora y, con el webhook
// de Sanity, también al publicar (revalidateTag('blog')).
const BLOG_CACHE = {revalidate: 3600, tags: ['blog']}
const CATEGORIES = `"categories": coalesce(categories[]->{title}, [category->{title}])`

export type BlogPostSummary = Omit<BlogPost, 'sections'>

export type BlogSlug = {slug: string; publishedAt: string; updatedAt: string}

function toSummary(post: SanityPost, sections: BlogSection[]): BlogPostSummary {
  return {
    slug: post.slug.current,
    category: post.categories?.[0]?.title || 'Notas técnicas',
    title: post.title,
    summary: post.excerpt || sections[0]?.text.slice(0, 180) || '',
    date: formatDate(post.publishedAt),
    readTime: estimateReadTime(sections),
    image: post.mainImage ? urlFor(post.mainImage).width(1200).height(630).fit('crop').url() : undefined,
    imageAlt: post.title,
  }
}

// Lista del blog sin el cuerpo de cada post. Para calcular el resumen y el
// tiempo de lectura igual que antes se pide solo el texto de los bloques (sin
// tablas ni formato, que no cuentan) y se guarda en caché el resultado ya
// procesado, que pesa unos KB: Sanity se consulta como máximo una vez por hora.
export const getBlogPostSummaries = unstable_cache(
  async (): Promise<BlogPostSummary[]> => {
    const posts = await client.fetch<SanityPost[]>(`*[_type == "post" && defined(slug.current)] | order(publishedAt desc) {
      _id, title, slug, excerpt, mainImage, publishedAt, ${CATEGORIES},
      "body": body[_type == "block"]{_type, style, "children": children[]{text}}
    }`)
    return posts.map(post => toSummary(post, toSections(post.body || [])))
  },
  ['blog-post-summaries'],
  BLOG_CACHE,
)

// Un solo post con su cuerpo completo (~20 KB en lugar de todo el blog).
export async function getBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  const post = await client.fetch<SanityPost | null>(
    `*[_type == "post" && slug.current == $slug][0] {
      _id, title, slug, excerpt, mainImage, publishedAt, body, ${CATEGORIES}
    }`,
    {slug},
    {next: BLOG_CACHE},
  )
  if (!post) return null
  const sections = toSections(post.body || [])
  return {...toSummary(post, sections), sections}
}

// Solo slugs y fechas: para generateStaticParams y el sitemap.
export async function getBlogSlugs(): Promise<BlogSlug[]> {
  return client.fetch<BlogSlug[]>(
    `*[_type == "post" && defined(slug.current)] | order(publishedAt desc) {
      "slug": slug.current, publishedAt, "updatedAt": _updatedAt
    }`,
    {},
    {next: BLOG_CACHE},
  )
}

export {BLOCK_SCHEDULE}
