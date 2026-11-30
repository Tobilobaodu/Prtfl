import { createClient } from '@sanity/client'

/**
 * Network retries for every query.
 *
 * Pages are prerendered at build time, so one dropped connection to Sanity
 * fails the whole deploy. That happened: a Coolify build died on
 * "fetch failed … ECONNRESET … bhfv0qe4.api.sanity.io" while prerendering a
 * case study. The client already retries transient network errors on GET
 * requests (all our queries are short enough to be GETs), but its default is
 * 5 retries in about 3 seconds, which a blip on the build server outlasted.
 *
 * This waits 1s, 2s, 4s, 8s, then 10s twice: about 35s in all, long enough to
 * ride out a short outage, short enough that a real one still fails the build
 * in under a minute. HTTP errors (a bad query, a 401) are never retried.
 */
const retries = {
  maxRetries: 6,
  retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000) + Math.random() * 250,
}

/**
 * Read-only Sanity client for server-side data fetching.
 *
 * This runs only in server components and route handlers, never in the
 * browser, so the token is never shipped to the client. Do not import this
 * from a file carrying 'use client'.
 *
 * `perspective: 'drafts'` matches netlify/functions/get-case-study.js. The
 * dataset is public, so any *published* caseStudy body can be read by an
 * anonymous API caller regardless of the password gate — keeping locked bodies
 * unpublished is what actually hides them, and reading them back needs this
 * perspective plus the token.
 */
export const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID || 'bhfv0qe4',
  dataset: process.env.SANITY_DATASET || 'production',
  apiVersion: '2024-01-01',
  useCdn: false,
  perspective: 'drafts',
  token: process.env.SANITY_READ_TOKEN,
  ...retries,
})

/**
 * Client without the token, for anything that must only ever see published,
 * publicly-readable content. Using this for the public pages means a leak of
 * gated content cannot happen by accident — the credential simply isn't there.
 */
export const publicClient = createClient({
  projectId: process.env.SANITY_PROJECT_ID || 'bhfv0qe4',
  dataset: process.env.SANITY_DATASET || 'production',
  apiVersion: '2024-01-01',
  useCdn: true,
  perspective: 'published',
  ...retries,
})
