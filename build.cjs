const {buildSync}=require('esbuild'), fs=require('fs');
const read=p=>fs.readFileSync(p,'utf8')
const game=buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2020',legalComments:'none'}).outputFiles[0].text
const url=p=>'data:'+(p.endsWith('.ttf')?'font/ttf':p.endsWith('.mp3')?'audio/mpeg':'image/webp')+';base64,'+fs.readFileSync('src/'+p).toString('base64')
const licenses=fs.readdirSync('licenses').map(x=>x+'\n'+read('licenses/'+x)).join('\n\n')
const html=read('src/index.html').replace('/*STYLES*/',()=>read('src/game.css')).replace('/*BUNDLE*/',()=>game.replace(/<\/script/ig,'<\\/script')).replace(/ASSET\[([\w.-]+)\]/g,(_,file)=>url(file)).replace('<!--LICENSES-->',()=>'<script type="text/plain" id="credits">'+licenses+'</script>')
if(html.includes('ASSET['))throw Error('Unresolved game asset')
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',html)
console.log('Game built, '+(html.length/1048576).toFixed(1)+' MiB')
