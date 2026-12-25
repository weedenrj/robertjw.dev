import { defineRailway, github, preserve, project, service } from 'railway/iac'

// This repo describes only the website. Without this line, `railway config apply` would delete
// masonry-review and its stored files, which share the project but come from another repo.
export const partial = 'website'

export default defineRailway(() => {
  const website = service('website', {
    source: github('weedenrj/robertjw.dev', { branch: 'main' }),
    build: { builder: 'RAILPACK' },
    start: 'bun start',
    healthcheck: '/',
    domains: ['robertjw.dev', 'www.robertjw.dev'],
    // List every variable here. preserve() keeps the value stored on Railway.
    env: { INDEXNOW_KEY: preserve() },
  })
  return project('robertjw.dev', { resources: [website] })
})
