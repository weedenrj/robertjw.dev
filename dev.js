// Loaded only by the local Bun server.
window.updates = new WebSocket('/__updates')
updates.onmessage = async ({ data: path }) => {
  if (path.endsWith('.css')) {
    for (const link of document.querySelectorAll('link[rel=stylesheet]')) {
      if (new URL(link.href).pathname === path) link.href = path + '?' + Date.now()
    }
    return
  }
  if (/\.(html|m?js)$/.test(path)) location.reload()
}
