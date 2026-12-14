/* =========================================================================
   animations-1.js — Section I: The DNA Polymer
   Model: pdbs/atcg.pdb — a single strand, one of each deoxyribonucleotide
   -------------------------------------------------------------------------
   These timelines are ports of the seven Chime scripts in the 2003 tutorial.
   Where the original addressed atoms by raw number (atomno=50), the same
   atoms are selected here by residue and atom name, which survives editing.
   ========================================================================= */

(function () {
  'use strict';

  const C = window.DNA.COLORS;

  // --- named selections -------------------------------------------------
  const CYT        = { resn: 'C' };
  const CYT_BASE   = { and: [CYT, { part: 'base' }] };
  const CYT_SUGAR  = { and: [CYT, { part: 'sugar' }] };
  const CYT_PHOS   = { and: [CYT, { part: 'phosphate' }] };
  const CYT_C1     = { and: [CYT, { name: "C1*" }] };
  const CYT_N1     = { and: [CYT, { name: 'N1' }] };
  const CYT_P      = { and: [CYT, { name: 'P' }] };
  const CYT_O5     = { and: [CYT, { name: "O5*" }] };
  const THY_O3     = { and: [{ resn: 'T' }, { name: "O3*" }] };
  const BACKBONE   = { part: 'backbone' };
  // the six ring atoms of cytosine define its plane
  const CYT_RING   = { and: [CYT, { name: ['N1', 'C2', 'N3', 'C4', 'C5', 'C6'] }] };

  // small radial offsets keep the five sugar labels from colliding
  const sugarLabels = [
    [{ and: [CYT, { name: "C5*" }] }, "5'", [-26, 6]],
    [{ and: [CYT, { name: "C4*" }] }, "4'", [-24, -16]],
    [{ and: [CYT, { name: "C3*" }] }, "3'", [-6, -26]],
    [{ and: [CYT, { name: "C2*" }] }, "2'", [20, -18]],
    [{ and: [CYT, { name: "C1*" }] }, "1'", [16, 20]]
  ].map(([sel, text, px]) =>
    ({ do: 'label', sel, text, px, color: '#0b6d92', fontSize: 14 }));

  // context atoms drop to thin lines so the highlighted part reads clearly
  const CONTEXT = { not: CYT };

  /* --------------------------------------------------------------------- */

  const A = {};

  // Opening state: whole strand, CPK, gently framed
  A.__initial = [
    { do: 'style', sel: 'all', mode: 'ballstick' },
    { do: 'cpk' }
  ];

  // 1 — the four building blocks
  A.polymer = [
    { do: 'caption', text: 'Four deoxyribonucleotides, one of each base, coloured dA / dT / dC / dG.' },
    { do: 'style', sel: 'all', mode: 'ballstick' },
    { do: 'bases' },
    { do: 'home', ms: 500 },
    { do: 'wait', ms: 400 },
    { do: 'rotate', axis: 'y', angle: 360, ms: 6000 },
    { do: 'caption', text: 'Each unit carries a different nitrogenous base; the rest of the chain repeats.' }
  ];

  // 2 — the three parts of a nucleotide
  A.parts = [
    { do: 'caption', text: 'Zooming in on the cytidine unit.' },
    { do: 'style', sel: 'all', mode: 'ballstick' },
    { do: 'bases' },
    { do: 'orient', plane: CYT_RING, sel: CYT, zoom: 0.78,
      roll: { from: CYT_C1, to: CYT_N1, deg: 0 }, ms: 1100 },
    { do: 'wait', ms: 500 },

    { do: 'caption', text: 'The nitrogenous base — a pyrimidine ring, here cytosine.' },
    { do: 'style', sel: CONTEXT, mode: 'thin' },
    { do: 'color', sel: CONTEXT, color: '#c0c0c8' },
    { do: 'color', sel: CYT_BASE, color: C.base },
    { do: 'flash', sel: CYT_BASE, times: 3, color: C.base },
    { do: 'wait', ms: 700 },

    { do: 'caption', text: 'The deoxyribose sugar. Its carbons are numbered 1′ to 5′.' },
    { do: 'color', sel: CYT_SUGAR, color: C.sugar },
    { do: 'flash', sel: CYT_SUGAR, times: 3, color: C.sugar },
    ...sugarLabels,
    { do: 'wait', ms: 1200 },

    { do: 'caption', text: 'The phosphate group: one phosphorus and its oxygens.' },
    { do: 'color', sel: CYT_PHOS, color: 'cpk' },
    { do: 'flash', sel: CYT_PHOS, times: 3 },
    { do: 'wait', ms: 900 },
    { do: 'caption', text: 'Base + sugar + phosphate = one deoxyribonucleotide.' }
  ];

  // 3 — the glycosidic bond
  A.glycosidic = [
    { do: 'caption', text: 'The base is joined to the sugar by a glycosidic bond.' },
    { do: 'style', sel: 'all', mode: 'ballstick' },
    { do: 'style', sel: CONTEXT, mode: 'thin' },
    { do: 'color', sel: CONTEXT, color: '#c0c0c8' },
    { do: 'color', sel: CYT_BASE, color: C.base },
    { do: 'color', sel: CYT_SUGAR, color: C.sugar },
    { do: 'orient', plane: CYT_RING, sel: CYT, zoom: 0.8,
      roll: { from: CYT_N1, to: CYT_C1, deg: 180 }, ms: 1000 },
    { do: 'label', sel: CYT_C1, text: "C1'", px: [-14, 24], color: '#0b6d92' },
    { do: 'label', sel: CYT_N1, text: 'N1', px: [10, -24], color: '#8b0000' },
    { do: 'wait', ms: 600 },
    { do: 'caption', text: "Nitrogen N1 of the base bonds to carbon 1′ of the sugar." },
    { do: 'flash', sel: { or: [CYT_C1, CYT_N1] }, times: 4, on: 420, off: 300 },
    { do: 'wait', ms: 500 }
  ];

  // 4 — the phosphodiester linkage
  A.phosphodiester = [
    { do: 'caption', text: 'How one nucleotide connects to the next.' },
    { do: 'style', sel: 'all', mode: 'ballstick' },
    { do: 'style', sel: { not: { resn: ['T', 'C'] } }, mode: 'thin' },
    { do: 'style', sel: { and: [{ resn: 'T' }, { part: 'base' }] }, mode: 'thin' },
    { do: 'color', sel: 'all', color: '#c0c0c8' },
    { do: 'color', sel: CYT_SUGAR, color: C.sugar },
    { do: 'color', sel: CYT_PHOS, color: 'cpk' },
    { do: 'color', sel: THY_O3, color: 'cpk' },
    { do: 'orient', plane: { or: [THY_O3, CYT_P, CYT_O5, CYT_PHOS] },
      sel: { resn: ['T', 'C'] }, zoom: 0.85,
      roll: { from: THY_O3, to: CYT_O5, deg: 90 }, ms: 1000 },
    { do: 'wait', ms: 400 },

    { do: 'caption', text: "The 5′ carbon of the sugar is linked through an oxygen to phosphorus." },
    { do: 'label', sel: CYT_O5, text: "5' O", px: [26, -14], color: '#8b0000' },
    { do: 'flash', sel: CYT_O5, times: 3 },
    { do: 'wait', ms: 500 },

    { do: 'caption', text: 'That phosphorus is the centre of the linkage.' },
    { do: 'label', sel: CYT_P, text: 'P', px: [-24, -20], color: '#b36b00' },
    { do: 'flash', sel: CYT_P, times: 3 },
    { do: 'wait', ms: 500 },

    { do: 'caption', text: "And the phosphorus also bonds the 3′ oxygen of the nucleotide above." },
    { do: 'label', sel: THY_O3, text: "3' O", px: [-28, 16], color: '#8b0000' },
    { do: 'flash', sel: THY_O3, times: 3 },
    { do: 'wait', ms: 600 },
    { do: 'caption', text: "5′ O — P — 3′ O: one phosphorus, two ester bonds. A phosphodiester linkage." }
  ];

  // 5 — trace the whole backbone
  A.backboneTrace = [
    { do: 'caption', text: 'The same linkage repeats down the whole chain.' },
    { do: 'style', sel: 'all', mode: 'ballstick' },
    { do: 'cpk' },
    { do: 'home', ms: 600 },
    { do: 'wait', ms: 400 },
    { do: 'color', sel: 'all', color: '#c8c8cc' },
    { do: 'color', sel: BACKBONE, color: 'cpk' },
    { do: 'flash', sel: BACKBONE, times: 3, on: 420, off: 300 },
    { do: 'caption', text: 'Every nucleotide is joined to the next the same way.' },
    { do: 'rotate', axis: 'y', angle: 180, ms: 3000 }
  ];

  // 6 — bases on a backbone
  A.backboneVsBases = [
    { do: 'caption', text: 'Two parts to the molecule: a repeating scaffold, and a variable message.' },
    { do: 'style', sel: 'all', mode: 'ballstick' },
    { do: 'cpk' },
    { do: 'home', ms: 500 },
    { do: 'wait', ms: 500 },
    { do: 'color', sel: BACKBONE, color: C.backbone },
    { do: 'caption', text: 'Purple: the sugar-phosphate backbone — chemically identical in every unit.' },
    { do: 'wait', ms: 1600 },
    { do: 'caption', text: 'CPK colours: the bases — the part that differs, and carries the information.' },
    { do: 'rotate', axis: 'y', angle: 360, ms: 6000 }
  ];

  // 7 — free study rotation
  A.study = [
    { do: 'caption', text: 'CPK colours: grey C, blue N, red O, orange P. Drag to rotate, scroll to zoom.' },
    { do: 'style', sel: 'all', mode: 'ballstick' },
    { do: 'cpk' },
    { do: 'home', ms: 500 },
    { do: 'wait', ms: 400 },
    { do: 'rotate', axis: 'y', angle: 360, ms: 7000 },
    { do: 'rotate', axis: 'x', angle: 360, ms: 5000 }
  ];

  window.ANIMATIONS = A;
})();
