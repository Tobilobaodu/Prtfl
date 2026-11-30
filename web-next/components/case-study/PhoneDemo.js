'use client'

import * as React from "react"
import DeviceDemo from "./DeviceDemo"

/** A live HTML demo inside an iPhone frame, with notes. See DeviceDemo.js. */
const PhoneDemo = (props) => <DeviceDemo {...props} device="phone" />

export default PhoneDemo
