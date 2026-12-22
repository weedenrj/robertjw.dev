# Beltprint

[Open the editor](https://www.robertjw.dev/beltprint)

A free, unofficial tile editor for Factorio 2.x blueprints and books. Start with an output like [50 red chips/min](https://www.robertjw.dev/beltprint?goal=50+red+chips%2Fmin), a blank grid, an import, or a saved design. Use the crane logo or your browser’s Back button to go home. Forward reopens the draft. The blueprint name opens file and view options.

## Your library

Until you save a design, Beltprint opens **New factory**. Choose **Library** to try **Green circuits** or the **Starter book**. Once you create, import or edit a design, your library becomes your homepage. Refreshing an open draft keeps you on the same page.

Open **Library** from the start screen or the blueprint menu. Search by name or sort by **Name** or **Edited**. Select a row to preview the layout, open it or copy its Factorio string. The row buttons let you rename it, change its icon, duplicate it, export a file or delete it. Use **+** to start a blueprint or book, choose a production target or import a string.

Expand a book to open or copy individual pages. Drag the grip to reorder pages or press Alt+Up or Alt+Down. You can also duplicate a page or choose **Add page**. A book needs at least one page. For nested books, you can open, rename and copy pages, but rearranging them is disabled.

Up and Down select a row. Enter opens it, F2 renames it, and Delete or Backspace removes it immediately. Choose **Undo** or press Ctrl+Z or Cmd+Z within eight seconds to restore it. Hovering over the row or focusing Undo pauses the timer. Closing the library ends the undo period. If the library is empty, you can add the two starters again.

## Planning and editing

Choose **Set target** from the blueprint menu to pick an item and a rate for the current page. **Production** automatically compares the estimated output with any saved target. Use the pencil to edit or remove it. When the calculator models that output, the estimate uses your supply settings. For other recipes it shows machine capacity at full supply.

Select the machine row to place it with its recipe. **Build line** appears for supported solid-item recipes on empty grids. It adds belts, inserters, assemblers and poles in one undoable step. Seven Assembler 2s have a ceiling of 52.5 red chips/min. Feed green chips, plastic and copper cable from the west, in that order from the top.

On designs with adjustable inputs, lower any input to see the new rate, the bottleneck and how much more it needs. The limiting input is also marked on the grid where its belt enters. **Full supply** restores the defaults. Close the panel for more room. The result stays in the header, or in the bar at the bottom of a phone screen.

Pick a part from the quickbar at the bottom, or press 1 to 4. Choose **Parts** for everything else. Right-drag to pan, scroll or pinch to zoom, and press F to fit. Press R to rotate, E to erase and Esc to finish. Double-click a machine to set its recipe. Press I for the Production panel and Page Up or Page Down to change pages. Use ? for shortcuts. On a touch screen, drag to pan and tap to select, then drag the selected part to move it.

Import a string, drop a text file, or open a saved design in Library. The green **Copy book** button copies every page together for the Import string dialog in Factorio. To copy one page, open the arrow beside it and choose **This page only**. For a standalone blueprint, use **Copy**. Tabs under the title switch pages, and each page keeps its own undo history until you close the design. Unsupported entities may have approximate footprints. The grid uses item icons with direction markers, so the machine previews can differ from the full in-game sprites. Check connections, power and throughput in the game.

Rates use base recipes without modules or beacons. They assume full power and working logistics.

## Privacy

Edits stay in localStorage for this browser profile and site. Clearing site data removes drafts. Export a copy to move between devices or back up a design.

## Artwork

Factorio icons © Wube Software Ltd. All rights reserved. No redistribution. This independent, noncommercial tool displays icons from the [official Factorio Wiki](https://wiki.factorio.com/Factorio:Copyrights). The [Factorio terms](https://factorio.com/terms-of-service) apply. Requests use a fixed list of filenames and omit the page URL. Unknown mod items and unavailable icons use initials. No blueprint strings are sent to the wiki.

[Factorissimo 3](https://mods.factorio.com/mod/factorissimo-2-notnotmelon) 3.12.5 provides the factory icons and building artwork. Credit to MagmaMcFry, LambdaLemon, TheKingJo and contributors. See the [mod license](factorissimo/LICENSE).

The interface uses [Titillium Web](fonts/OFL.txt) under the SIL Open Font License.

## Development

From the repository root, run `bun dev` to start the editor. Open [the editor](http://127.0.0.1:8765/beltprint). If the port is busy, set a different port with `PORT=8766 bun dev`.

CSS updates in place. Saving the open blueprint file refreshes its preview on the current page. If you edited the design in the browser, reopen the link to see the disk version. JavaScript changes reload the editor. Run `bun start` to check production behavior on port 8080.

The [MIT license](LICENSE) covers this editor. Third-party assets retain their own terms.
