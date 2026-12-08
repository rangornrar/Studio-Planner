[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/D1D21VSKW5)

Idiomas: [Français](README.md) · [English](README.en.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [العربية](README.ar.md)

# LITE Studio

LITE Studio prepara un esquema de iluminación de estudio de foto o vídeo en el navegador, en ordenador y en el móvil: equipo a tamaño real, distancias, render de la luz sobre un rostro, vista previa de la iluminación del plató, presets y hoja de plató. Gratis, sin cuenta, sin publicidad, sin recogida de datos.

En línea: [lumierestudio.archi-it.fr](https://lumierestudio.archi-it.fr/es/) · App Android: [LITE-Studio-Android](https://github.com/rangornrar/LITE-Studio-Android)

## Capturas

![LITE Studio](docs/screenshots/studio-portrait.png)

![LITE Studio](docs/screenshots/studio-boudoir.png)

![LITE Studio](docs/screenshots/studio-video.png)

## Funciones

**Plano y equipo**
- Vista superior con zoom (rueda, pellizco) y vista 3D isométrica; elementos dibujados en 3D a tamaño real.
- Biblioteca con nombres visibles: ventanas, octas, strips, parabólicos, beauty dish, ring light, flashes de zapata, accesorios de flash (snoots, nidos de abeja, viseras, geles), luz continua (COB, tungsteno, paneles y tubos LED), reflectores, banderas, fondos, mobiliario y objetos cotidianos.
- Medidas automáticas y manuales; altura, orientación, potencia y lectura estimada a ISO 100.
- 54 presets (clásicos, retrato, belleza, boudoir, moda, producto, vídeo, bajo presupuesto), presets propios, deshacer / rehacer.

**Ver la luz**
- **Render sobre el sujeto**: un rostro (o un bodegón) iluminado por las luces del plano, visto desde la cámara. Las fuentes grandes iluminan a su tamaño real con sombras suaves, reflejos de las ventanas, luz rebotada por suelo, fondo y paredes, fondo de papel curvo. Yeso o seis tonos de piel, comparación de tres tonos lado a lado, exposición medida como un fotómetro con corrección de ±2 EV.
- **Vista previa de iluminación** del plano y de la vista 3D: la sala en penumbra, la luz que reciben el suelo y el fondo, el haz de cada fuente, colores que se mezclan sin saturar.
- **Curvas EV**: líneas de igual luz cada 1 EV, como un fotómetro a la altura de la cara apuntando a la cámara, y la diferencia del fondo en EV.

**Compartir y preparar**
- Mis platós (varios guardados en el navegador), enlace que contiene todo el plató, archivo de proyecto `.json`.
- Hoja de plató A4 (vista superior, vista 3D, equipo, notas), exportación PNG / PDF, impresión, lista de equipo.
- Una página pública por preset, Laboratorio fotográfico (ISO, apertura, focal), app instalable, cinco idiomas: francés, inglés, español, alemán y árabe.

## Inicio rápido

```bash
npm install
npm run serve        # http://127.0.0.1:4177/app.html?lang=es
```

El plano también se abre con doble clic en `app.html`, pero la vista Render y el Laboratorio fotográfico son módulos JavaScript que los navegadores no cargan desde un archivo local: use `npm run serve` (Node.js 18 o superior).

## Desarrollo, publicación y sincronización con Android

La estructura del proyecto, los comandos, la publicación y la sincronización con Android se describen en el [README en francés](README.md) y en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Privacidad y licencias

No se recoge ningún dato: todo se queda en el navegador ([privacidad](es/confidentialite.html)). Editor, alojamiento y licencias: [aviso legal](es/mentions-legales.html). Código bajo licencia MIT ([LICENSE](LICENSE)); three.js (MIT); cabeza 3D de MakeHuman (CC0); tipografías Inter y Bricolage Grotesque (OFL).

## Apoyo

Si esta herramienta le resulta útil, puede apoyarla en [Ko-fi](https://ko-fi.com/D1D21VSKW5).
