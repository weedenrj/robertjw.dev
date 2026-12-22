# Factorio IO

[Open the editor](https://robertjw.dev/factorioio) · [Westbound coal](https://robertjw.dev/factorioio?plan=Coal-west) · [Oil starter](https://robertjw.dev/factorioio?plan=First-oil) · [Twin factories](https://robertjw.dev/factorioio?plan=Twin-factories&page=3)

A free, unofficial tile editor for Factorio 2.x blueprints and books. Pick a part, drag to place it, and press R to rotate. Double-click a machine to set its recipe. Use F to fit the layout and ? for shortcuts.

Import a string, drop a text file, or open a sample in Library. **Copy blueprint** puts the current page on your clipboard for the Import string dialog in Factorio. **Rates** shows workshop estimates, adjustable inputs, hookups and **Copy entire book** for multi-page designs. Some samples use Factorissimo 3. Specialized or unknown entities can have generic graphics and approximate footprints. Check connections, power and throughput in the game.

Rates use base recipes without modules or beacons. They assume full power and working logistics. The two coal exits share one red belt with a combined limit of 30/s. The patch outline is an estimate. The oil calculator gives sulfur priority when water is supplied. Twin factory rates cover both floors together. Switching to crude estimates an external supply using basic processing.

## Privacy

Edits stay in localStorage for this browser profile and site. Clearing site data removes drafts. Export a copy to move between devices or back up a design. A shared example URL opens the bundled design. It contains no personal edits.

## Development

From the repository root, run `python3 -m http.server 8765 --bind 127.0.0.1 --directory public` and visit `http://127.0.0.1:8765/factorioio/`. The editor runs as static HTML, CSS and JavaScript. Test the blueprint codec and geometry with `node --test tests/factorioio.test.mjs` on Node 22 or newer.

The [MIT license](LICENSE) covers this editor, its original illustrations and bundled sample designs. Other site content and third-party assets retain their own terms. Factorio is a game by Wube Software.
