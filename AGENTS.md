# Soltan Shahr — preview publishing

Playable preview (GitHub Pages, main branch root):
**https://demahyar.github.io/soltan-shahr/**

- Root `index.html` is the built single-file game (`npm run portable` output). After each stage, rebuild it and push it so the preview updates.
- Game art is stored as `web/art/*.webp.b64` (base64 text) because the Muse GitHub connector cannot push binary files; `scripts/build.mjs` decodes them back to `.webp` during build.
- After pushing, wait about a minute and give میرو the preview link above.
- Never commit secrets or tokens to this public repository.
