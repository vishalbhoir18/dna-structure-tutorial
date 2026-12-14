# An Introduction to DNA Structure

An interactive tutorial for undergraduate biological sciences students: from a
single deoxyribonucleotide to the B-DNA double helix and the A/B/Z conformers.
Runs in any current browser, on desktop or phone, with nothing to install.

*Teaching sequence after David Marcey's Chime tutorial (2003).*

**Live site: <https://vishalbhoir18.github.io/dna-structure-tutorial/>**

## Status

All three sections are complete: 27 animated steps and 9 self-check questions.

| Section | Model | Animations |
|---|---|---|
| I. The DNA Polymer | `atcg.pdb` — a single-strand tetranucleotide | 7 |
| II. The B-DNA Double Helix | `bdna.pdb` (1BNA) and `atgc.pdb` | 12 |
| III. DNA Conformers | `adna.pdb`, `bdna.pdb`, `zdna.pdb` in three viewers | 8 |

## Running it

Open `index.html` in a browser. The structures are embedded in
`js/structures.js`, so it works from a local folder or USB stick as well as
from a web server.

## Publishing

The site is served by GitHub Pages straight from the `main` branch root
(**Settings → Pages → Deploy from a branch → `main` / `(root)`**). Any push to
`main` republishes it within a minute or two.

The canonical URLs, link-preview tags, `sitemap.xml`, `robots.txt` and the
absolute links in `404.html` all assume the repository is called
`dna-structure-tutorial` under `vishalbhoir18`. If it is ever renamed, search the
project for `vishalbhoir18.github.io/dna-structure-tutorial` and update them.

## How it is put together

- `js/3Dmol-min.js` — [3Dmol.js](https://3dmol.csb.pitt.edu/) (BSD-3), the WebGL
  molecular viewer. Vendored rather than loaded from a CDN so the site has no
  external dependencies.
- `js/molviewer.js` — a small animation engine. Each animation is an array of
  declarative steps (`style`, `color`, `flash`, `label`, `orient`, `hbonds`,
  `rotate`, `caption`).
- `js/animations-1.js`, `-2.js`, `-3.js` — the animation timelines, one file
  per section.
- `js/tutorial.js` — page wiring: play buttons, captions, self-check questions,
  theme toggle.
- `js/bg-helix.js` — the rotating helix behind the contents page.
- `404.html`, `favicon.svg`, `og-image.jpg`, `sitemap.xml`, `robots.txt` — site
  furniture: the not-found page, tab icon, link-preview card, and search-engine
  hints.
- `pdbs/` — atomic coordinates, exactly as they came off the 2003 CD.
  `js/structures.js` is generated from these with hydrogens stripped, since the
  tutorial shows heavy atoms only.

Hydrogen bonds are not stored in the coordinate files; they are found
geometrically at run time (N/O pairs 2.4–3.35 Å apart, lying in the plane of the
bases rather than perpendicular to it, one bond per donor or acceptor). On 1BNA
this recovers exactly 32 bonds — three for each of the eight G–C pairs and two
for each of the four A–T pairs.

Camera positions are derived from the coordinates at run time rather than
hard-coded: a best-fit plane normal for a face-on view of a ring, and the
principal axis of the atom cloud to stand a helix upright. This matters because
the files disagree about conventions — `adna.pdb` numbers both of its strands
1–16 and leaves the chain column blank, so anything keyed to chain IDs or
residue numbers would break on it.

## Provenance and credit

This tutorial follows the teaching sequence of David Marcey's Chime-based
*An Introduction to DNA Structure* (© 2003), distributed on the CD accompanying
*Molecular Biology of the Gene*. That version depended on the MDL Chime browser
plugin, which no browser has supported since about 2015.

The explanatory text here is newly written and the interactive layer has been
rebuilt from scratch. The coordinate files are the originals from that CD:
the Drew–Dickerson dodecamer (PDB **1BNA**), Z-DNA (PDB **3ZNA**), and modelled
A-DNA and single-strand fragments.

## Licence

An Introduction to DNA Structure App © 2026 by
[Vishal Bhoir](https://linktr.ee/thebioway) is licensed under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See `LICENSE`,
which also lists the third-party components that keep their own terms.
