import test from "node:test";
import assert from "node:assert/strict";
import { liveDictation } from "./live-dictation.mjs";
test("实时预览仅替换，收尾等待尾帧，保留音频顺序",async()=>{
  const sent=[],previews=[];
  const api={voiceStream:async(id,op,data)=>{
    sent.push([op,data?.byteLength]);
    return op==="finish"?"工程完工":op==="push"?"工程":"";
  }};
  const live=liveDictation(api,"one",async text=>text,t=>previews.push(t),assert.fail);
  live.push(new Float32Array(1700));
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(previews,["工程"]);
  const result=await live.finish();
  assert.equal(result.text,"工程完工");
  assert.deepEqual(sent,[["start",undefined],["push",6400],["push",400],["finish",undefined]]);
});

test("取消后旧识别结果不写入下一轮",async()=>{
  const ops=[];
  const live=liveDictation({voiceStream:async(_,op)=>{ops.push(op);return "旧";}},"two",async s=>s,assert.fail,assert.fail);
  live.push(new Float32Array(1600));
  live.cancel();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(ops.at(-1),"cancel");
  assert.ok(!ops.includes("finish"));
});

test("收尾时推理失败只报错，不把中间结果当作终稿",async()=>{
  const calls=[];
  const api={voiceStream:async(_,op)=>{
    calls.push(op);
    if(op==="push")throw Error("进程异常");
  }};
  const stream=liveDictation(api,"failure",async x=>x,assert.fail,assert.fail);
  stream.push(new Float32Array(50));
  const result=await stream.finish();
  assert.equal(result.text,"");
  assert.equal(result.errors[0].message,"进程异常");
  assert.deepEqual(calls,["start","push","cancel"]);
});

