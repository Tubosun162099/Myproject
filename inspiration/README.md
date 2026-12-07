# Inspiration

A picture wall of screenshots and websites worth coming back to, styled to match tubosun.site.
Live at https://inspiration.tubosun.site (Vercel project `inspiration`).

The page is `index.html` (no build step) plus one small serverless function, `api/data.js`, that syncs links.

- Drop screenshots anywhere on the page, paste them with Ctrl+V / ⌘V, or use **+ Picture**.
- Save links with the box at the top, or by pasting or dragging a link onto the page.
- Categories are the tabs along the top: add, rename or delete them there.
- Click any item to change its title, category, link or notes, or to delete it.

## Where things are saved

- **Links and categories** are saved online (an Upstash Redis store connected to the Vercel
  project), so they show on every device. A passcode is asked once per device; it is the
  `INSP_PASSCODE` environment variable on Vercel and is never sent to the page.
- **Pictures** stay in the browser that added them (IndexedDB), resized to at most 1800px.
  Use **Download backup** / **Restore backup** in the footer to move them.

The function reads the store from `KV_REST_API_URL` / `KV_REST_API_TOKEN` (or the
`UPSTASH_REDIS_REST_*` names), which the Upstash integration adds when the store is
connected to the project. Without them the page keeps working in local-only mode.

## Domain

`inspiration.tubosun.site` needs a DNS record at the domain's registrar (Namecheap):
type `CNAME`, host `inspiration`, value `ec219ea6d568f728.vercel-dns-017.com`.
