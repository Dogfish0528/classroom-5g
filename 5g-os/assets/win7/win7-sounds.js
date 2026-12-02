(function (scope) {
  'use strict';

  const cues = {
    startup: [[392, 0, .83], [523.25, .17, .83], [659.25, .32, .79], [783.99, .46, .81], [1046.5, .61, .73]],
    shutdown: [[659.25, 0, .48], [523.25, .13, .58], [392, .29, .66], [261.63, .36, .55]],
    click: [[1234.7, 0, .085], [1852, .012, .075]],
    error: [[440, 0, .22], [554.37, 0, .19], [349.23, .15, .37], [415.30, .15, .27]]
  };
  let context;
  let revision = 0;
  const voices = new Set();

  function stop() {
    revision++;
    for (const voice of voices) voice.stop();
    voices.clear();
  }

  async function play(name) {
    if (!Object.hasOwn(cues, name)) throw new RangeError('Unknown Aero sound');
    const Audio = scope.AudioContext || scope.webkitAudioContext;
    if (!Audio) throw new Error('目前的瀏覽器不支援 Web Audio');
    stop();
    const requested = revision;
    context ??= new Audio();
    if (context.state !== 'running') await context.resume();
    if (requested !== revision) return 0;

    const base = context.currentTime + .012;
    for (const [frequency, delay, length] of cues[name]) {
      for (const [ratio, volume, decay] of [[1,.095,1], [2.73,.023,.62], [4.08,.009,.36]]) {
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        const start = base + delay;
        const end = start + length * decay;
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency * ratio;
        envelope.gain.setValueAtTime(.0001, start);
        envelope.gain.linearRampToValueAtTime(volume, start + .009);
        envelope.gain.exponentialRampToValueAtTime(.0001, end);
        oscillator.connect(envelope).connect(context.destination);
        voices.add(oscillator);
        oscillator.onended = () => {
          voices.delete(oscillator);
          oscillator.disconnect();
          envelope.disconnect();
        };
        oscillator.start(start);
        oscillator.stop(end + .015);
      }
    }
    return Math.max(...cues[name].map(([, delay, length]) => delay + length)) + .027;
  }

  scope.Win7Sounds = Object.freeze({ play, stop });
})(window);
