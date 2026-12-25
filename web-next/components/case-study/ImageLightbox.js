'use client'

import * as React from "react"
import { sanityImageUrl } from "../../utils/sanityImage"
import { getLenis } from "../../lib/lenis"
import * as styles from "./ImageLightbox.module.css"

/**
 * Full-screen view of one image from a set, with previous/next when the set
 * has more than one.
 *
 * Built on a native <dialog> opened with showModal(), so focus trapping, the
 * top layer and Escape come from the browser. Escape fires `cancel`, which is
 * routed through onClose so React stays the source of truth for `index`.
 *
 * `index` is null when closed.
 */
const ImageLightbox = ({ images = [], index, onClose, onIndexChange }) => {
  const dialogRef = React.useRef(null)
  const isOpen = index !== null && index !== undefined && !!images[index]
  const count = images.length

  React.useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  // Same scroll lock as LockedProjectModal: overflow on <html> (body alone
  // does not propagate because layout.css sets html { overflow-y: auto }),
  // plus stopping Lenis, which scrolls by assigning scrollTop.
  React.useEffect(() => {
    if (!isOpen) return
    const rootStyle = document.documentElement.style
    const originalBody = document.body.style.overflow
    const originalRoot = rootStyle.overflow
    document.body.style.overflow = "hidden"
    rootStyle.overflow = "hidden"
    getLenis()?.stop()
    return () => {
      document.body.style.overflow = originalBody
      rootStyle.overflow = originalRoot
      getLenis()?.start()
    }
  }, [isOpen])

  const step = React.useCallback(
    (delta) => onIndexChange?.((index + delta + count) % count),
    [index, count, onIndexChange]
  )

  React.useEffect(() => {
    if (!isOpen || count < 2) return
    const onKey = (e) => {
      if (e.key === "ArrowRight") step(1)
      if (e.key === "ArrowLeft") step(-1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [isOpen, count, step])

  const image = isOpen ? images[index] : null
  const url = image?.asset?.url

  return (
    // The backdrop click below is a mouse-only shortcut. Keyboard users already
    // close with Esc (onCancel) and page with the arrow keys (window listener).
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label="Expanded image"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // A click that lands on the dialog itself (not the image or a control)
      // is a click on the backdrop area.
      onClick={(e) => {
        if (e.target === e.currentTarget || e.target.dataset.backdrop) onClose()
      }}
    >
      {url && (
        <div className={styles.stage} data-backdrop="true">
          <img
            key={url}
            className={styles.image}
            src={sanityImageUrl(url, { width: 2400, quality: 85 })}
            alt={image?.alt || `Project image ${index + 1}`}
          />
        </div>
      )}

      <button type="button" className={styles.close} onClick={onClose} data-cursor="snap-close" aria-label="Close">
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>

      {count > 1 && isOpen && (
        <>
          <button
            type="button"
            className={`${styles.nav} ${styles.prev}`}
            onClick={() => step(-1)}
            data-cursor="snap-prev"
            aria-label="Previous image"
          >
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
              <path d="M14 4l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            className={`${styles.nav} ${styles.next}`}
            onClick={() => step(1)}
            data-cursor="snap-next"
            aria-label="Next image"
          >
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
              <path d="M8 4l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div className={styles.counter} aria-live="polite">
            {index + 1} / {count}
          </div>
        </>
      )}
    </dialog>
  )
}

/**
 * Wraps a thumbnail so it opens the lightbox. Fills its cell, so the existing
 * `img { width: 100%; height: 100% }` rules keep working inside it.
 */
export const ExpandableImage = ({ onOpen, label = "Expand image", children }) => (
  <button type="button" className={styles.trigger} onClick={onOpen} aria-label={label}>
    {children}
  </button>
)

export default ImageLightbox
