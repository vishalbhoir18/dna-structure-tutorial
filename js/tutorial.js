/* =========================================================================
   tutorial.js — page wiring shared by all sections
   ========================================================================= */

(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---------------- caption bar ---------------- */

  function makeCaption(node) {
    const text = $('.caption-text', node);
    return {
      set(msg) { if (text) text.textContent = msg; },
      playing(on) { node.classList.toggle('playing', !!on); }
    };
  }

  /* ---------------- self-check questions ---------------- */

  function wireQuiz() {
    $$('.q').forEach(q => {
      const fb = $('.feedback', q);
      $$('.opt', q).forEach(btn => {
        btn.addEventListener('click', () => {
          const right = btn.dataset.correct === 'true';
          btn.classList.add(right ? 'correct' : 'wrong');
          if (right) {
            $$('.opt', q).forEach(b => { b.disabled = true; });
            if (fb) fb.textContent = btn.dataset.why || 'Correct.';
          } else {
            btn.disabled = true;
            if (fb) fb.textContent = btn.dataset.why || 'Not quite — try again.';
          }
        });
      });
    });
  }

  /* ---------------- theme toggle ---------------- */

  function wireTheme() {
    const btn = $('#themeToggle');
    if (!btn) return;
    let saved = null;
    try { saved = localStorage.getItem('dna-theme'); } catch (e) { /* private mode */ }
    if (saved) document.documentElement.setAttribute('data-theme', saved);
    btn.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      const isDark = cur
        ? cur === 'dark'
        : window.matchMedia('(prefers-color-scheme: dark)').matches;
      const next = isDark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('dna-theme', next); } catch (e) { /* ignore */ }
      document.dispatchEvent(new CustomEvent('dna-theme', { detail: next }));
    });
  }

  /* ---------------- main ---------------- */

  async function boot() {
    wireQuiz();
    wireTheme();

    const stages = $$('.viewer[data-pdb]');
    if (!stages.length) return;   // landing page

    const capNode = $('.caption-bar');
    const caption = capNode ? makeCaption(capNode) : { set() {}, playing() {} };

    // One panel per viewer element. Section III shows three conformers at once;
    // sections I and II have a single panel keyed 'main'.
    const panels = {};
    const order = [];
    stages.forEach((el, i) => {
      const key = el.dataset.panel || (i === 0 ? 'main' : 'p' + i);
      const p = new window.DNA.Panel(el, {
        // only the single-panel pages drive the caption from inside animations
        onCaption: stages.length === 1 ? (msg => caption.set(msg)) : function () {}
      });
      panels[key] = p;
      order.push(key);
    });
    const panel = panels[order[0]];

    try {
      caption.set('Loading molecule…');
      let total = 0;
      for (const key of order) {
        total += await panels[key].load(panels[key].el.dataset.pdb);
      }
      caption.set(stages[0].dataset.ready ||
                  (total + ' atoms loaded. Pick a step on the right.'));
    } catch (err) {
      caption.set('Could not load the structure. If you opened this file directly ' +
                  'from disk, run it through a local web server instead.');
      console.error(err);
      return;
    }

    // initial styling for the page
    const initial = window.ANIMATIONS && window.ANIMATIONS.__initial;
    if (initial) await Promise.all(order.map(k => panels[k].play(initial, {})));

    let current = null;

    async function run(name, btn) {
      const steps = window.ANIMATIONS && window.ANIMATIONS[name];
      if (!steps) { console.warn('No animation named', name); return; }

      // data-target picks the panel: a key, "all", or omitted for the first one
      const target = btn.dataset.target || order[0];
      const keys = target === 'all' ? order : [target];

      if (current === btn) {          // clicking the active button stops it
        order.forEach(k => panels[k].stop());
        btn.setAttribute('aria-pressed', 'false');
        caption.playing(false);
        current = null;
        return;
      }

      order.forEach(k => panels[k].stop());
      $$('.play').forEach(b => b.setAttribute('aria-pressed', 'false'));
      btn.setAttribute('aria-pressed', 'true');
      current = btn;
      caption.playing(true);
      if (btn.dataset.caption) caption.set(btn.dataset.caption);

      const results = await Promise.all(keys.map(k => panels[k].play(steps, {})));
      if (results.every(Boolean)) {
        caption.playing(false);
        btn.setAttribute('aria-pressed', 'false');
        if (current === btn) current = null;
      }
    }

    $$('.play').forEach(btn => {
      btn.addEventListener('click', () => run(btn.dataset.anim, btn));
    });

    const resetBtn = $('#resetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        order.forEach(k => panels[k].stop());
        $$('.play').forEach(b => b.setAttribute('aria-pressed', 'false'));
        current = null;
        caption.playing(false);
        for (const k of order) {
          const p = panels[k];
          // an animation may have swapped in a different model
          if (p.currentUrl !== p.defaultUrl) await p.load(p.defaultUrl);
          p.reset();
        }
        if (initial) await Promise.all(order.map(k => panels[k].play(initial, {})));
        caption.set('Reset to the opening view.');
      });
    }

    const spinBtn = $('#spinBtn');
    if (spinBtn) {
      let spinning = false;
      spinBtn.addEventListener('click', () => {
        spinning = !spinning;
        order.forEach(k => panels[k].viewer.spin(spinning ? 'y' : false, 0.5));
        spinBtn.setAttribute('aria-pressed', String(spinning));
      });
    }

    // keep the 3D background in step with the page theme
    function syncBg() {
      const dark = (document.documentElement.getAttribute('data-theme') || '') === 'dark' ||
        (!document.documentElement.getAttribute('data-theme') &&
          window.matchMedia('(prefers-color-scheme: dark)').matches);
      order.forEach(k => {
        panels[k].viewer.setBackgroundColor(dark ? '#1b1b21' : '#ffffff');
        panels[k].viewer.render();
      });
    }
    document.addEventListener('dna-theme', syncBg);
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncBg);
    syncBg();

    window.__dnaPanel = panel;      // handy for verification and debugging
    window.__dnaPanels = panels;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
