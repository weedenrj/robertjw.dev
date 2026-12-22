# Robert Weeden’s website

Run `bun dev` and open [the website](http://127.0.0.1:8765/) or [Beltprint](http://127.0.0.1:8765/beltprint). Set `PORT` to use another port. No dependencies or build step are required.

Edit files in `public/`. The Beltprint editor lives in `public/factorioio/`. Bun renders the [blueprint library](http://127.0.0.1:8765/beltprint/blueprints) from the same designs using `beltprint.ts`. The development server refreshes styles and open blueprint previews in place, and reloads pages after HTML or JavaScript changes.

`bun start` runs the production server on `$PORT` (default 8080). Railway hosts the website. The separate Vince analytics service lives under `operations/vince/`.

Project workflows live in [.agents/skills](.agents/skills). Use [search-report](.agents/skills/search-report/SKILL.md) for daily analytics and [writing-pipeline](.agents/skills/writing-pipeline/SKILL.md) for topic research, interviews, and blog drafts.
