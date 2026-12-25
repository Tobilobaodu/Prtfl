// The homepage list with the "Collection of websites" row, and the archive it opens. Run circle-cards/build.cjs first.
//   node build.cjs  -> ../../collection-of-websites.html and ../../collection-archive.html (keep both beside the four site folders)
const fs=require('fs'),path=require('path'),at=(...p)=>path.join(__dirname,...p),pub=f=>fs.readFileSync(at('../../../web-next/public',f)).toString('base64');
const fonts=[['Roman',400],['Mediu',500],['Bold',700]].map(([n,w])=>`@font-face{font-family:"Neue Haas Display";font-weight:${w};src:url(data:font/woff2;base64,${pub(`fonts/NeueHaasDisplay${n}.woff2`)}) format("woff2")}`).join('\n')+`\n:root{--noise:url(data:image/png;base64,${pub('noise.png')})}`;
const imgs=[1,2,3,4,5,6].map(n=>'data:image/jpeg;base64,'+fs.readFileSync(at('img',n+'.jpg')).toString('base64'));
fs.writeFileSync(at('../../collection-of-websites.html'),fs.readFileSync(at('src.html'),'utf8').replace('/*FONTS*/',()=>fonts).replace('/*IMGS*/[]',()=>JSON.stringify(imgs)));
// The archive as visitors would see it: no demo controls, and the logo goes home.
const a=fs.readFileSync(at('../../circle-cards.html'),'utf8'),end=a.lastIndexOf('</body>');
fs.writeFileSync(at('../../collection-archive.html'),a.slice(0,end)+`<style>.bar{display:none!important}#home{position:fixed;z-index:3;left:calc(6.67% - 12px);top:calc(clamp(20px,4vh,32px) - 10px);width:93px;height:44px;padding:0}</style>
<button id="home" aria-label="Back to the homepage"></button><script>document.getElementById('home').onclick=()=>parent!==window?parent.postMessage('home','*'):location.href='collection-of-websites.html'</script>
`+a.slice(end));
