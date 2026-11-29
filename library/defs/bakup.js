HOUSEKEEP.define('bakup', {
  input: 'bank',
  intro: 'Concatenate the selected WAVs in order, with about one second of silence after each source. CDP rounds the silence and file boundaries to its soundfile sectors.',
  modules: [{use: 'housekeepBankList', help: 'Add and order WAVs with matching sample rate and channel count.'}]
});
