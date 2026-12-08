window.SitePublicCopy = window.SitePublicCopy || {};
window.SitePublicCopy.de = window.SitePublicCopy.de || { common: {}, pages: {} };
window.SitePublicCopy.de.pages = window.SitePublicCopy.de.pages || {};
window.SitePublicCopy.de.pages.index = window.SitePublicCopy.de.pages.index || {};
window.SitePublicCopy.de.pages.index.sections = window.SitePublicCopy.de.pages.index.sections || {};

Object.assign(window.SitePublicCopy.de.pages.index.sections, {
  seoPagesHeadContent: `<p class="eyebrow">SEO-Seiten</p><h2>Drei fokussierte Seiten für Suchanfragen mit klarer Absicht.</h2><p>Diese Seiten beantworten konkrete Bedürfnisse und führen direkt in die App mit dem passenden Preset.</p>`,
  seoPagesCardsContent: `<article class="info-card"><h3>Portrait-Lichtdiagramm</h3><p>Eine einfache Basis für Studio-Portraits mit 45-Grad-Keylight, Fill-Control und druckbarem Plan.</p><div class="quick-links"><a href="schema-eclairage-portrait.html">Seite lesen</a><a href="app.html?preset=portrait-soft-45">Preset öffnen</a></div></article><article class="info-card"><h3>Boudoir-Studioplan</h3><p>Mobiliar, Stimmung, Hintergrund, Wege und Licht für ein Boudoir-Shooting im Studio.</p><div class="quick-links"><a href="plan-studio-boudoir.html">Seite lesen</a><a href="app.html?preset=boudoir-parabolic">Preset öffnen</a></div></article><article class="info-card"><h3>Interview-Lighting-Diagram</h3><p>Ein klares Video-Studio-Setup für Interviews, gefilmte Podcasts und Corporate-Drehs.</p><div class="quick-links"><a href="lighting-diagram-interview.html">Seite lesen</a><a href="app.html?preset=interview-led">Preset öffnen</a></div></article>`
});

window.SitePublicCopy.de.pages.portraitSchema = {
  meta: {
    title: "Portrait-Lichtdiagramm | Fotostudio-Plan",
    description: "So bereitest du ein Portrait-Lichtdiagramm im Studio vor: Keylight, Fill, Bounce, Abständen und druckbarer Studioplan.",
    ogTitle: "Portrait-Lichtdiagramm | LITE Studio",
    ogDescription: "Eine einfache Methode, um ein Portrait-Lichtdiagramm zu bauen und in einen klaren Fotostudio-Plan zu verwandeln.",
    twitterTitle: "Portrait-Lichtdiagramm | LITE Studio",
    twitterDescription: "Eine einfache Portrait-Studio-Basis, die sich leicht nachbauen und drucken lässt."
  },
  topCopy: "Ein praktischer Leitfaden, um vor dem Shooting ein lesbares Portrait-Lichtdiagramm aufzubauen.",
  brandTagline: "Portrait-Licht",
  navItems: ["home", "app", "guide", "presets", "faq"],
  footerItems: ["home", "app", "presets", "faq"],
  sections: {
    heroCopyContent: `<p class="eyebrow">Portrait-Lichtdiagramm</p><h1>So planst du ein sauberes, einfaches Portrait-Lichtsetup, das das Team schnell umsetzen kann.</h1><p>Ein gutes Portrait-Lichtdiagramm ist nicht nur eine schöne Lichtidee. Es muss auch zeigen, wo Keylight, Fill, Kamera, Motiv und Kontrollwerkzeuge stehen, damit das Team das Set sicher aufbauen kann.</p><div class="hero-actions"><a class="button-link primary" href="app.html?preset=portrait-soft-45">Portrait-Preset öffnen</a><a class="button-link secondary" href="guide.html">Den ganzen Guide lesen</a></div><div class="hero-points"><div class="point-chip"><strong>Keylight</strong>Setze eine große Quelle bei 45 Grad für ein weiches und vielseitiges Ergebnis.</div><div class="point-chip"><strong>Fill und Kontrast</strong>Ergänze einen Reflektor oder Negative Fill je nach gewünschter Tiefe.</div><div class="point-chip"><strong>Studioplan</strong>Zeige Distanzen und Achsen, damit der Aufbau nicht auf Schätzen basiert.</div><div class="point-chip"><strong>Druck</strong>Teile die Draufsicht als praktisch nutzbares Lighting Diagram.</div></div>`,
    heroVisualContent: `<figure><img src="docs/screenshots/studio-portrait.png" alt="In LITE Studio vorbereitetes Portrait-Lichtdiagramm"><figcaption class="hero-caption">Beispiel für ein Portrait-Setup mit Hauptquelle, Kamera und klar erkennbarem Licht-Controlling im Plan.</figcaption></figure>`,
    firstGridContent: `<article class="article-card"><p class="eyebrow">1. Einfach starten</p><h2>Eine gut platzierte Quelle reicht oft schon aus.</h2><p>Für ein klassisches Portrait beginnst du am besten mit einer Octabox oder einer großen rechteckigen Softbox, etwa 45 Grad seitlich und leicht oberhalb der Augenhöhe. Diese Basis deckt viele Corporate-, Editorial- und Headshot-Setups ab.</p></article><article class="article-card"><p class="eyebrow">2. Fill steuern</p><h2>Reflektor oder Negative Fill je nach Bildidee.</h2><p>Ein einfacher Reflektor kann Schatten öffnen. Ein Flag oder schwarzes Panel kann dagegen den Kontrast erhöhen und dem Gesicht mehr Struktur geben. Dieser Teil sollte klar im Plan erscheinen, weil er den finalen Look stark verändert.</p></article><article class="article-card"><p class="eyebrow">3. Das Set organisieren</p><h2>Das Diagramm soll auch beim schnellen Aufbau helfen.</h2><p>Ein nützliches Lichtdiagramm zeigt nicht nur das Licht, sondern auch Kamera, Hintergrund, Motivposition und Laufwege. Erst dadurch wird aus einer Lichtidee ein echter Fotostudio-Plan.</p></article>`,
    secondGridContent: `<article class="article-card"><p class="eyebrow">Für wen</p><h2>Portrait, Corporate, leichtes Beauty und Editorial.</h2><p>Diese Seite ist hilfreich, wenn du eine solide Basis für ein einfaches Studio-Portrait suchst, das schnell aufgebaut werden kann und trotzdem klar und hochwertig bleibt.</p></article><article class="article-card"><p class="eyebrow">Licht sehen</p><h2>Prüfe das Ergebnis auf einem Gesicht vor dem Shooting.</h2><p>Öffne die Vorschau, um Hauptlicht, Aufhellung und Kontrast im Gesicht zu sehen, dann Licht, um zu prüfen, was auf den Hintergrund fällt. Tausche den Lichtformer und vergleiche.</p></article><article class="article-card"><p class="eyebrow">Direkt loslegen</p><h2>Lade das Setup direkt in der App.</h2><p>Starte mit dem weichen Portrait-Preset, passe den Abstand zum Hintergrund an, verändere die Größe des Lichtformers und drucke deinen Plan.</p><p><a class="button-link primary" href="app.html?preset=portrait-soft-45">Portrait-Setup testen</a></p></article>`
  },
  footerCopy: "LITE Studio · Portrait-Lichtdiagramm und Fotostudio-Plan."
};

window.SitePublicCopy.de.pages.boudoirPlan = {
  meta: {
    title: "Boudoir-Studioplan | Boudoir-Fotosetup",
    description: "So bereitest du einen Boudoir-Studioplan mit Mobiliar, Hintergrund, weichem Licht, Separation, Wegen und Kameraposition vor.",
    ogTitle: "Boudoir-Studioplan | LITE Studio",
    ogDescription: "Ein klarer Boudoir-Studioplan für Mobiliar, Licht, Hintergrund und Bewegungsräume vor dem Shooting.",
    twitterTitle: "Boudoir-Studioplan | LITE Studio",
    twitterDescription: "Eine Boudoir-Studio-Basis mit Mobiliar, Stimmung und schmeichelndem Licht."
  },
  topCopy: "Vorbereitung eines Boudoir-Setups im Studio: Stimmung, Mobiliar, Wege und Licht.",
  brandTagline: "Boudoir-Setup",
  navItems: ["home", "app", "guide", "presets", "faq"],
  footerItems: ["home", "app", "presets", "faq"],
  sections: {
    heroCopyContent: `<p class="eyebrow">Fotostudio-Plan</p><h1>So baust du einen Boudoir-Studioplan, der stimmig, elegant und leicht umzusetzen ist.</h1><p>Ein Boudoir-Setup lebt genauso von der Atmosphäre wie von der Technik. Der Plan sollte Mobiliar, Abstand zum Hintergrund, Kameraposition, Bewegungszonen und die Hauptquelle zeigen, damit das Shooting ruhig und klar ablaufen kann.</p><div class="hero-actions"><a class="button-link primary" href="app.html?preset=boudoir-parabolic">Boudoir-Preset öffnen</a><a class="button-link secondary" href="presets.html">Presets ansehen</a></div><div class="hero-points"><div class="point-chip"><strong>Mobiliar sichtbar</strong>Sessel, Bank oder Spiegel sollten von Anfang an Teil des Plans sein.</div><div class="point-chip"><strong>Weiches umhüllendes Licht</strong>Ein großer Lichtformer oder eine parabolische Quelle sorgt oft für ein sanftes und schmeichelndes Ergebnis.</div><div class="point-chip"><strong>Hintergrund und Deko</strong>Die Wahl des Hintergrunds beeinflusst direkt das Gefühl von Intimität, Luxus oder Kontrast.</div><div class="point-chip"><strong>Respekt für das Motiv</strong>Ein klarer Aufbau reduziert Unsicherheit während der Session.</div></div>`,
    heroVisualContent: `<figure><img src="docs/screenshots/studio-boudoir.png" alt="Boudoir-Studioplan in LITE Studio"><figcaption class="hero-caption">Beispiel für ein Boudoir-Setup mit Mobiliar, farbigem Hintergrund und sauber platzierter Hauptquelle.</figcaption></figure>`,
    firstGridContent: `<article class="article-card"><p class="eyebrow">1. Die Stimmung setzen</p><h2>Hintergrund und Mobiliar gehören ins Diagramm.</h2><p>Bei Boudoir ist die Szenerie kein Nebendetail. Schon im Plan sollte klar sein, welche Hintergrundfarbe du wählst, ob ein Sessel oder eine Bank vorkommt und wie diese Elemente das Motiv im finalen Bild rahmen.</p></article><article class="article-card"><p class="eyebrow">2. Raum lassen</p><h2>Der Aufbau soll das Motiv beruhigen und den Session-Flow unterstützen.</h2><p>Ein Boudoir-Studioplan braucht Platz für Regie, Bewegung und Posenwechsel. Das gelingt mit einem sauberen Aufbau ohne schlecht platzierte Stative und ohne eine Kamera, die zu nah am Mobiliar steht.</p></article><article class="article-card"><p class="eyebrow">3. Die richtige Quelle wählen</p><h2>Weiches, aber geformtes Licht funktioniert oft am besten.</h2><p>Eine große Quelle oder ein parabolischer Lichtformer hält die Haut schmeichelhaft und modelliert trotzdem den Körper. Im Plan sollte die Richtung der Quelle und ihr Bezug zur Szenerie sofort klar sein.</p></article>`,
    secondGridContent: `<article class="article-card"><p class="eyebrow">Für wen</p><h2>Boudoir-Fotografen, intime Portraits und sinnliche Editorial-Setups.</h2><p>Diese Seite richtet sich an Fotografen, die vor der Session ein sauberes Setup vorbereiten wollen und dabei einen ruhigen und professionellen Rahmen schaffen möchten.</p></article><article class="article-card"><p class="eyebrow">Licht sehen</p><h2>Beurteile Stimmung und Haut vor dem Shooting.</h2><p>Die Vorschau zeigt, wie weich das Licht auf dem Gesicht wirkt, im Hautton deines Modells. LW-Linien geben den Abstand zwischen Motiv und Hintergrund an, um Low Key zu dosieren.</p></article><article class="article-card"><p class="eyebrow">Direkt loslegen</p><h2>Lade das Boudoir-Preset und passe es an deine Bildwelt an.</h2><p>Starte von einer bestehenden Basis, ändere den Hintergrund, das Mobiliar oder die Kameraposition und drucke den finalen Plan vor der Session.</p><p><a class="button-link primary" href="app.html?preset=boudoir-parabolic">Boudoir-Setup testen</a></p></article>`
  },
  footerCopy: "LITE Studio · Boudoir-Studioplan und Boudoir-Fotosetup."
};

window.SitePublicCopy.de.pages.interviewLighting = {
  meta: {
    title: "Interview-Lighting-Diagram | Video-Studio-Setup",
    description: "So bereitest du ein Interview-Lighting-Diagram im Studio mit Kamera, Stuhl, Keylight, Fill, Separation, Monitor und Wegen vor.",
    ogTitle: "Interview-Lighting-Diagram | LITE Studio",
    ogDescription: "Ein einfacher Plan für ein Studio-Interview mit Kamera, LEDs, Motiv, Hintergrund und Crew-Wegen.",
    twitterTitle: "Interview-Lighting-Diagram | LITE Studio",
    twitterDescription: "Eine klare Video-Studio-Basis für Interviews, gefilmte Podcasts und Corporate-Content."
  },
  topCopy: "Vorbereitung eines Studio-Interviews: Kamera, Licht, Sitz, Kontrolle und ein gut lesbarer Aufbau.",
  brandTagline: "Video-Interview",
  navItems: ["home", "app", "guide", "presets", "faq"],
  footerItems: ["home", "app", "presets", "faq"],
  sections: {
    heroCopyContent: `<p class="eyebrow">Lighting Diagram</p><h1>So planst du ein klares Interview-Lighting-Diagram für einen schnellen Studio-Dreh.</h1><p>Bei Interviews muss das Diagramm Logistik und Licht zugleich zeigen. Kameraposition, Stuhl, LED-Panels, Monitor und Laufwege des Teams sind genauso wichtig wie die Qualität des Keylights.</p><div class="hero-actions"><a class="button-link primary" href="app.html?preset=interview-led">Interview-Preset öffnen</a><a class="button-link secondary" href="guide.html">Methode ansehen</a></div><div class="hero-points"><div class="point-chip"><strong>Kamera + Motiv</strong>Der Plan macht Hauptachse und Aufnahmedistanz sofort klar.</div><div class="point-chip"><strong>2-Punkt-LED-Basis</strong>Eine effiziente Grundlage für ein sauberes Studio-Interview, das schnell aufgebaut ist.</div><div class="point-chip"><strong>Separation</strong>Ergänze Tube oder Panel für Konturlicht und mehr Tiefe.</div><div class="point-chip"><strong>Team-Workflow</strong>Das Set wird leichter zu briefen und zu reproduzieren.</div></div>`,
    heroVisualContent: `<figure><img src="docs/screenshots/studio-video.png" alt="In LITE Studio vorbereitetes Interview-Lighting-Diagram"><figcaption class="hero-caption">Beispiel für ein Video-Interview-Setup mit Kamera, LED-Panels, Sitz und Set-Kontrolle.</figcaption></figure>`,
    firstGridContent: `<article class="article-card"><p class="eyebrow">1. Die Achse festlegen</p><h2>Die Kameraposition bestimmt die Lesbarkeit des ganzen Plans.</h2><p>Bevor du über Licht sprichst, lege Kameraachse, Blickrichtung und Sitzposition fest. Diese Entscheidungen bestimmen, wo LEDs, Hintergrund und Separation sitzen müssen.</p></article><article class="article-card"><p class="eyebrow">2. Einfach bleiben</p><h2>Eine 2-Punkt-LED-Basis deckt schon viele Situationen ab.</h2><p>Ein weiches Keylight, ein Fill oder zweites Panel und dann eine kleine Separation reichen für viele Interviews. Das Diagramm macht diese Basis leicht reproduzierbar.</p></article><article class="article-card"><p class="eyebrow">3. Das ganze Set zeigen</p><h2>Monitor, Tether, Laufwege und freie Zonen gehören mit in den Plan.</h2><p>Bei Interviews sollte der Plan sowohl Kamerateam als auch Produktion helfen. Monitor, Zugänge und freie Zonen machen das Dokument wirklich einsatzbereit.</p></article>`,
    secondGridContent: `<article class="article-card"><p class="eyebrow">Für wen</p><h2>Interviews, Video-Podcasts, BTS und Corporate-Content.</h2><p>Diese Seite richtet sich an leichte Studio-Produktionen, Unternehmenskommunikation, YouTube-Interviews und gefilmte Podcast-Setups.</p></article><article class="article-card"><p class="eyebrow">Licht sehen</p><h2>Prüfe Hauptlicht und Trennung vor dem Dreh.</h2><p>Die Vorschau zeigt das Gesicht aus Sicht der Kamera, mit Hauptlicht, Aufhellung und Trennung. Licht prüft, dass der Hintergrund auf dem gewünschten Niveau bleibt, ohne Hotspots.</p></article><article class="article-card"><p class="eyebrow">Direkt loslegen</p><h2>Lade die Interview-Basis und passe sie an deinen Dreh an.</h2><p>Verändere die Kameradistanz, die Panels, den Hintergrund oder die Separation und drucke den Plan vor dem Aufbau.</p><p><a class="button-link primary" href="app.html?preset=interview-led">Interview-Setup testen</a></p></article>`
  },
  footerCopy: "LITE Studio · Interview-Lighting-Diagram und Video-Studio-Setup."
};
