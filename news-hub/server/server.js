// Zero-dependency server: public reading, password-protected admin. Needs Node 18+.
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000,PASS=process.env.ADMIN_PASSWORD;
if(!PASS){console.error('Set ADMIN_PASSWORD first, e.g. ADMIN_PASSWORD=mysecret npm start');process.exit(1)}
const DATA=process.env.DATA_DIR||path.join(__dirname,'data'),UP=path.join(DATA,'uploads'),WWW=path.join(__dirname,'..','www');
fs.mkdirSync(UP,{recursive:true});
const DBF=path.join(DATA,'db.json');let db={streams:[],documents:[],articles:[]};
try{db={...db,...JSON.parse(fs.readFileSync(DBF,'utf8'))}}catch{}
const save=()=>fs.writeFileSync(DBF,JSON.stringify(db));
const H=s=>crypto.createHash('sha256').update(s).digest();
const TOKEN=crypto.createHmac('sha256',PASS).update('admin').digest('hex');
const isAdmin=r=>{const a=H((r.headers.authorization||'').replace('Bearer ','')),t=H(TOKEN);return crypto.timingSafeEqual(a,t)};
const FILE={'.pdf':'application/pdf','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.txt':'text/plain','.csv':'text/csv','.json':'application/json'};
const WEB={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const send=(res,c,o)=>{res.writeHead(c,{'Content-Type':'application/json'});res.end(JSON.stringify(o))};
const body=(req,max)=>new Promise((ok,no)=>{const c=[];let n=0;req.on('data',d=>{n+=d.length;if(n>max){no(new Error('Too large'));req.destroy()}else c.push(d)});req.on('end',()=>ok(Buffer.concat(c)));req.on('error',no)});
const fails={};const str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
function serve(res,file,types,extra){fs.readFile(file,(e,buf)=>{if(e){res.writeHead(404);return res.end('Not found')}
  res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()]||'application/octet-stream','X-Content-Type-Options':'nosniff',...extra});res.end(buf)})}
http.createServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type,X-Filename');res.setHeader('Access-Control-Allow-Methods','GET,POST,DELETE,OPTIONS');
  if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
  const p=new URL(req.url,'http://x').pathname;
  try{
    if(p==='/api/login'&&req.method==='POST'){
      const ip=req.socket.remoteAddress,f=fails[ip]||{n:0,t:Date.now()};if(Date.now()-f.t>9e5){f.n=0;f.t=Date.now()}
      if(f.n>=10)return send(res,429,{error:'Too many attempts. Try later.'});
      const {password}=JSON.parse(await body(req,1e4));
      if(crypto.timingSafeEqual(H(String(password||'')),H(PASS)))return send(res,200,{token:TOKEN});
      f.n++;fails[ip]=f;return send(res,401,{error:'Wrong password'});
    }
    if(p==='/api/upload'&&req.method==='POST'){
      if(!isAdmin(req))return send(res,401,{error:'Admin only'});
      const orig=path.basename(decodeURIComponent(req.headers['x-filename']||'file')).replace(/[^\w.-]/g,'_'),ext=path.extname(orig).toLowerCase();
      if(!FILE[ext])return send(res,400,{error:'File type not allowed'});
      const name=crypto.randomBytes(4).toString('hex')+'-'+orig;fs.writeFileSync(path.join(UP,name),await body(req,25e6));
      return send(res,200,{url:'/uploads/'+name});
    }
    if(p.startsWith('/uploads/'))return serve(res,path.join(UP,path.basename(p)),FILE,{'Content-Disposition':'inline'});
    const m=p.match(/^\/api\/(streams|documents|articles)(?:\/([\w-]+))?$/);
    if(m){
      const [,col,id]=m;
      if(req.method==='GET'&&!id)return send(res,200,[...db[col]].sort((a,b)=>b.ts-a.ts));
      if(!isAdmin(req))return send(res,401,{error:'Admin only'});
      if(req.method==='POST'&&!id){const o=JSON.parse(await body(req,2e5));
        const it={id:crypto.randomUUID(),ts:Date.now(),title:str(o.title,300),url:str(o.url,2000),desc:str(o.desc,5000),body:str(o.body,50000),category:str(o.category,60),file:str(o.file,200)};
        if(!it.title)return send(res,400,{error:'Title required'});db[col].push(it);save();return send(res,200,it)}
      if(req.method==='DELETE'&&id){const it=db[col].find(x=>x.id===id);db[col]=db[col].filter(x=>x.id!==id);save();
        if(it&&it.url&&it.url.startsWith('/uploads/'))fs.unlink(path.join(UP,path.basename(it.url)),()=>{});return send(res,200,{ok:true})}
    }
    if(req.method==='GET'){let f=path.normalize(path.join(WWW,p==='/'?'index.html':p));if(f.startsWith(WWW))return serve(res,f,WEB)}
    send(res,404,{error:'Not found'});
  }catch(e){send(res,400,{error:e.message})}
}).listen(PORT,()=>console.log('News Hub running on port '+PORT));
