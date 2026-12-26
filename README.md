# Truck Port Finder

Static site for [truckportfinder.com](https://truckportfinder.com). Drivers and mechanics look up a truck diagnostic port by make and year, then see whether an ELD cable is needed.

`data/truck-ports.json` is the single source of truth for the homepage lookup and every generated page.

## Run locally

```bash
npm run build
npm run preview
```

Open [http://localhost:8080](http://localhost:8080). The build writes the complete site to `dist/`.

To check generated pages, sitemap, robots.txt, structured data, and internal links:

```bash
npm run verify
```

## Update truck data

Edit `data/truck-ports.json`, then rebuild. Each row needs `year`, `make`, `portType`, `pins`, `adapterRequired`, and `recommendedAdapter`. Optional fields include `verifyPort`, `rp1226`, `greenType2`, and `notes`.

Rows flagged `verifyPort: true` keep the visual connector cheat sheet so a driver can double-check the cab. All confirmed year pages are indexed and listed in `sitemap.xml`.

## Activate affiliate links

Adapter, cab-accessory, and ELD URLs live in `data/affiliate-links.json`. Leave a URL blank to hide that buy button. Visitors never see placeholder shopping copy.

To turn a link on, set either:

- `url` to a full Amazon Associates URL, or
- `asin` plus `amazonAssociateTag`

When an Amazon affiliate URL is active, the site shows an affiliate-link badge next to the button and the disclosure from that same file.

The shared footer always includes the Amazon Associates statement: `As an Amazon Associate I earn from qualifying purchases.`

Do not add Rand McNally part numbers or branding.

## Legal pages and contact email

The site generates `/about/`, `/privacy/`, and `/disclosure/`.

Set `contactEmail` in `data/site-config.json` to show a mailto link on the privacy page. Leave it blank to keep a clean contact section with no placeholder address.

## Connect to Netlify

1. In Netlify, create a site from this GitHub repository.
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Attach the custom domain `truckportfinder.com`

`netlify.toml` already sets the build command, publish directory, cache headers, and 301 redirects from the old `/hino-isuzu/` and `/trucks/hino-isuzu` URLs to the homepage.
