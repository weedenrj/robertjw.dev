# Factorio IO

[Open the editor](https://robertjw.dev/factorioio) · [Oil starter](https://robertjw.dev/factorioio?plan=First-oil) · [Twin factories](https://robertjw.dev/factorioio?plan=Twin-factories&page=3)

A free, unofficial tile editor for Factorio 2.x blueprints and books. Pick a part, drag to place it, and press R to rotate. Double-click a machine to set its recipe. Use F to fit the layout and ? for shortcuts.

Import a string, drop a text file, or open a sample in Library. Export the current page or the entire book. Some samples use Factorissimo 3. Specialized or unknown entities can have generic graphics and approximate footprints. Check connections, power and throughput in the game.

## Privacy

Edits stay in localStorage for this browser profile and site. Clearing site data removes drafts. Export a copy to move between devices or back up a design. A shared example URL opens the bundled design. It contains no personal edits.

## Development

From the repository root, run `python3 -m http.server 8765 --bind 127.0.0.1 --directory public` and visit `http://127.0.0.1:8765/factorioio/`. The editor runs as static HTML, CSS and JavaScript. Test the blueprint codec and geometry with `node --test tests/factorioio.test.mjs` on Node 22 or newer.

The [MIT license](LICENSE) covers this editor, its original illustrations and bundled sample designs. Other site content and third-party assets retain their own terms. Factorio is a game by Wube Software.
