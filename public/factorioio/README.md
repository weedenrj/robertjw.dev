# Beltprint

[Open the editor](https://www.robertjw.dev/beltprint)

A free, unofficial tile editor for Factorio 2.x blueprints and books. Start with an output like [50 red chips/min](https://www.robertjw.dev/beltprint?goal=50+red+chips%2Fmin), a blank grid, an import, or a library design. The logo returns to the start screen. The blueprint name opens file and view options.

**I/O** shows the direct ingredients for your target and the capacity of placed machines. Enter rates per minute or per second. Select the machine row to place it with its recipe. **Build line** appears for supported solid-item recipes on empty grids. It adds belts, inserters, assemblers and poles in one undoable step. Seven Assembler 2s have a ceiling of 52.5 red chips/min. Feed green chips, plastic and copper cable from the west, in that order from the top.

Choose **Parts** to place more items. Right-drag to pan, scroll or pinch to zoom, and press F to fit. Press R to rotate, E to erase and Esc to finish. Double-click a machine to set its recipe. Use ? for shortcuts.

Import a string, drop a text file, or open a saved design in Library. The yellow **Copy book** button copies every page together for the Import string dialog in Factorio. To copy one page, click the book title and choose **Copy page only**. For a standalone blueprint, use **Copy**. **I/O** shows production estimates, adjustable inputs and hookups. Unsupported entities may have approximate footprints. The grid uses item icons with direction markers, so the machine previews can differ from the full in-game sprites. Check connections, power and throughput in the game.

Rates use base recipes without modules or beacons. They assume full power and working logistics.

## Privacy

Edits stay in localStorage for this browser profile and site. Clearing site data removes drafts. Export a copy to move between devices or back up a design.

## Artwork

Factorio icons © Wube Software Ltd. All rights reserved. No redistribution. This independent, noncommercial tool displays icons from the [official Factorio Wiki](https://wiki.factorio.com/Factorio:Copyrights). The [Factorio terms](https://factorio.com/terms-of-service) apply. Requests use a fixed list of filenames and omit the page URL. Unknown mod items and unavailable icons use initials. No blueprint strings are sent to the wiki.

[Factorissimo 3](https://mods.factorio.com/mod/factorissimo-2-notnotmelon) 3.12.5 provides the factory icons and building artwork. Credit to MagmaMcFry, LambdaLemon, TheKingJo and contributors. See the [mod license](factorissimo/LICENSE).

## Development

From the repository root, run `bun dev` to start the editor. Open [the editor](http://127.0.0.1:8765/beltprint). If the port is busy, set a different port with `PORT=8766 bun dev`.

CSS updates in place. Saving the open blueprint file refreshes its preview on the current page. If you edited the design in the browser, reopen the link to see the disk version. JavaScript changes reload the editor. Run `bun start` to check production behavior on port 8080.

The [MIT license](LICENSE) covers this editor. Third-party assets retain their own terms.
