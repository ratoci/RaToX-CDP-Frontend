ABF_PLAIN.page('abfdcode',{
 manualLabel:'CDP usage text',intro:'Decode first-order horizontal B-format to four loudspeaker channels. CDP designates FMDCODE (layout 4) as the successor to this historical process.',
 params:[{id:'wavex',flag:'-x',type:'switch',desc:'Write WAVE_EX quad speaker positions'}],modules:[],argv:[],transformCommand(cmd,{state}){return {...cmd,argv:[...(state.wavex?['-x']:[]),...cmd.argv]};},
 sourceCheck(_s,{source}){return source&&![3,4].includes(source.channels)?'ABFDCODE requires a 3- or 4-channel first-order B-format input.':'';},
 notes:[{id:'ABFDCODE-001',text:'abfdcode2.cpp:98–120 checks 3 or 4 input channels and writes 4. With -x it writes the MC_QUAD WAVE_EX format. Usage identifies FMDCODE as its replacement.'}]
});
