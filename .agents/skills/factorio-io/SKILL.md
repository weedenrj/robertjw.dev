---
name: factorio-io
description: Start the local Beltprint editor, calculate factory designs and check blueprint exports.
---

Run `bun dev` from the repo root. Use the printed port (normally 8765). Keep the server running during iteration.

1. Open the requested design first. Use the user's screenshot, book or string to identify the page, orientation, footprint, available inputs and required exits. Check the workshop notes in `public/factorioio/README.md` for measured rates and existing hookups.
   - `/beltprint?plan=Brick-small&page=2` opens Inside. Page numbers start at 1.
   - `/beltprint?goal=50+red+chips%2Fmin` opens a production target.
   - Use Import for a supplied string. Keep private inputs outside the public tree.
2. Work in items/s. For each recipe, multiply target output by ingredient quantity divided by output quantity. Divide target output by one machine's output/s and round machine count up. Check the installed capacity against supplied inputs, belt lanes, shared feeds, fluids, power and factory ports. State assumptions about machines, quality, modules and beacons. Separate theoretical capacity from measured throughput.
3. Work under `public/factorioio/`. Use `core.mjs` for decode, pages, bounds, ports and encode. Look in `goals.mjs` for target math, `rates.mjs` for sample models and `calculator.mjs` for I/O. Editor behavior lives in `studio.mjs`, drawing in `render.mjs`.
4. For a bundled design, edit `blueprints/Name.txt` and open `?plan=Name`. Local previews accept letters, digits, underscores and hyphens before library registration. Register finished samples in `library.mjs`. Add the lowercase plan name under `/beltprint/blueprints/` in `public/sitemap.xml` and check the rendered page and its download. Keep every book page and its connections intact. Browser edits save locally and never write back to disk.
5. Reopen the affected page, inspect I/O and check Copy book or Copy by decoding the export. Check an adjacent case, such as another page or a rate limited by an input. Report what was verified in the editor and whether the factory was tested in game.
