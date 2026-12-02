/**
 * GROQ ports of the seven Gatsby page queries.
 *
 * ORDERING — READ THIS.
 * The Gatsby queries carried no `sort`, so their order came from whatever
 * sequence gatsby-source-sanity happened to create nodes in. That order matches
 * none of _createdAt, _updatedAt or _id, which means it was never derived from
 * the content and could change on any rebuild without an edit.
 *
 * These queries therefore sort explicitly by `year desc`, newest work first.
 * That is deterministic and conventional for a portfolio, but it IS a visible
 * change from the current (accidental) order. If you want manual control, add
 * an `orderRank` number field to the project schema and sort on it instead —
 * that is the only way to get a stable order you actually choose.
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
const LOCKED = `"locked": select(opens == "demo" => false, locked)`

// `slug` is nested for the same reason — the markup reads project.slug.current.
const PROJECT_CARD = `{
  "id": _id,
  title,
  client,
  year,
  ${LOCKED},
  ${DEMO_URL},
  "slug": { "current": slug.current },
  heroImage ${IMAGE},
  hoverImage ${IMAGE}
}`

/** Homepage — was allSanityProject(filter: {showOnHomepage: {eq: true}}, limit: 10) */
export const HOME_PROJECTS = `
  *[_type == "project" && showOnHomepage == true]
    | order(year desc)[0...10] ${PROJECT_CARD}
`

/**
 * Portfolio — featured projects.
 *
 * The Gatsby query asked for `heroImage.asset.gatsbyImageData`, which does not
 * exist outside Gatsby's image pipeline. It is replaced by the raw CDN url,
 * which next/image turns into a Sanity transform via utils/sanityImageLoader.
 */
export const PORTFOLIO_PROJECTS = `
  *[_type == "project" && featured == true]
    | order(year desc){
      "id": _id,
      title,
      client,
      year,
      ${LOCKED},
      ${DEMO_URL},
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

/** Sandbox */
export const SANDBOX_PROJECTS = `
  *[_type == "project" && showOnSandbox == true]
    | order(year desc) ${PROJECT_CARD}
`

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
    && opens != "demo"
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
    "relatedProjects": relatedProjects[]->{ "id": _id, title, client, year, slug, ${DEMO_URL} }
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
      ${DEMO_URL}
    }
`
