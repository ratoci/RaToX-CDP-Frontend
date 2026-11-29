// PEAKCHOP engine fault notes. Preserve the actual CDP envelope and its event times.
const PEAKCHOP_NOTES = [
  {id: 'PEAKCHOP-001', text: 'Published usage shows -norm. The native option is -n followed by a number or breakpoint file. The engine accepts wsize up to the lesser of one second and the source duration, and rounds the window to fit its sample buffers.'},
  {id: 'PEAKCHOP-002', text: 'Envelope mode reads width and rise on the source clock. For multichannel input, CDP calculates the final zero row in interleaved samples instead of frames, so a stereo source ending at 2.5 s can give a final row at 5 s. The page preserves the exact file.'},
  {id: 'PEAKCHOP-003', text: 'Scatter leaves the last two scheduled event positions unchanged. The page sends its amount or breakpoint file without altering the engine’s timing.'}
];
