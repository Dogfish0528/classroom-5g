(function (scope) {
  'use strict';

  scope.Win98Sounds = scope.OSCreateThemeSynth({
    startup: [
      [261.63, 0, .22, 'square', .026], [329.63, .11, .23, 'square', .023],
      [392, .22, .23, 'square', .023], [523.25, .34, .4, 'square', .022],
      [196, .34, .37, 'triangle', .045], [659.25, .43, .31, 'square', .016]
    ],
    shutdown: [
      [587.33, 0, .15, 'square', .025], [440, .12, .19, 'square', .021],
      [329.63, .25, .25, 'triangle', .046], [220, .25, .32, 'square', .018]
    ],
    click: [[810, 0, .061, 'square', .026]],
    error: [[130.81, 0, .27, 'triangle', .066], [155.56, 0, .24, 'square', .024], [196, 0, .20, 'square', .017]]
  });
})(window);
