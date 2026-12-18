const path = '/timefile.txt';
const route = '0\n0.8\n0.25\n1.6\n';
module.exports = {
  program: 'mchzig', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'mode 1 seeded random zigzags', mode: 1, channels: 5, random: true, randomLength: true, parameters: {outchans: 5, minzig: .15, maxzig: .5, seed: 1}},
    {name: 'mode 1 maximum must exceed minimum', mode: 1, parameters: {minzig: .2, maxzig: .2}, problem: /maximum zig duration/},
    {name: 'mode 1 minimum must fit splices', mode: 1, parameters: {splicelen: 50, minzig: .08}, problem: /two splices/},
    {name: 'mode 1 end after start', mode: 1, parameters: {start: 1, end: .5}, problem: /Zig start and end/},
    {name: 'mode 1 sector must fit zig', mode: 1, parameters: {start: 1, end: 1.05, minzig: .2}, problem: /sector too short/},
    {name: 'mode 2 reads pasted ordered visits', mode: 2, channels: 5, parameters: {outchans: 5, avoid: true},
      paste: {path, text: route, edit: true}, tables: {[path]: route},
      argv: ['zag', '2', '/in.wav', '/out.wav', path, '5', '-s15', '-a']},
    {name: 'mode 2 can finish at the end of the source', mode: 2, channels: 4, parameters: {outchans: 4},
      preset: {timefile: route + '0.5\n2.2\n'}},
    {name: 'four channels cannot avoid neighbours', mode: 2, parameters: {outchans: 4, avoid: true},
      preset: {timefile: route}, problem: 'CDP: “Can\'t avoid adjacent chans + use all chans, with < 5 outchans.”'},
    {name: 'stereo source rejected', mode: 2, wav: 'stereo.wav', problem: 'CDP: “Mono files only”'},
    {name: 'empty timefile', mode: 2, problem: 'CDP: “No data in file /timefile.txt”'},
    {name: 'timefile with one timepoint', mode: 2, preset: {timefile: '0\n'},
      problem: 'CDP: “Not enough zig information found in file /timefile.txt”'},
    {name: 'negative timepoint', mode: 2, preset: {timefile: '0 -0.5 0.8\n'}, problem: 'CDP: “Invalid zigzag time, less than zero”'},
    {name: 'source too short for splices', mode: 2, parameters: {splicelen: 1000}, preset: {timefile: route},
      problem: 'CDP: “Infile too short for splices.”'},
    {name: 'first timepoint beyond source', mode: 2, preset: {timefile: '2.1 0.4 1.5\n'}, problem: 'CDP: “Invalid 1st zigtime 2.100000”'},
    {name: 'interior timepoint beyond source', mode: 2, preset: {timefile: '0 2.2 1.5\n'}, problem: 'CDP: “Invalid zigtime 2.200000”'},
    {name: 'a step is shorter than three splices', mode: 2, paste: {path, text: '0 0.04 0.8\n'},
      problem: 'Each zig must be longer than three splice lengths. CDP: “Some zigs too short to use with specified splicelen.”'}
  ],
  async afterRender(page, scenario) {
    await page.evaluate(channels => {
      if (CDP.page.result.channels !== channels || document.querySelectorAll('.spatial-meters meter').length !== channels) throw Error('Wrong native channel or meter count.');
      if (document.querySelector('#mode option[value="1"]').disabled) throw Error('Mode 1 must be available.');
    }, scenario.channels);
  }
};
