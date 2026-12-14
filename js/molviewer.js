/* =========================================================================
   molviewer.js — a small animation engine over 3Dmol.js
   -------------------------------------------------------------------------
   Replaces the MDL Chime plugin the original 2003 tutorial depended on.
   Chime scripts were imperative strings; here each animation is a plain
   array of steps, which is easier to read, edit and caption.

   Atom selection deliberately mirrors the original tutorial's conventions:
     phosphate = P, O1P, O2P, O5*
     sugar     = C5*, C4*, O4*, C1*, C3*, C2*, O3*
     base      = everything else
   ========================================================================= */

(function (global) {
  'use strict';

  /* ---------------- palette (carried over from the 2003 tutorial) -------- */

  const COLORS = {
    A: '#5050ff',
    T: '#e6e600',
    C: '#e00000',
    G: '#00c000',
    strandA: '#28a745',
    strandB: '#00ccff',
    backbone: '#ae00fe',
    sugar: '#33ccff',
    base: '#cc0000',
    phosphorus: '#ff9900',
    grey: '#999999',
    hbond: '#444444'
  };

  const PHOSPHATE_NAMES = ['P', 'O1P', 'O2P', 'OP1', 'OP2', "O5*", "O5'"];
  const SUGAR_NAMES = ["C5*", "C4*", "O4*", "C1*", "C3*", "C2*", "O3*",
                       "C5'", "C4'", "O4'", "C1'", "C3'", "C2'", "O3'"];

  const norm = (s) => (s || '').trim().toUpperCase();

  /* ---------------- geometry helpers ------------------------------------ */

  function dist(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  /* ---- small vector / quaternion helpers -------------------------------
     The Chime original stored hand-tuned camera positions ("view save 1").
     Those numbers are meaningless outside Chime, so instead we derive the
     orientation from the coordinates: face-on to a ring, or looking down a
     chosen axis. That also keeps the views correct if a model is swapped. */

  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  const cross = (a, b) => ({
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x
  });
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  function unit(v) {
    const L = Math.sqrt(dot(v, v)) || 1;
    return { x: v.x / L, y: v.y / L, z: v.z / L };
  }
  function centroid(atoms) {
    const c = atoms.reduce((s, a) => ({ x: s.x + a.x, y: s.y + a.y, z: s.z + a.z }),
                           { x: 0, y: 0, z: 0 });
    return { x: c.x / atoms.length, y: c.y / atoms.length, z: c.z / atoms.length };
  }

  /** Eigenvectors of the atom-cloud covariance, sorted by eigenvalue ascending. */
  function principalAxes(atoms) {
    const c = centroid(atoms);
    let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
    atoms.forEach(a => {
      const dx = a.x - c.x, dy = a.y - c.y, dz = a.z - c.z;
      xx += dx * dx; xy += dx * dy; xz += dx * dz;
      yy += dy * dy; yz += dy * dz; zz += dz * dz;
    });
    let A = [[xx, xy, xz], [xy, yy, yz], [xz, yz, zz]];
    let V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

    for (let sweep = 0; sweep < 32; sweep++) {
      let p = 0, q = 1, max = Math.abs(A[0][1]);
      if (Math.abs(A[0][2]) > max) { p = 0; q = 2; max = Math.abs(A[0][2]); }
      if (Math.abs(A[1][2]) > max) { p = 1; q = 2; max = Math.abs(A[1][2]); }
      if (max < 1e-10) break;

      const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
      const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const cs = 1 / Math.sqrt(t * t + 1), sn = t * cs;

      for (let k = 0; k < 3; k++) {
        const akp = A[k][p], akq = A[k][q];
        A[k][p] = cs * akp - sn * akq;
        A[k][q] = sn * akp + cs * akq;
      }
      for (let k = 0; k < 3; k++) {
        const apk = A[p][k], aqk = A[q][k];
        A[p][k] = cs * apk - sn * aqk;
        A[q][k] = sn * apk + cs * aqk;
        const vkp = V[k][p], vkq = V[k][q];
        V[k][p] = cs * vkp - sn * vkq;
        V[k][q] = sn * vkp + cs * vkq;
      }
    }

    const order = [0, 1, 2].sort((i, j) => A[i][i] - A[j][j]);
    return order.map(m => unit({ x: V[0][m], y: V[1][m], z: V[2][m] }));
  }

  /**
   * Best-fit plane normal: the axis of least variance.
   *
   * Newell\'s method would be shorter but it needs the atoms in order around
   * the ring; selections come back in file order, which for a purine is not a
   * ring traversal and yields a nonsense normal. This does not care about order.
   */
  function planeNormal(atoms) {
    return principalAxes(atoms)[0];
  }

  /** Long axis of an elongated molecule: the axis of greatest variance. */
  function longAxis(atoms) {
    return principalAxes(atoms)[2];
  }

  function quatFromTo(a, b) {
    a = unit(a); b = unit(b);
    const d = dot(a, b);
    if (d > 0.999999) return { x: 0, y: 0, z: 0, w: 1 };
    if (d < -0.999999) {
      const perp = Math.abs(a.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
      const n = unit(cross(a, perp));
      return { x: n.x, y: n.y, z: n.z, w: 0 };
    }
    const c = cross(a, b);
    const q = { x: c.x, y: c.y, z: c.z, w: 1 + d };
    const L = Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w);
    return { x: q.x / L, y: q.y / L, z: q.z / L, w: q.w / L };
  }

  function quatMul(a, b) {
    return {
      x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
      y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
      z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
      w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z
    };
  }

  function quatApply(q, v) {
    const t = cross({ x: q.x, y: q.y, z: q.z }, v);
    const t2 = { x: 2 * t.x, y: 2 * t.y, z: 2 * t.z };
    const c2 = cross({ x: q.x, y: q.y, z: q.z }, t2);
    return { x: v.x + q.w * t2.x + c2.x, y: v.y + q.w * t2.y + c2.y, z: v.z + q.w * t2.z + c2.z };
  }

  /**
   * Find inter-strand base–base hydrogen bonds geometrically.
   * Chime's `hbonds on` did this internally; 3Dmol does not, so we compute
   * N/O donor–acceptor pairs that sit across the helix axis from each other.
   */
  const RING_NAMES = ['N1', 'C2', 'N3', 'C4', 'C5', 'C6', 'N7', 'C8', 'N9'];
  // PDB chain IDs are a single column and are often a literal space, which is
  // truthy in JS. Normalise blanks to null so "has a chain" tests work.
  const chainOf = a => {
    const c = (a.chain || '').trim();
    return c ? c.toUpperCase() : null;
  };
  const resKey = a => (chainOf(a) || '-') + '|' + a.resi + '|' + norm(a.resn);

  function findHBonds(atoms, opts) {
    opts = opts || {};
    const maxD = opts.maxDist || 3.35;
    const minD = opts.minDist || 2.4;

    const isBaseAtom = a => {
      const n = norm(a.atom);
      return !PHOSPHATE_NAMES.map(norm).includes(n) &&
             !SUGAR_NAMES.map(norm).includes(n);
    };

    // one best-fit plane per residue, from its ring atoms
    const normals = {};
    const byRes = {};
    atoms.forEach(a => {
      const k = resKey(a);
      (byRes[k] = byRes[k] || []).push(a);
    });
    Object.keys(byRes).forEach(k => {
      const ring = byRes[k].filter(a => RING_NAMES.includes(norm(a.atom)));
      if (ring.length >= 3) normals[k] = planeNormal(ring);
    });

    const polar = atoms.filter(a => {
      const e = norm(a.elem);
      if (a.hetflag || norm(a.resn) === 'HOH') return false;   // ignore waters
      return (e === 'N' || e === 'O') && isBaseAtom(a);
    });

    const bonds = [];
    for (let i = 0; i < polar.length; i++) {
      for (let j = i + 1; j < polar.length; j++) {
        const a = polar[i], b = polar[j];
        const ka = resKey(a), kb = resKey(b);
        if (ka === kb) continue;                       // same residue
        // neighbours along one strand stack, they do not pair
        const ca = chainOf(a), cb = chainOf(b);
        if (ca && cb && ca === cb && Math.abs(a.resi - b.resi) <= 1) continue;

        const d = dist(a, b);
        if (d < minD || d > maxD) continue;

        // A Watson–Crick hydrogen bond lies roughly in the plane of the bases;
        // a stacking contact runs perpendicular to it. This is what separates
        // the two when residue numbering alone cannot (e.g. atgc.pdb).
        const v = unit(sub(b, a));
        const n1 = normals[ka], n2 = normals[kb];
        const outOfPlane = Math.max(
          n1 ? Math.abs(dot(v, n1)) : 0,
          n2 ? Math.abs(dot(v, n2)) : 0
        );
        if (outOfPlane > (opts.maxOutOfPlane || 0.6)) continue;

        bonds.push({ a, b, d });
      }
    }

    // Each donor or acceptor takes part in one hydrogen bond. Without this,
    // the diagonal neighbours of a real pair also fall inside the distance
    // window and a C–G pair reports five bonds instead of three.
    bonds.sort((p, q) => p.d - q.d);
    const used = new Set();
    return bonds.filter(bd => {
      if (used.has(bd.a.serial) || used.has(bd.b.serial)) return false;
      used.add(bd.a.serial); used.add(bd.b.serial);
      return true;
    });
  }

  /* ---------------- the panel ------------------------------------------- */

  class Panel {
    constructor(el, opts) {
      opts = opts || {};
      this.el = typeof el === 'string' ? document.getElementById(el) : el;
      this.stickR = opts.stickRadius || 0.16;
      this.sphereS = opts.sphereScale || 0.28;
      this.bg = opts.background || 'white';
      const cfg = { backgroundColor: this.bg, antialias: true };
      // a transparent canvas lets a page background show through (see bg-helix.js)
      if (opts.backgroundAlpha !== undefined) cfg.backgroundAlpha = opts.backgroundAlpha;
      this.viewer = $3Dmol.createViewer(this.el, cfg);
      this.model = null;
      this.atoms = [];
      this.state = new Map();     // serial -> {mode, color}
      this.labels = [];
      this.shapes = [];
      this.token = 0;             // increments to cancel a running animation
      this.homeView = null;
      this._captionCb = opts.onCaption || function () {};
    }

    async load(url) {
      // Prefer the embedded copy: it means the tutorial still runs when the
      // HTML is opened straight off a disk or USB stick, where fetch() is
      // blocked by the file:// origin rules.
      const key = url.split('/').pop();
      let txt = (global.STRUCTURES && global.STRUCTURES[key]) || null;
      if (!txt) {
        txt = await fetch(url).then(r => {
          if (!r.ok) throw new Error('Could not load ' + url + ' (' + r.status + ')');
          return r.text();
        });
      }
      this.viewer.removeAllModels();
      this.currentUrl = url;
      if (!this.defaultUrl) this.defaultUrl = url;
      this.model = this.viewer.addModel(txt, 'pdb');
      this.atoms = this.model.selectedAtoms({});
      this.reset(true);
      this.viewer.zoomTo();
      // leave a little headroom so a rotating molecule never clips the edges
      this.viewer.zoom(1.15);
      this.homeView = this.viewer.getView();
      this.viewer.render();
      return this.atoms.length;
    }

    /* ----- selection -------------------------------------------------- */

    resolve(spec) {
      if (!spec || spec === 'all' || spec.all) return this.atoms.slice();
      if (Array.isArray(spec)) return this.atoms.filter(a => spec.includes(a.serial));
      if (typeof spec === 'number') return this.atoms.filter(a => a.serial === spec);

      if (spec.not) {
        const excluded = new Set(this.resolve(spec.not).map(a => a.serial));
        return this.atoms.filter(a => !excluded.has(a.serial));
      }
      if (spec.and) {
        return spec.and.reduce((acc, s) => {
          const keep = new Set(this.resolve(s).map(a => a.serial));
          return acc.filter(a => keep.has(a.serial));
        }, this.atoms.slice());
      }
      if (spec.or) {
        const seen = new Set();
        const out = [];
        spec.or.forEach(s => this.resolve(s).forEach(a => {
          if (!seen.has(a.serial)) { seen.add(a.serial); out.push(a); }
        }));
        return out;
      }

      const arr = v => (Array.isArray(v) ? v : [v]);
      return this.atoms.filter(a => {
        if (spec.serial !== undefined && !arr(spec.serial).includes(a.serial)) return false;
        if (spec.resn !== undefined && !arr(spec.resn).map(norm).includes(norm(a.resn))) return false;
        if (spec.resi !== undefined && !arr(spec.resi).includes(a.resi)) return false;
        if (spec.chain !== undefined && !arr(spec.chain).map(norm).includes(norm(a.chain))) return false;
        if (spec.name !== undefined && !arr(spec.name).map(norm).includes(norm(a.atom))) return false;
        if (spec.elem !== undefined && !arr(spec.elem).map(norm).includes(norm(a.elem))) return false;
        if (spec.hetero !== undefined && !!a.hetflag !== !!spec.hetero) return false;
        if (spec.part !== undefined) {
          const n = norm(a.atom);
          const isPhos = PHOSPHATE_NAMES.map(norm).includes(n);
          const isSugar = SUGAR_NAMES.map(norm).includes(n);
          const part = spec.part;
          if (part === 'phosphate' && !isPhos) return false;
          if (part === 'sugar' && !isSugar) return false;
          if (part === 'backbone' && !(isPhos || isSugar)) return false;
          if (part === 'base' && (isPhos || isSugar)) return false;
        }
        return true;
      });
    }

    /* ----- style bookkeeping ------------------------------------------ */

    // Note: reset() deliberately does NOT touch this.token. Cancellation is
    // stop()'s job — bumping the token here would abort the very animation
    // that calls reset() as its first act.
    reset(skipRender) {
      this.state = new Map();
      this.atoms.forEach(a => this.state.set(a.serial, { mode: 'ballstick', color: null }));
      this.clearLabels();
      this.clearShapes();
      if (!skipRender) {
        if (this.homeView) this.viewer.setView(this.homeView);
        this._rebuild();
      }
    }

    _rebuild() {
      const v = this.viewer;
      v.setStyle({}, {});
      const groups = new Map();
      this.atoms.forEach(a => {
        const st = this.state.get(a.serial);
        if (!st || st.mode === 'hidden') return;
        const key = st.mode + '|' + (st.color || 'cpk');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(a.serial);
      });
      groups.forEach((serials, key) => {
        const [mode, color] = key.split('|');
        const c = color === 'cpk' ? null : color;
        const style = {};
        if (mode === 'ballstick' || mode === 'stick') {
          style.stick = { radius: this.stickR };
          if (c) style.stick.color = c;
        }
        if (mode === 'ballstick' || mode === 'sphere') {
          style.sphere = { scale: mode === 'sphere' ? 0.78 : this.sphereS };
          if (c) style.sphere.color = c;
        }
        if (mode === 'thin') {
          style.line = { linewidth: 2 };
          if (c) style.line.color = c;
        }
        v.setStyle({ serial: serials }, style);
      });
      v.render();
    }

    setMode(spec, mode) {
      this.resolve(spec).forEach(a => {
        const st = this.state.get(a.serial);
        if (st) st.mode = mode;
      });
    }

    setColor(spec, color) {
      const c = color === 'cpk' ? null : color;
      this.resolve(spec).forEach(a => {
        const st = this.state.get(a.serial);
        if (st) st.color = c;
      });
    }

    /* ----- labels and shapes ------------------------------------------ */

    addLabel(spec, text, opts) {
      opts = opts || {};
      const atoms = this.resolve(spec);
      if (!atoms.length) return;
      const a = atoms[0];
      const off = opts.offset || {};
      const labelSpec = {
        position: {
          x: a.x + (off.x || 0),
          y: a.y + (off.y || 0),
          z: a.z + (off.z || 0)
        },
        backgroundColor: opts.background || 'white',
        backgroundOpacity: opts.backgroundOpacity === undefined ? 0.82 : opts.backgroundOpacity,
        fontColor: opts.color || '#111111',
        fontSize: opts.fontSize || 14,
        borderThickness: opts.borderThickness === undefined ? 0.5 : opts.borderThickness,
        borderColor: opts.borderColor || '#999999',
        inFront: true
      };
      // pixel offsets stay put whatever the camera does, unlike model-space ones
      if (opts.px) labelSpec.screenOffset = new $3Dmol.Vector2(opts.px[0], opts.px[1]);
      this.labels.push(this.viewer.addLabel(text, labelSpec));
    }

    clearLabels() {
      this.labels.forEach(l => this.viewer.removeLabel(l));
      this.labels = [];
    }

    clearShapes() {
      this.shapes.forEach(s => this.viewer.removeShape(s));
      this.shapes = [];
    }

    showHBonds(spec, opts) {
      opts = opts || {};
      this.clearShapes();
      const pool = spec ? this.resolve(spec) : this.atoms;
      const bonds = findHBonds(pool, opts);
      bonds.forEach(b => {
        const s = this.viewer.addCylinder({
          start: { x: b.a.x, y: b.a.y, z: b.a.z },
          end: { x: b.b.x, y: b.b.y, z: b.b.z },
          radius: opts.radius || 0.055,
          color: opts.color || COLORS.hbond,
          dashed: true,
          dashLength: 0.22,
          gapLength: 0.18,
          fromCap: 0, toCap: 0
        });
        this.shapes.push(s);
      });
      this.viewer.render();
      return bonds.length;
    }

    measure(specA, specB, opts) {
      const A = this.resolve(specA), B = this.resolve(specB);
      if (!A.length || !B.length) return null;
      // centroids, so a whole ring or a whole group can be an endpoint
      const a = centroid(A), b = centroid(B);
      const d = dist(a, b);
      const s = this.viewer.addCylinder({
        start: { x: a.x, y: a.y, z: a.z },
        end: { x: b.x, y: b.y, z: b.z },
        radius: 0.05,
        color: (opts && opts.color) || '#c0392b',
        dashed: true, dashLength: 0.25, gapLength: 0.2,
        fromCap: 1, toCap: 1
      });
      this.shapes.push(s);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
      this.labels.push(this.viewer.addLabel(d.toFixed(1) + ' Å', {
        position: mid, fontSize: 13, fontColor: '#ffffff',
        backgroundColor: (opts && opts.color) || '#c0392b',
        backgroundOpacity: 0.9, borderThickness: 0, inFront: true
      }));
      this.viewer.render();
      return d;
    }

    /* ----- animation --------------------------------------------------- */

    stop() { this.token++; }

    sleep(ms, token) {
      return new Promise(resolve => {
        const t = setTimeout(() => resolve(this.token === token), ms);
        // if cancelled, the check above resolves false and the runner bails
        void t;
      });
    }

    /**
     * Play a timeline. Steps are plain objects; see animations.js.
     */
    async play(steps, hooks) {
      hooks = hooks || {};
      this.stop();
      const token = ++this.token;
      this.reset(true);
      if (this.homeView) this.viewer.setView(this.homeView);
      this._rebuild();

      for (const step of steps) {
        if (this.token !== token) return false;
        const ok = await this._runStep(step, token, hooks);
        if (ok === false || this.token !== token) return false;
      }
      if (hooks.onEnd) hooks.onEnd();
      return true;
    }

    async _runStep(step, token, hooks) {
      const v = this.viewer;
      switch (step.do) {

        case 'caption':
          this._captionCb(step.text);
          if (hooks.onCaption) hooks.onCaption(step.text);
          return true;

        case 'style':
          this.setMode(step.sel, step.mode || 'ballstick');
          this._rebuild();
          return true;

        case 'hide':
          this.setMode(step.sel, 'hidden');
          this._rebuild();
          return true;

        case 'color':
          this.setColor(step.sel, step.color);
          this._rebuild();
          return true;

        case 'cpk':
          this.setColor(step.sel || 'all', 'cpk');
          this._rebuild();
          return true;

        case 'bases':   // the four-colour base scheme used throughout
          this.setColor({ resn: ['A', 'DA'] }, COLORS.A);
          this.setColor({ resn: ['T', 'DT'] }, COLORS.T);
          this.setColor({ resn: ['C', 'DC'] }, COLORS.C);
          this.setColor({ resn: ['G', 'DG'] }, COLORS.G);
          this._rebuild();
          return true;

        case 'label':
          this.addLabel(step.sel, step.text, step);
          v.render();
          return true;

        case 'clearLabels':
          this.clearLabels();
          v.render();
          return true;

        case 'hbonds':
          if (step.on === false) { this.clearShapes(); v.render(); }
          else this.showHBonds(step.sel, step);
          return true;

        case 'measure':
          this.measure(step.from, step.to, step);
          return true;

        case 'flash': {
          const times = step.times || 3;
          const on = step.on || 320;
          const off = step.off || 260;
          const atoms = this.resolve(step.sel);
          const saved = atoms.map(a => Object.assign({}, this.state.get(a.serial)));
          for (let i = 0; i < times; i++) {
            atoms.forEach(a => { this.state.get(a.serial).mode = 'hidden'; });
            this._rebuild();
            if (!(await this.sleep(off, token))) return false;
            atoms.forEach((a, k) => {
              const st = this.state.get(a.serial);
              st.mode = saved[k].mode === 'hidden' ? 'ballstick' : saved[k].mode;
              if (step.color) st.color = step.color;
            });
            this._rebuild();
            if (!(await this.sleep(on, token))) return false;
          }
          return true;
        }

        case 'rotate':
          v.rotate(step.angle || 360, step.axis || 'y', step.ms || 4000);
          return await this.sleep((step.ms || 4000) + 60, token);

        case 'zoomTo':
          v.zoomTo(step.sel ? { serial: this.resolve(step.sel).map(a => a.serial) } : {},
                   step.ms || 900);
          if (step.zoom) v.zoom(step.zoom, step.ms || 900);
          return await this.sleep((step.ms || 900) + 60, token);

        case 'zoom':
          v.zoom(step.factor || 1.2, step.ms || 700);
          return await this.sleep((step.ms || 700) + 60, token);

        case 'orient': {
          // Aim the camera using the molecule's own geometry.
          //   plane: look face-on to the best-fit plane of these atoms
          //   along: {from, to} — look straight down that vector
          //   roll:  {from, to} — spin the view so this vector points right
          let target = null;
          let toAxis = { x: 0, y: 0, z: 1 };   // default: look down the target vector
          if (step.principal) {
            // The helix axis, without needing chain IDs or residue numbering —
            // some of these files have neither (adna.pdb numbers both strands
            // 1-16 with a blank chain column).
            const at = this.resolve(step.principal === true ? 'all' : step.principal);
            if (at.length >= 3) {
              target = longAxis(at);
              // side-on by default; step.down looks straight down the axis
              toAxis = step.down ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 };
            }
          } else if (step.up) {
            // Put a chosen vector vertical on screen and view it side-on. This is
            // what you want for a helix: the axis runs up the page, not at you.
            const a = this.resolve(step.up.from), b = this.resolve(step.up.to);
            if (a.length && b.length) {
              target = unit(sub(centroid(b), centroid(a)));
              toAxis = { x: 0, y: 1, z: 0 };
            }
          } else if (step.plane) {
            const at = this.resolve(step.plane);
            if (at.length >= 3) target = planeNormal(at);
          } else if (step.along) {
            const a = this.resolve(step.along.from);
            const b = this.resolve(step.along.to);
            if (a.length && b.length) {
              target = unit(sub(centroid(b), centroid(a)));
            }
          }
          if (!target) return true;

          let q = quatFromTo(target, toAxis);

          if (step.roll) {
            const a = this.resolve(step.roll.from);
            const b = this.resolve(step.roll.to);
            if (a.length && b.length) {
              const r = quatApply(q, unit(sub(centroid(b), centroid(a))));
              const ang = Math.atan2(r.y, r.x) - ((step.roll.deg || 0) * Math.PI / 180);
              q = quatMul({ x: 0, y: 0, z: Math.sin(-ang / 2), w: Math.cos(-ang / 2) }, q);
            }
          }

          if (step.sel) v.zoomTo({ serial: this.resolve(step.sel).map(x => x.serial) });
          else v.zoomTo();
          if (step.zoom) v.zoom(step.zoom);

          const view = v.getView().slice();
          view[4] = q.x; view[5] = q.y; view[6] = q.z; view[7] = q.w;
          v.setView(view, step.ms || 900);
          const ok = await this.sleep((step.ms || 900) + 80, token);
          if (step.setHome) this.homeView = v.getView();
          return ok;
        }

        case 'model':
          if (this.currentUrl !== step.pdb) {
            await this.load(step.pdb);
            if (this.token !== token) return false;
            this._rebuild();
          }
          return true;

        case 'setHome':
          this.homeView = v.getView();
          return true;

        case 'home':
          if (this.homeView) v.setView(this.homeView, step.ms || 700);
          return await this.sleep((step.ms || 700) + 60, token);

        case 'spin':
          v.spin(step.on === false ? false : (step.axis || 'y'), step.speed || 0.6);
          return true;

        case 'wait':
          return await this.sleep(step.ms || 600, token);

        default:
          console.warn('molviewer: unknown step', step);
          return true;
      }
    }
  }

  global.DNA = { Panel, COLORS, findHBonds, principalAxes, planeNormal, longAxis,
                 PHOSPHATE_NAMES, SUGAR_NAMES };

})(window);
