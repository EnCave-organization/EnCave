const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350},deviceScaleFactor:1});
for(const d of fs.readdirSync('/tmp/ig/out')){for(const f of fs.readdirSync('/tmp/ig/out/'+d).filter(x=>x.endsWith('.html'))){const fp='/tmp/ig/out/'+d+'/'+f;await p.goto('file://'+fp,{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:fp.replace('.html','.png'),type:'png'});}}
await b.close()})();
