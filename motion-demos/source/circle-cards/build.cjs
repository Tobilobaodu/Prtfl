// Puts the card images, logos, opening pictures, fonts and paper texture inside the page. The websites that the cards open sit
// beside it in nedcomoaks/, refuel/, motongen/ and motomi/: build those with build-sites.cjs, and keep them all together.
//   node build.cjs                                   -> ../../circle-cards.html
//   node build.cjs earlier/3-row.html ../../out.html -> any other version
const fs=require('fs'),path=require('path'),at=(...p)=>path.join(__dirname,...p);
const [src='src.html',out='../../circle-cards.html']=process.argv.slice(2);
const b=f=>fs.readFileSync(at('../../../web-next/public',f)).toString('base64'),uri=f=>`"data:image/${f.endsWith('png')?'png':'jpeg'};base64,${b(f)}"`;
const fonts=[['Roman',400],['Mediu',500],['Bold',700]].map(([n,w])=>`@font-face{font-family:NHD;font-weight:${w};src:url(data:font/woff2;base64,${b(`fonts/NeueHaasDisplay${n}.woff2`)}) format("woff2")}`).join('\n')+`\n:root{--noise:url(data:image/png;base64,${b('noise.png')})}`;
const pics={nedcomoaks:'nedcomoaks-demo/img/hero-fog.jpg',refuel:'refuel-demo/img/tanker.jpg',motongen:'motongen-demo/img/home-hero.jpg',motomi:'motomi-demo/img/hero.jpg',motomiLogo:'motomi-demo/img/logo.png',motongenMark:'motongen-demo/img/logo-mark.png',motongenWord:'motongen-demo/img/logo-wordmark-white.png'};
fs.writeFileSync(at(out),fs.readFileSync(at(src),'utf8').replace('/*IMGS*/[]',()=>fs.readFileSync(at('imgs.json'),'utf8')).replace('/*FONTS*/',()=>fonts)
  .replace('/*PICS*/{}',()=>`{${Object.entries(pics).map(([k,f])=>`${k}:${uri(f)}`).join(',\n')}}`).replace('/*HERO*/""',()=>uri(pics.nedcomoaks)));
