(function (scope) {
  'use strict';

  scope.Dark5GSounds = scope.OSCreateThemeSynth({
    startup: [
      [130.81, 0, .81, 'sine', .054, 164.81], [261.63, .12, .84, 'sine', .070],
      [392, .23, .78, 'triangle', .043], [587.33, .44, .67, 'sine', .037, 659.25],
      [783.99, .54, .59, 'sine', .022]
    ],
    shutdown: [
      [523.25, 0, .59, 'sine', .039, 349.23], [261.63, .12, .64, 'triangle', .036, 130.81]
    ],
    click: [[1060, 0, .11, 'sine', .077, 620], [1590, .014, .07, 'sine', .021, 880]],
    error: [[174.61, 0, .37, 'sine', .078, 130.81], [233.08, .044, .38, 'triangle', .032, 146.83]]
  });
})(window);
