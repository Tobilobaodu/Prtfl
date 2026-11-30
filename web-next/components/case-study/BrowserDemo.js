'use client'

import * as React from "react"
import DeviceDemo from "./DeviceDemo"

/**
 * A live HTML demo inside a desktop browser window, shown at 1440 wide and
 * scrollable, with notes as numbered pins. See DeviceDemo.js.
 */
const BrowserDemo = (props) => <DeviceDemo {...props} device="browser" />

export default BrowserDemo
