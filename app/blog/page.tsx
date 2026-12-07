import type {Metadata} from 'next'
import {PageHero} from '@/components/PrototypePages'
import {Suspense} from 'react'
import {getBlogPostSummaries} from '@/lib/blog'
import {BlogList} from '@/components/blog/BlogList'
import {BlogListFiltered} from '@/components/blog/BlogListFiltered'

export const metadata:Metadata={title:'Blog técnico de cromatografía | SOLINSA',description:'Métodos, mantenimiento, consumibles y cumplimiento explicados por ingenieros de aplicaciones y servicio.'}

export const revalidate = 3600

export default async function Page(){const posts=await getBlogPostSummaries(); const categories=[...new Set(posts.map(post=>post.category))]; return <><PageHero crumb="Conocimiento" eyebrow="Blog técnico" title="Notas técnicas escritas por quien da el servicio." lead="Métodos, mantenimiento, consumibles y cumplimiento. Lo que resolvemos en laboratorios reales, explicado para que puedas aplicarlo en el tuyo."/><section className="section tint"><div className="container stack-lg"><div className="row between responsive"><h2>Publicaciones recientes</h2><a className="text-link" href="#categorias">Ver todas las categorías →</a></div><Suspense fallback={<BlogList posts={posts} categories={categories}/>}><BlogListFiltered posts={posts} categories={categories}/></Suspense></div></section><section className="section dark"><div className="container row between responsive"><div className="stack"><h2>Cuéntanos el síntoma y el modelo. Respondemos con criterio técnico.</h2><p className="lead">Respuesta técnica en menos de 2 horas en horario laboral.</p></div><a className="btn btn-wa" href="https://wa.me/522201432743">Escríbenos por WhatsApp</a></div></section></>}
