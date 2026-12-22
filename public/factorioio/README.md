# Beltprint

[Open the editor](https://www.robertjw.dev/beltprint) · [Blueprint library](https://www.robertjw.dev/beltprint/blueprints) · [Westbound coal](https://www.robertjw.dev/beltprint?plan=Coal-west) · [Oil starter](https://www.robertjw.dev/beltprint?plan=First-oil) · [Twin factories](https://www.robertjw.dev/beltprint?plan=Twin-factories&page=3)

A free, unofficial tile editor for Factorio 2.x blueprints and books. Start with an output like [50 red chips/min](https://www.robertjw.dev/beltprint?goal=50+red+chips%2Fmin), a blank grid, an import, or a library design. The logo returns to the start screen. The blueprint name opens file and view options.

**I/O** shows the direct ingredients for your target and the capacity of placed machines. Enter rates per minute or per second. Select the machine row to place it with its recipe. **Build line** appears for supported solid-item recipes on empty grids. It adds belts, inserters, assemblers and poles in one undoable step. Seven Assembler 2s have a ceiling of 52.5 red chips/min. Feed green chips, plastic and copper cable from the west, in that order from the top.

Choose **Parts** to place more items. Right-drag to pan, scroll or pinch to zoom, and press F to fit. Press R to rotate, E to erase and Esc to finish. Double-click a machine to set its recipe. Use ? for shortcuts.

Import a string, drop a text file, or open a sample in Library. The yellow **Copy book** button copies every page together for the Import string dialog in Factorio. To copy one page, click the book title and choose **Copy page only**. For a standalone blueprint, use **Copy**. **I/O** shows production estimates, adjustable inputs and hookups. Some samples use Factorissimo 3. Unsupported entities may have approximate footprints. The grid uses item icons with direction markers, so the machine previews can differ from the full in-game sprites. Check connections, power and throughput in the game.

Rates use base recipes without modules or beacons. They assume full power and working logistics. The two coal exits share one red belt with a combined limit of 30/s. The patch outline is an estimate. The oil calculator gives sulfur priority when water is supplied. Twin factory rates cover both floors together. Switching to crude estimates an external supply using basic processing.

## Workshop

[Stone bricks · Electric](https://www.robertjw.dev/beltprint?plan=Brick-small) fits beneath the two-exit mine rotated to face south. Use **Copy book**. Match Outside to the final two belts and the pole on their right. Connect power and align [Inside](https://www.robertjw.dev/beltprint?plan=Brick-small&page=2) with N3 and N4, the two rightmost north ports of Factory 1. Both take stone. Bricks leave through S3, the first port right of the door. S4 is free.

In isolated Factorio 2.1.28 and Factorissimo 3.12.5 tests, 24 electric furnaces processed the full 30 stone/s from the shared red belt into 900 bricks/min. The factory averaged 4.99 MW including inserters. With 32 base-speed electric drills, the mine and factory together drew 5.62 MW and produced 480 bricks/min. Both measurements cover the final six minutes of eight. Choose **32 drills** in I/O to see the 30 bricks/min left after twin science. The furnace power figure excludes inserters and drills.

[Steel · Small factory](https://www.robertjw.dev/beltprint?plan=Steel-small) fits 48 steel furnaces in a Factory 1. Power it outside and align the two upper west ports. W1 takes 30 iron plates/s across both lanes of a red belt. W2 takes 1.08 coal/s. E3 delivers 6 steel plates/s. Prioritize the top west belt of twin science and return spare steel to the bus.

A 20-minute test in Factorio 2.1.28 with Factorissimo 3.12.5 delivered 3,600 steel plates over the final ten minutes and averaged 0.43 MW of electricity. At 9.375 iron plates/s, a second test delivered 1,126 steel over the same interval. Twin science uses 112.5 steel/min plus 22.5 iron plates/s directly, so even that lower rate needs more than one red belt of iron across both builds.

[Twin science · 90/min each](https://www.robertjw.dev/beltprint?plan=Science-four&page=3) uses two Factory 2 buildings. Import the book once. Place **Outside** (page 3) first. Switch pages with Shift + mouse wheel while holding the book and place [Lower A](https://www.robertjw.dev/beltprint?plan=Science-four&page=1) and [Upper B](https://www.robertjw.dev/beltprint?plan=Science-four&page=2) inside their respective buildings. Keep north up. A makes red and green packs and belts engines to B for blue science. B also makes military packs. Send the upper output to lab W5 and the lower to W6.

Feed the west belts from top to bottom with 1.875 steel, 2.25 copper, 22.5 iron, 7.5 coal, 7.5 stone bricks, 2.25 red chips, 0.75 sulfur and 1.5 green chips per second. Use both lanes for iron. Smelt steel separately. At base speed, 15 steel furnaces consume another 9.375 iron/s to supply the two floors.

I/O shows the matched rate for all four colors. **Bus** uses delivered materials. **Basic oil** and **Cracking** also limit blue by crude available for plastic and sulfur. One blue pack costs 37.5 petroleum gas upstream. Cracking assumes advanced processing with all heavy and light oil converted to gas. Other colors can continue when blue slows down.

An isolated Factorio 2.1.28 test with Factorissimo 3.12.5 and fully supplied belts averaged 90 red, 90 green, 89.6 blue and 90 military packs/min over the last ten minutes of a 20-minute run. The pair averaged 15.86 MW, excluding upstream production and labs.

[Research · 165 labs](https://www.robertjw.dev/beltprint?plan=Research-165) fills a 46 × 46 Factory 2 floor. Align the two belt ends with the bottom two west ports. Feed blue and military science on separate lanes at W5. Feed green and red on separate lanes at W6. Supply power outside. The labs alone draw 9.9 MW at full load. In a Factorio 2.1.28 and Factorissimo 3.12.5 test, the warmed-up floor reached 330 of each required pack/min on 30-second units with full supply and no lab speed upgrades. I/O estimates one of each required pack per unit. Enter the supply of the slowest pack the technology uses.

[Plastic · Three wells](https://www.robertjw.dev/beltprint?plan=Plastic-max) sends all the gas from two basic refineries to plastic. Adjust crude and coal in I/O. At 37.8 crude/s the recipe limit is 102.06 bars/min.

## Privacy

Edits stay in localStorage for this browser profile and site. Clearing site data removes drafts. Export a copy to move between devices or back up a design. A shared example URL opens the bundled design. It contains no personal edits.

## Artwork

Factorio icons © Wube Software Ltd. All rights reserved. No redistribution. This independent, noncommercial tool displays icons from the [official Factorio Wiki](https://wiki.factorio.com/Factorio:Copyrights). The [Factorio terms](https://factorio.com/terms-of-service) apply. Requests use a fixed list of filenames and omit the page URL. Unknown mod items and unavailable icons use initials. No blueprint strings are sent to the wiki.

[Factorissimo 3](https://mods.factorio.com/mod/factorissimo-2-notnotmelon) 3.12.5 provides the factory icons and building artwork. Credit to MagmaMcFry, LambdaLemon, TheKingJo and contributors. See the [mod license](factorissimo/LICENSE).

## Development

From the repository root, run `bun dev` to start the editor. Open [the workshop](http://127.0.0.1:8765/beltprint) or [the brick factory interior](http://127.0.0.1:8765/beltprint?plan=Brick-small&page=2). If the port is busy, set a different port with `PORT=8766 bun dev`.

CSS updates in place. Saving the open blueprint file refreshes its preview on the current page. If you edited the design in the browser, reopen the link to see the disk version. JavaScript changes reload the editor. Run `bun start` to check production behavior on port 8080.

The [MIT license](LICENSE) covers this editor and its bundled sample designs. Third-party assets retain their own terms.
