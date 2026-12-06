# Inspiration shelf

A private shelf of websites worth coming back to, styled to match tubosun.site.
Live at https://inspiration.tubosun.site (Vercel project `inspiration`).

- `index.html`: the whole page (no build step).
- `api/sites.js`: loads and saves the shelf as one private JSON file in Vercel Blob.

## Settings (Vercel project environment variables)

| Variable | Purpose |
| --- | --- |
| `SHELF_PASSCODE` | The passcode the page asks for. Change it in Vercel, then redeploy. |
| `BLOB_READ_WRITE_TOKEN` | Added automatically when the Blob store is connected to the project. |

## Domain

`inspiration.tubosun.site` needs a DNS record at the domain's registrar (Namecheap):
type `CNAME`, host `inspiration`, value `ec219ea6d568f728.vercel-dns-017.com.`
(Vercel's recommended value; `cname.vercel-dns.com` also works).

## Cloud saving

Until a Blob store is connected (`BLOB_READ_WRITE_TOKEN` set), the API answers 503 and
the page saves in the browser. Once a store is connected and the project redeployed,
the next visit uploads those sites automatically.
