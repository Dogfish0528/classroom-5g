(function (scope) {
  'use strict';

  let context;
  const cues = Object.freeze({
    startup: { duration: 1.18, voices: [
      [261.63, 0, .64, 'sine', .12], [329.63, .15, .64, 'triangle', .09],
      [392, .29, .72, 'sine', .1], [523.25, .46, .65, 'sine', .10],
      [659.25, .64, .49, 'sine', .051], [783.99, .64, .46, 'sine', .035]
    ] },
    shutdown: { duration: .93, voices: [
      [587.33, 0, .34, 'sine', .10], [440, .17, .38, 'sine', .105],
      [349.23, .36, .53, 'triangle', .08], [261.63, .36, .55, 'sine', .072]
    ] },
    click: { duration: .13, voices: [[980, 0, .045, 'triangle', .15], [610, .024, .085, 'sine', .075]] },
    error: { duration: .47, voices: [
      [220, 0, .15, 'triangle', .12], [293.66, 0, .16, 'sine', .08],
      [196, .19, .23, 'triangle', .11], [261.63, .19, .24, 'sine', .065]
    ] }
  });
  const active = new Set();
  let playback = 0;

  function stop() {
    playback++;
    for (const oscillator of active) oscillator.stop();
    active.clear();
  }

  async function play(name) {
    if (!Object.hasOwn(cues, name)) throw new RangeError('Unknown sound cue');
    const Audio = scope.AudioContext || scope.webkitAudioContext;
    if (!Audio) throw new Error('目前的瀏覽器不支援 Web Audio');
    stop();
    const requested = playback;
    context ??= new Audio();
    if (context.state !== 'running') await context.resume();
    if (requested !== playback) return 0;
    const cue = cues[name];
    const base = context.currentTime + .012;
    for (const [frequency, offset, length, waveform, volume] of cue.voices) {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const start = base + offset;
      const end = start + length;
      oscillator.type = waveform;
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.linearRampToValueAtTime(volume, start + Math.min(length * .22, .05));
      envelope.gain.exponentialRampToValueAtTime(.0001, end);
      oscillator.connect(envelope);
      envelope.connect(context.destination);
      active.add(oscillator);
      oscillator.onended = () => {
        active.delete(oscillator);
        oscillator.disconnect();
        envelope.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(end + .01);
    }
    return cue.duration;
  }

  scope.XPSounds = Object.freeze({ play, stop });
})(window);
