// Packs web-next/public/glass-carousel-demo and its images into one page that opens on its own.
//   node build.cjs -> ../../glass-carousel.html
const fs=require('fs'),path=require('path'),pub=path.join(__dirname,'../../../web-next/public'),src=f=>fs.readFileSync(path.join(pub,'glass-carousel-demo',f),'utf8');
let js=src('script.js');const dirs={},used={};
for(const m of js.matchAll(/const (\w+) = '(\/[a-z]+-demo\/img\/)'/g))dirs[m[1]]=m[2];
js=js.replace(/\b(\w+) \+ '([^']+\.(png|jpe?g|webp))'/g,(all,k,f,ext)=>{if(!dirs[k])return all;const u=dirs[k]+f;used[u]??=`data:image/${ext==='jpg'?'jpeg':ext};base64,${fs.readFileSync(path.join(pub,u)).toString('base64')}`;return `IMG['${u}']`});
const html=src('index.html')
 .replace(/<link rel="stylesheet" href="\/glass-carousel-demo\/style.css">/,()=>`<style>\n${src('style.css')}\n</style>`)
 .replace(/\s*<script src="\/glass-carousel-demo\/script.js" defer><\/script>/,'')
 .replace(/(gsap\.min\.js") defer/,'$1')
 .replaceAll('href="/glass-carousel-demo"','href="#"').replace('href="/experience"','href="#"').replace('href="/?contact"','href="#"')
 .replace('</body>',()=>`<script>\nconst IMG=${JSON.stringify(used)};\n${js.replaceAll('</script','<\\/script')}\n</script>\n</body>`);
fs.writeFileSync(path.join(__dirname,'../../glass-carousel.html'),html);console.log(Object.keys(used).length,'images,',(html.length/1e6).toFixed(1)+'MB');
