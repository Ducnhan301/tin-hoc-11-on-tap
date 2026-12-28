// Ghim chính xác các script nội tuyến. Chạy lại sau khi sửa JS trong index.html.
const fs=require('node:fs');
const file=require('node:path').join(__dirname,'..','index.html');
const html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const hashes=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([,js])=>
  "'sha256-"+require('node:crypto').createHash('sha256').update(js).digest('base64')+"'");
if(!hashes.length || !html.includes('Content-Security-Policy'))throw new Error('CSP missing');
const next=html.replace(/(script-src [^"]+)/,(_,src)=>src.replace(/ 'sha256-[^']+'/g,'')+' '+hashes.join(' '));
if(process.argv.includes('--write'))fs.writeFileSync(file,next);
else if(next!==html)throw new Error('Chạy node scripts/csp.cjs --write để cập nhật CSP');
