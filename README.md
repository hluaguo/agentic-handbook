# Agentic Handbook

Animated diagrams of AI agent patterns: https://agent.hluaguo.com

## Develop

Requires Node and [Bun](https://bun.sh). The checks and share images also need Google Chrome.

```sh
npm install
npm run dev            # local site
npm run build          # type-check, bundle, prerender every page
npm run check:figures  # overlap and smoothness, frame by frame
npm run check:layout   # nothing moves between pages or steps (run after build)
npm run og             # regenerate share images
npm run deploy         # build and publish to Cloudflare
```

## Layout

- `src/patterns/`: one entry per pattern (copy, references, drawing)
- `src/core/`: drawing kit, player, Markdown export
- `src/views.ts`, `src/seo.ts`: page markup and metadata
- `tools/`: prerender, share images, checks
