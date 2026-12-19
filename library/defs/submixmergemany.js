SUBMIX_PLAIN.process('mergemany', {
  intro: 'Mix the loaded sounds from their starts. CDP measures the combined peak before writing the mix and reduces the gain when required.',
  modules: [SUBMIX_PLAIN.many(), {use: 'multichannelMonitor'}]
});
