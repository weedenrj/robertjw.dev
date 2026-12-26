# Robert Weeden’s website

Run `bun dev` and open [the website](http://127.0.0.1:8765/). Set `PORT` to use another port. No dependencies or build step are required.

Edit files in `public/`. The development server refreshes styles in place, and reloads pages after HTML or JavaScript changes.

Beltprint moved to [its own repository](https://github.com/weedenrj/Beltprint). `/beltprint` and the older `/factorioio` addresses open `public/beltprint.html`, which copies designs saved in the browser to a library on the new site.

`bun start` runs the production server on `$PORT` (default 8080). Railway hosts the website. The separate Vince analytics service lives under `operations/vince/`.

Project workflows live in [.agents/skills](.agents/skills). Use [search-report](.agents/skills/search-report/SKILL.md) for daily analytics and [writing-pipeline](.agents/skills/writing-pipeline/SKILL.md) for topic research, interviews, and blog drafts.
