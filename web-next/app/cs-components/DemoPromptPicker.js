'use client'

import * as React from "react"
import { DemoPrompt } from "../../components/case-study"

const OPTIONS = [
  { value: "left", label: "Left" },
  { value: "center", label: "Centre" },
  { value: "right", label: "Right" },
]

/**
 * The Demo Prompt on /cs-components/ with a Left / Centre / Right switch, the
 * same choice as the block's Alignment field in the Studio.
 *
 * The switch is positioned out of flow (in the left margin on wide screens),
 * so this wrapper's box is the block's box and SpacingGuides measures the
 * block alone.
 */
const DemoPromptPicker = (props) => {
  const [align, setAlign] = React.useState("center")

  return (
    <div className="cs-align-demo">
      <div className="cs-align-switch" role="radiogroup" aria-label="Demo Prompt alignment">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={align === o.value}
            onClick={() => setAlign(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
      <DemoPrompt {...props} align={align} />
    </div>
  )
}

export default DemoPromptPicker
