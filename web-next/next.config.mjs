import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pinned explicitly. The Gatsby app one directory up has its own lockfile, and
  // without this Next infers *that* directory as the workspace root — the same
  // class of ambiguous resolution that produced the rxjs and xstate collisions
  // during the Sanity v6 upgrade. Keep the two apps' dependency trees separate.
  turbopack: {
    root: dirname(fileURLToPath(import.meta.url)),
  },

  // Traces the exact dependencies used into a minimal self-contained server,
  // run with `node server.js`. This is what the Docker image ships, and it is
  // why `output: 'export'` is NOT used — a static export would make Route
  // Handlers GET-only, which would break the POST that verifies case study
  // passwords.
  output: 'standalone',

  images: {
    // Every <Image> renders a Sanity CDN transform URL instead of routing
    // through Next's optimiser — the images already live on a CDN that resizes
    // and format-negotiates closer to the viewer than this server can.
    loader: 'custom',
    loaderFile: './utils/sanityImageLoader.js',

    // Still an allowlist for any <Image> given a full remote URL.
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.sanity.io' },
      { protocol: 'https', hostname: 'asset.sanity.io' },
    ],
  },

  // /about was an older copy of /experience whose dates disagreed with it. The
  // page is gone; the redirect keeps old links and search results working.
  async redirects() {
    return [
      { source: '/about', destination: '/experience', permanent: true },
      // The contact page became the "Get in touch" panel, which ?contact opens.
      // Not permanent: the panel's trigger may change, and a cached 308 can't
      // be taken back.
      { source: '/contact', destination: '/?contact', permanent: false },
    ]
  },

  // Static HTML demos live in public/<name>/ and are served as-is. Next only
  // serves exact file paths from public/, so these give each demo a clean URL
  // (/krfi-demo, not /krfi-demo/index.html). The pages use absolute paths for
  // their CSS, JS and images, so they work at either address.
  async rewrites() {
    return [
      { source: '/krfi-demo', destination: '/krfi-demo/index.html' },
      { source: '/krfi-demo/products', destination: '/krfi-demo/products.html' },
      { source: '/krfi-demo/buy-to-let', destination: '/krfi-demo/buy-to-let.html' },
      { source: '/refuel-demo', destination: '/refuel-demo/index.html' },
      { source: '/refuel-demo/about', destination: '/refuel-demo/about.html' },
      { source: '/refuel-demo/services', destination: '/refuel-demo/services.html' },
      { source: '/refuel-demo/contact', destination: '/refuel-demo/contact.html' },
      { source: '/motongen-demo', destination: '/motongen-demo/index.html' },
      { source: '/motomi-demo', destination: '/motomi-demo/index.html' },
      { source: '/motomi-demo/:page(about|auto-repairs|generators|engine-rebuild|car-care|contact)', destination: '/motomi-demo/:page.html' },
      { source: '/motongen-demo/:page(about|gearbox|axles|engine|academy|installer|contact)', destination: '/motongen-demo/:page.html' },
      { source: '/nedcomoaks-demo', destination: '/nedcomoaks-demo/index.html' },
      { source: '/nedcomoaks-demo/:page(about|projects|contact)', destination: '/nedcomoaks-demo/:page.html' },
      { source: '/sample-app-demo', destination: '/sample-app-demo/index.html' },
      { source: '/sterling-demo', destination: '/sterling-demo/index.html' },
      { source: '/glass-carousel-demo', destination: '/glass-carousel-demo/index.html' },
    ]
  },

  // Ported from the [[headers]] blocks in netlify.toml, which is being deleted
  // along with the rest of the Netlify config. These were platform
  // configuration, not application code, so nothing carried them over when the
  // site moved to Next — the headers were simply absent on Coolify.
  //
  // Only the security set is ported. The caching rules that sat beside them are
  // deliberately dropped: they addressed Gatsby's output (/page-data/*, /app-*,
  // /component-*, /static/*), none of which exists any more. Next sets
  // immutable caching on its own /_next/static/* hashed assets.
  //
  // The functions' Cache-Control: no-store is NOT here because it already lives
  // in the route handlers themselves — see the jsonResponse helper in
  // app/api/verify-password/route.js — which is a better home for it: it
  // survives a move to any other host.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },

          // Explicitly disabled, not omitted. The legacy XSS auditor is
          // deprecated and its filtering has itself been a source of
          // vulnerabilities; "0" is the current OWASP recommendation.
          { key: 'X-XSS-Protection', value: '0' },

          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
          },
        ],
      },
      // The one exception to DENY: the HTML demos, so the Phone Demo block can
      // show them inside a frame on a case study. Only this site may frame
      // them. Listed after the rule above because, for the same header, the
      // last matching rule wins. Covers every folder named <something>-demo.
      ...['/:demo([a-z0-9-]+-demo)', '/:demo([a-z0-9-]+-demo)/:path*'].map((source) => ({
        source,
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
        ],
      })),
    ]
  },
}

export default nextConfig
