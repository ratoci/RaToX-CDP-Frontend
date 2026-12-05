module.exports = {
  program: 'hilite', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render vowels","argv":["vowels","/in.ana","/out.ana","/vowelfile.txt","0.2","2","0.75","0.5"]}, {name: 'Change vowels and formant width', preset: {vowelfile: '0 aa\n.4 oo\n'}, problem: /known vowel/}]
};
