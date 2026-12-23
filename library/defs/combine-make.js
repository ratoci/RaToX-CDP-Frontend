(() => {
  const S=SPECTRAL;
  const source=CDP.wavInput({
    label:'Load native pitch file',prompt:'Load a binary pitch trace from REPITCH GETPITCH mode 1',accept:'.frq,.wav',
    // Accepts binary pitch data only. A transposition file has the same container and is refused.
    parse(bytes) {
      const file=CDP_PITCH_DATA.parse(bytes);
      if(file.transposition) throw Error('Load pitch data from REPITCH GETPITCH, rather than a transposition file.');
      return file;
    },
    summary:file=>file.frames+' pitch frames · '+CDP.util.seconds(file.d)+' · '+file.rate+' Hz source',
    path:()=>'/in.frq'
  },'pitch');
  // One definition for MAKE and MAKE2. MAKE2 also takes the window-loudness file.
  window.spectralMake=withEnvelope=>{
    const process=withEnvelope ? 'make2' : 'make';
    const result=S.result('Spectrum reconstructed from pitch and formants');
    const files=[{path:'/in2.for',label:'Load formants (formantfile, native FORMANTS GET file)',accept:'.for,.wav',parse:FORMANTS.source.parse,wav:'formants'}];
    if(withEnvelope) files.push({
      path:'/in3.evl',label:'Load window loudness (envfile, native REPITCH ANALENV file)', accept:'.evl,.wav',wav:'envelope',
      // Accepts a native CDP envelope only: its header states the window size.
      parse(bytes) {
        const header=new TextDecoder().decode(bytes.subarray(0,Math.min(4096,bytes.length)));
        if(!/window size\n[\da-f]{8}/i.test(header)) throw Error('Load a native CDP envelope made by REPITCH ANALENV.');
        return CDP.envelopeInfo(bytes);
      }
    });
    S.process('COMBINE','combine'+process,'combine',process,{
      ...result,sourceFile:source,argv:[],
      intro:withEnvelope ? 'Reconstruct from REPITCH GETPITCH, FORMANTS GET and REPITCH ANALENV data. CDP uses the envelope for unpitched windows.' :
        'Reconstruct a spectrum from a native REPITCH GETPITCH pitch trace and a native FORMANTS GET envelope.',
      modules:[...result.modules,{use:'envelInput',files,mainPath:'/in.frq'}],
      check(_s,c) {
        const formants=c.module('envelInput').get('/in2.for');
        if(!formants) return '';
        const noun=withEnvelope ? 'formant file' : 'input file';
        for(const [kind,x,y] of [['original-sample-rate',formants.rate,c.source.rate],
          ['analysis-sample-rate',Math.fround(formants.rate/formants.hop),c.source.frameRate],
          ['analysis-window-length',formants.window,c.source.window],['decimation-factor',formants.hop,c.source.hop]]) {
          if(x!==y) return 'CDP: “Incompatible '+kind+' in '+noun+' /in2.for.”';
        }
        return '';
      },
      notes:withEnvelope ? [{id:'COMBINE-002',text:'MAKE2 takes envelope samples by window index and truncates to the shorter pitch/envelope length. The envelope governs unpitched windows. Use REPITCH ANALENV on the same analysis to match its window clock.'}] : []
    });
  };
})();
