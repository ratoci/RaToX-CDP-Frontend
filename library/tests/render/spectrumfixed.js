const raw=Array.from({length:4411},(_,i)=>i*5+' '+(0.1+0.9*Math.exp(-(((i*5-440)/100)**2))).toFixed(6)).join('\n')+'\n';
// FORMAT text written by hand: 513 pairs, two peaks (positive frequency), one trough (negative), the rest unknown (0).
const native=Array.from({length:513},(_,i)=>({10:'430 1',30:'1290 .8',20:'-860 .02'})[i]||'0 .1').join('\n')+'\n';
module.exports={program:'spectrum',generator:true,analysisResult:true,dataPanel:true,
  async prepareInputs({scenario,cdp}){
    if(scenario.problem)return {};
    const r=await cdp.run('spectrum',['format','/converted.txt','/data.txt','1024','44100'],{inputs:{'/data.txt':new TextEncoder().encode(raw)},outputs:['/converted.txt']});
    if(!r.outputs['/converted.txt'])throw Error('FORMAT failed');
    return r.outputs;
  },
  list:[
    {name:'FORMAT and FIXED analysis',parameters:{dur:.2,harmonics:4,brightness:.5,gain:.2}},
    {name:'native FORMAT input, brightness by width',parameters:{graph:false,dur:.2,type:1,maxaspect:50,gain:.2},preset:{spectrum:native,aspect:'100 1\n1000 20'}},
    {name:'random attenuation and spread',parameters:{dur:.2,type:3,maxaspect:50,fraction:.5,random:.5,spread:.02,gain:.2,dove:true},preset:{aspect:'430 20\n'}},
    {name:'type 1 without width data',parameters:{type:1},problem:/need peak-width/},
    {name:'invalid FFT size',parameters:{points:1000},problem:/power of two/},
    {name:'too big for ana',parameters:{points:16384},problem:/too large/},
    {name:'negative graph amplitude',preset:{spectrum:'0 -1\n100 1'},problem:/valid frequency/},
    {name:'too sparse graph',preset:{spectrum:'0 0\n100 1\n1000 .2\n10000 .1\n22050 0'},problem:/too few channels/},
    {name:'wrong native pair count',parameters:{graph:false},preset:{spectrum:'0 0\n100 .1'},problem:/exactly analysis points/},
    {name:'invalid width aspect',preset:{aspect:'100 1\n200 2'},problem:/Peak aspect frequencies/}
  ]};
