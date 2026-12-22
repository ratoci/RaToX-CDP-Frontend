const assert=require('node:assert/strict');
function fixture(n){const frames=1024,b=Buffer.alloc(44+2*n*frames);b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(n,22);b.writeUInt32LE(44100,24);b.writeUInt32LE(88200*n,28);b.writeUInt16LE(n*2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40);for(let i=0;i<frames;i++)for(let j=0;j<n;j++)b.writeInt16LE(Math.round(1000*Math.sin(i/17+j)),44+2*(i*n+j));return b;}
module.exports={program:'copysfx',wav:'mono-a.wav',makeSource(_cdp,wav,sc){return sc.channels?fixture(sc.channels):wav;},list:[
 {name:'preserve source'},...Array.from({length:4},(_,i)=>({name:'sample type '+(i+1),parameters:{sample:i+1}})),
 ...[1,2,4,4,6,4,5,8,8].map((channels,i)=>({name:'WAV type '+i,channels,parameters:{format:i+1}})),
 {name:'TPDF dither and minimum header',parameters:{dither:true,header:true,sample:1}},
 {name:'B-format warning with mono',channels:1,parameters:{format:6}},
 ...[2,3,4,6,7,8].map(f=>({name:'bad channel count for -t'+f,channels:3,parameters:{format:f+1},problem:new RegExp('requires .* source channels')})),
 {name:'native -t9 refusal',channels:7,parameters:{format:10},problem:/wave type out of range/}
],async afterRender(page,sc){if(sc.channels)assert.equal(await page.evaluate(()=>CDP.page.result.channels),sc.channels);}};
