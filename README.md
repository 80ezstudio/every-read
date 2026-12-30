# every-read

Official website for Every Read — a calm book tracker and reading journal for Android and iPhone.

Canonical public host: `https://everyread.80ezstudio.com/`

Cloudflare Pages hosts the website. GitHub holds its source and deployment history.
`https://er.80ezstudio.com/` remains the separate short link to Google Play.

## Cloudflare deployment

- Project: `every-read-80ezstudio`
- Production branch: `main`
- Build command: `node scripts/build.mjs`
- Build output directory: `dist`
- Custom domain: `everyread.80ezstudio.com`

The build copies only public site assets, maps canonical URLs and internal page links to
Cloudflare's extensionless URLs, and validates the sitemap against the output pages.
The production `pages.dev` address redirects permanently to the custom domain via
the Cloudflare account Bulk Redirect list `every_read_canonical` and rule
`Every Read canonical website`. The 301 redirect preserves paths and query strings.
This is account configuration: Pages `_redirects` does not support hostname rules.

The root `CNAME` is retained for the legacy GitHub Pages URL to redirect visitors to
the canonical domain. It is excluded from Cloudflare's deployed files. DNS for the
custom domain must point to the Cloudflare Pages project, not to GitHub Pages.

Submit `https://everyread.80ezstudio.com/sitemap.xml` in the `80ezstudio.com` Search
Console domain property (or the matching HTTPS URL-prefix property). Keep the old
property for historical reporting while Google processes the move.

## Share links

Share a free resource first. Each URL serves the corresponding existing resource
with different App Store campaign and Google Play referral parameters on both
download buttons:

| Channel | Link | Free resource |
| --- | --- | --- |
| Reading groups and families | [Reading groups](https://everyread.80ezstudio.com/reading-groups) | Reading journal template and a read-aloud idea for parents and carers |
| Book clubs | [Book clubs](https://everyread.80ezstudio.com/book-clubs) | Book club discussion questions |
| Instagram | [Bookstagram](https://everyread.80ezstudio.com/bookstagram) | Reading journal template |

The three share pages are not indexed; the original resources remain canonical.
There are no new cookies, tracking scripts or app permissions. Apple campaign
reporting can suppress small counts, and store listing clicks are not verified
downloads or new paid subscriptions. Do not compare or add those measures.

## Site checks

Run `node scripts/build.mjs` then `node scripts/verify.mjs` with a current Node.js release. Both use built-in modules only. The output in `dist` is static. The verifier tests links, anchors, store identifiers, QR asset digests, social artwork, font and icon paths, and clean referral URLs. Scan the two QR codes after changing their destinations and update the digest checks.

The website uses local Newsreader and DM Sans fonts, Phosphor icons and their included licences. App Store and Google Play badges link to their respective listings. The six tour images are Every Read simulator captures with fictional data. The homepage uses a real Android screenshot. The illustrated covers and book club scene are decorative.

The homepage, guides and support page all point to the product domain. A small address cleanup script removes the incoming source tag from the original shared link while preserving other source values and page anchors. No analytics SDK or third-party font service is used.

The public copyright notice and counter-notice process is also available at `/copyright`, linked from the homepage footer. This legal page intentionally has no download badges or QR codes. It identifies catalogue/cover providers and explains direct cover-request privacy without adding a provider subtitle to the app's Discover screen. The separately maintained legal-pages repository continues to provide Terms, Privacy and Credits.

## Homepage motion

The gold butterfly has two hinged paper wings. The light follows the dotted arcs in the cover art. The narrow layout uses a shorter flight above the heading. If the artwork or its crop changes, update the scene coordinates in `night.js`. Motion uses browser animations with no rendering library or third-party scripts.

The sky pauses off screen, in a background tab and while the store window is open. Its play button respects a manual pause. With reduced motion enabled the sky is static, the button is hidden and the app tour switches screens immediately. Check these behaviours alongside the six tour screens, rapid next and previous actions, the book club prompts and both QR codes in portrait and landscape before releasing changes.

The club photograph is an AI-assisted mock-up based on the studio's printable *Book club notes* bookmark. The printable link leads to the original artwork.
