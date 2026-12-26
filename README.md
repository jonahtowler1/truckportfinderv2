# Truck Port Finder

Static site for [truckportfinder.com](https://truckportfinder.com). Drivers and mechanics look up a truck diagnostic port by make and year, then see whether an ELD adapter is needed.

`data/truck-ports.json` is the single source of truth for the homepage lookup and every generated page.

## Run locally

```bash
npm run build
npm run preview
```

Open [http://localhost:8080](http://localhost:8080). The build writes the complete site to `dist/`.

To check generated pages, sitemap, robots.txt, and internal links:

```bash
npm run verify
```

## Update truck data

Edit `data/truck-ports.json`, then rebuild. Each row needs:

- `year`
- `make`
- `portType` (`6-Pin J1708`, `9-Pin J1939`, `14-Pin`, `OBDII`, or `Unknown`)
- `pins`
- `adapterRequired` (`true`, `false`, or `null`)
- `recommendedAdapter`

Rows with `portType: "Unknown"` or `adapterRequired: null` tell the driver the port is not confirmed yet and point them to the cab check and port guides.

## Activate affiliate links

Adapter and ELD recommendations live in `data/affiliate-links.json`. Leave URLs blank to keep the recommendation card in a clean placeholder state.

To turn a link on, set either:

- `url` to a full Amazon Associates URL, or
- `asin` plus `amazonAssociateTag`

When any affiliate URL is active, the site footer shows the Amazon disclosure from that same file.

Do not add Rand McNally part numbers or branding.

## Connect to Netlify

1. In Netlify, create a site from this GitHub repository.
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Attach the custom domain `truckportfinder.com`

`netlify.toml` already sets the build command, publish directory, and cache headers. After the Git connection is in place, each push to the production branch rebuilds the static site.
