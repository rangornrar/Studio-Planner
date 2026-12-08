[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/D1D21VSKW5)

Sprachen: [Français](README.md) · [English](README.en.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [العربية](README.ar.md)

# LITE Studio

LITE Studio plant ein Lichtsetup für Foto- oder Videostudio im Browser, am Computer und am Handy: Equipment in echter Größe, Abstände, Rendering des Lichts auf einem Gesicht, Lichtvorschau des Sets, Presets und Set-Blatt. Kostenlos, ohne Konto, ohne Werbung, ohne Datenerhebung.

Online: [lumierestudio.archi-it.fr](https://lumierestudio.archi-it.fr/de/) · Android-App: [LITE-Studio-Android](https://github.com/rangornrar/LITE-Studio-Android)

## Screenshots

![LITE Studio](docs/screenshots/studio-portrait.png)

![LITE Studio](docs/screenshots/studio-boudoir.png)

![LITE Studio](docs/screenshots/studio-video.png)

## Funktionen

**Plan und Equipment**
- Draufsicht mit Zoom (Mausrad, Pinch) und isometrische 3D-Ansicht; Elemente in 3D in echter Größe.
- Bibliothek mit sichtbaren Namen: Softboxen, Oktas, Striplights, Parabolschirme, Beauty Dish, Ringlicht, Aufsteckblitze, Blitzzubehör (Snoots, Waben, Abschirmklappen, Farbfolien), Dauerlicht (COB, Halogen, LED-Panels und -Röhren), Reflektoren, Flags, Hintergründe, Möbel und Alltagsgegenstände.
- Automatische und manuelle Messungen; Höhe, Ausrichtung, Leistung und geschätzter Messwert bei ISO 100.
- 54 Presets (Klassiker, Porträt, Beauty, Boudoir, Mode, Produkt, Video, kleines Budget), eigene Presets, Rückgängig / Wiederholen.

**Das Licht sehen**
- **Rendering am Motiv**: ein Gesicht (oder ein Stillleben), beleuchtet von den Lichtern des Plans, aus Sicht der Kamera. Große Lichtquellen leuchten in echter Größe mit weichen Schatten, Reflexe der Softboxen, von Boden, Hintergrund und Wänden zurückgeworfenes Licht, gebogener Papierhintergrund. Gips oder sechs Hauttöne, drei Hauttöne nebeneinander, Belichtung wie mit einem Belichtungsmesser gemessen, Korrektur ±2 LW.
- **Lichtvorschau** von Plan und 3D-Ansicht: der Raum im Halbdunkel, das Licht auf Boden und Hintergrund, der Lichtkegel jeder Quelle, Farben, die sich ohne Übersättigung mischen.
- **LW-Linien**: Linien gleicher Helligkeit alle 1 LW, wie ein Belichtungsmesser in Gesichtshöhe zur Kamera gerichtet, und der Unterschied des Hintergrunds in LW.

**Teilen und vorbereiten**
- Meine Sets (mehrere im Browser gespeichert), Link mit dem ganzen Set, Projektdatei `.json`.
- A4-Set-Blatt (Draufsicht, 3D-Ansicht, Equipment, Notizen), PNG-/PDF-Export, Drucken, Equipmentliste.
- Eine öffentliche Seite pro Preset, Fotolabor (ISO, Blende, Brennweite), installierbare App, fünf Sprachen: Französisch, Englisch, Spanisch, Deutsch, Arabisch.

## Schnellstart

```bash
npm install
npm run serve        # http://127.0.0.1:4177/app.html?lang=de
```

Der Plan öffnet sich auch per Doppelklick auf `app.html`, aber die Render-Ansicht und das Fotolabor sind JavaScript-Module, die Browser nicht aus einer lokalen Datei laden: verwenden Sie `npm run serve` (Node.js 18 oder neuer).

## Entwicklung, Veröffentlichung und Android-Abgleich

Projektstruktur, Befehle, Veröffentlichung und Android-Abgleich sind im [französischen README](README.md) und in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) beschrieben.

## Datenschutz und Lizenzen

Keine Datenerhebung: alles bleibt im Browser ([Datenschutz](de/confidentialite.html)). Herausgeber, Hosting und Lizenzen: [Impressum](de/mentions-legales.html). Code unter der MIT-Lizenz ([LICENSE](LICENSE)); three.js (MIT); 3D-Kopf von MakeHuman (CC0); Schriften Inter und Bricolage Grotesque (OFL).

## Unterstützung

Wenn Ihnen dieses Werkzeug hilft, können Sie es auf [Ko-fi](https://ko-fi.com/D1D21VSKW5) unterstützen.
