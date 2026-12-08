// Textes des pages « Mentions légales » et « Confidentialité » (site et appli Android), en cinq langues.
// Rédigés d'après ce que fait réellement le code (décembre 2026) : à relire si le site ou l'appli
// se mettent à collecter des données, à afficher de la publicité ou à vendre quelque chose.
// Éditeur : particulier non professionnel (loi n° 2004-575 du 21 juin 2004, art. 6-III-2) ; son identité
// est connue de l'hébergeur. Si l'appli est vendue par une entreprise, ajouter raison sociale et SIRET.

const HOST = {
  name: "LWS (Ligne Web Services), SAS",
  address: "2 rue Jules Ferry, 88190 Golbey, France",
  phone: "+33 1 77 62 30 03",
  registry: "RCS Épinal 851 993 683"
};
const CONTACT = "https://github.com/rangornrar/Studio-Planner/issues";
const UPDATED = { fr: "8 décembre 2026", en: "December 8, 2026", es: "8 de diciembre de 2026", de: "8. Dezember 2026", ar: "8 ديسمبر 2026" };

function hostBlock(labels) {
  return `<ul><li>${HOST.name}</li><li>${HOST.address}</li><li>${labels.phone} : ${HOST.phone}</li><li>${HOST.registry}</li></ul>`;
}

export const LEGAL_LINKS = {
  fr: { legal: "Mentions légales", privacy: "Confidentialité" },
  en: { legal: "Legal notice", privacy: "Privacy" },
  es: { legal: "Aviso legal", privacy: "Privacidad" },
  de: { legal: "Impressum", privacy: "Datenschutz" },
  ar: { legal: "إشعار قانوني", privacy: "الخصوصية" }
};

export const LEGAL_PAGES = {
  fr: {
    legal: {
      title: "Mentions légales | LITE Studio",
      description: "Éditeur, hébergeur et conditions d'utilisation du site LITE Studio et de l'application Android.",
      eyebrow: "Mentions légales",
      h1: "Qui publie LITE Studio",
      intro: `Mise à jour : ${UPDATED.fr}.`,
      sections: [
        ["Éditeur", `<p>LITE Studio (site lumierestudio.archi-it.fr et application Android) est publié par un particulier, à titre non professionnel. Conformément à l'article 6-III-2 de la loi n° 2004-575 du 21 juin 2004, son identité est connue de l'hébergeur. Directeur de la publication : l'éditeur.</p><p>Contact : <a href="${CONTACT}">ouvrir une demande sur GitHub</a>.</p>`],
        ["Hébergeur", hostBlock({ phone: "Téléphone" })],
        ["Utilisation", "<p>Le site et l'application sont gratuits, sans compte et sans publicité. Les plans, presets et rendus sont des aides à la préparation : ils ne remplacent ni les consignes de sécurité du matériel ni le contrôle sur le plateau.</p>"],
        ["Propriété et licences", `<p>Les textes, le code et les visuels de LITE Studio appartiennent à leur auteur, sauf mention contraire. La tête 3D de la vue Rendu vient de MakeHuman (CC0, domaine public) ; la bibliothèque three.js est sous licence MIT ; les polices Inter et Bricolage Grotesque sous SIL Open Font License 1.1. Détails : <a href="https://github.com/rangornrar/Studio-Planner">dépôt du projet</a>.</p>`],
        ["Confidentialité", `<p>Voir la page <a href="confidentialite.html">Confidentialité</a> : aucune donnée personnelle n'est collectée.</p>`]
      ]
    },
    privacy: {
      title: "Confidentialité | LITE Studio",
      description: "LITE Studio ne collecte aucune donnée personnelle : plans enregistrés sur votre appareil, aucun cookie, aucune mesure d'audience.",
      eyebrow: "Confidentialité",
      h1: "Vos plans restent sur votre appareil",
      intro: `LITE Studio ne collecte, ne vend et ne partage aucune donnée personnelle. Mise à jour : ${UPDATED.fr}.`,
      sections: [
        ["Site web", "<p>Vos plans, préférences et réglages sont enregistrés dans votre navigateur (stockage local). Ils ne sont envoyés à aucun serveur. Le site n'utilise ni cookie, ni mesure d'audience, ni publicité, et les polices sont servies par le site lui-même.</p><p>Comme tout hébergeur, LWS enregistre des journaux techniques (adresse IP, page demandée, date) pour la sécurité du service, selon sa propre politique.</p>"],
        ["Application Android", "<p>L'application fonctionne sans Internet : elle ne déclare pas l'autorisation d'accès au réseau. Vos plans sont dans un fichier privé de l'application. La sauvegarde Android de Google peut les copier dans votre compte, selon vos réglages du téléphone.</p><p>L'appareil photo n'est demandé qu'au premier usage de la réalité augmentée ou de la photo de référence. Les images restent sur le téléphone ; les données de localisation (EXIF) des photos de référence sont retirées.</p>"],
        ["Partage", "<p>Un plan ne quitte votre appareil que si vous le partagez vous-même (lien, fichier, PDF, image), par l'application de votre choix.</p>"],
        ["Liens externes", "<p>Les liens vers GitHub et Ko-fi ouvrent ces services, qui appliquent leur propre politique de confidentialité.</p>"],
        ["Vos droits", `<p>Aucune donnée personnelle n'étant collectée, il n'y a rien à consulter ni à effacer chez l'éditeur. Pour effacer vos plans, videz les données du site dans votre navigateur ou désinstallez l'application. Question : <a href="${CONTACT}">ouvrir une demande sur GitHub</a>. Vous pouvez aussi saisir la CNIL (cnil.fr).</p>`]
      ]
    }
  },
  en: {
    legal: {
      title: "Legal notice | LITE Studio",
      description: "Publisher, host and terms of use of the LITE Studio website and Android app.",
      eyebrow: "Legal notice",
      h1: "Who publishes LITE Studio",
      intro: `Updated ${UPDATED.en}.`,
      sections: [
        ["Publisher", `<p>LITE Studio (lumierestudio.archi-it.fr and the Android app) is published by a private individual, on a non-commercial basis. Under article 6-III-2 of French law no. 2004-575 of June 21, 2004, the publisher's identity is known to the host. Publication director: the publisher.</p><p>Contact: <a href="${CONTACT}">open an issue on GitHub</a>.</p>`],
        ["Host", hostBlock({ phone: "Phone" })],
        ["Use", "<p>The website and app are free, with no account and no ads. Plans, presets and renders help you prepare: they do not replace the safety instructions of your gear or checks on set.</p>"],
        ["Ownership and licences", `<p>LITE Studio's texts, code and visuals belong to their author unless stated otherwise. The 3D head of the Render view comes from MakeHuman (CC0, public domain); three.js is under the MIT License; the Inter and Bricolage Grotesque fonts under the SIL Open Font License 1.1. Details: <a href="https://github.com/rangornrar/Studio-Planner">project repository</a>.</p>`],
        ["Privacy", `<p>See the <a href="confidentialite.html">Privacy</a> page: no personal data is collected.</p>`]
      ]
    },
    privacy: {
      title: "Privacy | LITE Studio",
      description: "LITE Studio collects no personal data: plans stay on your device, no cookies, no analytics.",
      eyebrow: "Privacy",
      h1: "Your plans stay on your device",
      intro: `LITE Studio collects, sells and shares no personal data. Updated ${UPDATED.en}.`,
      sections: [
        ["Website", "<p>Your plans, preferences and settings are stored in your browser (local storage). They are not sent to any server. The site uses no cookies, no analytics and no ads, and fonts are served by the site itself.</p><p>Like any host, LWS keeps technical logs (IP address, requested page, date) for security, under its own policy.</p>"],
        ["Android app", "<p>The app works offline: it does not declare the network permission. Your plans live in a private app file. Google's Android backup may copy them to your account, depending on your phone settings.</p><p>The camera is requested only the first time you use augmented reality or the reference photo. Images stay on the phone; location data (EXIF) is removed from reference photos.</p>"],
        ["Sharing", "<p>A plan only leaves your device if you share it yourself (link, file, PDF, image) with the app of your choice.</p>"],
        ["External links", "<p>Links to GitHub and Ko-fi open those services, which apply their own privacy policies.</p>"],
        ["Your rights", `<p>Since no personal data is collected, there is nothing to access or delete on the publisher's side. To delete your plans, clear the site's data in your browser or uninstall the app. Questions: <a href="${CONTACT}">open an issue on GitHub</a>. You may also contact the French data protection authority (CNIL, cnil.fr).</p>`]
      ]
    }
  },
  es: {
    legal: {
      title: "Aviso legal | LITE Studio",
      description: "Editor, alojamiento y condiciones de uso del sitio LITE Studio y de la app Android.",
      eyebrow: "Aviso legal",
      h1: "Quién publica LITE Studio",
      intro: `Actualizado el ${UPDATED.es}.`,
      sections: [
        ["Editor", `<p>LITE Studio (lumierestudio.archi-it.fr y la app Android) lo publica un particular, sin fines profesionales. Según el artículo 6-III-2 de la ley francesa n.º 2004-575 del 21 de junio de 2004, su identidad la conoce el proveedor de alojamiento. Director de la publicación: el editor.</p><p>Contacto: <a href="${CONTACT}">abrir una solicitud en GitHub</a>.</p>`],
        ["Alojamiento", hostBlock({ phone: "Teléfono" })],
        ["Uso", "<p>El sitio y la app son gratuitos, sin cuenta y sin publicidad. Los planos, presets y renders ayudan a preparar: no sustituyen las instrucciones de seguridad del equipo ni la comprobación en el plató.</p>"],
        ["Propiedad y licencias", `<p>Los textos, el código y los visuales de LITE Studio pertenecen a su autor, salvo indicación contraria. La cabeza 3D de la vista Render procede de MakeHuman (CC0, dominio público); three.js está bajo licencia MIT; las tipografías Inter y Bricolage Grotesque bajo SIL Open Font License 1.1. Detalles: <a href="https://github.com/rangornrar/Studio-Planner">repositorio del proyecto</a>.</p>`],
        ["Privacidad", `<p>Consulte la página <a href="confidentialite.html">Privacidad</a>: no se recoge ningún dato personal.</p>`]
      ]
    },
    privacy: {
      title: "Privacidad | LITE Studio",
      description: "LITE Studio no recoge ningún dato personal: los planos se quedan en su dispositivo, sin cookies ni medición de audiencia.",
      eyebrow: "Privacidad",
      h1: "Sus planos se quedan en su dispositivo",
      intro: `LITE Studio no recoge, vende ni comparte ningún dato personal. Actualizado el ${UPDATED.es}.`,
      sections: [
        ["Sitio web", "<p>Sus planos, preferencias y ajustes se guardan en su navegador (almacenamiento local). No se envían a ningún servidor. El sitio no usa cookies, ni medición de audiencia, ni publicidad, y las tipografías las sirve el propio sitio.</p><p>Como cualquier alojamiento, LWS guarda registros técnicos (dirección IP, página, fecha) por seguridad, según su propia política.</p>"],
        ["App Android", "<p>La app funciona sin Internet: no declara el permiso de acceso a la red. Sus planos están en un archivo privado de la app. La copia de seguridad de Android de Google puede copiarlos en su cuenta, según los ajustes del teléfono.</p><p>La cámara solo se pide la primera vez que usa la realidad aumentada o la foto de referencia. Las imágenes se quedan en el teléfono; se eliminan los datos de ubicación (EXIF) de las fotos de referencia.</p>"],
        ["Compartir", "<p>Un plano solo sale de su dispositivo si usted lo comparte (enlace, archivo, PDF, imagen) con la app que elija.</p>"],
        ["Enlaces externos", "<p>Los enlaces a GitHub y Ko-fi abren esos servicios, que aplican su propia política de privacidad.</p>"],
        ["Sus derechos", `<p>Como no se recoge ningún dato personal, no hay nada que consultar ni borrar por parte del editor. Para borrar sus planos, elimine los datos del sitio en su navegador o desinstale la app. Preguntas: <a href="${CONTACT}">abrir una solicitud en GitHub</a>. También puede dirigirse a la CNIL (cnil.fr).</p>`]
      ]
    }
  },
  de: {
    legal: {
      title: "Impressum | LITE Studio",
      description: "Herausgeber, Hosting und Nutzungsbedingungen der Website LITE Studio und der Android-App.",
      eyebrow: "Impressum",
      h1: "Wer LITE Studio veröffentlicht",
      intro: `Stand: ${UPDATED.de}.`,
      sections: [
        ["Herausgeber", `<p>LITE Studio (lumierestudio.archi-it.fr und die Android-App) wird von einer Privatperson ohne gewerblichen Zweck veröffentlicht. Nach Artikel 6-III-2 des französischen Gesetzes Nr. 2004-575 vom 21. Juni 2004 ist die Identität dem Hosting-Anbieter bekannt. Verantwortlich für den Inhalt: der Herausgeber.</p><p>Kontakt: <a href="${CONTACT}">Anfrage auf GitHub stellen</a>.</p>`],
        ["Hosting", hostBlock({ phone: "Telefon" })],
        ["Nutzung", "<p>Website und App sind kostenlos, ohne Konto und ohne Werbung. Pläne, Presets und Renderings helfen bei der Vorbereitung: Sie ersetzen weder die Sicherheitshinweise der Geräte noch die Kontrolle am Set.</p>"],
        ["Rechte und Lizenzen", `<p>Texte, Code und Bilder von LITE Studio gehören ihrem Autor, sofern nicht anders angegeben. Der 3D-Kopf der Render-Ansicht stammt aus MakeHuman (CC0, gemeinfrei); three.js steht unter der MIT-Lizenz; die Schriften Inter und Bricolage Grotesque unter der SIL Open Font License 1.1. Details: <a href="https://github.com/rangornrar/Studio-Planner">Projekt-Repository</a>.</p>`],
        ["Datenschutz", `<p>Siehe die Seite <a href="confidentialite.html">Datenschutz</a>: Es werden keine personenbezogenen Daten erhoben.</p>`]
      ]
    },
    privacy: {
      title: "Datenschutz | LITE Studio",
      description: "LITE Studio erhebt keine personenbezogenen Daten: Pläne bleiben auf Ihrem Gerät, keine Cookies, keine Reichweitenmessung.",
      eyebrow: "Datenschutz",
      h1: "Ihre Pläne bleiben auf Ihrem Gerät",
      intro: `LITE Studio erhebt, verkauft und teilt keine personenbezogenen Daten. Stand: ${UPDATED.de}.`,
      sections: [
        ["Website", "<p>Ihre Pläne, Einstellungen und Vorlieben werden in Ihrem Browser gespeichert (lokaler Speicher). Sie werden an keinen Server gesendet. Die Website verwendet keine Cookies, keine Reichweitenmessung und keine Werbung; die Schriften liefert die Website selbst aus.</p><p>Wie jeder Hosting-Anbieter speichert LWS technische Protokolle (IP-Adresse, aufgerufene Seite, Datum) zur Sicherheit, nach eigener Richtlinie.</p>"],
        ["Android-App", "<p>Die App funktioniert ohne Internet: Sie fordert keine Netzwerkberechtigung an. Ihre Pläne liegen in einer privaten Datei der App. Die Android-Sicherung von Google kann sie je nach Telefoneinstellungen in Ihr Konto kopieren.</p><p>Die Kamera wird erst bei der ersten Nutzung der erweiterten Realität oder des Referenzfotos angefragt. Bilder bleiben auf dem Telefon; Standortdaten (EXIF) werden aus Referenzfotos entfernt.</p>"],
        ["Teilen", "<p>Ein Plan verlässt Ihr Gerät nur, wenn Sie ihn selbst teilen (Link, Datei, PDF, Bild), mit der App Ihrer Wahl.</p>"],
        ["Externe Links", "<p>Links zu GitHub und Ko-fi öffnen diese Dienste, die ihre eigenen Datenschutzrichtlinien anwenden.</p>"],
        ["Ihre Rechte", `<p>Da keine personenbezogenen Daten erhoben werden, gibt es beim Herausgeber nichts einzusehen oder zu löschen. Um Ihre Pläne zu löschen, löschen Sie die Websitedaten in Ihrem Browser oder deinstallieren Sie die App. Fragen: <a href="${CONTACT}">Anfrage auf GitHub stellen</a>. Sie können sich auch an die französische Datenschutzbehörde CNIL (cnil.fr) wenden.</p>`]
      ]
    }
  },
  ar: {
    legal: {
      title: "إشعار قانوني | LITE Studio",
      description: "الناشر والاستضافة وشروط استخدام موقع LITE Studio وتطبيق أندرويد.",
      eyebrow: "إشعار قانوني",
      h1: "من ينشر LITE Studio",
      intro: `آخر تحديث: ${UPDATED.ar}.`,
      sections: [
        ["الناشر", `<p>ينشر LITE Studio (الموقع lumierestudio.archi-it.fr وتطبيق أندرويد) شخص بصفة فردية وغير مهنية. ووفقًا للمادة 6-III-2 من القانون الفرنسي رقم 2004-575 الصادر في 21 يونيو 2004، فإن هويته معروفة لدى مزوّد الاستضافة. مدير النشر: الناشر.</p><p>للتواصل: <a href="${CONTACT}">فتح طلب على GitHub</a>.</p>`],
        ["الاستضافة", hostBlock({ phone: "الهاتف" })],
        ["الاستخدام", "<p>الموقع والتطبيق مجانيان، بلا حساب وبلا إعلانات. المخططات والإعدادات الجاهزة والعروض تساعد على التحضير، ولا تغني عن تعليمات السلامة الخاصة بالمعدات ولا عن التحقق في موقع التصوير.</p>"],
        ["الملكية والتراخيص", `<p>النصوص والشيفرة والصور في LITE Studio ملك لمؤلفها ما لم يُذكر خلاف ذلك. الرأس ثلاثي الأبعاد في عرض النتيجة مأخوذ من MakeHuman (CC0، ملكية عامة)؛ ومكتبة three.js بترخيص MIT؛ والخطّان Inter وBricolage Grotesque بترخيص SIL Open Font License 1.1. التفاصيل: <a href="https://github.com/rangornrar/Studio-Planner">مستودع المشروع</a>.</p>`],
        ["الخصوصية", `<p>راجع صفحة <a href="confidentialite.html">الخصوصية</a>: لا تُجمع أي بيانات شخصية.</p>`]
      ]
    },
    privacy: {
      title: "الخصوصية | LITE Studio",
      description: "لا يجمع LITE Studio أي بيانات شخصية: تبقى المخططات على جهازك، بلا ملفات تعريف ارتباط وبلا قياس للزيارات.",
      eyebrow: "الخصوصية",
      h1: "مخططاتك تبقى على جهازك",
      intro: `لا يجمع LITE Studio أي بيانات شخصية ولا يبيعها ولا يشاركها. آخر تحديث: ${UPDATED.ar}.`,
      sections: [
        ["الموقع", "<p>تُحفظ مخططاتك وتفضيلاتك وإعداداتك في متصفحك (التخزين المحلي) ولا تُرسل إلى أي خادم. لا يستخدم الموقع ملفات تعريف الارتباط ولا قياس الزيارات ولا الإعلانات، والخطوط يقدّمها الموقع نفسه.</p><p>ككل مزوّد استضافة، تحتفظ LWS بسجلات تقنية (عنوان IP، الصفحة المطلوبة، التاريخ) لأغراض الأمان وفق سياستها الخاصة.</p>"],
        ["تطبيق أندرويد", "<p>يعمل التطبيق بلا إنترنت: فهو لا يطلب إذن الوصول إلى الشبكة. تُحفظ مخططاتك في ملف خاص بالتطبيق، وقد ينسخها النسخ الاحتياطي لأندرويد من Google إلى حسابك حسب إعدادات هاتفك.</p><p>لا تُطلب الكاميرا إلا عند أول استخدام للواقع المعزز أو للصورة المرجعية. تبقى الصور على الهاتف، وتُزال بيانات الموقع (EXIF) من الصور المرجعية.</p>"],
        ["المشاركة", "<p>لا يغادر المخطط جهازك إلا إذا شاركته بنفسك (رابط، ملف، PDF، صورة) عبر التطبيق الذي تختاره.</p>"],
        ["الروابط الخارجية", "<p>الروابط إلى GitHub وKo-fi تفتح هذه الخدمات، وهي تطبّق سياسات الخصوصية الخاصة بها.</p>"],
        ["حقوقك", `<p>بما أنه لا تُجمع أي بيانات شخصية، فلا يوجد لدى الناشر ما يمكن الاطلاع عليه أو حذفه. لحذف مخططاتك، امسح بيانات الموقع في متصفحك أو أزل التطبيق. للأسئلة: <a href="${CONTACT}">فتح طلب على GitHub</a>. ويمكنك أيضًا التوجّه إلى الهيئة الفرنسية لحماية البيانات CNIL (cnil.fr).</p>`]
      ]
    }
  }
};
