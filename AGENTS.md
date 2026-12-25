# robertjw.dev

Run `bun dev` from the repo root. Open http://127.0.0.1:8765/ or set `PORT` for another checkout. There is no install or build step.

Edit the site directly in `public/`. Everything there ships. Keep private drafts, analytics, interview notes and history excerpts in the private directories named by the relevant skill.

## Workflows

- [Beltprint](.agents/skills/factorio-io/SKILL.md) for the editor and factory designs. Start at `/beltprint`.
- [Search report](.agents/skills/search-report/SKILL.md) for traffic, rankings and AI citations.
- [Writing pipeline](.agents/skills/writing-pipeline/SKILL.md) for interviews and drafts.
- [Rob writing](.agents/skills/rob-writing/SKILL.md) for voice and editorial checks.

Keep reusable workflows in `.agents/skills/`. Each automation prompt must link to an existing supporting `SKILL.md`. Keep the workflow in the skill.

## Hosting

Use `bun start` to check production behavior on port 8080. `server.ts` handles static files, redirects, IndexNow and the Masonry proxy. Check affected URLs and a real 404 after routing changes.

Railway hosts the `website` service and checks `/` on deployment. Pushes to `main` trigger deployment. Manual deployment uses `railway up --service website` from the linked project. Vercel manages DNS.

`.railway/railway.ts` holds the website's Railway settings. Pushing a change to it does nothing on its own. Run `bun add --no-save railway`, check the result of `railway config plan`, then run `railway config apply`. A new clone needs `railway link` first. The masonry service shares the project and must never appear in a plan.

## ImprovMX email forwarding

`hello@robertjw.dev` forwards to Rob's personal inbox through ImprovMX's free plan. The account and destination are private; public HTML, structured data, `llms.txt`, and the PDF resume use the alias. DNS remains at Vercel, with MX priorities 10 and 20 pointing to `mx1.improvmx.com` and `mx2.improvmx.com`, and the root TXT record `v=spf1 include:spf.improvmx.com ~all`. There is no catch-all alias.

An external test on September 11, 2026 was accepted by ImprovMX and delivered to Gmail, confirmed by its SMTP success response. This does not establish inbox versus spam placement. Forwarding does not configure outgoing mail: replying from the personal Gmail address exposes it to the recipient. Sending as the domain has not been configured. Old repository history and downloaded copies can still contain the previous contact address.
