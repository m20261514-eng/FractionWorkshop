import {
  cpSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  statSync,
} from "node:fs";
import { createHash } from "node:crypto";
export default {
  base: "./",
  plugins: [
    {
      name: "local-assets",
      writeBundle() {
        cpSync("assets", "dist/assets", {
          recursive: true,
          filter: (path) =>
            statSync(path).isDirectory() ||
            (!path.includes("fonts") && !path.endsWith(".md")) ||
            path.endsWith("LICENSE.txt"),
        });
      },
      closeBundle() {
        if (!process.argv.includes("build")) return;
        const files = readdirSync("dist", { recursive: true })
          .filter((f) => statSync("dist/" + f).isFile() && f !== "sw.js")
          .map((f) => f.replaceAll("\\", "/"));
        const hash = createHash("sha256");
        for (const f of files) hash.update(f).update(readFileSync("dist/" + f));
        writeFileSync(
          "dist/sw.js",
          `
const prefix='fraction:'+self.registration.scope+':', key=prefix+'${hash.digest("hex").slice(0, 16)}'
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(files)}))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==key)await caches.delete(k)
await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
e.respondWith((async()=>{
const cache=await caches.open(key)
const hit=await cache.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreVary:true})
if(!hit)return fetch(e.request)
const range=e.request.headers.get('range')?.match(/^bytes=(\\d+)-(\\d*)$/)
if(!range)return hit
const blob=await hit.blob(),start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),blob.size-1):blob.size-1
if(start>end)return new Response(null,{status:416})
return new Response(blob.slice(start,end+1),{status:206,headers:{'Content-Type':blob.type,'Content-Length':end-start+1,'Content-Range':'bytes '+start+'-'+end+'/'+blob.size,'Accept-Ranges':'bytes'}})
})())
})
`,
        );
      },
    },
  ],
};

