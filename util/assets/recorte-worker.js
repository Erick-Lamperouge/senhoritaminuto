'use strict';
// U²-Net portrait/product cutout. Pixel values travel only between this worker and its page.
self.onmessage=async event=>{
 let session;
 try{
   const ort=await import('./lib/ort.wasm.min.mjs');
   ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=self.location.origin+'/util/lib/';
   session=await ort.InferenceSession.create('/util/lib/u2netp.onnx',{executionProviders:['wasm']});
   const pixels=event.data,len=320*320,tensor=new Float32Array(3*len);
   const mean=[.485,.456,.406],std=[.229,.224,.225];
   let max=1;
   for(let p=0;p<4*len;p+=4)max=Math.max(max,pixels[p],pixels[p+1],pixels[p+2]);
   for(let c=0;c<3;c++)for(let i=0;i<len;i++)tensor[c*len+i]=(pixels[4*i+c]/max-mean[c])/std[c];
   const outputs=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',tensor,[1,3,320,320])},[session.outputNames[0]]);
   const data=outputs[session.outputNames[0]].data;
   let lo=Infinity,hi=-Infinity;
   for(const x of data){lo=Math.min(lo,x);hi=Math.max(hi,x)}
   if(hi-lo<.0001||data.length!==len)throw Error();
   const mask=Float32Array.from(data,x=>(x-lo)/(hi-lo));
   self.postMessage(mask,[mask.buffer]);
 }catch{self.postMessage(null)}
 finally{await session?.release()}
};
