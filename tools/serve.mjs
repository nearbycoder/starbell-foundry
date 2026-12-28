import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../docs/',import.meta.url))
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',wasm:'application/wasm',mp4:'video/mp4',vtt:'text/vtt',mp3:'audio/mpeg',woff2:'font/woff2',png:'image/png',webp:'image/webp',svg:'image/svg+xml',json:'application/json',webmanifest:'application/manifest+json',txt:'text/plain; charset=utf-8',jpg:'image/jpeg'}
const base='/starbell-foundry'
export function serve(port=0){
  const server=createServer((req,res)=>{
    try{
      let url=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
      if(url==='/'||url===base){res.writeHead(302,{Location:base+'/'});res.end();return}
      if(url.startsWith(base+'/'))url=url.slice(base.length)
      const f=resolve(root,'.'+url)
      if(!f.startsWith(root)&&f+sep!==root)throw Error()
      if(!url.endsWith('/')&&statSync(f).isDirectory()){res.writeHead(302,{Location:base+url+'/'});res.end();return}
      const file=url.endsWith('/')?resolve(f,'index.html'):f
      const {size}=statSync(file)
      const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
      const start=range?Number(range[1]):0,end=range&&range[2]?Math.min(size-1,+range[2]):size-1
      if(start>end||start>=size){res.writeHead(416);res.end();return}
      res.setHeader('Content-Type',types[extname(file).slice(1)]||'application/octet-stream')
      res.setHeader('Content-Length',end-start+1)
      res.setHeader('Cache-Control','no-store')
      res.setHeader('Accept-Ranges','bytes')
      if(range){res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);res.statusCode=206}
      if(req.method==='HEAD'){res.end();return}
      createReadStream(file,{start,end}).pipe(res)
    }catch{res.writeHead(404);res.end('Not found')}
  })
  return new Promise((resolve,reject)=>{
    server.once('error',reject)
    server.listen(port,'127.0.0.1',()=>{
      const addr='http://127.0.0.1:'+server.address().port+base+'/'
      resolve({server,addr})
    })
  })
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {addr}=await serve(Number(process.env.PORT||43827))
  console.log(addr)
}
