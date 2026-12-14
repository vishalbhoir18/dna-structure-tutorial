/* =========================================================================
   bg-helix.js — decorative rotating B-DNA behind the contents page
   -------------------------------------------------------------------------
   Uses the real coordinates and the same Panel class as the tutorial, so the
   helix is stood upright by the same principal-axis code rather than by a
   second, hand-rolled copy of the maths.

   Everything here is scenery: it fails silently without WebGL, and it does
   not spin for visitors who have asked for reduced motion.
   ========================================================================= */

(function () {
  'use strict';

  const el = document.getElementById('bgHelix');
  if (!el || typeof $3Dmol === 'undefined' || !window.DNA) return;

  const reduceMotion =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let panel;
  try {
    panel = new window.DNA.Panel(el, {
      background: 'rgba(0,0,0,0)', backgroundAlpha: 0, stickRadius: 0.30
    });
    // The config flag alone still leaves 3Dmol clearing the canvas to an opaque
    // colour, which shows as a hard vertical seam at the canvas edge. Setting
    // the alpha explicitly is what actually makes it transparent.
    panel.viewer.setBackgroundColor(0x000000, 0);
  } catch (e) {
    return;                  // no WebGL: the page gradient alone still looks fine
  }

  const WATER = { hetero: true };
  const DNA_ONLY = { not: WATER };

  function palette() {
    const dark = (document.documentElement.getAttribute('data-theme') || '') === 'dark' ||
      (!document.documentElement.getAttribute('data-theme') &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    return dark
      ? { a: '#8b6cf5', b: '#35c4cf', core: '#4a4568' }
      : { a: '#8b7ce8', b: '#57c2d6', core: '#b9b4dd' };
  }

  function paint() {
    if (!panel.atoms.length) return;
    const p = palette();
    panel.setColor(DNA_ONLY, p.core);
    panel.setColor({ and: [{ chain: 'A' }, DNA_ONLY] }, p.a);
    panel.setColor({ and: [{ chain: 'B' }, DNA_ONLY] }, p.b);
    panel._rebuild();
  }

  panel.load('pdbs/bdna.pdb').then(function () {
    panel.setMode(WATER, 'hidden');
    paint();
    return panel.play([
      { do: 'hide', sel: WATER },
      { do: 'style', sel: DNA_ONLY, mode: 'ballstick' },
      // the same upright framing the conformer page uses
      { do: 'orient', principal: DNA_ONLY, zoom: 0.72, setHome: true, ms: 10 }
    ], {});
  }).then(function () {
    paint();
    // a slight lean reads as more alive than dead vertical
    panel.viewer.rotate(12, 'z');
    panel.viewer.render();
    if (!reduceMotion) panel.viewer.spin('y', 0.25);
    window.__bgHelix = panel.viewer;
  }).catch(function () { /* scenery only */ });

  document.addEventListener('dna-theme', paint);
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint);
})();
