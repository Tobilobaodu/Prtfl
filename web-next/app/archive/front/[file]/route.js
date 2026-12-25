import { client } from '../../../../sanity/client'
import { sanityImageUrl } from '../../../../utils/sanityImage'

/**
 * The card fronts uploaded in the Studio, served from this site.
 *
 * The cards are drawn in WebGL, which may only use another site's picture if
 * that site allows it, and Sanity allows only the addresses on the project's
 * CORS list. Passing them through here works at any address.
 */
export async function GET(request, { params }) {
  const { file } = await params
  // Only a Sanity file name, so this cannot be pointed at anything else.
  if (!/^[a-f0-9]{40}-\d+x\d+\.(png|jpe?g|webp|avif)$/.test(file)) return new Response(null, { status: 404 })

  const { projectId, dataset } = client.config()
  const url = sanityImageUrl(`https://cdn.sanity.io/images/${projectId}/${dataset}/${file}`, {
    width: 1000,
    height: 1260,
    fit: 'crop',
    quality: 90,
  })
  const image = await fetch(url, { headers: { accept: request.headers.get('accept') ?? 'image/*' }, cache: 'no-store' })
  if (!image.ok) return new Response(null, { status: image.status === 404 ? 404 : 502 })

  return new Response(image.body, {
    headers: {
      'content-type': image.headers.get('content-type') ?? 'image/png',
      'cache-control': 'public, max-age=31536000, immutable', // a new upload gets a new name
      vary: 'accept',
    },
  })
}
