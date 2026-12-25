// Edit stickers.js (which stickers, where, how big), then run:  node tools/stickers/bake.js
// It draws them all onto the cover's cloth in a hidden Edge window and saves the pictures the site shows to assets/ui/.
// Afterwards raise the ?v= numbers of the stickers pictures in styles.css.
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const B=__dirname,P=path.join(__dirname,'../..'),page='bake.html',q='';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
let edge;const srv=http.createServer((req,res)=>{const u=new URL(req.url,'http://x');
 if(req.method==='POST'){const c=[];req.on('data',d=>c.push(d));req.on('end',()=>{const b=Buffer.concat(c);
  if(u.pathname==='/log')console.log(b.toString());
  else if(u.pathname==='/done'){console.log('done');res.end();edge.kill();srv.close();setTimeout(()=>process.exit(),300);return}
  else{const f=path.join(P,'assets/ui',path.basename(u.searchParams.get('name')));if(f.endsWith('.webp')){fs.writeFileSync(f,b);console.log(path.basename(f),(b.length/1024).toFixed(0)+'KB')}}
  res.end('ok')});return}
 const rel=decodeURIComponent(u.pathname);const f=rel.startsWith('/p/')?path.join(P,rel.slice(3)):path.join(B,rel);
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});res.end(d)})});
srv.listen(0,'127.0.0.1',()=>{const port=srv.address().port;
 edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--no-first-run','--disable-extensions','--user-data-dir='+path.join(require('os').tmpdir(),'sticker-bake-'+port),'--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--window-size=1600,1000',`http://127.0.0.1:${port}/${page}${q}`],{stdio:'ignore'});
 setTimeout(()=>{console.log('TIMEOUT');edge.kill();process.exit(1)},280000)});
