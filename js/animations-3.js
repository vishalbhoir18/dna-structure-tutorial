/* =========================================================================
   animations-3.js — Section III: DNA Conformers
   Models: pdbs/adna.pdb (modelled A-form duplex, both strands numbered 1-16
                          with a blank chain column)
           pdbs/bdna.pdb (PDB 1BNA)
           pdbs/zdna.pdb (PDB 3ZNA)
   -------------------------------------------------------------------------
   Three viewers run side by side, so every timeline here has to work on all
   three files. Selections therefore avoid chain IDs and residue numbers, and
   the helix axis is found from the coordinates by principal-axis analysis.
   ========================================================================= */

(function () {
  'use strict';

  const C = window.DNA.COLORS;

  const WATER = { hetero: true };
  const DNA_ONLY = { not: WATER };
  const BACKBONE = { and: [{ part: 'backbone' }, DNA_ONLY] };
  const BASES = { and: [{ part: 'base' }, DNA_ONLY] };

  // stand each helix upright, whatever its file conventions
  const UPRIGHT = { do: 'orient', principal: DNA_ONLY, zoom: 1.0,
                    setHome: true, ms: 800 };

  const open = [
    { do: 'hide', sel: WATER },
    { do: 'style', sel: DNA_ONLY, mode: 'ballstick' },
    UPRIGHT
  ];

  const A = {};

  A.__initial = [
    ...open,
    { do: 'cpk' },
    { do: 'color', sel: BACKBONE, color: C.backbone }
  ];

  /* --- 1. all three, turning together ---------------------------------- */

  A.compare = [
    ...open,
    { do: 'cpk' },
    { do: 'color', sel: BACKBONE, color: C.backbone },
    { do: 'home', ms: 500 },
    { do: 'wait', ms: 400 },
    { do: 'rotate', axis: 'y', angle: 360, ms: 12000 }
  ];

  /* --- 2. handedness ---------------------------------------------------- */

  A.handedness = [
    ...open,
    { do: 'color', sel: DNA_ONLY, color: '#dcdce4' },
    { do: 'style', sel: BACKBONE, mode: 'sphere' },
    { do: 'color', sel: BACKBONE, color: C.backbone },
    { do: 'home', ms: 500 },
    { do: 'wait', ms: 800 },
    { do: 'rotate', axis: 'y', angle: 360, ms: 14000 }
  ];

  /* --- 3. groove depth -------------------------------------------------- */

  A.grooves = [
    ...open,
    { do: 'style', sel: DNA_ONLY, mode: 'sphere' },
    { do: 'color', sel: DNA_ONLY, color: '#c9c9d4' },
    { do: 'color', sel: BACKBONE, color: C.backbone },
    { do: 'home', ms: 500 },
    { do: 'wait', ms: 900 },
    { do: 'rotate', axis: 'y', angle: 360, ms: 13000 }
  ];

  /* --- 4. where the bases sit ------------------------------------------- */

  A.baseTilt = [
    ...open,
    { do: 'color', sel: DNA_ONLY, color: '#e0e0e8' },
    { do: 'style', sel: BASES, mode: 'ballstick' },
    { do: 'bases' },
    { do: 'style', sel: BACKBONE, mode: 'thin' },
    { do: 'color', sel: BACKBONE, color: '#b8b8c4' },
    { do: 'home', ms: 500 },
    { do: 'wait', ms: 1000 },
    { do: 'rotate', axis: 'y', angle: 360, ms: 12000 }
  ];

  /* --- 5. down the axis ------------------------------------------------- */

  A.downAxis = [
    { do: 'hide', sel: WATER },
    { do: 'style', sel: DNA_ONLY, mode: 'ballstick' },
    { do: 'cpk' },
    { do: 'color', sel: BACKBONE, color: C.backbone },
    // look straight down the helix axis instead of side-on
    { do: 'orient', principal: DNA_ONLY, down: true, zoom: 1.0, ms: 1200 },
    { do: 'wait', ms: 3000 },
    { do: 'rotate', axis: 'z', angle: 360, ms: 9000 }
  ];

  /* --- single-conformer spins (the original's three buttons) ------------ */

  A.spin = [
    ...open,
    { do: 'cpk' },
    { do: 'color', sel: BACKBONE, color: C.backbone },
    { do: 'home', ms: 400 },
    { do: 'rotate', axis: 'y', angle: 720, ms: 16000 }
  ];

  window.ANIMATIONS = A;
})();
