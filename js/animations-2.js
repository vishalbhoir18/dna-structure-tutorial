/* =========================================================================
   animations-2.js — Section II: The B-DNA Double Helix
   Models: pdbs/bdna.pdb  — the Drew–Dickerson dodecamer, PDB 1BNA
                            sequence CGCGAATTCGCG, chains A and B
           pdbs/atgc.pdb  — one A–T and one G–C pair, for base-pair chemistry
   -------------------------------------------------------------------------
   Ports of the twelve Chime scripts in section II of the 2003 tutorial.
   ========================================================================= */

(function () {
  'use strict';

  const C = window.DNA.COLORS;

  const BDNA = 'pdbs/bdna.pdb';
  const PAIRS = 'pdbs/atgc.pdb';

  // --- 1BNA selections --------------------------------------------------
  const WATER = { hetero: true };
  const DNA_ONLY = { not: WATER };
  const STRAND_A = { and: [{ chain: 'A' }, DNA_ONLY] };
  const STRAND_B = { and: [{ chain: 'B' }, DNA_ONLY] };
  const BACKBONE = { and: [{ part: 'backbone' }, DNA_ONLY] };
  const BASES = { and: [{ part: 'base' }, DNA_ONLY] };

  const res = (chain, resi) => ({ and: [{ chain }, { resi }] });
  const ringOf = (chain, resi) => ({
    and: [{ chain }, { resi },
          { name: ['N1', 'C2', 'N3', 'C4', 'C5', 'C6', 'N7', 'C8', 'N9'] }]
  });
  const P_of = (chain, resi) => ({ and: [{ chain }, { resi }, { name: 'P' }] });

  // The helix axis: one strand only. Taking both would average the two
  // antiparallel chains and land the "ends" back in the middle.
  const TOP = { and: [{ chain: 'A' }, { resi: [1, 2, 3] }] };
  const BOTTOM = { and: [{ chain: 'A' }, { resi: [10, 11, 12] }] };
  // stand the helix upright and view it side-on, the way a textbook draws it
  const SIDE_ON = { do: 'orient', up: { from: TOP, to: BOTTOM },
                    zoom: 1.05, setHome: true, ms: 900 };

  // a central A–T pair (A5·T8) and a central G–C pair (G4·C9)
  const AT_PAIR = { or: [res('A', 5), res('B', 8)] };
  const GC_PAIR = { or: [res('A', 4), res('B', 9)] };

  // --- atgc.pdb selections (one A–T pair and one G–C pair) --------------
  const ADE = { resn: 'A' }, THY = { resn: 'T' },
        GUA = { resn: 'G' }, CYT = { resn: 'C' };
  const AT_RING = { and: [{ or: [ADE, THY] },
    { name: ['N1', 'C2', 'N3', 'C4', 'C5', 'C6', 'N7', 'C8', 'N9'] }] };
  // Roll the view so the major-groove edge of the A-T pair always points up.
  // Without a fixed roll the pair lands at an arbitrary angle and the "upper
  // edge / lower edge" wording in the text stops matching what is on screen.
  // Use both atoms of each edge: the centroid-to-centroid vector is the true
  // minor-to-major direction. A single-atom pair sits diagonally and leaves the
  // pair rolled about 40 degrees off.
  const AT_MINOR_EDGE = { or: [{ and: [ADE, { name: 'N3' }] },
                               { and: [THY, { name: 'O2' }] }] };
  const AT_MAJOR_EDGE = { or: [{ and: [ADE, { name: 'N7' }] },
                               { and: [THY, { name: 'C5M' }] }] };
  const AT_ROLL = { from: AT_MINOR_EDGE, to: AT_MAJOR_EDGE, deg: 90 };

  const A = {};

  /* ---------------- opening state --------------------------------------- */

  A.__initial = [
    { do: 'model', pdb: BDNA },
    { do: 'hide', sel: WATER },
    { do: 'style', sel: DNA_ONLY, mode: 'ballstick' },
    { do: 'color', sel: STRAND_A, color: C.strandA },
    { do: 'color', sel: STRAND_B, color: C.strandB },
    SIDE_ON
  ];

  const openHelix = [
    { do: 'model', pdb: BDNA },
    { do: 'hide', sel: WATER },
    { do: 'style', sel: DNA_ONLY, mode: 'ballstick' },
    SIDE_ON
  ];

  /* ---------------- 1. the double helix --------------------------------- */

  A.doubleHelix = [
    { do: 'caption', text: 'Two strands, coloured separately so the twist is easy to follow.' },
    ...openHelix,
    { do: 'color', sel: STRAND_A, color: C.strandA },
    { do: 'color', sel: STRAND_B, color: C.strandB },
    { do: 'home', ms: 600 },
    { do: 'wait', ms: 600 },
    { do: 'caption', text: 'Follow either strand upward: it turns clockwise. This is a right-handed helix.' },
    { do: 'rotate', axis: 'y', angle: 360, ms: 8000 }
  ];

  /* ---------------- 2. backbone outside, bases inside ------------------- */

  A.backboneBases = [
    { do: 'caption', text: 'The sugar-phosphate backbones form the outer scaffold.' },
    ...openHelix,
    { do: 'color', sel: DNA_ONLY, color: '#d0d0d8' },
    { do: 'color', sel: BACKBONE, color: C.backbone },
    { do: 'wait', ms: 1800 },
    { do: 'caption', text: 'The bases are stacked in the interior, nearly perpendicular to the axis.' },
    { do: 'color', sel: BASES, color: 'cpk' },
    { do: 'wait', ms: 1600 },
    { do: 'caption', text: 'Each base hydrogen bonds to a partner on the opposite strand (dashed).' },
    { do: 'hbonds', on: true, sel: DNA_ONLY },
    { do: 'rotate', axis: 'y', angle: 360, ms: 8000 }
  ];

  /* ---------------- 3. antiparallel strands ----------------------------- */

  A.antiparallel = [
    { do: 'caption', text: 'The two strands run in opposite directions.' },
    ...openHelix,
    { do: 'color', sel: DNA_ONLY, color: '#d8d8e0' },
    { do: 'color', sel: { and: [STRAND_A, { part: 'backbone' }] }, color: C.strandA },
    { do: 'color', sel: { and: [STRAND_B, { part: 'backbone' }] }, color: C.strandB },
    { do: 'home', ms: 600 },
    { do: 'wait', ms: 500 },
    { do: 'label', sel: { and: [{ chain: 'A' }, { resi: 1 }, { name: 'P' }] },
      text: "5' A", px: [0, -22], color: '#1a7f37' },
    { do: 'label', sel: { and: [{ chain: 'A' }, { resi: 12 }, { name: "O3*" }] },
      text: "3' A", px: [0, 22], color: '#1a7f37' },
    { do: 'wait', ms: 1400 },
    { do: 'caption', text: 'Strand A runs 5′ (top) to 3′ (bottom)…' },
    { do: 'flash', sel: { and: [STRAND_A, { part: 'backbone' }] }, times: 2, color: C.strandA },
    { do: 'label', sel: { and: [{ chain: 'B' }, { resi: 1 }, { name: 'P' }] },
      text: "5' B", px: [0, 22], color: '#0089b3' },
    { do: 'label', sel: { and: [{ chain: 'B' }, { resi: 12 }, { name: "O3*" }] },
      text: "3' B", px: [0, -22], color: '#0089b3' },
    { do: 'caption', text: '…while strand B runs 5′ (bottom) to 3′ (top). They are antiparallel.' },
    { do: 'flash', sel: { and: [STRAND_B, { part: 'backbone' }] }, times: 2, color: C.strandB },
    { do: 'wait', ms: 1200 }
  ];

  /* ---------------- 4. dimensions --------------------------------------- */

  A.dimensions = [
    { do: 'caption', text: 'Measuring the helix on the real coordinates.' },
    ...openHelix,
    { do: 'color', sel: DNA_ONLY, color: '#d0d0d8' },
    { do: 'color', sel: BACKBONE, color: C.backbone },
    { do: 'home', ms: 600 },
    { do: 'wait', ms: 600 },
    { do: 'caption', text: 'Across the helix, phosphorus to phosphorus: the diameter is about 20 Å.' },
    { do: 'measure', from: P_of('A', 6), to: P_of('B', 7), color: '#c0392b' },
    { do: 'wait', ms: 2600 },
    { do: 'caption', text: 'And the rise from one base pair to the next is about 3.4 Å.' },
    { do: 'color', sel: { or: [ringOf('A', 5), ringOf('B', 8)] }, color: C.A },
    { do: 'color', sel: { or: [ringOf('A', 6), ringOf('B', 7)] }, color: C.T },
    { do: 'measure',
      from: { or: [ringOf('A', 5), ringOf('B', 8)] },
      to: { or: [ringOf('A', 6), ringOf('B', 7)] },
      color: '#1a7f37' },
    { do: 'zoomTo', sel: { or: [res('A', 5), res('A', 6), res('B', 7), res('B', 8)] }, ms: 1200 },
    { do: 'wait', ms: 2600 },
    { do: 'caption', text: '3.4 Å per step, 10 steps per turn — so one full turn is about 34 Å.' }
  ];

  /* ---------------- 5. base pairing rules ------------------------------- */

  A.basePairing = [
    { do: 'caption', text: 'Switching to a close view of two base pairs.' },
    { do: 'model', pdb: PAIRS },
    { do: 'style', sel: 'all', mode: 'ballstick' },
    { do: 'bases' },
    { do: 'orient', plane: AT_RING, roll: AT_ROLL, zoom: 0.85, ms: 1200 },
    { do: 'wait', ms: 700 },

    { do: 'caption', text: 'Adenine pairs with thymine — two hydrogen bonds.' },
    { do: 'color', sel: { or: [GUA, CYT] }, color: '#d5d5dd' },
    { do: 'hbonds', on: true, sel: { or: [ADE, THY] } },
    { do: 'flash', sel: { or: [ADE, THY] }, times: 2, on: 500, off: 320 },
    { do: 'wait', ms: 1800 },

    { do: 'caption', text: 'Guanine pairs with cytosine — three hydrogen bonds.' },
    { do: 'color', sel: ADE, color: C.A },
    { do: 'color', sel: THY, color: C.T },
    { do: 'color', sel: GUA, color: C.G },
    { do: 'color', sel: CYT, color: C.C },
    { do: 'hbonds', on: true },
    { do: 'flash', sel: { or: [GUA, CYT] }, times: 2, on: 500, off: 320 },
    { do: 'wait', ms: 1600 },
    { do: 'caption', text: 'A purine always faces a pyrimidine, so every pair is the same width.' },
    { do: 'rotate', axis: 'y', angle: 30, ms: 1200 },
    { do: 'rotate', axis: 'y', angle: -30, ms: 1200 }
  ];

  /* ---------------- 6. complementarity ---------------------------------- */

  A.complementarity = [
    { do: 'caption', text: 'Because pairing is fixed, one strand specifies the other.' },
    ...openHelix,
    { do: 'color', sel: DNA_ONLY, color: '#dcdce4' },
    { do: 'color', sel: { and: [STRAND_A, { part: 'base' }] }, color: 'cpk' },
    { do: 'bases' },
    { do: 'color', sel: STRAND_B, color: '#dcdce4' },
    { do: 'hbonds', on: true, sel: DNA_ONLY },
    { do: 'home', ms: 600 },
    { do: 'caption', text: 'Read the coloured strand: C-G-C-G-A-A-T-T-C-G-C-G.' },
    { do: 'wait', ms: 2400 },
    { do: 'caption', text: 'The grey strand is then fully determined — it can only be the complement.' },
    { do: 'bases' },
    { do: 'wait', ms: 2200 },
    { do: 'caption', text: 'This is what lets each strand act as a template for a new partner.' },
    { do: 'rotate', axis: 'y', angle: 360, ms: 7000 }
  ];

  /* ---------------- 7. semi-conservative replication -------------------- */

  A.replication = [
    { do: 'caption', text: 'A parent double helix: two strands, hydrogen bonded together.' },
    ...openHelix,
    { do: 'color', sel: STRAND_A, color: C.strandA },
    { do: 'color', sel: STRAND_B, color: C.strandB },
    { do: 'hbonds', on: true, sel: DNA_ONLY },
    { do: 'home', ms: 600 },
    { do: 'wait', ms: 1800 },

    { do: 'caption', text: 'The hydrogen bonds break and the strands come apart.' },
    { do: 'hbonds', on: false },
    { do: 'flash', sel: STRAND_B, times: 2, on: 420, off: 380 },
    { do: 'hide', sel: STRAND_B },
    { do: 'wait', ms: 1600 },

    { do: 'caption', text: 'Each parent strand is a template. A new partner is built against it…' },
    { do: 'style', sel: STRAND_B, mode: 'thin' },
    { do: 'color', sel: STRAND_B, color: '#c04ad0' },
    { do: 'wait', ms: 1600 },
    { do: 'style', sel: STRAND_B, mode: 'ballstick' },
    { do: 'hbonds', on: true, sel: DNA_ONLY },
    { do: 'caption', text: '…giving a daughter helix: one old strand (green), one new (purple).' },
    { do: 'wait', ms: 1600 },
    { do: 'caption', text: 'Replication is semi-conservative — each daughter keeps one parent strand.' },
    { do: 'rotate', axis: 'y', angle: 360, ms: 7000 }
  ];

  /* ---------------- 8. the two grooves ---------------------------------- */

  A.grooves = [
    { do: 'caption', text: 'The two glycosidic bonds of a pair are not opposite each other.' },
    ...openHelix,
    { do: 'color', sel: DNA_ONLY, color: '#d0d0d8' },
    { do: 'color', sel: BACKBONE, color: C.backbone },
    { do: 'home', ms: 600 },
    { do: 'wait', ms: 1500 },
    { do: 'caption', text: 'That asymmetry cuts two grooves of different width into the helix.' },
    { do: 'color', sel: BASES, color: 'cpk' },
    { do: 'style', sel: BASES, mode: 'sphere' },
    { do: 'wait', ms: 1800 },
    { do: 'caption', text: 'The wide one is the major groove; the narrow one is the minor groove.' },
    { do: 'rotate', axis: 'y', angle: 360, ms: 9000 }
  ];

  /* ---------------- 9. groove chemistry --------------------------------- */

  A.grooveChemistry = [
    { do: 'caption', text: 'What a protein actually reads: the edges of a T–A pair.' },
    { do: 'model', pdb: PAIRS },
    { do: 'style', sel: 'all', mode: 'ballstick' },
    { do: 'color', sel: 'all', color: '#d5d5dd' },
    { do: 'color', sel: ADE, color: C.A },
    { do: 'color', sel: THY, color: C.T },
    { do: 'hbonds', on: true, sel: { or: [ADE, THY] } },
    { do: 'orient', plane: AT_RING, sel: { or: [ADE, THY] }, roll: AT_ROLL,
      zoom: 0.85, ms: 1200 },
    { do: 'wait', ms: 800 },

    { do: 'caption', text: 'The upper edge faces the major groove: methyl, acceptor, donor, acceptor.' },
    { do: 'label', sel: { and: [THY, { name: 'C5M' }] }, text: 'CH₃', px: [0, -22], color: '#8a6d00' },
    { do: 'label', sel: { and: [THY, { name: 'O4' }] }, text: 'HA', px: [0, -22], color: '#a11' },
    { do: 'label', sel: { and: [ADE, { name: 'N6' }] }, text: 'HD', px: [4, -22], color: '#1a3fb3' },
    { do: 'label', sel: { and: [ADE, { name: 'N7' }] }, text: 'HA', px: [18, -8], color: '#a11' },
    { do: 'wait', ms: 3200 },

    { do: 'caption', text: 'The lower edge faces the minor groove: acceptor, hydrogen, acceptor.' },
    { do: 'label', sel: { and: [THY, { name: 'O2' }] }, text: 'HA', px: [0, 22], color: '#a11' },
    { do: 'label', sel: { and: [ADE, { name: 'C2' }] }, text: 'H', px: [0, 22], color: '#555' },
    { do: 'label', sel: { and: [ADE, { name: 'N3' }] }, text: 'HA', px: [-16, 14], color: '#a11' },
    { do: 'wait', ms: 3000 },
    { do: 'caption', text: 'Swap to A–T and the major edge reverses; the minor edge looks the same.' },
    { do: 'wait', ms: 2000 }
  ];

  /* ---------------- 10. groove width ------------------------------------ */

  A.grooveWidth = [
    { do: 'caption', text: 'The backbones sit further apart across the major groove.' },
    ...openHelix,
    { do: 'color', sel: DNA_ONLY, color: '#dcdce4' },
    { do: 'color', sel: BACKBONE, color: C.backbone },
    { do: 'style', sel: { and: [DNA_ONLY, { name: 'P' }] }, mode: 'sphere' },
    { do: 'color', sel: { and: [DNA_ONLY, { name: 'P' }] }, color: C.phosphorus || '#ff9900' },
    { do: 'home', ms: 600 },
    { do: 'wait', ms: 900 },
    { do: 'measure', from: P_of('A', 5), to: P_of('B', 4), color: '#c0392b' },
    { do: 'caption', text: 'Across the major groove — the wider separation.' },
    { do: 'wait', ms: 2600 },
    { do: 'measure', from: P_of('A', 11), to: P_of('B', 12), color: '#1a7f37' },
    { do: 'caption', text: 'Across the minor groove — noticeably narrower.' },
    { do: 'wait', ms: 2600 },
    { do: 'caption', text: 'A protein reading the major groove has more room and more to read.' },
    { do: 'rotate', axis: 'y', angle: 180, ms: 4000 }
  ];

  /* ---------------- 11. grooves spiral ---------------------------------- */

  A.grooveSpiral = [
    { do: 'caption', text: 'Both grooves spiral around the molecule, 180° apart.' },
    ...openHelix,
    { do: 'style', sel: DNA_ONLY, mode: 'sphere' },
    { do: 'color', sel: DNA_ONLY, color: '#c8c8d2' },
    { do: 'color', sel: { and: [STRAND_A, { part: 'backbone' }] }, color: C.strandA },
    { do: 'color', sel: { and: [STRAND_B, { part: 'backbone' }] }, color: C.strandB },
    { do: 'home', ms: 600 },
    { do: 'wait', ms: 800 },
    { do: 'caption', text: 'Filled in like this, the two grooves are easy to follow up the helix.' },
    { do: 'rotate', axis: 'y', angle: 360, ms: 10000 }
  ];

  /* ---------------- 12. study ------------------------------------------- */

  A.study = [
    { do: 'caption', text: 'Free exploration. Drag to rotate, scroll to zoom.' },
    ...openHelix,
    { do: 'bases' },
    { do: 'color', sel: BACKBONE, color: C.backbone },
    { do: 'hbonds', on: true, sel: DNA_ONLY },
    { do: 'home', ms: 600 },
    { do: 'rotate', axis: 'y', angle: 360, ms: 9000 }
  ];

  window.ANIMATIONS = A;
})();
