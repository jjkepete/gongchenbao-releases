export function audioLevel(samples){
  let sum=0;
  for(const x of samples)sum+=x*x;
  const rms=Math.sqrt(sum/(samples.length||1));
  return Math.min(1,Math.log1p(60*rms)/Math.log(16));
}

