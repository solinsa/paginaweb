'use client'
/* eslint-disable @next/next/no-html-link-for-pages -- los enlaces de categoría usan <a> + pushState a propósito: con <Link>, Next no regresa de /blog?categoria=… a /blog porque la página es estática. */
import Link from 'next/link'
import type {MouseEvent} from 'react'
import type {BlogPostSummary} from '@/lib/blog'

type Props = {posts: BlogPostSummary[]; categories: string[]; categoria?: string}

// /blog es estática: el filtro solo cambia ?categoria= en el navegador
// (useSearchParams lo detecta), sin pedir la página otra vez al servidor.
function filtrar(event: MouseEvent<HTMLAnchorElement>) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  window.history.pushState(null, '', event.currentTarget.getAttribute('href'))
  document.getElementById('categorias')?.scrollIntoView()
}

// Lista de publicaciones con navegación por categoría (mismo marcado que antes).
export function BlogList({posts, categories, categoria}: Props) {
  return <><nav id="categorias" className="row responsive" aria-label="Categorías del blog"><a href="/blog#categorias" onClick={filtrar}>Todas</a>{categories.map(category=><a key={category} aria-current={categoria===category?'page':undefined} href={`/blog?categoria=${encodeURIComponent(category)}#categorias`} onClick={filtrar}>{category}</a>)}</nav><div className="grid-3">{posts.filter(post=>!categoria || post.category===categoria).map(post=><Link className="card" href={`/blog/${post.slug}`} key={post.slug}><span className="badge">{post.category}</span><h4>{post.title}</h4><p>{post.summary}</p><span className="caps">{post.date} · {post.readTime}</span></Link>)}</div></>
}
