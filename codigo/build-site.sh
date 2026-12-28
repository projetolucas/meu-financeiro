#!/bin/sh
# Monta a versão da internet na raiz do repositório. Não contém dados de ninguém.
cd "$(dirname "$0")"
sh build.sh
true
python3 - <<'P'
s=open('Meu Financeiro.html',encoding='utf-8').read()
head='<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon-192.png">\n<meta name="theme-color" content="#0b0b0d">\n</head>'
s=s.replace('</head>',head,1)
i=s.rindex('</body>')
s=s[:i]+"<script>if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js')</script>\n"+s[i:]
open('../index.html','w',encoding='utf-8').write(s)
P
cat > ../manifest.webmanifest <<'M'
{"name":"Meu Financeiro","short_name":"Financeiro","lang":"pt-BR","start_url":"./","scope":"./","display":"standalone","background_color":"#0b0b0d","theme_color":"#0b0b0d","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"}]}
M
cat > ../sw.js <<'W'
/* sempre busca a versão nova; sem internet, usa a última guardada */
const C='financeiro';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
W
