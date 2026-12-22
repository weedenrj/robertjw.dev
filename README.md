# Robert Weeden’s website

Run `bun dev` and open [the website](http://127.0.0.1:8765/) or [Beltprint](http://127.0.0.1:8765/beltprint). Set `PORT` to use another port. No dependencies or build step are required.

Edit files in `public/`. The Beltprint editor lives in `public/factorioio/`. The library lives in each browser. Local preview files in `designs/` are ignored by Git and served only by `bun dev`. The development server refreshes styles and open blueprint previews in place, and reloads pages after HTML or JavaScript changes.

To import your local designs into the browser library, open [the local import](http://127.0.0.1:8765/beltprint?import=designs) on the port printed by `bun dev`. It reads `designs/*.txt` once and skips exact matches. A normal page load leaves your library alone.

`bun start` runs the production server on `$PORT` (default 8080). Railway hosts the website. The separate Vince analytics service lives under `operations/vince/`.

Project workflows live in [.agents/skills](.agents/skills). Use [search-report](.agents/skills/search-report/SKILL.md) for daily analytics and [writing-pipeline](.agents/skills/writing-pipeline/SKILL.md) for topic research, interviews, and blog drafts.
