# quartz-lotus

Quartz v5 transformer plugin that converts interactive **Lotus** `obsidian-js` code blocks into live web widgets:

- `display.mime({ "text/html": html }, opts)` / `display.html(html, opts)` → sandboxed `<iframe srcdoc="...">`
- `display.mime({ "image/svg+xml": svg }, opts)` / `display.svg(svg, opts)` → inline SVG
- `display.jsxgraph(cfg, opts)` → live draggable JSXGraph v1.12.2 board (lazy-loaded on pages that use it, with Quartz SPA `nav` cleanup)

## Local Development

```bash
npm install
npm run build
```

In your Quartz v5 site's `quartz.config.yaml`:

```yaml
plugins:
  - source: "../quartz-lotus" # or "github:TzadikimBIU/quartz-lotus-plugin"
    enabled: true
    order: 25
    options:
      languages:
        - obsidian-js
        - lotus-js
      showCode: false # false | "collapsed" | true
      defaultHeight: 420
      jsxgraphVersion: "1.12.2"
```

When publishing to GitHub, run `npm run build` and commit `dist/` so Quartz v5 can install directly from `github:<your-user>/quartz-lotus`.
