// Copies the four demo sites that the cards open to ../../<name>, changed so they work inside the card demo:
// relative paths, fonts and masks inside the files, motion always on, and a quiet start until the card has opened.
//   node build-sites.cjs
const fs=require('fs'),path=require('path'),pub=path.join(__dirname,'../../../web-next/public');
/* measure: runs in the site once loaded. It says where the opening picture sits, so the card can land on it exactly:
   pic = the picture's box, clip = the part of it that shows (left, top, right, bottom), slope = how much higher the left end of its
   bottom edge is, band = where the colour under it ends. No answer means the card simply fades into the site. */
const SITES={
  nedcomoaks:{measure:`const h = box('.hero'), end = box('.intro').bottom
    return { pic: [0, h.top, h.width, h.height], clip: [0, h.top, h.width, h.bottom], band: end, hero: h.height, intro: end - h.bottom }`,
    js:[['revealables.forEach((el) => io.observe(el))','started.then(() => revealables.forEach((el) => io.observe(el)))'],['  show(0)\n  auto()\n','  show(0)\n  started.then(auto)\n']]},
  refuel:{measure:`const i = box('.mosaic--hero .cut:nth-last-child(2)'), z = i.width / 684
    if (!i.width || i.left + 171 * z > innerWidth - 60) return null
    return { pic: [i.left, i.top, i.width, i.height], clip: [i.left + 171 * z, i.top + 9 * z, i.left + 471 * z, i.top + 308 * z], band: box('.band--home').top }`,js:[]},
  motongen:{measure:`const h = box('.home-hero'), s = getComputedStyle(document.querySelector('.home-hero'), '::before'), t = parseFloat(s.height), left = /polygon\\(.*?([\\d.]+)%\\)$/.exec(s.clipPath)
    return { pic: [0, h.top, h.width, t], clip: [0, h.top, h.width, h.top + t], slope: t * (1 - (left ? left[1] : 100) / 100), band: 1e5 }`,js:[]},
  motomi:{measure:`if (innerWidth < 761) return null // phones get a different picture
    const i = box('.home-hero__bg img'), b = box('.home-hero__bg')
    return { pic: [i.left, i.top, i.width, i.height], clip: [0, b.top, b.width, b.bottom], band: 1e5 }`,
    js:[['  revealed.forEach((el) => io.observe(el))\n} else','  started.then(() => revealed.forEach((el) => io.observe(el)))\n} else']],
    css:'\nhtml.wait .split-words .w, html.wait .home-hero__bg img { animation-play-state: paused; }\n'}};
const bridge=m=>`/* Inside the card demo: say when the page is ready and where its opening picture sits, and start its motion when told to. */
const framed = window.parent !== window
const waits = framed && location.hash === '#wait'
document.documentElement.classList.toggle('still', location.hash === '#still')
document.documentElement.classList.toggle('wait', waits)
const started = waits
  ? new Promise((go) => window.addEventListener('message', (e) => { if (e.source === window.parent && e.data === 'play') go() }))
  : Promise.resolve()
started.then(() => document.documentElement.classList.remove('wait'))
if (framed) {
  const tell = (data) => window.parent.postMessage(data, '*')
  const box = (s) => document.querySelector(s).getBoundingClientRect()
  const measure = () => {
    ${m}
  }
  window.addEventListener('load', () => {
    let at = null
    try { at = measure() } catch {}
    tell({ site: 'ready', w: document.documentElement.clientWidth, bar: box('.demo-bar').height, ...at })
  })
  // Capture runs before the site's own Escape, which should only close its menu or pop-up.
  const busy = '.menu-btn[aria-expanded=true], .menu-toggle[aria-expanded=true], .services-toggle[aria-expanded=true], .products-toggle[aria-expanded=true], dialog[open], .overlay:not([hidden])'
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector(busy)) tell({ site: 'close' }) }, true)
  document.querySelector('[data-back]').addEventListener('click', (e) => { e.preventDefault(); tell({ site: 'close' }) })
}

`;
const swap=(s,a,b,f)=>{if(!s.includes(a))throw Error(`${f} changed, not found: ${a}`);return s.replaceAll(a,()=>b)};
// "Reduce motion" rules only apply when the demo's own Motion switch is off.
const still=css=>css.replace(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/g,(m,b)=>b.replace(/([^{}]+)\{/g,(x,sel)=>'\n'+sel.split(',').map(s=>s.trim()).map(s=>s.startsWith('html')?s.replace('html','html.still'):s.startsWith('.js ')?'html.still'+s:'html.still '+s).join(', ')+' {'));
for(const[name,cfg]of Object.entries(SITES)){
  const D=name+'-demo',from=path.join(pub,D),to=path.join(__dirname,'../..',name),used=new Set();
  const read=f=>fs.readFileSync(path.join(from,f),'utf8'),write=(f,s)=>{if(s.includes('/'+D))throw Error(`Absolute path left in ${name}/${f}`);fs.writeFileSync(path.join(to,f),s)};
  const local=s=>s.replace(new RegExp(`url\\((['"]?)/${D}/(img/masks/[\\w.-]+)\\1\\)`,'g'),(m,q,f)=>`url(data:image/svg+xml;base64,${fs.readFileSync(path.join(from,f)).toString('base64')})`)
    .replace(new RegExp(`/${D}/(img/[\\w./-]+\\.\\w+)`,'g'),(m,f)=>{used.add(f);return f});
  fs.rmSync(to,{recursive:true,force:true});fs.mkdirSync(to,{recursive:true});
  for(const f of fs.readdirSync(from).filter(f=>f.endsWith('.html'))){let h=local(read(f)).replace(/\s*<link rel="preload"[^>]*>/g,'')
    .replace(new RegExp(`/${D}/(styles\\.css|script\\.js)`,'g'),'$1').replace(new RegExp(`href="/${D}/([\\w-]+)(#[\\w-]*)?"`,'g'),(m,p,x='')=>`href="${p}.html${x}"`).replace(new RegExp(`href="/${D}/?(#[\\w-]*)?"`,'g'),(m,x='')=>`href="index.html${x}"`)
    .replace(/<a ([^>]*)href="(https?:[^"]*)"/g,'<a $1href="$2" target="_blank" rel="noopener"');
    if(f==='index.html')h=h.replaceAll(' loading="lazy"','');
    write(f,swap(h,'<a href="/">Back to portfolio</a>','<a href="../circle-cards.html" data-back>Back to the archive</a>',f))}
  let css=still(local(read('styles.css')).replace(new RegExp(`/${D}/(fonts/[\\w.-]+)`,'g'),(m,f)=>`data:font/${f.endsWith('otf')?'otf':'woff2'};base64,${fs.readFileSync(path.join(from,f)).toString('base64')}`));
  if(css.includes('prefers-reduced-motion'))throw Error('Reduced-motion rule left in '+name);write('styles.css',css+(cfg.css??''));
  let js=local(read('script.js')).replace("const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')","const reduced = { matches: location.hash === '#still' }");
  for(const[a,b]of cfg.js)js=swap(js,a,b,name+' script');write('script.js',bridge(cfg.measure)+js);
  let n=0;for(const f of used){if(!fs.existsSync(path.join(from,f))){console.warn("  missing in the site itself:",f);continue}const t=path.join(to,f),b=fs.readFileSync(path.join(from,f));fs.mkdirSync(path.dirname(t),{recursive:true});fs.writeFileSync(t,b);n+=b.length}
  console.log(name,used.size,'images,',(n/1e6).toFixed(1)+'MB');
}
