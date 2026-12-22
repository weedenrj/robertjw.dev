// Loaded only by the local Bun server.
window.updates = new WebSocket('/__updates')
updates.onmessage = async ({ data: path }) => {
  if (path.endsWith('.css')) {
    for (const link of document.querySelectorAll('link[rel=stylesheet]')) {
      if (new URL(link.href).pathname === path) link.href = path + '?' + Date.now()
    }
    return
  }
  const design = path.match(/^\/factorioio\/blueprints\/([\w-]+)\.txt$/)
  if (design) {
    const response = await fetch(path, { cache: 'no-store' })
    if (response.ok) window.dispatchEvent(new CustomEvent('blueprint', {
      detail: { name: design[1], text: await response.text() },
    }))
  } else if (/\.(html|m?js)$/.test(path)) {
    window.dispatchEvent(new Event('before-reload'))
    location.reload()
  }
}
