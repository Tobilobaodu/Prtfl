import * as React from "react"
import * as styles from "./blocks.module.css"

const ALIGNS = ["left", "center", "right"]

/**
 * A heading, an optional line of text and a dark button that opens a demo in
 * a new tab. `align` moves the whole block (text alignment and the button)
 * to the left, centre or right of the content column. A demo picked from the
 * Studio list wins over a typed URL. Renders nothing without either.
 */
const DemoPrompt = ({ heading, text, demo, linkUrl, linkLabel, align = "center" }) => {
  const href = demo || linkUrl
  if (!href) return null
  const side = ALIGNS.includes(align) ? align : "center"

  return (
    <div className={`${styles.block} ${styles.demoPrompt}`} data-align={side}>
      <h3 className={styles.demoPromptHeading}>{heading || "Click above to explore"}</h3>
      {text && <p className={styles.demoPromptText}>{text}</p>}
      <a className={styles.demoPromptButton} href={href} target="_blank" rel="noopener noreferrer">
        {linkLabel || "Click here"}
        {/* The design's arrow: the outline it draws through a mask is the
            same as a 1px stroke over the matching fill. */}
        <svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor"
          stroke="currentColor" strokeWidth="1" aria-hidden="true">
          <path d="M6.2872 14.773L12.7396 8.32069V14.2427H14.2422V5.75743H5.75687V7.26003H11.6789L5.22654 13.7124L6.2872 14.773Z" />
        </svg>
        <span className={styles.srOnly}> (opens in a new tab)</span>
      </a>
    </div>
  )
}

export default DemoPrompt
