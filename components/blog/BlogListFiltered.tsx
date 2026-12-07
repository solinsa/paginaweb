'use client'
import {useSearchParams} from 'next/navigation'
import type {BlogPostSummary} from '@/lib/blog'
import {BlogList} from './BlogList'

// Lee ?categoria= en el navegador para que /blog pueda servirse como página estática.
export function BlogListFiltered({posts, categories}: {posts: BlogPostSummary[]; categories: string[]}) {
  const categoria = useSearchParams().get('categoria') ?? undefined
  return <BlogList posts={posts} categories={categories} categoria={categoria}/>
}
