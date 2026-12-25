/**
 * GROQ ports of the seven Gatsby page queries.
 *
 * ORDERING — READ THIS.
 * The homepage, Portfolio (Work) and Sandbox follow the "Project order"
 * document in the Studio (schemaTypes/projectOrder.ts). Each page has its own
 * list, so a project can sit at a different position on each:
 *   - Homepage: the list is the page, membership and order, up to 10.
 *   - Work / Sandbox: the list is the first 10; every other project with the
 *     page's switch on follows, newest year first.
 * Until a list has been set, its page falls back to the old rule: the switch,
 * sorted by year, newest first.
 *
 * Anything else sorts explicitly by `year desc`. The Gatsby queries carried
 * no sort at all, so their order was accidental.
 */

// Shared image projection.
//
// The nesting here is deliberate and reproduces the shape gatsby-source-sanity
// produced, because the ported components read it directly:
//   HoverReel: project.hoverImage.asset.url
//              image.asset.metadata.palette.dominant.background
// Matching the query to existing markup keeps the migration diff small.
// Flattening these projections is a tidy-up for after parity, not during.
const IMAGE = `{
  "asset": {
    "url": asset->url,
    "metadata": {
      "palette": {
        "dominant": {
          "background": asset->metadata.palette.dominant.background
        }
      }
    }
  }
}`

// A project set to open a live demo links straight to it (components/
// ProjectLink.js). `demoUrl` is null for every other project, including ones
// saved before the "Opens" field existed. A demo is public HTML, so `locked`
// is forced off for it: a stale lock left on from before the switch would
// otherwise put a password gate in front of a page anyone can open.
const DEMO_URL = `"demoUrl": select(opens == "demo" => coalesce(demo, linkUrl))`
// The Collection of websites (app/archive) is a page of its own, so its row
// links there. Never locked either, for the same reason.
const COLLECTION = `"collection": opens == "collection"`
const LOCKED = `"locked": select(opens in ["demo", "collection"] => false, locked)`

// `slug` is nested for the same reason — the markup reads project.slug.current.
const PROJECT_CARD = `{
  "id": _id,
  title,
  client,
  year,
  ${LOCKED},
  ${DEMO_URL},
  ${COLLECTION},
  "slug": { "current": slug.current },
  heroImage ${IMAGE},
  hoverImage ${IMAGE}
}`

// The single Project order document (schemaTypes/projectOrder.ts).
const ORDER = `*[_id == "projectOrder"][0]`

/**
 * A page's projects: the ones in `list` (Project order), in that order, then
 * every other project with `field` on, newest year first. A listed project
 * whose switch was turned off since is skipped, and so is a dangling reference.
 */
// The rest is bracketed so its `order()` sorts only the rest: unbracketed, the
// pipe would take the whole sum and undo the list's order. The trailing `[]`
// lets a projection follow; on a bracketed array without it GROQ gives null.
const ranked = (field, list) => `(
  coalesce((${ORDER}.${list}[]->)[_type == "project" && ${field} == true][0...10], [])
  + (*[_type == "project" && ${field} == true
      && !(_id in coalesce(${ORDER}.${list}[]._ref, []))] | order(year desc))
)[]`

/**
 * Homepage: the Homepage list in Project order, up to 10. While that list has
 * never been set it falls back to the old showOnHomepage switch, by year.
 */
export const HOME_PROJECTS = `
  coalesce(
    (${ORDER}.homepage[]->)[_type == "project"],
    *[_type == "project" && showOnHomepage == true] | order(year desc)
  )[0...10] ${PROJECT_CARD}
`

/**
 * Portfolio (the Work page): featured projects, in Project order.
 *
 * The Gatsby query asked for `heroImage.asset.gatsbyImageData`, which does not
 * exist outside Gatsby's image pipeline. It is replaced by the raw CDN url,
 * which next/image turns into a Sanity transform via utils/sanityImageLoader.
 */
export const PORTFOLIO_PROJECTS = `
  ${ranked('featured', 'work')}{
      "id": _id,
      title,
      client,
      year,
      ${LOCKED},
      ${DEMO_URL},
      ${COLLECTION},
      shortDescription,
      "slug": { "current": slug.current },
      heroImage ${IMAGE}
    }
`

/** cs-components — the block review page just needs a few hero images. */
// Five images because the largest image grid (grid-5) takes five. The video
// and icon are the first real ones authored on any case study; the brackets
// flatten every case study's components into one list before filtering.
export const CS_COMPONENT_SAMPLES = `{
  "projects": *[_type == "project" && defined(heroImage)][0...5]{
    "id": _id,
    heroImage ${IMAGE}
  },
  "video": (*[_type == "caseStudy"].components[])[_type == "videoComponent" && defined(videoFile.asset)][0]{
    "videoFile": { "asset": { "url": videoFile.asset->url } }
  },
  "icon": (*[_type == "caseStudy"].components[])[_type == "iconHeadingBlock" && defined(icon.asset)][0].icon{
    "asset": { "url": asset->url }
  }
}`

/** Sandbox: in Project order. */
export const SANDBOX_PROJECTS = `
  ${ranked('showOnSandbox', 'sandbox')} ${PROJECT_CARD}
`

/** Whether the lists have a row for the Collection of websites page. */
export const HAS_COLLECTION = `count(*[_type == "project" && opens == "collection"]) > 0`

/** The page itself (schemaTypes/websiteCollection.ts). Null until it is filled in. */
export const COLLECTION_PAGE = `*[_id == "websiteCollection"][0]{
  ring,
  heading,
  intro,
  cards[]{ "src": website, name, "kind": category, "about": description, "front": front.asset->url }
}`

/**
 * Photography — was allSanityPhotography(sort: {order: ASC}).
 * This one is a faithful port: the schema has a real `order` field, so the
 * sequence is authored rather than accidental.
 */
export const PHOTOGRAPHY = `
  *[_type == "photography"] | order(order asc){
    name,
    location,
    "image": { "asset": { "url": image.asset->url } }
  }
`
// The nested asset wrapper is deliberate: it reproduces the shape the Gatsby
// GraphQL layer produced, so the ported JSX (photo.image.asset.url) needs no
// edits. Matching the query to existing markup keeps the migration diff small;
// flattening it is a tidy-up for after parity, not during.

/**
 * Experience — was allSanityExperience with no sort.
 *
 * ORDERING CHANGE, and this one probably fixes a live bug. The Gatsby page
 * renders roles in node-creation order, which currently comes out as
 * 2019, 2013, 2019, 2014, 2020, 2020, 2021, 2022, 2026 — not chronological in
 * either direction. `startDate desc` puts the newest role first, which is what
 * a reader expects of a CV. The schema has no explicit rank field to honour.
 */
export const EXPERIENCE = `
  *[_type == "experience"] | order(startDate desc){
    company,
    role,
    startDate,
    endDate,
    current,
    description
  }
`

/** Every project with a slug — drives generateStaticParams for case studies. */
export const ALL_PROJECT_SLUGS = `
  *[_type == "project" && defined(slug.current)]{
    "slug": slug.current,
    locked
  }
`

/**
 * Case studies worth indexing. An unlocked project with no caseStudy body still
 * gets a page from generateStaticParams, but it renders "Case Study Not Found",
 * so it stays out of the sitemap. Locked projects are kept: their page is
 * public even though the body isn't.
 *
 * Matches on `project._ref`, not references(): a caseStudy that only lists this
 * project under relatedProjects is not its body.
 */
export const SITEMAP_PROJECT_SLUGS = `
  *[_type == "project"
    && defined(slug.current)
    && !(opens in ["demo", "collection"])
    && (locked == true || count(*[_type == "caseStudy" && project._ref == ^._id]) > 0)]{
    "slug": slug.current
  }
`

/**
 * The gated body of a case study. Ported from CASE_STUDY_QUERY in
 * netlify/functions/get-case-study.js, unchanged.
 *
 * This is the payload the password gate protects. It must only ever be fetched
 * from a route handler AFTER verifyToken has passed — never from a page, and
 * never with the public client.
 *
 * Note it deliberately does not select `password` from the project.
 *
 * Components switched to "Hide on site" in the Studio (schemaTypes/hideable.ts)
 * are filtered out here, so they never leave the server.
 */
export const CASE_STUDY_BODY = `
  *[_type == "caseStudy" && project->slug.current == $slug][0]{
    "id": _id,
    accentColor,
    "components": components[hidden != true]{
      ...,
      heroImage{ ..., asset-> },
      icon{ ..., asset-> },
      avatar{ ..., asset-> },
      posterImage{ ..., asset-> },
      videoFile{ ..., asset-> },
      images[]{ ..., asset-> },
      slides[]{ ..., image{ ..., asset-> } },
      image{ ..., asset-> },
      beforeImage{ ..., asset-> },
      afterImage{ ..., asset-> },
      appIcon{ ..., asset-> },
      pods[]{ ..., image{ ..., asset-> }, icon{ ..., asset-> } }
    },
    project->{ "id": _id, title, client, year, projectType, introText, shortDescription },
    "relatedProjects": relatedProjects[]->{ "id": _id, title, client, year, slug, ${DEMO_URL}, ${COLLECTION} }
  }
`

/**
 * The public shell of a case study. Safe for anonymous rendering: it carries no
 * body components and no password.
 */
export const CASE_STUDY_SHELL = `
  *[_type == "project" && slug.current == $slug][0]{
    "id": _id,
    title,
    client,
    year,
    projectType,
    introText,
    shortDescription,
    ${LOCKED},
    ${DEMO_URL},
    ${COLLECTION},
    "slug": slug.current,
    heroImage ${IMAGE}
  }
`

/**
 * Fallback for the case study footer when a case study has no
 * relatedProjects set — the schema note says "leave empty to auto-populate
 * from featured/homepage/sandbox projects".
 */
export const AUTO_RELATED_PROJECTS = `
  *[_type == "project"
    && defined(slug.current)
    && slug.current != $slug
    && (featured == true || showOnHomepage == true || showOnSandbox == true)]
    | order(year desc)[0...8]{
      "id": _id,
      title,
      client,
      year,
      slug,
      ${DEMO_URL},
      ${COLLECTION}
    }
`
