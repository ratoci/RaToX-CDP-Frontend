(() => {
 const formats=['Preserve source format','0 · Standard WAV','1 · Generic WAVE_EX','2 · Mono / stereo / quad WAVE_EX','3 · LCRS quad','4 · 5.1 surround','5 · Ambisonic B-format','6 · 5.0 surround','7 · 7.1 surround','8 · Cube','9 · 6.1 surround (native refusal)'];
 const counts={2:[1,2,4],3:[4],4:[6],6:[5],7:[8],8:[8],9:[7]},bformat=[2,3,4,5,6,7,8,9,11,16];
 ABF_PLAIN.page('copysfx',{
  manualLabel:'CDP usage text',intro:'Copy a WAV while changing its sample representation or header speaker assignment. Sound channels are not remixed.',sourceCheck:()=>'',
  params:[ABF_PLAIN.choice('sample','Sample representation (-s, 1–4 or preserve)', ['Preserve source type','1 · 16-bit integer','2 · 32-bit integer','3 · 32-bit float','4 · 24-bit packed integer']),ABF_PLAIN.choice('format','WAV format (-t, 0–9 or preserve; 9 refused by engine)',formats),{id:'dither',type:'switch',flag:'-d',desc:'TPDF dither for 16-bit output'},{id:'header',type:'switch',flag:'-h',desc:'Minimum header without PEAK data'}],argv:[],
  transformCommand(cmd,{state:s}){return {...cmd,argv:[...(s.dither?['-d']:[]),...(s.header?['-h']:[]),...(s.sample?['-s'+s.sample]:[]),...(s.format?['-t'+(s.format-1)]:[]),...cmd.argv]};},
  check(s,c){const f=s.format-1,n=c.source?.channels;if(f===9)return 'COPYSFX refuses -t9: wave type out of range (COPYSFX-001).';if(counts[f]&&n&&!counts[f].includes(n))return 'WAV format -t'+f+' requires '+counts[f].join(' or ')+' source channels.';return '';},
  readout(s,c){const n=c.source?.channels;return s.format===6&&n&&!bformat.includes(n)?'CDP warns that no B-format definition exists for this channel count; it still writes the header.':'';},
  notes:[{id:'COPYSFX-001',text:'copysf.c:49,188–192,480–490 defines -t9 but caps the accepted flag at OPT_WAVEX_CUBE (8). Verified: -t9 exits 1 with “wave type out of range”. It is labelled but cannot render.'},{id:'COPYSFX-002',text:'copysf.c:425–438 warns for unknown B-format channel counts but continues; the page shows the warning before rendering.'}]
 });
})();
