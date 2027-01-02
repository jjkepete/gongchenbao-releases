import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign, createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import updater from "./app-update.cjs";
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const current = "1.0.1-beta.4";
const bytes = Buffer.from("fixture installer");
const entry = { product:"cn.engdocs.desktop", target:"win32-x64", version:"1.0.1-beta.5",
  expires:Date.now()+86400000, size:bytes.length, sha256:createHash("sha256").update(bytes).digest("hex"),
  url:"https://example.org/app.exe", notes:"修复" };
function signed(patch={}) {
  const payload = JSON.stringify({...entry,...patch});
  return JSON.stringify({payload,signature:sign(null,Buffer.from(payload),privateKey).toString("base64")});
}
test("拒绝伪造清单、过期、跨产品、非 HTTPS 和路径注入",()=>{
  for (const bad of [signed().replace("修复","替换"),signed({expires:1}),signed({product:"x"}),signed({target:"mac"}),
    signed({url:"file:///c:/foo"}), signed({version:"../2"}), signed({size:-1}), signed({sha256:"123"})])
    assert.throws(()=>updater.inspectManifest(bad,publicKey,current));
  for(const v of ["http://host/a","https://user:pass@host/a","https://host/app?secret=x"])
    assert.throws(()=>updater.feedUrl(v));
});
test("按数字比较版本，正式版不接收预览版，禁止降级",()=>{
  const next=(version,installed=current)=>updater.inspectManifest(signed({version}),publicKey,installed);
  assert.equal(next("1.0.1-beta.10").version,"1.0.1-beta.10");
  assert.ok(next("1.0.1"));
  assert.equal(next(current),null);
  assert.equal(next("1.0.1-beta.3"),null);
  assert.equal(next("1.1.0-beta.1","1.0.1"),null);
  assert.equal(next("1.0.0"),null);
});
async function fixture(t,fetch){
  const home=await fs.mkdtemp(path.join(os.tmpdir(),"engdocs-updater-"));
  t.after(()=>fs.rm(home,{recursive:true,force:true}));
  return {home,client:updater.createUpdater({home,publicKey,current,feed:"https://example.org/latest.json",fetch})};
}
test("续传、重启后重新验签，拒绝安装被替换的缓存",async t=>{
  let count=0;
  const {client,home}=await fixture(t,async(url,opts)=>{
    assert.equal(opts.redirect,"error");
    if(url.endsWith("json"))return new Response(signed());
    if(!count++)return new Response(bytes.subarray(0,4));
    assert.equal(opts.headers.Range,"bytes=4-");
    return new Response(bytes.subarray(4),{status:206,headers:{"Content-Range":"bytes 4-16/17"}});
  });
  await client.check();
  await assert.rejects(client.download());
  await client.download();
  const reboot=updater.createUpdater({home,publicKey,current});
  await reboot.restore();
  const file=await reboot.verifiedFile();
  assert.deepEqual(await fs.readFile(file),bytes);
  await fs.writeFile(file,Buffer.alloc(bytes.length));
  await assert.rejects(reboot.verifiedFile(),/校验/);
});
test("离线导入只读取清单旁同版本安装包，不接受损坏或超长内容",async t=>{
  const {home,client}=await fixture(t,()=>assert.fail("不可联网"));
  const json=path.join(home,"latest.json"), file=path.join(home,updater.filename(entry.version));
  await fs.writeFile(json,signed({url:""}));
  for (const content of [Buffer.alloc(bytes.length),Buffer.concat([bytes,bytes])]) {
    await fs.writeFile(file,content);
    await assert.rejects(client.importLocal(json));
    await assert.rejects(client.verifiedFile());
  }
  await fs.writeFile(file,bytes);
  await client.importLocal(json);
  assert.deepEqual(await fs.readFile(await client.verifiedFile()),bytes);
});
test("续传范围失效时单次回退完整下载",async t=>{
  const ranges=[];
  const {client}=await fixture(t,async (url,opts)=>{
    if(url.endsWith("json"))return new Response(signed());
    ranges.push(opts.headers.Range);
    if(ranges.length===1)return new Response(bytes.subarray(0,4));
    if(opts.headers.Range)return new Response(null,{status:416});
    return new Response(bytes);
  });
  await client.check();
  await assert.rejects(client.download());
  await client.download();
  assert.deepEqual(ranges,[undefined,"bytes=4-",undefined]);
  assert.deepEqual(await fs.readFile(await client.verifiedFile()),bytes);
});
test("重新查版失败后不能下载上次选中的包",async t=>{
  let requests=0;
  const {client}=await fixture(t,async url=>{
    if(!url.endsWith("json"))throw Error("访问了旧下载地址");
    return ++requests===1?new Response(signed()):new Response(null,{status:503});
  });
  await client.check();
  await assert.rejects(client.check(),/503/);
  await assert.rejects(client.download(),/请先检查更新/);
  assert.ok(!client.state().version);
});
test("断网及清单超限不能被显示为最新版",async t=>{
  for (const bad of [()=>{throw Error("network")},()=>new Response("X".repeat(70000))]) {
    const {client}=await fixture(t,bad);
    await assert.rejects(client.check());
    assert.equal(client.state().phase,"error");
  }
});
