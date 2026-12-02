(function (scope) {
  'use strict';

  scope.OSCreateThemeSynth = function (cues) {
    let context;
    let playback = 0;
    const active = new Set();

    function stop() {
      playback++;
      for (const voice of active) voice.stop();
      active.clear();
    }

    async function play(name) {
      if (!Object.hasOwn(cues, name)) throw new RangeError('Unknown system sound');
      const Audio = scope.AudioContext || scope.webkitAudioContext;
      if (!Audio) throw new Error('目前的瀏覽器不支援 Web Audio');
      stop();
      const request = playback;
      context ??= new Audio();
      if (context.state !== 'running') await context.resume();
      if (request !== playback) return 0;

      const base = context.currentTime + .012;
      const voices = cues[name];
      for (const [frequency, delay, length, wave, volume, endFrequency = frequency] of voices) {
        const start = base + delay;
        const end = start + length;
        const voice = context.createOscillator();
        const envelope = context.createGain();
        voice.type = wave;
        voice.frequency.value = frequency;
        voice.frequency.setValueAtTime(frequency, start);
        if (endFrequency !== frequency) voice.frequency.exponentialRampToValueAtTime(endFrequency, end);
        envelope.gain.setValueAtTime(.0001, start);
        envelope.gain.linearRampToValueAtTime(volume, start + Math.min(.06, length * .2));
        envelope.gain.exponentialRampToValueAtTime(.0001, end);
        voice.connect(envelope).connect(context.destination);
        active.add(voice);
        voice.onended = () => {
          active.delete(voice);
          voice.disconnect();
          envelope.disconnect();
        };
        voice.start(start);
        voice.stop(end + .012);
      }
      return Math.max(...voices.map(([, delay, length]) => delay + length)) + .024;
    }

    return Object.freeze({ play, stop });
  };
})(window);
