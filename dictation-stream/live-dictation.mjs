import {audioLevel} from "./audio-level.mjs";

// One in-flight chunk. Buffer the first words while the local model loads.
export function liveDictation(api,id,convert,preview,failed){
  let buffer=new Float32Array(1600),offset=0,queued=0,cancelled=false,ending=false,error;
  const invoke=(op,data)=>api.voiceStream(id,op,data);
  function cancel(){
    if(cancelled)return;
    cancelled=true;
    invoke("cancel").catch(()=>{});
  }
  function fail(reason){
    if(cancelled)return;
    error=reason;
    cancel();
    if(!ending)failed(reason);
  }
  let chain=invoke("start").catch(fail);
  function send(audio){
    if(++queued>300)return fail(Error("本机识别跟不上录音，请重试或切换 Whisper"));
    chain=chain.then(async()=>{
      if(cancelled)return;
      const text=await invoke("push",audio.buffer);
      queued--;
      if(text&&!ending&&!cancelled){
        const value=await convert(text);
        if(!ending&&!cancelled)preview(value);
      }
    }).catch(fail);
  }
  function push(samples){
    for(let i=0;i<samples.length&&!cancelled&&!ending;){
      const count=Math.min(buffer.length-offset,samples.length-i);
      buffer.set(samples.subarray(i,i+count),offset);
      i+=count;
      offset+=count;
      if(offset===buffer.length){
        send(buffer);
        buffer=new Float32Array(1600);
        offset=0;
      }
    }
    return audioLevel(samples);
  }
  async function finish(){
    ending=true;
    if(offset)send(buffer.slice(0,offset));
    await chain;
    try{
      if(error)throw error;
      const text=cancelled?"":await convert(await invoke("finish"));
      return {text,errors:[]};
    }catch(reason){
      cancel();
      return {text:"",errors:[{index:1,message:reason.message}]};
    }
  }
  return {push,finish,cancel};
}
