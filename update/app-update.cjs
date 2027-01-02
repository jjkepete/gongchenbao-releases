const fs = require("node:fs");
const fsp = fs.promises;
const path = require("node:path");
const {verify,createHash} = require("node:crypto");
const LIMIT = 65536;
function parsed(v) {
  const match = typeof v==="string" && /^(\d{1,6})\.(\d{1,6})\.(\d{1,6})(?:-beta\.(\d{1,6}))?$/.exec(v);
  if (!match) throw Error("版本号不支持");
  return [...match.slice(1,4).map(Number), Number(match[4]??Infinity)];
}
function newer(version,current) {
  const a=parsed(version), b=parsed(current);
  if (!Number.isFinite(b[3]) && Number.isFinite(a[3])) return false;
  return a.some((v,i)=>v>b[i] && a.slice(0,i).every((x,j)=>x===b[j]));
}
function filename(v) {
  parsed(v);
  return "Engdocs-"+v+"-x64-Setup.exe";
}
function feedUrl(value,allowQuery=false) {
  if(typeof value!=="string" || value.length>4096) throw Error("更新地址无效");
  let u;
  try {u=new URL(value);} catch {throw Error("请填写完整 HTTPS 更新地址");}
  if(u.protocol!=="https:" || u.username || u.password || u.hash || (!allowQuery && u.search))
    throw Error("请使用不含账号、密码和临时令牌的 HTTPS 清单地址");
  return u.href;
}
function inspectManifest(raw,key,current) {
  if (Buffer.byteLength(raw)>LIMIT) throw Error("更新清单过大");
  let entry;
  try {
    const {payload,signature}=JSON.parse(raw);
    if(!verify(null,Buffer.from(payload),key,Buffer.from(signature,"base64"))) throw Error();
    entry=JSON.parse(payload);
  } catch {throw Error("更新清单签名校验失败，请向发布者索取原文件");}
  if(entry.product!=="cn.engdocs.desktop" || entry.target!=="win32-x64" ||
      !Number.isSafeInteger(entry.size) || entry.size<1 || entry.size>2**31 ||
      !/^[\da-f]{64}$/.test(entry.sha256) || typeof entry.notes!=="string" ||
      typeof entry.url!=="string") throw Error("清单内容与 Windows x64 工程宝不匹配");
  if(!Number.isSafeInteger(entry.expires) || entry.expires<=Date.now()) throw Error("更新清单已过期，请重新获取");
  if(entry.url) feedUrl(entry.url,true);
  if(entry.feed) feedUrl(entry.feed);
  return newer(entry.version,current)?entry:null;
}
async function hashFile(file) {
  const hash=createHash("sha256");
  for await(const chunk of fs.createReadStream(file))hash.update(chunk);
  return hash.digest("hex");
}
async function readManifest(stream) {
  const chunks=[];
  let total=0;
  for await(const chunk of stream){
    if((total+=chunk.length)>LIMIT)throw Error("更新清单过大");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}
async function valid(file,entry) {
  const stat=await fsp.lstat(file).catch(()=>null);
  return stat?.isFile() && stat.size===entry.size && (await hashFile(file))===entry.sha256;
}
function createUpdater({home,publicKey,current,feed="",fetch=globalThis.fetch,notify=()=>{}}){
  const dir=path.join(home,"updates"),record=path.join(dir,"ready.json"),prefs=path.join(home,"update-source.json");
  let raw,entry,busy=false,controller;
  let state={current,phase:"idle",feed,auto:true};
  try{
    const saved=JSON.parse(fs.readFileSync(prefs,"utf8"));
    state.feed=saved.feed?feedUrl(saved.feed):feed;
    state.auto=saved.auto!==false;
  }catch{}
  function emit(phase,message,extra={}){
    state={...state,phase,message,...extra};
    notify({...state});
    return {...state};
  }
  function configure(url,auto) {
    if(busy)throw Error("请等待当前操作结束");
    const next={feed:url?feedUrl(url):feed,auto:!!auto};
    fs.writeFileSync(prefs+".tmp",JSON.stringify(next));
    fs.renameSync(prefs+".tmp",prefs);
    entry=raw=null;
    return emit("idle","更新设置已保存",{...next,version:null,notes:""});
  }
  async function job(phase,fn) {
    if(busy)throw Error("已有更新操作正在进行");
    busy=true;
    controller=new AbortController();
    emit(phase,"",{percent:0});
    try{return await fn(controller.signal);}
    catch(e){
      const message=controller.signal.aborted?"已取消，可重新检查并继续下载":
        e.code==="ENOSPC"?"磁盘空间不足，请清理后重试":
        e.code==="ENOENT"?"未找到清单或同目录下对应版本的安装包":
        e.name==="TimeoutError" || e.name==="TypeError"?"连接更新服务失败，请检查网络后重试":e.message;
      emit("error",message);
      throw Error(message);
    }finally{busy=false;controller=null;}
  }
  const finalPath=e=>path.join(dir,filename(e.version));
  function accept(text){
    const e=inspectManifest(text,publicKey,current);
    entry=e;raw=text;
    state={...state,version:e?.version,notes:e?.notes,size:e?.size};
    return e;
  }
  async function request(url,signal,ms,headers={}){
    const github=url.startsWith("https://github.com/jjkepete/gongchenbao-releases/releases/download/");
    const opts={headers,signal:AbortSignal.any([signal,AbortSignal.timeout(ms)]),
      redirect:github?"manual":"error",credentials:"omit",cache:"no-store"};
    let r=await fetch(url,opts);
    if(github && [301,302,303,307,308].includes(r.status)){
      const location=feedUrl(r.headers.get("location"),true);
      if(new URL(location).origin!=="https://release-assets.githubusercontent.com")throw Error("GitHub 下载地址不受信任");
      r=await fetch(location,{...opts,redirect:"error"});
    }
    if(!r.ok && !(headers.Range && r.status===416))throw Error("更新服务返回 HTTP "+r.status+"，请重新检查更新");
    return r;
  }
  async function stage(e,stream,offset,signal) {
    const part=path.join(dir,e.sha256+".part");
    let total=offset,percent=-1;
    const dest=await fsp.open(part,offset?"a":"wx");
    try {
      for await(const chunk of stream) {
        signal.throwIfAborted();
        total+=chunk.length;
        if(total>e.size) throw Error("安装包超出声明大小");
        await dest.writeFile(chunk);
        const next=Math.floor(100*total/e.size);
        if(next!==percent)emit("downloading","正在接收安装包",{percent:percent=next});
      }
    }finally{await dest.close();}
    if(total!==e.size)throw Error("下载不完整，重新检查后可续传");
    emit("verifying","正在校验文件");
    if(!await valid(part,e)){
      await fsp.unlink(part);
      throw Error("安装包校验失败，已丢弃错误文件");
    }
    signal.throwIfAborted();
    await fsp.rename(part,finalPath(e));
    await remember();
  }
  async function remember(){
    await fsp.writeFile(record+".tmp",raw);
    await fsp.rename(record+".tmp",record);
    return emit("ready","更新包已校验。保存工作并结束 Agent 任务后再安装。");
  }
  async function verifiedFile(){
    if(!raw)throw Error("没有可用的更新包");
    const e=inspectManifest(raw,publicKey,current);
    if(!e || !await valid(finalPath(e),e))throw Error("缓存安装包校验失败，请重新下载");
    return finalPath(e);
  }
  return {
    state:()=>({...state}),configure,verifiedFile,
    cancel:()=>controller?.abort(),
    restore:async()=>{
      if(!fs.existsSync(record))return;
      await job("verifying",async()=>{
        const e=accept(await readManifest(fs.createReadStream(record)));
        if(!e){
          const installed=JSON.parse(JSON.parse(raw).payload);
          await fsp.unlink(record);
          if(installed.version===current)await fsp.unlink(finalPath(installed)).catch(()=>{});
          return emit("idle",installed.version===current?"已更新到 "+current:"");
        }
        await verifiedFile();
        emit("ready","已恢复校验通过的更新包");
      });
    },
    check:()=>job("checking",async signal=>{
      entry=raw=null;
      state={...state,version:null,notes:"",size:0};
      if(!state.feed)throw Error("尚未配置更新源，请导入发布者提供的更新清单或设置地址");
      const r=await request(state.feed,signal,15000);
      if(r.status!==200)throw Error("更新清单响应不完整");
      const e=accept(await readManifest(r.body));
      if(!e)return emit("latest","当前已是此渠道的最新版本");
      if(await valid(finalPath(e),e))return remember();
      if(!e.url)throw Error("该版本仅支持离线更新，请导入完整离线包");
      return emit("available","发现新版本");
    }),
    download:()=>job("downloading",async signal=>{
      const e=entry;
      if(!e?.url || !inspectManifest(raw,publicKey,current))throw Error("请先检查更新");
      await fsp.mkdir(dir,{recursive:true});
      const part=path.join(dir,e.sha256+".part");
      const stat=await fsp.lstat(part).catch(()=>null);
      let offset=stat?.isFile() && stat.size<e.size?stat.size:0;
      let r=await request(e.url,signal,1800000,offset?{Range:"bytes="+offset+"-"}:{});
      if(offset && r.status===416){
        await r.body?.cancel();
        signal.throwIfAborted();
        offset=0;
        r=await request(e.url,signal,1800000);
      }
      if(r.status===200)offset=0;
      else if(r.status!==206 || r.headers.get("content-range")!=="bytes "+offset+"-"+(e.size-1)+"/"+e.size)
        throw Error("服务器返回的续传范围错误");
      if(!offset && stat)await fsp.unlink(part);
      await stage(e,r.body,offset,signal);
    }),
    importLocal:file=>job("verifying",async signal=>{
      const e=accept(await readManifest(fs.createReadStream(file)));
      const source=JSON.parse(JSON.parse(raw).payload).feed;
      if(source) {
        const next={feed:feedUrl(source),auto:state.auto};
        await fsp.writeFile(prefs+".tmp",JSON.stringify(next));
        await fsp.rename(prefs+".tmp",prefs);
        state={...state,...next};
      }
      if(!e)return emit("idle",source?"已接入签名清单中的更新源，可检查更新":"未发现适用的新版本");
      await fsp.mkdir(dir,{recursive:true});
      const local=path.join(path.dirname(file),filename(e.version));
      if(!fs.existsSync(local) && e.url && source)return emit("available","已接入更新源，可以下载新版");
      await fsp.rm(path.join(dir,e.sha256+".part"),{force:true});
      await stage(e,fs.createReadStream(local),0,signal);
    })
  };
}
module.exports={createUpdater,feedUrl,inspectManifest,filename,hashFile,newer};
