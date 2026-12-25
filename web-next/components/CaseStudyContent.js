'use client'

import * as React from "react"
import Link from "next/link"
import Layout from "./Layout"
import LockedProjectModal from "./LockedProjectModal"
import SocialLinks from "./SocialLinks"
import ProjectLink, { DemoIcon, ForwardIcon, ProjectMeta } from "./ProjectLink"
import ScrollProgress from "./ScrollProgress"
import { getStoredToken, fetchProtectedCaseStudy } from "../utils/caseStudyAccess"
import { sanityImageProps, sanityImageUrl, sanityImageSrcSet, sanityCropRect } from "../utils/sanityImage"
import { slugify } from "../utils/slugify"
import { getLenis } from "../lib/lenis"
import ImageLightbox, { ExpandableImage } from "./case-study/ImageLightbox"
// Newer blocks live outside this file. The older blocks below, and the
// stylesheet they depend on (CaseStudyStyles), are exported so the review page
// at /cs-components/ can render them too.
import {
  SplitHero,
  ImagePodGrid,
  IconPodGrid,
  NumberedFindings,
  PullQuote,
  ObjectivesList,
  DecisionBlock,
  StatsBand,
  DetailsGrid,
  JourneyCards,
  CalloutBanner,
  KeyQuestion,
  OptionsComparison,
  FindingDecisionMap,
  ProcessFlow,
  CardGrid,
  BeforeAfterSlider,
  LiveDemoLink,
  PhoneDemo,
  BrowserDemo,
  DemoPrompt,
  RoleResults,
  HierarchyDiagram,
} from "./case-study"
// Served from public/, not bundled — Next resolves these at runtime.
const LeftActive = "/svg/Left_Active.svg"
const LeftDisabled = "/svg/Left_Disabled.svg"
const RightActive = "/svg/Right_Active.svg"
const RightDisabled = "/svg/Right_Disabled.svg"
const InfoIcon = "/svg/Info.svg"

export const TextBlock = ({ content, type, blockType }) => {
  const blockTypeValue = type || blockType || 'type-body-small'

  const typeClass = {
    sectionTitle: 'text-section-title',
    bodyText: 'text-body',
    'type-body-small': 'type-body-small',
    'type-body-small-semibold': 'type-body-small-semibold',
    'type-body-small-bold': 'type-body-small-bold',
    'type-body-xsmall': 'type-body-xsmall',
    'type-title-xsmall': 'type-title-xsmall',
    'type-title-small': 'type-title-small',
    'type-title-medium': 'type-title-medium',
    'type-title-large': 'type-title-large',
    'type-display-small': 'type-display-small',
    'type-display-medium': 'type-display-medium',
    'type-display-large': 'type-display-large',
    'type-display-xlarge': 'type-display-xlarge',
    tag: 'text-tag'
  }[blockTypeValue] || 'type-body-small'

  const extractPlainText = (blocks) => {
    if (!blocks || !Array.isArray(blocks)) return ''
    return blocks.map(block =>
      block.children?.map(child => child.text).join('') || ''
    ).join('\n\n')
  }

  const renderRichText = (blocks) => {
    if (!blocks || !Array.isArray(blocks)) return null
    return blocks.map((block, index) => {
      if (block._type === 'block') {
        return (
          <p key={index} style={{ margin: 0, fontFamily: 'inherit', fontSize: 'inherit', lineHeight: 'inherit', fontWeight: 'inherit', color: 'inherit' }}>
            {block.children?.map((child, childIndex) => {
              let style = {}
              if (child.marks?.includes('strong')) style.fontWeight = 'bold'
              if (child.marks?.includes('em')) style.fontStyle = 'italic'
              return <span key={childIndex} style={style}>{child.text}</span>
            })}
          </p>
        )
      }
      return null
    })
  }

  if (blockTypeValue === 'tag') return <div className={typeClass}>{extractPlainText(content)}</div>
  if (blockTypeValue === 'sectionTitle') return <h2 className={typeClass}>{extractPlainText(content)}</h2>
  if (blockTypeValue.startsWith('type-display-')) return <h2 className={typeClass}>{extractPlainText(content)}</h2>
  if (blockTypeValue.startsWith('type-title-')) return <h3 className={typeClass}>{extractPlainText(content)}</h3>
  return <div className={typeClass}>{renderRichText(content)}</div>
}

export const HeroSection = ({ headline, subtext, date, heroImage, imageShadow }) => {
  const imageUrl = heroImage?.asset?.url
  // Honour the crop set in Studio, e.g. trimming transparent padding off a
  // mockup export so the mockup itself fills the box.
  const rect = sanityCropRect(imageUrl, heroImage?.crop)
  return (
    <div id="overview" className="hero-section-component">
      <div className="hero-section-text">
        {headline && <h1 className="hero-section-headline">{headline}</h1>}
        {subtext && <p className="hero-section-subtext">{subtext}</p>}
        {date && (
          <div className="hero-section-date">
            <span className="hero-section-date-dot" />
            <span>{date}</span>
          </div>
        )}
      </div>
      {imageUrl && (
        // Sections saved before the toggle existed have no value: keep their shadow.
        <div className={`hero-section-image${imageShadow === false ? ' no-shadow' : ''}`}>
          {/* Above the fold and usually the LCP element, so load it eagerly. */}
          <img
            src={sanityImageUrl(imageUrl, { width: 1280, rect })}
            srcSet={sanityImageSrcSet(imageUrl, { rect })}
            sizes="(max-width: 767px) 100vw, 50vw"
            alt={heroImage?.alt || headline || 'Hero image'}
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
        </div>
      )}
    </div>
  )
}

export const NdaNotice = ({ text }) => {
  if (!text) return null
  return (
    <div className="nda-notice">
      <div className="nda-notice-icon">
        <img src={InfoIcon} alt="" width="18" height="18" />
      </div>
      <p className="nda-notice-text">{text}</p>
    </div>
  )
}

/**
 * <img> for a raw Sanity asset: requests a right-sized, auto-format transform
 * off the CDN with a responsive srcset instead of the full-resolution original,
 * and prefers the alt text set in the Studio.
 */
const SanityImg = ({ image, fallbackAlt, sizes, width, className }) => {
  const url = image?.asset?.url
  if (!url) return null
  return (
    <img
      {...sanityImageProps(url, { width, sizes })}
      alt={image?.alt || fallbackAlt}
      className={className}
    />
  )
}

// How wide each cell renders relative to the viewport, so the browser can pick
// the right srcset candidate.
const GRID_SIZES = {
  single: '100vw',
  'grid-2': '(max-width: 767px) 100vw, 50vw',
  'grid-3': '(max-width: 767px) 100vw, 33vw',
  'grid-4-horizontal': '(max-width: 767px) 50vw, 25vw',
  'grid-4-square': '(max-width: 767px) 50vw, 25vw',
  'grid-5': '(max-width: 767px) 50vw, 33vw',
}

export const ImageComponent = ({ layout, images, enableGaps = true, fullHeightImage = 1 }) => {
  // Index of the image open in the lightbox, or null when it is closed.
  const [openIndex, setOpenIndex] = React.useState(null)
  const heightClass = 'height-fixed-800'
  const sizes = GRID_SIZES[layout] || '100vw'
  const gapClass = enableGaps ? 'gaps-enabled' : 'gaps-disabled'

  if (layout === 'single' && images?.[0]) {
    // The lightbox sits outside .image-single, whose global `img` rule would
    // otherwise stretch the expanded image to cover.
    return (
      <>
        <div className={`image-single ${heightClass}`}>
          <ExpandableImage onOpen={() => setOpenIndex(0)}>
            <SanityImg
              image={images[0]}
              fallbackAlt="Project image"
              sizes={sizes}
              width={1920}
              className="section-image"
            />
          </ExpandableImage>
        </div>
        <ImageLightbox
          images={images.slice(0, 1)}
          index={openIndex}
          onClose={() => setOpenIndex(null)}
          onIndexChange={setOpenIndex}
        />
      </>
    )
  }

  const expectedCount = {
    'grid-2': 2,
    'grid-3': 3,
    'grid-4-horizontal': 4,
    'grid-4-square': 4,
    'grid-5': 5,
  }[layout]

  if (!expectedCount || images?.length !== expectedCount) return null

  const fullHeightIndex = layout === 'grid-3' ? (fullHeightImage || 1) - 1 : -1

  const itemClass = (index) => {
    if (layout === 'grid-3' && index === fullHeightIndex) return 'grid-item full-height'
    if (layout === 'grid-5' && index === 0) return 'grid-item full-width'
    return 'grid-item'
  }

  return (
    <div className={`image-grid ${layout} ${heightClass} ${gapClass}`}>
      {images.map((image, index) => (
        <div key={image?._key || index} className={itemClass(index)}>
          <ExpandableImage
            onOpen={() => setOpenIndex(index)}
            label={`Expand image ${index + 1} of ${images.length}`}
          >
            <SanityImg
              image={image}
              fallbackAlt={`Project image ${index + 1}`}
              sizes={sizes}
              width={1280}
            />
          </ExpandableImage>
        </div>
      ))}
      <ImageLightbox
        images={images}
        index={openIndex}
        onClose={() => setOpenIndex(null)}
        onIndexChange={setOpenIndex}
      />
    </div>
  )
}

export const SectionTitleBlock = ({ title }) => <h2 className="text-section-title">{title}</h2>

export const TagBlock = ({ tag }) => <div className="text-tag">{tag}</div>

export const SectionDivider = ({ tag, title, dividerStyle = 'line' }) => {
  const id = slugify(title || tag)
  return (
    <div id={id} className={`section-divider section-anchor divider-style-${dividerStyle}`}>
      {tag && <div className="section-tag">{tag}</div>}
      {title && <h2 className="section-title">{title}</h2>}
    </div>
  )
}

export const IconHeadingBlock = ({ icon, tag, heading, bodyParagraphs }) => {
  const iconUrl = icon?.asset?.url
  const id = heading ? slugify(heading) : undefined
  return (
    <div id={id} className="icon-heading-block">
      {iconUrl && (
        <div className="ihb-icon">
          {/* Rendered 100px wide; request 2x rather than the full original. */}
          <img
            src={sanityImageUrl(iconUrl, { width: 200 })}
            alt=""
            aria-hidden="true"
            width="100"
            height="100"
            loading="lazy"
            decoding="async"
          />
        </div>
      )}
      {/* Same yellow tag as the section divider's. */}
      {tag && <p className="section-tag ihb-tag">{tag}</p>}
      {heading && <h2 className="ihb-heading type-display-small">{heading}</h2>}
      {bodyParagraphs?.length > 0 && (
        <div className="ihb-body">
          {bodyParagraphs.map((para, i) => (
            <p key={i} className="ihb-para type-body-small">{para}</p>
          ))}
        </div>
      )}
    </div>
  )
}

export const VideoComponent = ({ videoFile, videoUrl, posterImage, autoplay, loop, muted, caption }) => {
  try {
    const extractYouTubeId = (url) => {
      const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
        /youtube\.com\/embed\/([^&\n?#]+)/,
        /youtube\.com\/v\/([^&\n?#]+)/
      ]
      for (const pattern of patterns) {
        const match = url.match(pattern)
        if (match) return match[1]
      }
      return null
    }

    const isYouTube = videoUrl && (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be'))

    if (isYouTube) {
      const videoId = extractYouTubeId(videoUrl)
      if (!videoId) return <div className="video-error"><p>Invalid YouTube URL</p></div>

      const embedParams = new URLSearchParams({
        autoplay: autoplay ? '1' : '0',
        mute: muted ? '1' : '0',
        loop: loop ? '1' : '0',
        playlist: loop ? videoId : '',
        rel: '0',
        modestbranding: '1'
      })

      return (
        <div className="video-container">
          <iframe
            src={`https://www.youtube.com/embed/${videoId}?${embedParams.toString()}`}
            className="video-player"
            allowFullScreen
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            title="YouTube video"
          />
          {caption && <p className="video-caption">{caption}</p>}
        </div>
      )
    }

    const ALLOWED_VIDEO_HOSTS = ['cdn.sanity.io', 'asset.sanity.io']
    const rawVideoUrl = videoFile?.asset?.url || videoUrl
    if (!rawVideoUrl) return <div className="video-error"><p>Video source not available</p></div>
    let videoSrc = null
    try {
      const parsed = new URL(rawVideoUrl)
      if (videoFile || ALLOWED_VIDEO_HOSTS.includes(parsed.hostname)) {
        videoSrc = rawVideoUrl
      }
    } catch {
      // invalid URL
    }
    if (!videoSrc) return <div className="video-error"><p>Video source not available</p></div>

    // Build-time and runtime-unlocked content now carry the same plain asset
    // URL, so there is a single path here — gatsbyImageData no longer exists.
    const posterSrc = sanityImageUrl(posterImage?.asset?.url, { width: 1280 }) || null

    return (
      <div className="video-container">
        {/* The Sanity videoComponent schema has no caption-track field, so
            there is no <track> to emit. The `caption` string below is
            rendered as visible text instead. */}
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video controls autoPlay={autoplay} loop={loop} muted={muted} poster={posterSrc} className="video-player" preload="metadata">
          <source src={videoSrc} type={videoFile ? "video/mp4" : undefined} />
          Your browser does not support the video tag.
        </video>
        {caption && <p className="video-caption">{caption}</p>}
      </div>
    )
  } catch (error) {
    console.error('Video component error:', error)
    return <div className="video-error"><p>Unable to load video</p></div>
  }
}

export const Spacer = ({ size }) => {
  const pixelSize = parseInt(size) || 20
  return <div className="spacer" style={{ height: `${pixelSize}px` }} />
}

export const SliderComponent = ({ slides }) => {
  const [current, setCurrent] = React.useState(0)
  if (!slides?.length) return null

  const isFirst = current === 0
  const isLast = current === slides.length - 1
  const prev = () => { if (!isFirst) setCurrent(i => i - 1) }
  const next = () => { if (!isLast) setCurrent(i => i + 1) }

  const slide = slides[current]
  const imageUrl = slide?.image?.asset?.url

  return (
    <div className="slider-component">
      {imageUrl && (
        <img
          className="slider-image"
          {...sanityImageProps(imageUrl, { width: 1280, sizes: '100vw' })}
          alt={slide?.image?.alt || `Slide ${current + 1}`}
        />
      )}
      <div className="slider-controls-bar">
        <button onClick={prev} disabled={isFirst} data-cursor="snap-prev" aria-label="Previous slide" className="slider-arrow-btn">
          <img src={isFirst ? LeftDisabled : LeftActive} alt="Previous slide" width="25" height="25" />
        </button>
        <div className="slider-dots" role="tablist">
          {slides.map((_, i) => (
            <button
              key={i}
              role="tab"
              aria-selected={i === current}
              aria-label={`Go to slide ${i + 1}`}
              className={`slider-dot ${i === current ? 'active' : ''}`}
              onClick={() => setCurrent(i)}
            />
          ))}
        </div>
        <button onClick={next} disabled={isLast} data-cursor="snap-next" aria-label="Next slide" className="slider-arrow-btn">
          <img src={isLast ? RightDisabled : RightActive} alt="Next slide" width="25" height="25" />
        </button>
      </div>
    </div>
  )
}

const OVERVIEW_TOC_ITEM = { label: 'Overview', id: 'overview' }

/**
 * Eased jump to a section.
 *
 * Routed through Lenis when it exists so the jump uses the same easing as the
 * rest of the page's scrolling. Before Lenis this relied on
 * `html { scroll-behavior: smooth }`, which had to go: it drove a *second*
 * native smooth scroll against the one Lenis animates, and the two fought each
 * frame. (Lenis 1.3's own stylesheet does not neutralise scroll-behavior, so
 * removing the rule was required rather than merely tidy.)
 *
 * The landing position comes from the target's own `scroll-margin-top` — 100px,
 * set on .icon-heading-block and .section-divider — rather than a constant here,
 * so the CSS stays the single place the nav clearance is defined. Both paths
 * below compute it the same way, which is what keeps them agreeing. Lenis does
 * not read scroll-margin itself, hence doing the arithmetic by hand instead of
 * passing a selector to lenis.scrollTo.
 */

// Reduced-motion visitors never get a Lenis instance (see lib/lenis.js), so
// they take the tween below instead. It is short and FIXED, deliberately not
// distance-scaled like the Lenis path: the preference asks for less motion, so
// the sweep stays bounded instead of growing with the length of the page.
const REDUCED_MOTION_SCROLL_MS = 320

// Handle for an in-flight tween. Without cancelling, clicking a second TOC entry
// mid-flight leaves two rAF loops both writing window.scrollTo every frame, and
// the page shudders between their two targets.
let reducedMotionTween = 0

const tweenScrollTo = (targetY) => {
  cancelAnimationFrame(reducedMotionTween)

  const startY = window.scrollY
  const delta = targetY - startY
  if (Math.abs(delta) < 2) return

  const start = performance.now()

  const step = (now) => {
    const t = Math.min(1, (now - start) / REDUCED_MOTION_SCROLL_MS)
    // The same cubic-out the wheel uses, so the two paths feel related.
    const eased = 1 - Math.pow(1 - t, 3)

    // `behavior: 'instant'` is explicit on purpose. A plain scrollTo inherits
    // CSS scroll-behavior, so if anyone ever reinstates `html { scroll-behavior:
    // smooth }` this tween would silently start fighting a native animation on
    // every frame — the exact bug that rule caused with Lenis.
    window.scrollTo({ top: Math.round(startY + delta * eased), behavior: 'instant' })

    if (t < 1) reducedMotionTween = requestAnimationFrame(step)
  }

  reducedMotionTween = requestAnimationFrame(step)
}

const scrollToSection = (id) => {
  const el = document.getElementById(id)
  if (!el) return

  const clearance = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
  const targetY = el.getBoundingClientRect().top + window.scrollY - clearance

  const lenis = getLenis()
  if (!lenis) {
    // This used to call scrollIntoView({ behavior: 'smooth' }), on the claim
    // that Chromium honours an explicit `smooth` under `reduce` and only
    // downgrades a CSS scroll-behavior. Measured against Chromium 153 that is
    // false: the jump finished in 2 frames at roughly 104,000px/s — an instant
    // teleport. The comment had outlived the behaviour it described.
    //
    // A hard cut across 1700px is disorienting in its own right, so this eases
    // instead. Anchor navigation is a discrete move the visitor asked for,
    // which is a different category from the continuous wheel smoothing the
    // preference is aimed at — but it is kept brief for exactly that reason.
    tweenScrollTo(targetY)
    return
  }

  // The duration scales with the distance, and that is the whole point.
  //
  // lenis.scrollTo() defaults to OPTIONS.duration, which is tuned for a wheel
  // notch of roughly 600px. Reusing it for a TOC jump is what made the TOC feel
  // like it teleported: measured in a browser, a 1734px jump ran the full
  // distance inside one 0.7s curve and peaked at 121px in a single frame —
  // about 7,200px/s. That is animated, but far past the speed the eye can
  // track, so it reads as a cut rather than a scroll.
  //
  // Holding velocity roughly constant instead means a long jump takes longer,
  // which is what makes it legible. The clamp keeps short hops from feeling
  // sluggish and long ones from outstaying their welcome.
  const distance = Math.abs(targetY - window.scrollY)
  const duration = Math.min(1.5, Math.max(0.6, distance / 1500))

  lenis.scrollTo(targetY, { duration })
}

const TableOfContents = ({ components, activeId }) => {
  const sections = [
    OVERVIEW_TOC_ITEM,
    ...components
      .filter(c => c._type === 'iconHeadingBlock' && c.heading)
      .map(c => ({ label: c.heading, id: slugify(c.heading) }))
  ]

  if (!sections.length) return null

  return (
    <nav className="toc">
      <p className="toc-heading">Table of Contents</p>
      <ul className="toc-list">
        {sections.map((s, i) => (
          <li key={i} className="toc-item">
            <a
              href={`#${s.id}`}
              className={`toc-link${activeId === s.id ? ' toc-link--active' : ''}`}
              onClick={(e) => {
                e.preventDefault()
                scrollToSection(s.id)
              }}
            >
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

// Rows in the "More projects" footer on every case study.
const RELATED_PROJECTS_COUNT = 4

const CaseStudyFooter = ({ relatedProjects }) => {
  return (
    <footer className="cs-footer">
      {/* More projects */}
      <div className="cs-footer-projects">
        <h3 className="cs-footer-projects-title">More projects</h3>
        <div className="cs-footer-projects-list">
          {relatedProjects.map((project, index) => (
            <ProjectLink
              key={index}
              project={project}
              className="cs-footer-project-link"
            >
              <div className="cs-footer-project-row">
                <span className="cs-footer-project-name">{project.title}</span>
                <div className="cs-footer-project-meta">
                  <ProjectMeta project={project} clientClass="cs-footer-project-client" yearClass="cs-footer-project-year" />
                  {project.demoUrl && <DemoIcon />}
                  {project.collection && <ForwardIcon />}
                </div>
              </div>
              <div className="cs-footer-divider" />
            </ProjectLink>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="cs-footer-bottom">
        <SocialLinks />
      </div>
    </footer>
  )
}

/**
 * Public shell shown for a locked case study before the password is entered.
 * Deliberately limited to fields that are already public on the listing pages.
 */
const CaseStudyLockedShell = ({ project, loading, error, onRetry, onRequestAccess }) => (
  <>
    {project.heroImage?.asset?.url && (
      <div className="hero-image">
        <SanityImg
          image={project.heroImage}
          fallbackAlt={project.title}
          width={1920}
          sizes="100vw"
          className="hero-image-content"
        />
      </div>
    )}

    <div className="cs-intro-wrapper">
      <div className="project-intro">
        <h1 className="project-title">{project.title}</h1>
        <div className="project-meta-row">
          <div className="meta-item">
            <span className="meta-label">Client:</span>
            <span className="meta-value"> {project.client}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Project type:</span>
            <span className="meta-value"> {project.projectType || "UX/UI Design"}</span>
          </div>
        </div>
      </div>
    </div>

    <div className="cs-locked-panel">
      <img src={InfoIcon} alt="" width="24" height="24" aria-hidden="true" />
      <h2 className="cs-locked-title">This case study is protected</h2>
      <p className="cs-locked-text">
        The full write-up is covered by a non-disclosure agreement. Enter the access
        password to read it, or get in touch to request one.
      </p>
      {error && (
        <p className="cs-locked-error" role="alert">
          {error}
        </p>
      )}
      <button
        className="cs-locked-btn"
        onClick={error ? onRetry : onRequestAccess}
        disabled={loading}
      >
        {loading ? "Checking access…" : error ? "Try again" : "Enter password"}
      </button>
    </div>
  </>
)

export default function CaseStudyContent({
  slug,
  isLocked,
  staticCaseStudy,
  shellProject,
  autoRelatedProjects = [],
}) {
  // The server component decides what to fetch: for a locked project it never
  // requests the body at all, so `staticCaseStudy` arrives null and the shell
  // carries title/client/year/hero. That replaces the __locked__ sentinel
  // gatsby-node.js needed, because a server component can simply branch.

  const [unlockedCaseStudy, setUnlockedCaseStudy] = React.useState(null)
  const [gateOpen, setGateOpen] = React.useState(false)
  const [restoringAccess, setRestoringAccess] = React.useState(isLocked)
  const [accessError, setAccessError] = React.useState("")
  const [activeId, setActiveId] = React.useState(null)
  const [tocOffset, setTocOffset] = React.useState(0)

  const caseStudy = staticCaseStudy || unlockedCaseStudy
  const contentProject = caseStudy?.project

  // The case study's accent colour (Sanity colour picker), as --cs-accent for
  // the blocks to read. Only a well-formed #rrggbb gets through; otherwise the
  // blocks fall back to the site orange.
  const accent = /^#[0-9a-f]{6}$/i.test(caseStudy?.accentColor?.hex ?? "")
    ? caseStudy.accentColor.hex
    : undefined

  // Merge shell over content: the runtime GROQ projection deliberately omits
  // heroImage (the shell already has it, complete with gatsbyImageData), so
  // without this the hero would disappear the moment a locked page unlocked.
  const project = React.useMemo(() => {
    if (!contentProject && !shellProject) return null
    return { ...(shellProject || {}), ...(contentProject || {}) }
  }, [contentProject, shellProject])

  // Hand-picked projects lead, and the automatic list tops them up, so every
  // footer shows the same number of rows. The CMS list used to replace the
  // automatic one outright: one pick on Dara Sans meant a one-row footer while
  // Brokers showed five. A dangling reference dereferences to null, and a
  // project may name itself, so both are dropped before deduping.
  const relatedProjects = React.useMemo(() => {
    const seen = new Set()
    return [...(caseStudy?.relatedProjects || []), ...autoRelatedProjects]
      .filter((p) => {
        if (!p?.id || p.slug?.current === slug || seen.has(p.id)) return false
        seen.add(p.id)
        return true
      })
      .slice(0, RELATED_PROJECTS_COUNT)
  }, [caseStudy?.relatedProjects, autoRelatedProjects, slug])

  // Build-time content arrives as `_rawComponents`; runtime-unlocked content
  // arrives as `components` from get-case-study. Both are the same raw shape.
  const rawComponents = caseStudy?._rawComponents || caseStudy?.components
  const components = React.useMemo(() => rawComponents || [], [rawComponents])
  const firstComponent = components[0]
  const hasHeroSectionComponent = firstComponent?._type === 'heroSection'

  // Loads the body with the stored token. Only a missing or rejected token
  // opens the password gate; any other failure (rate limit, network, server)
  // is shown as an error with a retry, because the reader's token is still
  // good. Every failure used to open the gate, so a reader who had just
  // entered the right password could land on the page and be asked again.
  const loadWithToken = React.useCallback(
    (isCancelled = () => false) => {
      setAccessError("")
      const token = getStoredToken(slug)
      if (!token) {
        setRestoringAccess(false)
        setGateOpen(true)
        return
      }

      setRestoringAccess(true)
      fetchProtectedCaseStudy(slug, token).then(result => {
        if (isCancelled()) return
        if (result.caseStudy) {
          setUnlockedCaseStudy(result.caseStudy)
          setGateOpen(false)
        } else if (result.expired) {
          setGateOpen(true)
        } else {
          setAccessError(result.error || "Unable to load this case study.")
        }
        setRestoringAccess(false)
      })
    },
    [slug]
  )

  // On a locked page, try to restore access from a token issued earlier this
  // session before showing the password gate.
  React.useEffect(() => {
    if (!isLocked) return
    let cancelled = false
    loadWithToken(() => cancelled)
    return () => {
      cancelled = true
    }
  }, [isLocked, loadWithToken])

  const handleUnlocked = React.useCallback(() => loadWithToken(), [loadWithToken])

  React.useEffect(() => {
    const alignToc = () => {
      const bodyLayout = document.querySelector('.cs-body-layout')
      const firstContentEl = document.querySelector('.cs-content-col > *:first-child')
      if (bodyLayout && firstContentEl) {
        const layoutTop = bodyLayout.getBoundingClientRect().top + window.scrollY
        const contentTop = firstContentEl.getBoundingClientRect().top + window.scrollY
        setTocOffset(Math.max(0, contentTop - layoutTop))
      }
    }
    alignToc()
    window.addEventListener('resize', alignToc)
    return () => window.removeEventListener('resize', alignToc)
  }, [components])

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) setActiveId(entry.target.id)
        })
      },
      { rootMargin: '-20% 0px -70% 0px', threshold: 0 }
    )
    const anchors = document.querySelectorAll('.icon-heading-block, #overview')
    anchors.forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [components])

  if (!project) {
    return (
      <Layout>
        <div style={{ padding: "100px 20px", textAlign: "center" }}>
          <h1>Case Study Not Found</h1>
          <p>The requested case study could not be found.</p>
          <Link href="/">← Back to Home</Link>
        </div>
      </Layout>
    )
  }

  // Locked and not yet unlocked: render only the public shell plus the gate.
  // The protected body is not in this bundle — it is fetched after unlock.
  if (isLocked && !caseStudy) {
    return (
      <Layout>
        <div className="case-study-page">
          <CaseStudyLockedShell
            project={project}
            loading={restoringAccess}
            error={accessError}
            onRetry={() => loadWithToken()}
            onRequestAccess={() => setGateOpen(true)}
          />
          <CaseStudyFooter relatedProjects={relatedProjects} />
        </div>

        <LockedProjectModal
          isOpen={gateOpen}
          onClose={() => setGateOpen(false)}
          projectSlug={slug}
          projectTitle={project.title}
          onPasswordCorrect={handleUnlocked}
        />
      </Layout>
    )
  }

  if (!caseStudy) {
    return (
      <Layout>
        <div style={{ padding: "100px 20px", textAlign: "center" }}>
          <h1>Case Study Not Found</h1>
          <p>The requested case study could not be found.</p>
          <Link href="/">← Back to Home</Link>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <ScrollProgress />
      <div className="case-study-page" style={accent ? { "--cs-accent": accent } : undefined}>

        {!hasHeroSectionComponent && project.heroImage?.asset?.url && (
          <div className="hero-image">
            <SanityImg
              image={project.heroImage}
              fallbackAlt={project.title}
              width={1920}
              sizes="100vw"
              className="hero-image-content"
            />
          </div>
        )}

        {hasHeroSectionComponent && (
          <HeroSection {...firstComponent} />
        )}

        {!hasHeroSectionComponent && (
          <div className="cs-intro-wrapper">
            <div id="overview" className="project-intro">
              <h1 className="project-title">{project.title}</h1>
              <div className="project-meta-row">
                <div className="meta-item">
                  <span className="meta-label">Client:</span>
                  <span className="meta-value"> {project.client}</span>
                </div>
                <div className="meta-item">
                  <span className="meta-label">Project type:</span>
                  <span className="meta-value"> {project.projectType || "UX/UI Design"}</span>
                </div>
              </div>
              {project.introText && (
                <p className="project-intro-text">{project.introText}</p>
              )}
            </div>
          </div>
        )}

        <div className="cs-body-layout">
          <aside className="cs-toc-col" style={{ paddingTop: tocOffset > 0 ? `${tocOffset}px` : undefined }}>
            <TableOfContents components={components} activeId={activeId} />
          </aside>

          <div className="cs-content-col">
            {components.map((component, index) => {
              if (!component || !component._type) return null
              if (index === 0 && hasHeroSectionComponent) return null
              switch (component._type) {
                case 'heroSection':
                  return <HeroSection key={index} {...component} />
                case 'textBlock':
                  return <TextBlock key={index} {...component} />
                case 'sectionTitleBlock':
                  return <SectionTitleBlock key={index} {...component} />
                case 'tagBlock':
                  return <TagBlock key={index} {...component} />
                case 'imageComponent':
                  return <ImageComponent key={index} {...component} />
                case 'videoComponent':
                  return <VideoComponent key={index} {...component} />
                case 'sectionDivider':
                  return <SectionDivider key={index} {...component} />
                case 'spacer':
                  return <Spacer key={index} {...component} />
                case 'sliderComponent':
                  return <SliderComponent key={index} {...component} />
                case 'iconHeadingBlock':
                  return <IconHeadingBlock key={index} {...component} />
                case 'ndaNotice':
                  return <NdaNotice key={index} {...component} />
                case 'splitHero':
                  return <SplitHero key={index} {...component} />
                case 'imagePodGrid':
                  return <ImagePodGrid key={index} {...component} />
                case 'iconPodGrid':
                  return <IconPodGrid key={index} {...component} />
                case 'numberedFindings':
                  return <NumberedFindings key={index} {...component} />
                case 'pullQuote':
                  return <PullQuote key={index} {...component} accent={accent} />
                case 'objectivesList':
                  return <ObjectivesList key={index} {...component} />
                case 'decisionBlock':
                  return <DecisionBlock key={index} {...component} />
                case 'statsBand':
                  return <StatsBand key={index} {...component} />
                case 'detailsGrid':
                  return <DetailsGrid key={index} {...component} />
                case 'journeyCards':
                  return <JourneyCards key={index} {...component} />
                case 'calloutBanner':
                  return <CalloutBanner key={index} {...component} />
                case 'keyQuestion':
                  return <KeyQuestion key={index} {...component} />
                case 'optionsComparison':
                  return <OptionsComparison key={index} {...component} />
                case 'findingDecisionMap':
                  return <FindingDecisionMap key={index} {...component} />
                case 'processFlow':
                  return <ProcessFlow key={index} {...component} />
                case 'cardGrid':
                  return <CardGrid key={index} {...component} />
                case 'hierarchyDiagram':
                  return <HierarchyDiagram key={index} {...component} />
                case 'beforeAfterSlider':
                  return <BeforeAfterSlider key={index} {...component} />
                case 'liveDemoLink':
                  return <LiveDemoLink key={index} {...component} />
                case 'phoneDemo':
                  return <PhoneDemo key={index} {...component} />
                case 'browserDemo':
                  return <BrowserDemo key={index} {...component} />
                case 'demoPrompt':
                  return <DemoPrompt key={index} {...component} />
                case 'roleResults':
                  return <RoleResults key={index} {...component} />
                default:
                  return null
              }
            })}
          </div>
        </div>

        <CaseStudyFooter relatedProjects={relatedProjects} />
      </div>

      <CaseStudyStyles />
    </Layout>
  )
}

const CASE_STUDY_CSS = `
        /* Full-bleed by being a plain full-width block. It used to carry
           margin-left: -100px to cancel main's padding, which also widened its
           auto width by 100px and left every centred child half that distance
           off the page's true centre. main owns no inset now, so neither is
           needed. */
        .case-study-page {
          background: transparent;
          min-height: 100vh;
          position: relative;
          overflow-x: clip;
        }

        .cs-locked-panel {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 12px;
          max-width: 560px;
          margin: 0 0 120px;
          margin-inline-start: var(--page-inline);
          padding: 32px 35px;
          border-radius: 5px;
          background: var(--white-not-wyt);
          border: 1px solid rgba(29, 28, 28, 0.08);
        }

        .cs-locked-title {
          font-family: var(--font-nhd);
          font-size: 25px;
          font-weight: 700;
          line-height: 130%;
          color: var(--black-pitch-nah);
          margin: 0;
        }

        .cs-locked-text {
          font-family: var(--font-nhd);
          font-size: 14px;
          font-weight: 400;
          line-height: 140%;
          color: var(--grey-just);
          margin: 0;
        }

        .cs-locked-error {
          font-family: var(--font-nhd);
          font-size: 14px;
          font-weight: 500;
          line-height: 140%;
          color: var(--orange);
          margin: 0;
        }

        .cs-locked-btn {
          margin-top: 8px;
          padding: 12px 22px;
          border: none;
          border-radius: 5px;
          background: var(--orange);
          color: var(--white-heavenly);
          font-family: var(--font-nhd);
          font-size: 14px;
          font-weight: 500;
          letter-spacing: 0.42px;
          cursor: pointer;
          transition: opacity 0.2s ease;
        }

        .cs-locked-btn:hover:not(:disabled) { opacity: 0.85; }
        .cs-locked-btn:disabled { opacity: 0.6; cursor: default; }

        @media (max-width: 1199px) {
          .cs-locked-panel { margin-bottom: 80px; padding: 24px 22px; }
        }

        .hero-section-component {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 40px;
          align-items: center;
          padding: 100px 0;
          padding-inline: var(--page-inline);
        }

        .hero-section-text {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .hero-section-headline {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 75px;
          font-weight: 500;
          line-height: 100%;
          color: var(--black-pitch-nah);
          margin: 0;
        }

        .hero-section-subtext {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 20px;
          font-weight: 400;
          line-height: 140%;
          color: var(--black-pitch-nah);
          margin: 0;
        }

        .hero-section-date {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 400;
          line-height: 140%;
          color: var(--grey-just);
          margin: 0;
        }

        .hero-section-date-dot {
          display: inline-block;
          width: 5px;
          height: 5px;
          background: var(--orange);
          flex-shrink: 0;
        }

        /* Fixed 512 x 400 on desktop. The grid's align-items: center centres
           the text column against it. Tablet and mobile override the size
           below. */
        .hero-section-image {
          width: 512px;
          height: 400px;
          overflow: hidden;
          justify-self: end;
          /* Matches the shadow baked into the KRFI mockup export: a short
             glow at the sides (gone by ~30px) and a longer fall below (gone
             by ~80px). overflow: hidden clips the image, not this shadow. */
          box-shadow:
            0 0 24px rgba(0, 0, 0, 0.08),
            0 30px 60px -20px rgba(0, 0, 0, 0.3);
        }

        /* "Image Shadow" switched off in the Studio's Hero Section. */
        .hero-section-image.no-shadow {
          box-shadow: none;
        }

        .hero-section-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        @media (max-width: 1199px) {
          .hero-section-component {
            grid-template-columns: 1fr;
            gap: 30px;
            /* Was 40px 0, which left no room for the fixed nav and put the
               headline behind the logo. */
            padding-block: calc(var(--nav-h) + 24px) 40px;
          }
          /* line-height kept at 95%, as before the desktop change to 100%. */
          .hero-section-headline { font-size: 45px; line-height: 95%; }
          .hero-section-image {
            width: 100%;
            height: 350px;
            justify-self: stretch;
          }
        }

        @media (max-width: 767px) {
          .hero-section-headline { font-size: 45px; line-height: 95%; }
          .hero-section-image {
            width: 100%;
            height: auto;
            max-height: 350px;
            justify-self: stretch;
          }
        }

        .hero-image {
          width: 100%;
          height: 434px;
          overflow: hidden;
        }

        .hero-image-content {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        /* Two grids, one track. --cs-toc-w (layout.css) sizes the table of
           contents; the body absorbs whatever is left via 1fr, so the content
           column widens as the TOC narrows rather than being pinned.

           .cs-intro-wrapper's first column holds nothing — .project-intro sits
           in column 2. Its only job is to match the TOC track so the case study
           title lands directly above the body text, which is why both rules
           must read the same token. Three of the four case studies render this
           wrapper; the fourth opens with a heroSection instead. */
        .cs-intro-wrapper {
          display: grid;
          grid-template-columns: var(--cs-toc-w) 1fr;
          gap: 0 60px;
          padding: 60px 0 40px;
          padding-inline: var(--page-inline);
        }

        .cs-body-layout {
          display: grid;
          grid-template-columns: var(--cs-toc-w) 1fr;
          /* Column channel only. The 1fr content column absorbs it, so the
             TOC stays exactly --cs-toc-w wide. */
          gap: 0 60px;
          padding: 0 0 100px;
          padding-inline: var(--page-inline);
          align-items: start;
        }

        .cs-toc-col {
          position: sticky;
          top: 40px;
        }

        .toc-heading {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          color: var(--grey-misty);
          margin: 0 0 16px;
        }

        .toc-list {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .toc-item { margin: 0; }

        .toc-link {
          display: block;
          padding-left: 20px;
          position: relative;
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 400;
          color: var(--grey-just);
          text-decoration: none;
          transition: color 0.2s ease;
          line-height: 1.4;
        }

        .toc-link:hover {
          color: var(--black-pitch-nah);
          font-weight: 500;
        }

        .toc-link--active {
          color: var(--black-pitch-nah);
          font-weight: 500;
        }

        .toc-link--active::before {
          content: '';
          position: absolute;
          left: 0;
          top: 50%;
          transform: translateY(-50%);
          width: 10px;
          height: 10px;
          background: #FBBF24;
        }

        /* The only vertical spacing between components: 20px, every pair, at
           every width. Components set no vertical margin of their own, because
           a flex column adds margins to its gap instead of collapsing them. A
           spacer sits inside this rhythm, so one of size N puts N + 40px
           between the components either side of it. */
        .cs-content-col {
          display: flex;
          flex-direction: column;
          gap: 20px;
          min-width: 0;  /* prevent grid item from expanding beyond its 1fr track */
        }

        .project-intro {
          grid-column: 2;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .project-title {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 65px;
          font-weight: 700;
          line-height: 100%;
          color: var(--black-pitch-nah);
          max-width: 590px;
        }

        .project-meta-row {
          display: flex;
          gap: 10px;
        }

        .meta-item {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 400;
          line-height: 120%;
          letter-spacing: 0.42px;
          color: var(--black-pitch-nah);
        }

        .meta-label { color: var(--orange); }

        .project-intro-text {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 400;
          line-height: 120%;
          letter-spacing: 0.42px;
          color: var(--black-pitch-nah);
        }

        .text-section-title {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 32.5px;
          font-weight: 700;
          line-height: 95%;
          color: var(--black-pitch-nah);
          margin: 0;
        }

        .text-body {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 400;
          line-height: 120%;
          letter-spacing: 0.42px;
          color: var(--black-pitch-nah);
        }

        .text-tag {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 500;
          line-height: 120%;
          background: #FBBF24;
          color: var(--black-nue-black);
          padding: 4px 12px;
          border-radius: 0px;
          width: fit-content;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        /* ── Typography utility classes ── */
        .type-body-small,
        .type-body-small-semibold,
        .type-body-small-bold,
        .type-body-xsmall,
        .type-title-xsmall,
        .type-title-small,
        .type-title-medium,
        .type-title-large,
        .type-display-small,
        .type-display-medium,
        .type-display-large,
        .type-display-xlarge {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          color: var(--black-pitch-nah);
          margin: 0;
        }

        .type-body-small        { font-size: 15px;   line-height: 140%; font-weight: 400; letter-spacing: 0.03em; }
        .type-body-small-semibold { font-size: 14px; line-height: 120%; font-weight: 500; }
        .type-body-small-bold   { font-size: 14px;   line-height: 120%; font-weight: 700; }
        .type-body-xsmall       { font-size: 12px;   line-height: 120%; font-weight: 700; }
        .type-title-xsmall      { font-size: 18px;   line-height: 95%;  font-weight: 700; }
        .type-title-small       { font-size: 20px;   line-height: 95%;  font-weight: 700; }
        .type-title-medium      { font-size: 25px;   line-height: 130%; font-weight: 700; }
        .type-title-large       { font-size: 28px;   line-height: 95%;  font-weight: 700; }
        .type-display-small     { font-size: 32.5px; line-height: 120%; font-weight: 700; }
        .type-display-medium    { font-size: 45px;   line-height: 100%; font-weight: 700; }
        .type-display-large     { font-size: 65px;   line-height: 100%; font-weight: 700; }
        .type-display-xlarge    { font-size: 80px;   line-height: 90%;  font-weight: 500; }

        .image-grid {
          display: grid;
          width: 100%;
          height: 800px;
        }

        .image-grid.gaps-enabled { gap: 20px; }
        .image-grid.gaps-disabled { gap: 0px; }
        .grid-2 { grid-template-columns: 1fr 1fr; }
        .grid-3 { grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; }
        .grid-3 .grid-item.full-height { grid-row: span 2; }
        .grid-4-horizontal { grid-template-columns: 1fr 1fr 1fr 1fr; }
        .grid-4-square { grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; }
        .grid-5 { grid-template-columns: 1fr 1fr 1fr 1fr; grid-template-rows: auto auto; }
        .grid-5 .grid-item.full-width { grid-column: 1 / -1; }
        .grid-item { overflow: hidden; }
        .grid-item img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .height-fixed-800 { height: 800px; }
        .image-single.height-fixed-800 { height: 800px; }
        .image-single img { width: 100%; height: 100%; object-fit: cover; }

        .section-divider { display: flex; flex-direction: column; gap: 10px; scroll-margin-top: 100px; }

        .divider-style-line::before {
          content: '';
          display: block;
          border-top: 0.5px solid rgba(29,28,28,0.2);
          margin-bottom: 16px;
        }
        .divider-style-double-line::before {
          content: '';
          display: block;
          border-top: 3px double rgba(29,28,28,0.2);
          margin-bottom: 16px;
        }
        .divider-style-dotted::before {
          content: '';
          display: block;
          border-top: 1px dotted rgba(29,28,28,0.2);
          margin-bottom: 16px;
        }
        .divider-style-none::before { display: none; }

        .section-tag {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 500;
          line-height: 120%;
          background: #FBBF24;
          color: var(--black-nue-black);
          padding: 4px 12px;
          border-radius: 0px;
          width: fit-content;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .section-title {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 32.5px;
          font-weight: 700;
          line-height: 95%;
          color: var(--black-pitch-nah);
          margin: 0;
        }

        /* ── NDA Notice ── */
        .nda-notice {
          display: flex;
          flex-direction: row;
          align-items: flex-start;
          gap: 12px;
          padding: 26px 30px;
          border: 0.5px solid rgba(29,28,28,0.15);
          border-radius: 5px;
          background: rgb(255, 255, 255);
          width: 100%;
          box-sizing: border-box;
        }

        .nda-notice-icon {
          flex-shrink: 0;
          margin-top: 1px;
        }

        .nda-notice-text {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 15px;
          font-weight: 400;
          line-height: 140%;
          color: #1D1C1C;
          margin: 0;
        }

        /* ── Icon Heading Block ── */
        /* Left-aligned, on the same edge as the body text below it. The icon
           and heading used to be centred in a narrow column above full-width,
           left-aligned paragraphs. */
        .icon-heading-block {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          width: 100%;
          scroll-margin-top: 100px;
        }

        .ihb-icon {
          margin-bottom: 20px;
          flex-shrink: 0;
        }

        /* 100px wide; height follows the icon's own shape. */
        .ihb-icon img {
          width: 100px;
          height: auto;
          object-fit: contain;
          display: block;
        }

        .ihb-tag {
          margin: 0 0 16px;
        }

        /* Spans the full content column, the same width as .ihb-body below. */
        .ihb-heading {
          margin-bottom: 20px;
          max-width: none;
        }

        .ihb-body {
          display: flex;
          flex-direction: column;
          gap: 20px;
          width: 100%;
        }

        .ihb-para {
          margin: 0;
          letter-spacing: 0.42px;
        }

        @media (max-width: 767px) {
          .ihb-heading { font-size: 25px; }
        }

        /* ── Video Component ── */
        /* No vertical margin: .cs-content-col's gap spaces it. */
        .video-container { width: 100%; }

        .video-player {
          width: 100%;
          height: auto;
          max-height: 600px;
          object-fit: contain;
          background: #000;
        }

        .video-player[src*="youtube.com"],
        .video-player[src*="youtu.be"] {
          aspect-ratio: 16 / 9;
          height: auto;
          min-height: 200px;
          background: #000;
        }

        .video-caption {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 400;
          line-height: 120%;
          letter-spacing: 0.42px;
          color: var(--grey-misty);
          margin-top: 10px;
          text-align: center;
        }

        .video-error {
          padding: 20px;
          text-align: center;
          color: var(--grey-misty);
          background: rgba(29,28,28,0.05);
          border-radius: 4px;
        }

        .video-error p {
          margin: 0;
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 14px;
        }

        /* ── Slider Component ── */
        .slider-component {
          width: 100%;
          margin-left: 0;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .slider-image {
          width: 100%;
          height: auto;
          display: block;
          object-fit: cover;
        }

        .slider-controls-bar {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 0 0 20px;
        }

        .slider-arrow-btn {
          background: none;
          border: none;
          padding: 0;
          cursor: pointer;
          display: flex;
          align-items: center;
          transition: opacity 0.2s ease;
        }

        .slider-arrow-btn:disabled { cursor: default; }

        .slider-dots {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .slider-dot {
          width: 10px;
          height: 3px;
          border-radius: 1.7px;
          background: rgba(29,28,28,0.2);
          border: none;
          cursor: pointer;
          padding: 0;
          transition: all 0.25s ease;
          flex-shrink: 0;
        }

        .slider-dot.active {
          width: 24px;
          border-radius: 4px;
          background: #EE550E;
        }

        @media (max-width: 767px) {
          .slider-component { width: 100%; margin-left: 0; }
        }

        @media (max-width: 767px) {
          .slider-component {
            width: calc(100% + 78px);
            margin-left: -39px;
          }
        }

        /* ── Case Study Footer ── */
        .cs-footer {
          width: 100%;
          padding: 0 0 60px;
          padding-inline: var(--page-inline);
          border-top: solid rgba(29,28,28,0.2) 0.5px;
        }

        .cs-footer-projects {
          padding: 60px 0 40px;
        }

        .cs-footer-projects-title {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 32.5px;
          font-weight: 500;
          line-height: 120%;
          letter-spacing: 0.42px;
          color: var(--grey-misty);
          margin: 0 0 24px;
        }

        .cs-footer-projects-list {
          display: flex;
          flex-direction: column;
        }

        .cs-footer-project-link {
          text-decoration: none;
          color: inherit;
          display: block;
          transition: all 0.2s ease;
        }

        .cs-footer-project-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 14px 0;
        }

        .cs-footer-project-name {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 700;
          line-height: 120%;
          color: var(--black-pitch-nah);
          transition: color 0.2s ease;
        }

        /* Same client · year treatment as the home and sandbox lists. */
        .cs-footer-project-meta {
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .cs-footer-project-client,
        .cs-footer-project-year {
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 400;
          line-height: 120%;
          letter-spacing: 0.42px;
          color: var(--grey-misty);
          transition: color 0.2s ease;
        }

        .cs-footer-project-link:hover .cs-footer-project-name { color: #EE550E; }
        .cs-footer-project-link:hover .cs-footer-project-client,
        .cs-footer-project-link:hover .cs-footer-project-year,
        .cs-footer-project-link:hover .dot { color: var(--black-pitch-nah); }

        .cs-footer-divider {
          width: 100%;
          height: 0;
          border-top: 0.5px solid rgba(29,28,28,0.2);
        }

        /* The rules go between rows, so the list ends on its last project
           rather than on a rule. */
        .cs-footer-project-link:last-child .cs-footer-divider {
          display: none;
        }

        /* Bottom bar. No top rule: it sat 54px under the last project, far
           enough from the list to read as a stray line rather than part of it. */
        .cs-footer-bottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-top: 32px;
        }

        /* Social links */
        .social-links {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .social-link {
          display: flex;
          align-items: center;
          gap: 4px;
          font-family: 'Neue Haas Display', 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 400;
          line-height: 120%;
          color: var(--grey-misty);
          text-decoration: none;
          background: none;
          border: none;
          cursor: pointer;
          padding: 0;
          transition: color 0.2s ease;
        }

        .social-link:hover { color: var(--orange); }

        /* ── Responsive ── */
        /* Horizontal insets are owned by --page-inline at every width, so the
           only things left here are vertical rhythm and type scale. The column
           collapse moves to 1199 to match the Figma tablet frame, which has no
           table of contents. */
        @media (max-width: 1199px) {
          .cs-intro-wrapper { padding-block: 40px 30px; }
          .cs-body-layout { padding-block: 0 100px; }
          .project-title { font-size: 45px; }

          .cs-intro-wrapper { grid-template-columns: 1fr; }
          .project-intro { grid-column: 1; }
          .cs-body-layout { grid-template-columns: 1fr; }
          .cs-toc-col { display: none; }
        }

        @media (max-width: 767px) {
          .project-title { font-size: 35px; }
          .project-meta-row { flex-direction: column; gap: 10px; }
          .cs-footer-bottom {
            flex-direction: column;
            align-items: flex-start;
            gap: 16px;
          }
          .image-grid { height: auto; }
          .height-fixed-800 { height: auto; max-height: 450px; }
          .image-single.height-fixed-800 { max-height: 450px; }
        }

        @media (max-width: 767px) {
          .case-study-page {
            background: transparent;
            padding: 0;
          }
          .hero-image { width: 100%; height: 346px; margin-top: 0; }
          .cs-intro-wrapper { padding-block: 40px 20px; }
          .cs-body-layout { padding-block: 0 100px; }
          .project-intro { display: flex; flex-direction: column; gap: 20px; }
          .project-title {
            font-size: 32.5px;
            font-weight: 700;
            line-height: 95%;
            color: #1D1C1C;
            max-width: 100%;
          }
          .project-meta-row { display: flex; flex-direction: column; gap: 10px; }
          .meta-item {
            font-size: 14px;
            font-weight: 400;
            line-height: 120%;
            letter-spacing: 0.42px;
            color: #1D1C1C;
          }
          .meta-label { color: #EE550E; }
          .project-intro-text {
            font-size: 14px;
            font-weight: 400;
            line-height: 120%;
            letter-spacing: 0.42px;
            color: #1D1C1C;
          }
          .cs-footer-bottom { flex-wrap: wrap; gap: 16px; }
          .social-links { flex-wrap: wrap; gap: 12px; }
          .height-fixed-800 { max-height: 350px; }
          .image-single.height-fixed-800 { max-height: 350px; }
          /* The caps above are for one image. A grid stacks its images into
             a single column here, so capping the grid box let the images spill
             out of it and over "More projects" (867px of images in a 350px
             box on Android minimalist theme). The grid takes its content's
             height instead. */
          .image-grid.height-fixed-800 { max-height: none; }
          .image-grid.grid-2 { grid-template-columns: 1fr; }
          .nda-notice { padding: 16px 18px; }
          .image-grid.grid-3 { grid-template-columns: 1fr; grid-template-rows: auto; }
          .image-grid.grid-3 .grid-item.full-height { grid-row: auto; }
          .image-grid.grid-4-horizontal { grid-template-columns: 1fr 1fr; }
          .image-grid.grid-4-square { grid-template-columns: 1fr 1fr; }
          .image-grid.grid-5 { grid-template-columns: 1fr 1fr; }
          .image-grid.grid-5 .grid-item.full-width { grid-column: 1 / -1; }
        }
      `

// A component rather than an inline <style> so /cs-components/ renders the
// same rules around the same blocks.
export const CaseStudyStyles = () => <style>{CASE_STUDY_CSS}</style>


