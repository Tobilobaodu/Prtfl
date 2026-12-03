/*
  Sterling University app demo: screen changes, lists and small interactions.
  Everything is local; nothing is sent anywhere.
*/
(() => {
  const $ = (s, el = document) => el.querySelector(s)
  const $$ = (s, el = document) => [...el.querySelectorAll(s)]
  const app = $("#app")
  const IMG = "/sterling-demo/img/"
  const SVG = "/sterling-demo/svg/"
  const R = "/sterling-demo/renders/"
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")

  /* ---------- Fit: the app is laid out at 428 wide and zoomed to the screen ---------- */
  const fit = () => {
    const z = Math.min(1, window.innerWidth / 428)
    app.style.zoom = z
    app.style.height = `${window.innerHeight / z}px`
  }
  fit()
  addEventListener("resize", fit)

  /* ---------- Data, copied from the Figma file ---------- */
  const LECTURES = [
    ["07:05 AM", "08:05 AM", "CMP 203 - Foundation of Computer Engineering"],
    ["08:25 AM", "09:25 AM", "CMP 409 - Big Data Analysis Theory"],
    ["10:35 AM", "12:00 PM", "CMP 221 - Artificial Intelligence"],
    ["01:00 PM", "02:00 PM", "MTH 321 - Advance Statistics & Electronics"],
    ["02:30 PM", "03:30 PM", "BUS 203 - Business Fundamentals"],
  ]
  const ASSIGNMENTS = [
    ["MTH 321 - Advance Statistics & Electronics", "Due - Today"],
    ["COM 321 - Argumented Reality", "Due - 14/Aug"],
    ["CMP 509 - Data Analytics Theory", "Due - 14/Aug"],
    ["CMP 409 - Big Data Analysis Theory", "Due - 15/Aug"],
  ]
  const COURSES = ["CMP 203 - Foundation of Computer Engineering", "COM 321 - Argumented Reality", "CMP 509 - Data Analytics Theory", "CMP 499 - Ruby on Rails", "CMP 599 - C#"]
  const VIDEOS = [
    ["MTH 321 - Advance Statistics & Electronics", "01:35 - 09 Nov 2020"],
    ["COM 321 - Argumented Reality", "03:02 - 08 Nov 2020"],
    ["CMP 509 - Data Analytics Theory", "02:05 - 08 Nov 2020"],
    ["CMP 203 - Foundation of Computer Engineering", "01:00 - 05 Nov 2020"],
  ]
  const SAVED = ["21b96d2d46.jpg", "abef6a2d25.jpg", "21b96d2d46.jpg", "64169eb015.png", "a41478db07.jpg", "21b96d2d46.jpg"]
  const EXAMS = [["CMP 203 - Foundation of Computer Engineering", "B"], ["MTH 321 - Advance Statistics & Electronics", "E"], ["COM 321 - Argumented Reality", "A"], ["CMP 409 - Big Data Analysis Theory", "C"], ["BUS 203 - Business Fundamentals", "B"]]
  const WORK = [["CMP 203 - Foundation of Computer Engineering", "70/100"], ["MTH 321 - Advance Statistics & Electronics", "45/100"], ["COM 321 - Argumented Reality", "85/100"], ["CMP 409 - Big Data Analysis Theory", "95/100"], ["BUS 203 - Business Fundamentals", "35/100"]]
  const PYTHON = "b725f06459.png"
  const BOOKS = {
    "dash-books": [["f56c9e8625.png", "The Art of Computer Programming"], ["279658ef02.png", "The Art of Computer Programming"], ["f3e068aec5.png", "The Art of Computer Programming"]],
    "lib-row1": [[PYTHON, "Python for Beginners"], ["e01273b424.png", "The HTML and CSS Workshop"], ["d890ef1bb2.png", "COMPTIA Security"]],
    "lib-row2": [["b38228b1fd.jpg", "The Art of Computer Programming"], ["855dfd88f2.png", "Computer Science Problems in Python"], ["f4f585d0ef.png", "Mastering Blockchain"]],
    "lib-row3": [["2c0e6ab8d0.png", "History of Graphics Design"], ["841ea0bfd8.png", "Graphics Design Rules"], ["f52a03f4ef.png", "How Design Makes us think"]],
    "lib-row4": [["6d8a5cb62e.png", "Introduction to Robotics"], ["d1a495e050.png", "Project Management"], ["e9566ce569.png", "Aerosol Technology"]],
  }
  const TILES = { academics: ["594-2856", "594-2822", "594-2833", "594-2844"], coach: ["641-13999", "594-2822", "594-2833", "641-13987"] }
  const SLOTS = [
    ["07:05 AM", "08:05 AM", "CMP 203", "Foundation of Computer Engineering"],
    ["08:25 AM", "09:25 AM", "CMP 409", "Big Data Analysis Theory"],
    ["10:35 AM", "12:00 PM", "CMP 499", "Ruby on Rails"],
    ["01:30 PM", "02:30 PM", "CMP 449", "Javascript Basics"],
    ["03:30 PM", "04:40 PM", "CMP 411", "Fundamental of Python"],
  ]
  const COACHES = [
    ["f5ab370c8a.jpg", "Lisa Yinka", "Health/Life Coach", "Lisa specialises in role shaping, career change, personal and professional development, leadership coaching", 53],
    ["d0a199f18f.jpg", "Femi Shoyinka", "Interview Coach", "Oliver specialises in role shaping, career change, personal and professional development, leadership coaching", 54],
    ["d479f45fff.jpg", "Dimeji Bankole", "Career Coach", "Dimeji specialises in role shaping, career change, personal and professional development, leadership coaching", 55],
    ["76d0206dcf.jpg", "Jane Balotelli", "Executive Career Coach", "Jane specialises in role shaping, career change, personal and professional development, leadership coaching", 56],
    ["4bc08451f9.jpg", "Prof. Wole Shoyinka", "Executive Career Coach", "Oliver specialises in role shaping, career change, personal and professional development, leadership coaching", 57],
  ]
  const DETAILS = [["First Name", "Israel"], ["Middle Name", "Stylebender"], ["Last Name", "Adesanya"], ["Gender", "Prefer Not To Say"], ["Contact Address", "No 3, Banklane Rd, City, State, Country"], ["Phone Number", "08723456771"]]
  const CHECKS = [["Advance Statistics & Electronics", "check-circle-11"], ["Argumented Reality", "check-circle-13"], ["Data Analytics Theory", "check-circle-14"], ["Big Data Analysis Theory", null], ["Artificial Intelligence", "check-circle-16"], ["Foundation of Computer Engineering", "remove-circle-12"]]
  const COURSE_LIST = ["CMP 409 - Big Data Analysis Theory", "MTH 321 - Advance Statistics", "CMP 203 - Foundation of Computer Engineering", "CMP 221 - Artificial Intelligence", "CMP 273 - Datasets, Strings & Logic", "CMP 411 - Fundamental of Python", "CMP 429 - Advance Stylesheet", "CMP 499 - Ruby on Rails", "CMP 449 - Javascript"]
  const P1 = "We also use them to provide you more relevant information in searches, and in ads on this and other sites."
  const FRIENDS = [
    ["3c3a90222c.jpg", "Adaku Bright", "We also use them to provide you more relevant information in searches, and in ads on this and other", "10 Nov 2020, 2:48", 8],
    ["5bd24ace14.jpg", "Nelson Gordon", "We also use them to provide you more relevant information", "10 Nov 2020, 11:08", 5],
    ["011369e038.jpg", "McGregor", P1, "10 Nov 2020, 10:01", 10],
    ["d0a199f18f.jpg", "Leslie Brentford", "We also use them to provide you more relevant information.", "13 Nov 2020, 08:08", 13],
    ["c55a83f0c5.jpg", "Ibrahim Adesanya", P1, "29 Apr 2020, 1:55", 6],
    ["ce1f3cb169.jpg", "Dembe Reddington", "We also use them to provide you more relevant information in searches.", "30 Apr 2020, 01:48", 1],
    ["e5b4c78191.jpg", "Jane Reddington", "The course work from Prof Usman Kamaru is a bit challenging!!!! ", "30 Apr 2020, 12:48", 3],
  ]
  const GROUPS = [
    ["fd5cfe577e.jpg", "Movie Addicts", "We also use them to provide you more relevant information in searches, and in ads on this.", 55],
    ["1723dd4cb0.jpg", "No Code Movement", P1, 16],
    ["ce586e3556.jpg", "Gastronomic Pleasure", P1, 16],
    ["24c791175a.jpg", "LV. Beethoven Lovers", P1, 16],
    ["22d191c320.jpg", "Molecular Biology", P1, 16],
    ["83c0b27c89.jpg", "New Invitation", "You’ve been invited to join “Cafe Racers”", 0],
  ]
  const L = "Sed do eiusmod temporLorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor,  sed do eiusmod tempor."
  const L2 = "Sed do eiusmod temporLorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod."
  const L3 = "Sed do eiusmod temporLorem ipsum dolor \nsit amet, consectetur adipiscing."
  const C = "consectetur adipiscing elit, sed do eiusmod tempor,  sed do eiusmod tempor."
  const NOTES = `${L} ${L}\n\n${L}${L} ${L}\n\nsed do eiusmod tempor,  sed do eiusmod tempor.${L}\n\nsed do eiusmod tempor,  sed do eiusmod tempor.${L} Sed do eiusmod tempor,  sed do eiusmod tempor.${L}\n\nsed do eiusmod tempor,  sed do eiusmod tempor.${L}`
  const TRANSCRIPT = `${L} ${L}\n\n${L}${L}${L}\n${L} ${L}\n\n${L}${L}${L}\n${L}${L}${L}`
  const ME = "4c0caeaa4f.jpg"

  /* ---------- Overlays live at the app root so they don't scroll ---------- */
  $$(".dim, .sheet, #book-zoom, .chatbar").forEach((el) => {
    el.dataset.owner = el.closest(".scr").id
    app.appendChild(el)
  })

  /* ---------- Navigation ---------- */
  const TAB_SVG = { cap: "menu-39", doc: "menu-62", book: "menu-51", mail: "menu-96", none: "menu-17" }
  const tabbar = $("#tabbar")
  let stack = []
  let current = null

  const show = (id, how = "in") => {
    const next = document.getElementById(id)
    if (!next || next === current) return
    if (current) current.classList.remove("on", "in", "back", "fade")
    closeOverlays()
    next.classList.remove("in", "back", "fade")
    void next.offsetWidth
    next.classList.add("on", how)
    current = next
    document.documentElement.dataset.statusBar = next.dataset.status || "dark"
    const top = next.dataset.top || "#fff"
    $("#top").style.background = top
    const tab = next.dataset.tab
    tabbar.classList.toggle("on", !!tab)
    if (tab) $("img", tabbar).src = `${SVG}${TAB_SVG[tab]}.svg`
    $$(".chatbar").forEach((el) => (el.style.display = el.dataset.owner === id ? "" : "none"))
    onShow[id]?.()
  }
  const go = (id, { reset = false, how } = {}) => {
    if (reset) stack = []
    if (!reset && current?.id === id) return
    stack.push(id)
    show(id, how || (reset ? "fade" : "in"))
  }
  const back = () => {
    if (stack.length < 2) return
    stack.pop()
    show(stack[stack.length - 1], "back")
  }
  const toast = (() => {
    let t
    return (msg) => {
      const el = $("#toast")
      el.textContent = msg
      el.classList.add("on")
      clearTimeout(t)
      t = setTimeout(() => el.classList.remove("on"), 1800)
    }
  })()
  const onShow = {}

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-go],[data-back],[data-tab-go],[data-toast]")
    if (!t) return
    if (t.dataset.toast) toast(t.dataset.toast)
    if (t.hasAttribute("data-back")) return back()
    if (t.dataset.tabGo) return go(t.dataset.tabGo, { reset: true })
    if (t.dataset.go) {
      if (t.dataset.go === "details") flow.details = t.dataset.mode === "settings" ? "settings" : "signup"
      if (t.dataset.go === "notify") flow.notify = t.dataset.mode === "settings" ? "settings" : "signup"
      go(t.dataset.go, { reset: t.hasAttribute("data-reset") })
      if (t.dataset.scroll) current.scrollTop = +t.dataset.scroll - 58
    }
  })
  const flow = { details: "signup", notify: "signup" }

  /* ---------- Onboarding ---------- */
  onShow.load = () => setTimeout(() => current?.id === "load" && go("splash1", { how: "fade" }), 1800)

  /* ---------- PIN pads ---------- */
  const pins = {}
  $$("[data-pins]").forEach((box) => {
    box.innerHTML = "<i>*</i>".repeat(+box.dataset.pins)
  })
  $$("[data-pad]").forEach((pad) => {
    const kind = pad.dataset.pad
    const last = kind === "fingerprint"
      ? `<button class="fp" data-fp aria-label="Use fingerprint"><img src="${SVG}fingerprint-8.svg" width="27" height="27" alt=""></button>`
      : kind === "fingerprint-small"
        ? `<button class="fp" data-fp aria-label="Use fingerprint"><img src="${SVG}group-7.svg" width="15" height="22" alt=""></button>`
        : "<span></span>"
    pad.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-key="${n}">${n}</button>`).join("") + `<span></span><button data-key="0">0</button>${last}`
    if (pad.closest("#pin")) pad.style.left = "21px"
  })
  const pinBox = () => $("[data-pins]", current)
  const typeDigit = (d) => {
    const box = pinBox()
    if (!box || box.dataset.busy) return
    const id = current.id
    pins[id] = (pins[id] || "") + d
    const n = pins[id].length
    $$("i", box).forEach((i, k) => i.classList.toggle("on", k < n))
    if (n < +box.dataset.pins) return
    box.dataset.busy = "1"
    const match = box.dataset.match
    setTimeout(() => {
      if (match && pins[match] && pins[match] !== pins[id]) {
        box.classList.add("shake")
        toast("Those PINs don’t match. Try again.")
        setTimeout(() => box.classList.remove("shake"), 400)
        clearPins(id)
        return
      }
      const next = box.dataset.next
      const keep = pins[id]
      clearPins(id)
      if (id === "create-pin") pins[id] = keep
      if (next === "details") flow.details = "signup"
      go(next, { reset: next === "dashboard" })
    }, 250)
  }
  const clearPins = (id) => {
    pins[id] = ""
    const box = $(`#${id} [data-pins]`)
    delete box.dataset.busy
    $$("i", box).forEach((i) => i.classList.remove("on"))
  }
  const unDigit = () => {
    const box = pinBox()
    if (!box || box.dataset.busy) return
    pins[current.id] = (pins[current.id] || "").slice(0, -1)
    $$("i", box).forEach((i, k) => i.classList.toggle("on", k < pins[current.id].length))
  }
  document.addEventListener("click", (e) => {
    const k = e.target.closest("[data-key]")
    if (k) return typeDigit(k.dataset.key)
    if (e.target.closest("[data-fp]")) {
      const box = pinBox()
      const n = +box.dataset.pins - (pins[current.id] || "").length
      for (let i = 0; i < n; i++) typeDigit(String((i * 3 + 1) % 10))
    }
  })
  document.addEventListener("keydown", (e) => {
    if (!pinBox() || e.target.matches("input")) return
    if (/^\d$/.test(e.key)) typeDigit(e.key)
    if (e.key === "Backspace") unDigit()
  })
  onShow.create = null
  onShow["create-pin"] = () => clearPins("create-pin")
  onShow.otp = (() => {
    let timer
    return () => {
      clearInterval(timer)
      let s = 107
      const el = $("#resend")
      const draw = () => (el.textContent = s > 0 ? `Resend OTP code in 0${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "Resend OTP code")
      draw()
      timer = setInterval(() => {
        s--
        draw()
        if (s <= 0 || current.id !== "otp") clearInterval(timer)
      }, 1000)
    }
  })()

  /* ---------- Personal details ---------- */
  $("#detail-rows").innerHTML = DETAILS.map(([k, v], i) => {
    const y = 237 + i * 55
    return `<button class="item" style="top:${y}px" data-toast="Contact the school admin to change this"><span class="a b f12 lh18" style="left:30px;top:11px">${k}</span><span class="a r f12 lh18" style="left:30px;top:28px">${esc(v)}</span></button><div class="ln" style="top:${y + 55}px"></div>`
  }).join("") + `<div class="ln" style="top:237px"></div>`
  $("#course-checks").innerHTML = CHECKS.map(([name, icon], i) => {
    const y = 908 + i * 55
    const src = icon ? `${SVG}${icon}.svg` : `${SVG}panorama-fish-eye-15.svg`
    return `<button class="item" style="top:${y}px" data-check="${icon ? 1 : 0}" data-on="${icon || "check-circle-11"}"><span class="a r f12 lh18" style="left:30px;top:19px">${esc(name)}</span><img class="a" src="${src}" width="19" height="19" style="left:366px;top:18px" alt=""></button><div class="ln" style="top:${y + 55}px"></div>`
  }).join("") + `<div class="ln" style="top:908px"></div>`
  $("#course-checks").addEventListener("click", (e) => {
    const b = e.target.closest("[data-check]")
    if (!b) return
    const on = b.dataset.check !== "1"
    b.dataset.check = on ? "1" : "0"
    $("img", b).src = `${SVG}${on ? b.dataset.on.replace("remove-circle-12", "check-circle-11") : "panorama-fish-eye-15"}.svg`
  })
  $("#details-save").addEventListener("click", () => {
    if (flow.details === "settings") { toast("Details saved"); back() } else go("notify")
  })
  // Notifications: from sign up they lead into the app; from Settings, back to it.
  $$("#notify [data-go='dashboard'], #allow [data-go='dashboard']").forEach((b) => {
    b.addEventListener("click", (e) => {
      if (flow.notify !== "settings") return
      e.stopImmediatePropagation()
      if (b.dataset.toast) toast(b.dataset.toast)
      while (stack.length > 1 && stack[stack.length - 1] !== "settings") stack.pop()
      show("settings", "back")
    }, true)
  })

  /* ---------- Home ---------- */
  const arrow = `<img src="${SVG}vector-23.svg" width="8" height="5.6" alt="to">`
  const fill = (name, html) => $$(`[data-list="${name}"]`).forEach((el) => (el.innerHTML = html))
  fill("lectures", LECTURES.map(([a, b, c]) => `<button class="row" style="width:428px" data-course="${esc(c)}" data-live><span class="time">${a} ${arrow} ${b}</span><span class="course">${esc(c)}</span></button>`).join(""))
  fill("assignments", ASSIGNMENTS.map(([c, d]) => `<div class="row"><span class="x19" style="left:18px">${esc(c)}</span><span class="due">${d}</span><button class="act press" data-course="${esc(c)}" data-submit>Submit</button></div>`).join(""))
  fill("courses", COURSES.map((c) => `<button class="row" style="width:428px" data-course="${esc(c)}"><span class="x19" style="left:18px">${esc(c)}</span></button>`).join(""))
  fill("videos", VIDEOS.map(([t, d]) => `<button class="row" style="width:428px;height:74px" data-go="video">
      <img class="a" src="${SVG}vector-34.svg" width="29" height="29" style="left:19px;top:23px" alt="Play">
      <span class="a r f11" style="left:61px;top:20px">${esc(t)}</span>
      <img class="a" src="${SVG}vector-33.svg" width="10" height="11.67" style="left:61px;top:40px" alt="">
      <span class="a b f11 lh15" style="left:75px;top:38px">${d}</span>
      <img class="a" src="${SVG}vector-35.svg" width="4" height="16" style="left:404px;top:29px" alt=""></button>`).join(""))
  fill("saved", SAVED.map((img) => `<button class="row" style="width:428px;height:74px" data-go="video">
      <img class="a" src="${IMG}${img}" style="left:19px;top:10px;width:66px;height:43px;object-fit:cover" alt="">
      <span class="a" style="left:19px;top:10px;width:66px;height:43px;background:rgba(0,0,0,.5)"></span>
      <img class="a" src="${SVG}play-84.svg" width="20" height="20" style="left:42px;top:22px" alt="Play">
      <span class="a r f11" style="left:98px;top:15px">CMP 409 - Big Data Analytical Process</span>
      <img class="a" src="${SVG}vector-33.svg" width="10" height="11.67" style="left:98px;top:35px" alt="">
      <span class="a b f11 lh15" style="left:112px;top:33px">01:35 - 09 Nov 2020</span>
      <img class="a" src="${SVG}vector-35.svg" width="4" height="16" style="left:404px;top:24px" alt=""></button>`).join(""))
  fill("exam-grades", EXAMS.map(([c, g]) => `<div class="row"><span class="x19">${esc(c)}</span><span class="grade">${g}</span></div>`).join(""))
  fill("work-grades", WORK.map(([c, g]) => `<div class="row"><span class="x19">${esc(c)}</span><span class="grade">${g}</span></div>`).join(""))
  const more = `<img src="${SVG}more-horizontal-24.svg" width="20" height="20" alt="">`
  Object.entries(BOOKS).forEach(([k, list]) =>
    fill(k, list.map(([img, t]) => `<div class="book" data-book="${img}" data-title="${esc(t)}"><img class="cover" src="${IMG}${img}" alt="${esc(t)}"><p class="bt">${esc(t)}${more}</p></div>`).join("")))
  $$('[data-list="tiles"]').forEach((rail) => {
    const ids = TILES[rail.closest(".scr").id]
    rail.innerHTML = ids.map((id) => `<div class="tile"><img src="${R}${id}.png" width="150" height="180" alt="Book"><button class="mark" data-toast="Saved for later" aria-label="Save for later"><img src="${SVG}turned-in-not-36.svg" width="22" height="22" alt=""></button></div>`).join("")
  })
  const railStart = () => $$('[data-list="tiles"]').forEach((r) => (r.scrollLeft = 160))
  onShow.academics = railStart
  onShow.coach = railStart

  $$(".days").forEach((d) => {
    d.innerHTML = [["13", "M"], ["14", "T"], ["15", "W"], ["16", "T"], ["17", "F"]].map(([n, l], i) => `<button class="day${i ? "" : " on"}"><b>${n}</b><span>${l}</span></button>`).join("")
    d.addEventListener("click", (e) => {
      const b = e.target.closest(".day")
      if (!b) return
      $$(".day", d).forEach((x) => x.classList.toggle("on", x === b))
    })
  })
  $("#guide-close").addEventListener("click", () => {
    const g = $("#guide")
    g.style.opacity = 0
    setTimeout(() => (g.style.visibility = "hidden"), 250)
  })

  /* ---------- Course page ---------- */
  const course = $("#course")
  $("#notes-text").textContent = NOTES
  $("#notes-text").style.whiteSpace = "pre-line"
  $("#transcript").textContent = TRANSCRIPT
  $("#transcript").style.whiteSpace = "pre-line"
  const coursePane = (name) => {
    $$("#course-tabs button").forEach((b) => b.classList.toggle("on", b.dataset.pane === name))
    const on = $(`#course-tabs [data-pane="${name}"]`)
    $("#course-tabs .line").style.left = on.style.left
    $$("[data-pane-body]", course).forEach((p) => (p.hidden = p.dataset.paneBody !== name))
  }
  $("#course-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pane]")
    if (b) coursePane(b.dataset.pane)
  })
  coursePane("assign")
  let assignment = "CMP 409 - Big Data Analysis Theory"
  const openCourse = (title, { live = false, upload = false } = {}) => {
    $("[data-course-title]", course).textContent = title
    $("#go-live").style.display = live ? "" : "none"
    coursePane("assign")
    go("course")
    course.scrollTop = 0
    if (upload) startUpload(title)
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-course]")
    if (!b) return
    e.stopPropagation()
    if (b.hasAttribute("data-submit")) return startUpload(b.dataset.course)
    openCourse(b.dataset.course, { live: b.hasAttribute("data-live") })
  }, true)

  const openSheet = (k) => {
    $(`#${k}-dim`).classList.add("on")
    $(`#${k}-sheet`).classList.add("on")
  }
  const closeOverlays = () => {
    $$(".dim.on, .sheet.on").forEach((el) => el.classList.remove("on"))
    const z = $("#book-zoom")
    z.style.opacity = 0
    z.style.transform = "scale(.9)"
  }
  $("#up-dim").addEventListener("click", closeOverlays)
  course.addEventListener("click", (e) => {
    if (e.target.closest("[data-upload]")) startUpload($("[data-course-title]", course).textContent)
  })

  /* ---------- Upload ----------
     Submit opens the upload sheet over the screen you're on; after the
     upload (or Cancel) you land back on that same screen. */
  let upTimer
  let uploadFrom = null
  function startUpload(title) {
    assignment = title
    uploadFrom = current.id
    openSheet("up")
  }
  const backToUploadStart = () => {
    while (stack.length > 1 && stack[stack.length - 1] !== uploadFrom) stack.pop()
    show(stack[stack.length - 1], "back")
  }
  $("#up-drop").addEventListener("click", () => {
    $("#progress .r").textContent = assignment
    go("progress")
  })
  onShow.progress = () => {
    const bar = $("#up-bar")
    $("#up-state").textContent = "Uploading..."
    $("#up-label").className = "m"
    $("#up-submit").style.display = "none"
    Object.assign($("#up-cancel").style, { left: "150px", top: "445px", width: "128px", height: "36px" })
    let p = 0
    bar.style.width = "0"
    clearInterval(upTimer)
    upTimer = setInterval(() => {
      p = Math.min(100, p + 4 + Math.random() * 6)
      bar.style.width = `${p}%`
      if (p < 100) return
      clearInterval(upTimer)
      $("#up-state").textContent = "Upload Completed"
      $("#up-label").className = "b"
      $("#up-submit").style.display = "block"
      Object.assign($("#up-cancel").style, { left: "229px", top: "455px", width: "126px", height: "34px" })
    }, 120)
  }
  $("#up-cancel").addEventListener("click", () => { clearInterval(upTimer); backToUploadStart() })
  $("#up-submit").addEventListener("click", () => {
    $("#submitted .lh18").innerHTML = `You’ve submitted assignment -<br>${esc(assignment)}`
    go("submitted", { how: "fade" })
  })
  onShow.submitted = () => {
    const gif = $("#done-gif")
    gif.src = gif.src.split("?")[0] + "?" + Date.now() // restart the animation
    setTimeout(() => {
      if (current.id === "submitted") backToUploadStart()
    }, 2600)
  }

  /* ---------- Courses list ---------- */
  let open = 4
  const accordion = () => {
    $("#course-acc").innerHTML = COURSE_LIST.map((c, i) => {
      const bg = i % 2 ? "rgba(249,199,79,.1)" : "transparent"
      if (i !== open) return `<button class="tap" data-acc="${i}" style="position:relative;display:block;width:428px;height:45px;background:${bg}"><span class="a b f12" style="left:19px;top:15px">${esc(c)}</span><img class="a" src="${SVG}chevron-down-85.svg" width="24" height="24" style="left:388px;top:10px" alt=""></button>`
      return `<div style="position:relative;height:320px">
        <p class="a b f12" style="left:19px;top:17px">${esc(c)}</p>
        <button class="a press" data-acc="-1" style="left:390px;top:14px" aria-label="Close"><img src="${SVG}x-86.svg" width="20" height="20" alt=""></button>
        <p class="a f12" style="left:19px;top:39px"><span class="m">Lecturer:</span>&nbsp;&nbsp;<span class="r f11">Seth Godin</span></p>
        <p class="a r f11 lh15" style="left:19px;top:63px;width:385px">${L}</p>
        <div class="tabs" style="top:110px;height:40px">
          <button class="on" style="left:19px;top:15px;width:129px;text-align:center" data-see>Assignments</button>
          <button style="left:148px;top:15px;width:129px;text-align:center;color:rgba(17,17,17,.5)" data-see="notes">Reading Notes</button>
          <button style="left:277px;top:15px;width:129px;text-align:center;color:rgba(17,17,17,.5)" data-see="lectures">Saved Lectures</button>
          <i class="line" style="left:19px;top:38px;width:129px"></i>
        </div>
        <div class="cols" style="top:170px;left:20px"><span>3000-Words Essay</span><i></i><button class="u press" data-go="grades">View Grade</button><i></i><span style="display:grid;place-items:center"><img src="${SVG}check-circle-2-82.svg" width="18" height="18" alt="Submitted"></span></div>
        <div class="sep" style="top:207px;left:20px"></div>
        <div class="cols" style="top:229px;left:20px"><span>2000-Words Essay</span><i></i><span>Due - 30/12/2020</span><i></i><button class="u press" data-course="${esc(c)}" data-submit>Submit</button></div>
        <div class="sep" style="top:265px;left:20px"></div>
        <button class="a c m f12" style="top:295px" data-see>See More</button>
      </div>`
    }).join("")
  }
  accordion()
  $("#course-acc").addEventListener("click", (e) => {
    const a = e.target.closest("[data-acc]")
    if (a) { open = +a.dataset.acc; accordion(); return }
    const s = e.target.closest("[data-see]")
    if (s) { openCourse(COURSE_LIST[open]); if (s.dataset.see) coursePane(s.dataset.see) }
  })

  /* ---------- Library ---------- */
  const zoom = $("#book-zoom")
  let picked = null
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-book]")
    if (!b) return
    picked = b
    const python = b.dataset.book === PYTHON
    if (current.id === "library") {
      $("#bs-title").textContent = python ? "Essentials Coding: Python for Beginners" : b.dataset.title
      $("#bs-sub").textContent = python ? "Learn the fundamentals of Computer programming" : ""
      zoom.src = IMG + b.dataset.book
      requestAnimationFrame(() => { zoom.style.opacity = 1; zoom.style.transform = "none" })
      openSheet("book")
    } else {
      openBook(b)
    }
  })
  const openBook = (b) => {
    const python = b.dataset.book === PYTHON
    $("#bv-cover").src = IMG + b.dataset.book
    $("#bv-title").innerHTML = python ? "Essentials Coding:<br>Python for Beginners" : esc(b.dataset.title)
    $("#bv-author").textContent = python ? "Michelle Anderson" : ""
    if (current.id === "book") current.scrollTop = 0
    else go("book")
  }
  $("#book-close").addEventListener("click", closeOverlays)
  $("#book-dim").addEventListener("click", closeOverlays)
  $("#book-sheet [data-go='book']").addEventListener("click", () => picked && setTimeout(() => openBook(picked)), true)
  document.addEventListener("click", (e) => {
    const br = e.target.closest("[data-borrow]")
    if (br) {
      const label = $("span", br) || br
      const on = label.textContent !== "Borrowed"
      label.textContent = on ? "Borrowed" : "Borrow"
      toast(on ? "Borrowed. Collect it at the library desk." : "Borrowing cancelled")
    }
    if (e.target.closest("[data-save]")) toast("Saved for later")
  })
  $("#book-search").addEventListener("input", (e) => {
    const q = e.target.value.trim().toLowerCase()
    $$("#library .book").forEach((b) => (b.style.display = !q || b.dataset.title.toLowerCase().includes(q) ? "" : "none"))
  })
  // Underlined tab rows: move the line to the tapped tab.
  $$("[data-tabs]").forEach((row) => row.addEventListener("click", (e) => {
    const b = e.target.closest("button")
    if (!b || b.classList.contains("blue")) return
    $$("button", row).forEach((x) => x.classList.toggle("on", x === b))
    const line = $(".line", row)
    line.style.left = `${b.offsetLeft}px`
    line.style.width = `${b.offsetWidth}px`
  }))

  /* ---------- Coach ---------- */
  $("#coach-list").innerHTML = COACHES.map(([img, n, role, txt, stars], i) => {
    const y = 761 + i * 95
    return `<img class="a" src="${IMG}${img}" style="left:19px;top:${y}px;width:65px;height:65px;border-radius:50%;object-fit:cover" alt="${n}">
      <p class="a b f12" style="left:110px;top:${y + 2}px">${n}</p>
      <p class="a b" style="left:110px;top:${y + 19}px;font-size:12px;color:#3d315b">${role}</p>
      <p class="a r f11" style="left:110px;top:${y + 31}px;width:297px;line-height:18px">${txt}</p>
      <img class="a" src="${SVG}ratings-${stars}.svg" width="81" height="12" style="left:326px;top:${y + 2}px" alt="">`
  }).join("")
  $("#book-session").addEventListener("click", (e) => {
    const b = e.currentTarget
    b.textContent = b.textContent === "Requested" ? "Book a session" : "Requested"
    if (b.textContent === "Requested") toast("Session request sent to Dr Shola")
  })

  /* ---------- Timetable ---------- */
  $("#cal-head").innerHTML = "SMTWTFS".split("").map((l) => `<span style="height:24px;font-size:12px;font-weight:700;color:rgba(0,0,0,.4);cursor:default">${l}</span>`).join("")
  const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
  $("#cal").innerHTML = Array.from({ length: 21 }, (_, i) => {
    const d = 10 + i
    const we = i % 7 === 0 || i % 7 === 6
    return `<span class="${we ? "we" : ""}${d === 18 ? " on" : ""}" data-d="${d}">${d}</span>`
  }).join("")
  $("#cal").addEventListener("click", (e) => {
    const s = e.target.closest("[data-d]")
    if (!s) return
    $$("#cal span").forEach((x) => x.classList.toggle("on", x === s))
    const d = +s.dataset.d
    const wd = (d - 10) % 7
    $("#tt-day1").textContent = `${WEEKDAYS[wd]}, November ${d}`
    $("#tt-day2").textContent = `${WEEKDAYS[(wd + 1) % 7]}, November ${d + 1}`
  })
  fill("slots", SLOTS.map(([a, b, code, name], i) => `<div class="slot" style="height:${i === 1 || i === 3 ? 46 : 50}px">
      <span class="a b f11" style="left:31px;top:5px;color:rgba(0,0,0,.87)">${a}</span>
      <span class="a b f11" style="left:31px;top:24px;color:rgba(0,0,0,.35)">${b}</span>
      <i class="a" style="left:105px;top:5px;width:1px;height:28px;background:#e8e8e8"></i>
      <span class="a b f11" style="left:125px;top:5px;color:rgba(0,0,0,.87)">${code}</span>
      <span class="a r f11" style="left:125px;top:24px;color:rgba(0,0,0,.87)">${name}</span>
      <i class="a" style="left:335px;top:5px;width:1px;height:28px;background:#e8e8e8"></i>
      <img class="a" src="${SVG}group-85-97.svg" width="40" height="15" style="left:355px;top:16px" alt="">
      <button class="a" style="left:350px;top:6px;width:24px;height:34px" data-toast="Reminder set for ${code}" aria-label="Remind me"></button>
      <button class="a" style="left:376px;top:6px;width:24px;height:34px" data-toast="Link copied" aria-label="Share"></button>
      <i class="a" style="left:113px;top:${i === 1 || i === 3 ? 45 : 49}px;width:280px;border-top:1px dashed rgba(17,17,17,.25)"></i>
    </div>`).join(""))

  /* ---------- Video ---------- */
  let playing = false
  let secs = 55
  let vt
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`
  $("#vid-play").addEventListener("click", () => {
    playing = !playing
    $("#vid-play").style.opacity = playing ? 0 : 1
    clearInterval(vt)
    if (playing) vt = setInterval(() => { secs = Math.min(175, secs + 1); $("#vid-t").textContent = fmt(secs) }, 1000)
  })
  $("#video .cv > div").addEventListener("click", (e) => {
    if (playing && !e.target.closest("button")) $("#vid-play").click()
  })
  onShow.video = () => { playing = false; clearInterval(vt); $("#vid-play").style.opacity = 1 }
  $("#fv-play").addEventListener("click", (e) => (e.currentTarget.style.opacity = e.currentTarget.style.opacity === "0" ? 1 : 0))
  $("#live-sound").addEventListener("click", (e) => {
    const on = e.currentTarget.dataset.on !== "1"
    e.currentTarget.dataset.on = on ? "1" : "0"
    e.currentTarget.style.opacity = on ? .4 : 1
    toast(on ? "Class sound on" : "Class sound off")
  })

  /* ---------- Inbox ---------- */
  const inbox = (box) => {
    const friends = box === "friends"
    const list = friends ? FRIENDS : GROUPS
    const step = friends ? 95 : 90
    $("#inbox-list").innerHTML = list.map((r, i) => {
      const [img, name, pv] = r
      const date = friends ? r[3] : "1 Oct 2020, 10:05"
      const badge = friends ? r[4] : r[3]
      const invite = !friends && i === list.length - 1
      return `<button class="it${i % 2 ? "" : " g"}" style="top:${i * step}px" data-chat="${friends ? "friend" : "group"}" data-i="${i}">
        <img class="pic" src="${IMG}${img}" alt="">
        <span class="nm" style="left:78px;top:${invite ? 30 : 14}px">${esc(name)}</span>
        <span class="pv" style="left:78px;top:${invite ? 50 : 36}px">${esc(pv)}</span>
        <span class="dt" style="top:${invite ? 29 : 16}px">${date}</span>
        ${badge ? `<span class="bd">${badge}</span>` : ""}
        ${invite ? `<span class="a" style="inset:0;background:rgba(255,255,255,.5)"></span>` : ""}
      </button>`
    }).join("")
  }
  inbox("friends")
  $("#inbox-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-box]")
    if (!b) return
    $$("#inbox-tabs button").forEach((x) => x.classList.toggle("on", x === b))
    $("#inbox-tabs .line").style.left = b.style.left
    $("#inbox-tabs .line").style.width = b.style.width
    inbox(b.dataset.box)
  })

  /* ---------- Chat ---------- */
  const bubble = (side, y, h, html, time, avatar, w = 260, x) => {
    const left = x ?? (side === "me" ? 110 : 56)
    const t = time ? `<span class="stamp" style="left:${side === "me" ? left - 35 : left + w + 8}px;top:${y + 6}px">${time}</span>` : ""
    const a = avatar ? `<img class="a" src="${IMG}${avatar}" style="left:${side === "me" ? 375 : 19}px;top:${y}px;width:32px;height:32px;border-radius:50%;object-fit:cover" alt="">` : ""
    return `${a}<div class="bub${side === "me" ? " me" : ""}" style="left:${left}px;top:${y}px;width:${w}px;min-height:${h}px;padding:8px 11px">${html}</div>${t}`
  }
  const txt = (s) => esc(s).replace(/\n/g, "<br>")
  const photo = (y, img, time) => `<img class="a" src="${IMG}${ME}" style="left:375px;top:${y}px;width:32px;height:32px;border-radius:50%;object-fit:cover" alt=""><img class="a" src="${IMG}${img}" style="left:219px;top:${y}px;width:152px;height:124px;object-fit:cover;border-radius:2px" alt="Photo"><span class="stamp" style="left:177px;top:${y + 7}px">${time}</span>`
  const unread = (y) => `<p class="a c b f11" style="top:${y}px">Unread Messages</p>`
  const CHATS = {
    group: (o) => [
      bubble("them", 141, 110, txt(`Sed do eiusmod temporLorem ipsum dolor sit amet,consectetur adipiscing elit, sed do eiusmod tempor,  sed do eiusmod tempor.\n\n${C}`), "01:45 AM", "5109fe0d4e.jpg"),
      bubble("me", 261, 51, txt(C), "01:46 AM", ME),
      bubble("me", 316, 51, txt(C)),
      bubble("them", 377, 69, txt(L2), "03:45 AM", "a7506acc92.jpg"),
      bubble("them", 456, 45, txt(L3), "03:55 AM", "0eadfc168e.jpg", 261, 55),
      photo(511, "430fc9cbfe.jpg", "06:46 AM"),
      unread(656),
      bubble("them", 690, 69, txt(L2), "07:15 AM", "ae496874a8.jpg", 260, 57),
      bubble("them", 769, 32, `<img src="${SVG}asset-1-2-87.svg" width="45" height="17" alt="Laughing and heart-eyes emoji" style="margin-top:-1px">`, "07:45 AM", "74fcf02330.jpg", 259, 57),
      `<img class="a" src="${IMG}d518c88dc7.jpg" style="left:17px;top:811px;width:32px;height:32px;border-radius:50%;object-fit:cover" alt="">
       <button class="bub" style="left:57px;top:811px;width:188px;height:41px" data-toast="Downloads are off in this demo">
         <img class="a" src="${SVG}asset-1-1-88.svg" width="18" height="32" style="left:11px;top:7px" alt="PDF">
         <span class="a r f11 lh15" style="left:37px;top:6px">Restaurant_menu.pdf</span>
         <span class="a r" style="left:37px;top:22px;font-size:12px">File Size: 34mb</span></button>
       <span class="stamp" style="left:252px;top:817px">07:47 AM</span>`,
    ],
    friend: (o) => [
      bubble("them", 141, 110, txt(`Sed do eiusmod temporLorem ipsum dolor sit amet,consectetur adipiscing elit, sed do eiusmod tempor,  sed do eiusmod tempor.\n\n${C}`), "01:45 AM", o.img),
      bubble("me", 261, 51, txt(C), "01:46 AM", ME),
      bubble("them", 322, 45, txt(L3), "03:55 AM", o.img, 261, 55),
      photo(377, "464f4a1885.jpg", "06:46 AM"),
      unread(525),
      bubble("them", 559, 69, txt(L2), "07:15 AM", o.img, 260, 57),
      bubble("them", 638, 69, txt(L2), "07:17 AM", o.img, 260, 57),
      `<img class="a" src="${IMG}${o.img}" style="left:19px;top:717px;width:32px;height:32px;border-radius:50%;object-fit:cover" alt="">
       <div class="bub" style="left:56px;top:717px;width:260px;height:69px">
         <img class="a" src="${IMG}d4ae83ea38.png" width="60" height="60" style="left:14px;top:5px" alt="">
         <img class="a" src="${IMG}d4ae83ea38.png" width="60" height="60" style="left:72px;top:5px" alt="">
         <img class="a" src="${IMG}d4ae83ea38.png" width="60" height="60" style="left:125px;top:5px" alt="Voice note">
         <button class="a" style="left:197px;top:25px" data-toast="Voice note paused" aria-label="Pause"><img src="${SVG}vector-93.svg" width="20" height="20" alt=""></button>
       </div>
       <span class="stamp" style="left:324px;top:729px">07:16 AM</span>`,
    ],
  }
  let chatBottom = 0
  const GROUP_FACES = ["76f61cc95d.jpg", "92236aed01.jpg", "0eadfc168e.jpg", "a54511499c.jpg", "d518c88dc7.jpg"]
  $("#inbox-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-chat]")
    if (!b) return
    const i = +b.dataset.i
    const group = b.dataset.chat === "group"
    const row = group ? GROUPS[i] : FRIENDS[i]
    if (group && i === GROUPS.length - 1) return toast("Invitation accepted")
    $("#chat-name").textContent = row[1]
    $("#chat-avatars").innerHTML = (group ? GROUP_FACES : [row[0]]).map((img, k) => `<img src="${IMG}${img}" style="width:20px;height:20px;border-radius:50%;object-fit:cover;margin-left:${k ? -5 : 0}px;box-shadow:0 0 0 1px #fff" alt="">`).join("")
    $("#chat-add").style.display = group ? "" : "none"
    $("#msgs").innerHTML = CHATS[group ? "group" : "friend"]({ img: row[0] }).join("")
    chatBottom = group ? 852 : 786
    $("#chat-cv").style.height = `${Math.max(926, chatBottom + 90)}px`
    go("chat")
    current.scrollTop = 0
  })
  $("#composer").addEventListener("submit", (e) => {
    e.preventDefault()
    const input = $("#chat-input")
    const v = input.value.trim()
    if (!v) return
    input.value = ""
    const now = new Date()
    const time = `${String(now.getHours() % 12 || 12).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} ${now.getHours() < 12 ? "AM" : "PM"}`
    const y = chatBottom + 20
    const wrap = document.createElement("div")
    wrap.innerHTML = bubble("me", y, 32, txt(v), time, ME)
    $("#msgs").append(...wrap.childNodes)
    const bub = $$("#msgs .bub.me").pop()
    chatBottom = y + bub.offsetHeight
    $("#chat-cv").style.height = `${Math.max(926, chatBottom + 90)}px`
    current.scrollTo({ top: current.scrollHeight, behavior: "smooth" })
  })

  /* ---------- Start ---------- */
  // Start on a given screen with /sterling-demo#<screen id>, e.g. #dashboard.
  const first = document.getElementById(location.hash.slice(1))
  go(first?.classList.contains("scr") ? first.id : "load", { reset: true })
  addEventListener("hashchange", () => {
    const el = document.getElementById(location.hash.slice(1))
    if (el?.classList.contains("scr")) go(el.id, { reset: true })
  })
})()
