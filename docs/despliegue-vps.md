# Despliegue de solinsa.mx en el VPS (Coolify Cloud)

> **Estado (07/12/2026):** en producción en el VPS. App Coolify `paginaweb` (uuid `vtixdyqco2waatavjmh6eexn`, proyecto Aplicaciones), auto-deploy en cada push a `main` vía la GitHub App `solinsa-coolify`. DNS cambiado con `ops/dns-solinsa.sh vps`.
>
> **Regresar a Vercel:** `./ops/dns-solinsa.sh vercel` (solo sirve si el proyecto de Vercel está reactivado). Ver estado: `./ops/dns-solinsa.sh estado`.

Mover el sitio de Vercel al VPS **OVH-1** (`144.217.95.180`), donde ya viven Tableros, Control y Nómina. Cloudflare sigue siendo el DNS; solo cambian los registros del sitio.

## Por qué VPS y no Cloudflare Workers/Pages

| | VPS (Coolify) | Cloudflare Workers (OpenNext / vinext) |
|---|---|---|
| Costo | $0 extra (VPS ya pagado) | Plan Paid $5 USD/mes (el Free da 10 ms de CPU por request, poco para SSR) |
| ISR, `next/image`, Studio | Nativo, sin cambios | ISR requiere R2 + colas; imágenes requieren Cloudflare Images (con costo) |
| Cambios al código | `output: "standalone"` + Dockerfile | Adaptador en beta, `wrangler`, `open-next.config.ts` |
| Operación | Igual que las demás apps de SOLINSA | Otra plataforma más que mantener |

Cloudflare Pages ya no es la vía recomendada para Next con SSR/ISR, solo para exportaciones estáticas.

## 1. App en Coolify

- Proyecto **Aplicaciones**, servidor **OVH-1**, repo `solinsa/paginaweb`, rama `main` (después de fusionar esta rama).
- Build Pack: **Dockerfile**. Puerto: **3000**.
- Variables (marcar como *Build Variable*; ya tienen valor por defecto en el Dockerfile):
  - `NEXT_PUBLIC_SANITY_PROJECT_ID=bei2dj05`
  - `NEXT_PUBLIC_SANITY_DATASET=production`
  - `NEXT_PUBLIC_SITE_URL=https://www.solinsa.mx`
- Dominios: primero solo el `*.sslip.io` que asigna Coolify, para probar. En el corte: `https://www.solinsa.mx,https://solinsa.mx`.
- Auto-deploy desde `main`: activado.

Prueba previa en el dominio sslip: `/`, `/blog`, un artículo, `/blog/categorias`, `/cierre-anio`, `/studio`, `/sitemap.xml`.

## 2. Corte de DNS (Cloudflare, zona `solinsa.mx`)

Requiere un token de Cloudflare vigente con permiso *Zone → DNS → Edit*.

1. Anotar los valores actuales de `solinsa.mx` y `www` (para revertir).
2. Cambiar `solinsa.mx` y `www` a **A → `144.217.95.180`**, en **DNS only** (nube gris), TTL Auto.
3. En Coolify, poner los dominios definitivos y redeploy. Traefik emite el certificado de Let's Encrypt.
4. Verificar `https://www.solinsa.mx` y `https://solinsa.mx` (200 y certificado válido).
5. Opcional, ya con el certificado: activar el proxy (nube naranja) con SSL **Full (strict)**, para tener la caché y la protección de Cloudflare delante del VPS.

**No tocar** MX, SPF, DKIM, DMARC, autodiscover ni los demás subdominios (`tv`, `control`, `nomina`, `etlmcp`).

## 3. Después del corte

- Desactivar o borrar `.github/workflows/deploy.yml` (deploy a Vercel) y quitar el dominio del proyecto en Vercel.
- Si se fusiona `fix/revalidar-blog-sanity` (webhook), crear `SANITY_REVALIDATE_SECRET` en Coolify y apuntar el webhook de Sanity a `https://www.solinsa.mx/api/revalidate`.

## Reversa

Regresar los registros `solinsa.mx` y `www` a los valores anotados en el paso 2.1. Coolify puede seguir corriendo sin afectar nada.
