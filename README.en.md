[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/D1D21VSKW5)

Languages: [Français](README.md) · [English](README.en.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [العربية](README.ar.md)

# LITE Studio

LITE Studio plans a photo or video studio lighting setup in the browser, on desktop and phone: true-to-size gear, distances, a render of the light on a face, a lighting preview of the set, presets and a set sheet. Free, no account, no ads, no data collection.

Online: [lumierestudio.archi-it.fr](https://lumierestudio.archi-it.fr/en/) · Android app: [LITE-Studio-Android](https://github.com/rangornrar/LITE-Studio-Android)

## Screenshots

![LITE Studio](docs/screenshots/studio-portrait.png)

![LITE Studio](docs/screenshots/studio-boudoir.png)

![LITE Studio](docs/screenshots/studio-video.png)

## Features

**Plan and gear**
- Top view with zoom (wheel, pinch) and an isometric 3D view; items drawn in 3D at their real size.
- Library with visible names: softboxes, octas, strips, parabolics, beauty dish, ring light, speedlights, flash accessories (snoots, grids, barn doors, gels), continuous light (COB, tungsten, LED panels and tubes), reflectors, flags, backdrops, furniture and everyday objects.
- Automatic and manual measurements; height, orientation, power and estimated reading at ISO 100.
- 54 presets (classics, portrait, beauty, boudoir, fashion, product, video, low budget), custom presets, undo / redo.

**See the light**
- **Render on the subject**: a face (or a still life) lit by the plan's lights, seen from the camera. Large sources light at their true size with soft shadows, softbox reflections, light bounced by floor, backdrop and walls, curved paper backdrop. Plaster or six skin tones, three tones compared side by side, exposure metered like an incident meter with ±2 EV correction.
- **Lighting preview** of the plan and 3D view: a dim room, the light received by floor and backdrop, each source's beam, colours that mix without clipping.
- **EV lines**: lines of equal light every 1 EV, read like an incident meter at face height pointed at the camera, and the backdrop's difference in EV.

**Share and prepare**
- My sets (several sets saved in the browser), a link that holds the whole set, `.json` project file.
- A4 set sheet (top view, 3D view, gear, notes), PNG / PDF export, printing, gear list.
- A public page per preset, a Photo lab (ISO, aperture, focal length), installable app, five languages: French, English, Spanish, German, Arabic.

## Quick start

```bash
npm install
npm run serve        # http://127.0.0.1:4177/app.html?lang=en
```

The plan also opens by double-clicking `app.html`, but the Render view and the Photo lab are JavaScript modules that browsers refuse to load from a local file: use `npm run serve` (Node.js 18 or later).

## Development, publishing and Android sync

Project structure, commands, publishing and Android sync are described in the [French README](README.md) and in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Privacy and licences

No data collected: everything stays in the browser ([privacy page](en/confidentialite.html)). Publisher, host and licences: [legal notice](en/mentions-legales.html). Code under the MIT License ([LICENSE](LICENSE)); three.js (MIT); MakeHuman 3D head (CC0); Inter and Bricolage Grotesque fonts (OFL).

## Support

If this tool helps you, you can support it on [Ko-fi](https://ko-fi.com/D1D21VSKW5).
