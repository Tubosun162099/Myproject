# Inspiration

A picture wall of screenshots and websites worth coming back to, styled to match tubosun.site.
Live at https://inspiration.tubosun.site (Vercel project `inspiration`).

The whole app is `index.html`: no build step and no server.

- Drop screenshots anywhere on the page, paste them with Ctrl+V / ⌘V, or use **+ Add** for a picture or a website link.
- Categories are the tabs along the top: add, rename or delete them there.
- Click any item to change its title, category, link or notes, or to delete it.

## Where things are saved

Everything is saved in the browser you use (IndexedDB), not on a server. Pictures are
resized to at most 1800px before saving. Use **Download backup** in the footer now and
then: the backup file holds every picture, and **Restore backup** brings it back in any
browser.

## Domain

`inspiration.tubosun.site` needs a DNS record at the domain's registrar (Namecheap):
type `CNAME`, host `inspiration`, value `cname.vercel-dns.com`.
