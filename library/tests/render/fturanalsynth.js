const features = '0 0.2 0.5 0.8\n500 200 450 300\n700 600 900 550\n1200 1000 1800 950\n0.1 0.4 0.2 0.3\n';
module.exports = {
  program: 'fturanal', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'sort regions by first formant', mode: 1, preset: {features},
      argv: ['synth', '1', '/in.wav', '/out.wav', '/features.txt'], tables: {'/features.txt': features}},
    {name: 'mode eight sorts brightness descending', mode: 8, parameters: {splicelen: 10}, preset: {features},
      argv: ['synth', '8', '/in.wav', '/out.wav', '/features.txt', '-s10']},
    {name: 'third-formant mode exposes native behaviour', mode: 5, preset: {features}},
    {name: 'incomplete feature data is rejected', mode: 1, preset: {features: '0 0.25\n1\n'}, problem: /five lists of equal length/}
  ]
};
