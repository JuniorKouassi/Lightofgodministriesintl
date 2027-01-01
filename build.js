// Static site generator: node build.js
// Output: / (English), /de/ (German), /fr/ (French), each with the same six pages.
const fs = require('fs');
const path = require('path');

const LANGS = ['en', 'de', 'fr'];
const PAGES = [
  { id: 'home', slug: '', title: 'homeTitle', desc: 'homeDesc' },
  { id: 'about', slug: 'about', title: 'aboutTitle', desc: 'aboutDesc' },
  { id: 'gatherings', slug: 'gatherings', title: 'gathTitle', desc: 'gathDesc' },
  { id: 'preachings', slug: 'preachings', title: 'prTitle', desc: 'prDesc' },
  { id: 'visit', slug: 'visit', title: 'visitTitle', desc: 'visitDesc' },
  { id: 'departments', slug: 'departments', title: 'depTitle', desc: 'depDesc' },
  { id: 'give', slug: 'give', title: 'giveTitle', desc: 'giveDesc' },
  { id: 'legal', slug: 'legal', title: 'legalTitle', desc: 'legalDesc' }
];
// Public address of the site. Share previews need absolute URLs, so change this one line when a real domain is connected.
const SITE_URL = 'https://lightofgodministriesintl.kouassij019.workers.dev';
const SKIP = { en: 'Skip to content', de: 'Zum Inhalt springen', fr: 'Aller au contenu' };

const LINKS = {
  facebook: 'https://www.facebook.com/lightofgodwienerneustadt/',
  youtube: 'https://www.youtube.com/@TheLightofGodMinistriesWienerN',
  instagram: 'https://www.instagram.com/obakpolorosas',
  tiktok: 'https://www.tiktok.com/@the.light.of.god4',
  whatsappUrl: 'https://wa.me/436769465931',
  mapsPlace: 'https://maps.app.goo.gl/q8VCxmj5MTgP4SUw8'
};

// Giving details. Fill these in to show a bank-transfer card and/or an online-giving button on the Give page.
// While empty, the page shows only the "call or WhatsApp us" card (no details are invented).
const GIVE = { holder: 'The Light of God Ministries', iban: 'AT74 3200 0000 1342 0641', bic: 'RLNWATWW', reference: '', paymentLink: '' };

// Hero photos: assets/hero/NN.jpg (840x700), in the order they appear.
// The number says where the face is (share of the photo width), so it stays visible when the photo is a narrow pill.
const HERO_FOCUS = [.49, .41, .47, .49, .5, .51, .37, .5, .5, .5, .34, .5, .48, .47, .5, .425, .485, .48, .43, .35, .50, .41, .50, .47, .49];

const DEPT_ICONS = {
  music: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
  media: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 10.5l6-3.5v10l-6-3.5"/></svg>',
  kids: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.3 2.1 2 3.5 2s2.5-.7 3.5-2"/><circle cx="9" cy="10" r=".6" fill="currentColor"/><circle cx="15" cy="10" r=".6" fill="currentColor"/></svg>'
};

// Department photos live in assets/departments/<slug>/NN.jpg (full size) and t-NN.jpg (thumbnail).
// cover = which photo shows on the department card; count = number of photos (0 = no gallery page yet).
const DEPT_SLUG = { music: 'choir', media: 'media', kids: 'kids' };
const DEPT_MEDIA = { choir: { cover: 4, count: 4 }, kids: { cover: 8, count: 14 }, media: { cover: 1, count: 0 } };
const DEPT_PAGES = Object.entries(DEPT_MEDIA).filter(([, m]) => m.count > 0)
  .map(([slug]) => ({ id: 'department', slug: 'departments/' + slug, dept: slug, parent: 'departments' }));
const pad2 = n => String(n).padStart(2, '0');

// Online payment links. Leave empty until the accounts exist: the buttons then show "Available soon".
// stripe = one Stripe Payment Link per gift type (the donor confirms the amount on Stripe's page).
// paypalMe = the PayPal.Me username; the chosen amount is added to the link automatically.
// Online Bible study meeting (from the flyer). Shown on the Monday card.
const MEETING = { id: '251 603 2231', code: 'RDH2Xu' };

const PAY = { currency: 'EUR', presets: [10, 20, 50, 100], stripe: { ordinary: '', tithes: '', samaritan: '' }, paypalMe: '' };
const PAY_ON = !!(PAY.paypalMe || Object.values(PAY.stripe).some(Boolean));
const attrEsc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

const ICONS = {
  Facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-.9.4-1.7 1.8-1.7H17V3.8c-.3 0-1.3-.2-2.5-.2-2.6 0-4.3 1.6-4.3 4.4v2.5H7.4v3.3h2.8V22z"/></svg>',
  Instagram: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
  YouTube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3z"/></svg>',
  TikTok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.5 2h3.4c.2 1.700 1.400 3.400 3.600 3.600v3.400c-1.300 0-2.600-.4-3.700-1.100v6.300a5.700 5.700 0 1 1-5.700-5.700c.3 0 .6 0 .9.100v3.500a2.300 2.300 0 1 0 1.500 2.100z"/></svg>',
  WhatsApp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.100-1.100l-.3-.2-3 .8.8-2.900-.2-.3A8 8 0 1 1 12 20zm4.400-5.900c-.2-.1-1.400-.7-1.600-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1-.7-.3-2.200-.8-3.200-2.600-.1-.2 0-.3.1-.4l.4-.5c.1-.1.1-.3.2-.4 0-.1 0-.3 0-.4l-.7-1.700c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.6.6-.9 1.300-.9 2 .1 1 .5 2 1.100 2.800 1 1.500 2.300 2.600 3.800 3.200 1 .4 1.700.5 2.300.4.700-.1 1.600-.7 1.800-1.300.2-.6.2-1.100.1-1.200-.1-.1-.2-.2-.4-.3z"/></svg>',
  Google: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>'
};
const SOCIALS = [
  ['Facebook', LINKS.facebook, 'fb'], ['Instagram', LINKS.instagram, 'ig'], ['YouTube', LINKS.youtube, 'yt'],
  ['TikTok', LINKS.tiktok, 'tt'], ['WhatsApp', LINKS.whatsappUrl, 'wa']
];

const FLAGS = {
  en: { name: 'English', svg: '<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" stroke-width="1.4"/><path d="M15 0V20M0 10H30" stroke="#fff" stroke-width="6"/><path d="M15 0V20M0 10H30" stroke="#C8102E" stroke-width="3.6"/></svg>' },
  de: { name: 'Deutsch', svg: '<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#000"/><rect y="6.67" width="30" height="6.67" fill="#DD0000"/><rect y="13.33" width="30" height="6.67" fill="#FFCE00"/></svg>' },
  fr: { name: 'Français', svg: '<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><rect width="10" height="20" fill="#0055A4"/><rect x="20" width="10" height="20" fill="#EF4135"/></svg>' }
};

// ---- YouTube: newest videos of the church channel (baked into the page; the worker keeps them fresh afterwards) ----
const YT_CHANNEL = 'UC7WvYHd-FKpB2IIH7Igz93A';
const YT_PAGE = 'https://www.youtube.com/@TheLightofGodMinistriesWienerN';
const VIDEOS_FILE = path.join(__dirname, 'src/data/videos.json');
let VIDEOS = [];
async function refreshVideos() {
  try {
    const r = await fetch('https://www.youtube.com/feeds/videos.xml?channel_id=' + YT_CHANNEL, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const xml = await r.text();
    const list = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m => {
      const e = m[1];
      const id = (e.match(/<yt:videoId>([^<]+)</) || [])[1];
      const title = (e.match(/<title>([^<]*)</) || [])[1] || '';
      const pub = (e.match(/<published>([^<]+)</) || [])[1] || '';
      const dm = title.match(/(\d{2})\/(\d{2})\/(\d{4})/);
      return { id, title, date: dm ? dm[3] + '-' + dm[2] + '-' + dm[1] : pub.slice(0, 10) };
    }).filter(v => v.id && /^[A-Za-z0-9_-]{11}$/.test(v.id));
    if (!list.length) throw new Error('empty feed');
    VIDEOS = list.slice(0, 12);
    fs.mkdirSync(path.dirname(VIDEOS_FILE), { recursive: true });
    fs.writeFileSync(VIDEOS_FILE, JSON.stringify(VIDEOS, null, 1), 'utf8');
    console.log('YouTube: ' + VIDEOS.length + ' videos, newest ' + VIDEOS[0].date);
  } catch (e) {
    try { VIDEOS = JSON.parse(fs.readFileSync(VIDEOS_FILE, 'utf8')); console.log('YouTube feed unavailable (' + e.message + '), using saved list of ' + VIDEOS.length); }
    catch (e2) { VIDEOS = []; console.log('YouTube: no video list available, the page shows a YouTube button instead'); }
  }
}
const LOCALES = { en: 'en-GB', de: 'de-AT', fr: 'fr-FR' };
const fmtDate = (iso, lang) => new Date(iso + 'T00:00:00Z').toLocaleDateString(LOCALES[lang], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const isServiceTitle = v => /\d{2}\/\d{2}\/\d{4}/.test(v.title);
const caption = (v, t, lang) => isServiceTitle(v) ? t.prServiceDate.replace('{date}', fmtDate(v.date, lang)) : v.title;
const PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
const SHARE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
function videoSection(t, lang, root) {
  const yt = '<svg class="yt-mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="4.5" width="21" height="15" rx="4.5" fill="#fff"/><path d="M10 9l5.5 3-5.5 3z" fill="#e00000"/></svg>';
  const allBtn = '<p class="more-yt"><a class="btn btn-youtube" href="' + YT_PAGE + '" target="_blank" rel="noopener">' + yt + t.prAll + '</a></p>';
  if (!VIDEOS.length) {
    return '    <section class="section" style="padding-bottom:1rem"><div class="wrap vid-wrap center"><p class="watch-text dark">' + t.prNoVideos + '</p>' + allBtn + '</div></section>';
  }
  const v0 = VIDEOS[0];
  const watch = id => 'https://www.youtube.com/watch?v=' + id;
  const shareHref = id => 'https://wa.me/?text=' + encodeURIComponent(t.prShareText + ' https://youtu.be/' + id);
  const cards = VIDEOS.slice(1, 7).map(v => `
          <a class="vcard" href="${watch(v.id)}" data-id="${v.id}" data-date="${v.date}" data-title="${v.title.replace(/"/g, '&quot;')}" target="_blank" rel="noopener">
            <div class="vthumb"><img src="${root}thumb/${v.id}.jpg?q=mq" alt="" width="320" height="180" loading="lazy"><i>${PLAY_SVG}</i></div>
            <div class="vmeta"><b>${fmtDate(v.date, lang)}</b><span>${isServiceTitle(v) ? t.prServiceDate.split(' · ')[0] : v.title}</span></div>
          </a>`).join('');
  return `    <section class="section" id="latest" style="padding-bottom:1rem">
      <div class="wrap vid-wrap">
        <div class="live-row" id="liveRow" hidden><span class="live"><i></i>${t.prLive}</span><span class="live-note">${t.prLiveNote}</span></div>
        <div class="vid-frame" id="vidFrame" data-embed-title="${t.ytPlayerTitle}" data-now-live="${t.prNowLive}" data-share-text="${t.prShareText}" data-all="${t.prServiceDate}">
          <div class="vid-stage">
            <img id="vidThumb" src="${root}thumb/${v0.id}.jpg" alt="" width="1280" height="720">
            <a class="vid-play" id="vidPlay" href="${watch(v0.id)}" target="_blank" rel="noopener" aria-label="${t.prPlay}">${PLAY_SVG}</a>
          </div>
          <div class="vid-cap"><small id="vidKicker">${t.prLatest}</small><strong id="vidCap">${caption(v0, t, lang)}</strong></div>
        </div>
        <div class="vid-bar">
          <p class="vid-privacy">${t.prPrivacy}</p>
          <a class="btn btn-whatsapp" id="shareBtn" href="${shareHref(v0.id)}" target="_blank" rel="noopener">${SHARE_SVG} ${t.prShare}</a>
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:0">
      <div class="wrap">
        <h2 class="sec-title">${t.prEarlier}</h2>
        <p class="swipe-hint">${t.prSwipe} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></p>
        <div class="vgrid" id="vGrid">${cards}
        </div>
        ${allBtn}
      </div>
    </section>`;
}

const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const layout = read('src/layout.html');
const pageSrc = Object.fromEntries(PAGES.map(p => [p.id, read(`src/pages/${p.id}.html`)]));
pageSrc.department = read('src/pages/department.html');

const dirOf = (lang, page) => (lang === 'en' ? '' : lang + '/') + (page.slug ? page.slug + '/' : '');
const depthOf = dir => dir.split('/').filter(Boolean).length;

function fill(tpl, vars, where) {
  return tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => {
    if (!(k in vars)) throw new Error(`Missing key "${k}" in ${where}`);
    return vars[k];
  });
}

function build() {
  // clean previous output
  for (const d of ['de', 'fr', 'about', 'gatherings', 'preachings', 'visit', 'legal', 'departments', 'give']) {
    fs.rmSync(path.join(__dirname, d), { recursive: true, force: true });
  }
  let count = 0;
  for (const lang of LANGS) {
    const t = require(`./src/i18n/${lang}.js`);
    for (const page of [...PAGES, ...DEPT_PAGES]) {
      const dir = dirOf(lang, page);
      const deptInfo = page.dept ? t.departments.find(x => DEPT_SLUG[x.icon] === page.dept) : null;
      const root = '../'.repeat(depthOf(dir));
      const href = (l, p) => root + dirOf(l, p) || './';
      const vars = { ...t, ...LINKS, siteUrl: SITE_URL, ogUrl: SITE_URL + '/' + dir, page: page.id, root, skip: SKIP[lang], pageTitle: deptInfo ? `${deptInfo.name} – ${t.depGalleryEyebrow} – The Light of God Ministries` : t[page.title], pageDesc: deptInfo ? `${deptInfo.text} – ${deptInfo.name}, The Light of God Ministries, Wiener Neustadt` : t[page.desc] };
      for (const p of PAGES) {
        vars['h' + p.id[0].toUpperCase() + p.id.slice(1)] = href(lang, p);
        vars['cur_' + p.id] = p.id === page.id ? ' aria-current="page"' : '';
      }
      if (page.parent) vars['cur_' + page.parent] = ' aria-current="page"';
      vars.langSwitch = LANGS.map(l => {
        const cur = l === lang;
        return `<a href="${href(l, page)}" lang="${l}" hreflang="${l}" title="${FLAGS[l].name}" aria-label="${FLAGS[l].name}"${cur ? ' aria-current="true"' : ''}>${FLAGS[l].svg}</a>`;
      }).join('');
      vars.socialIcons = SOCIALS.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener" aria-label="${n}">${ICONS[n]}</a>`).join('');
      vars.socialPills = SOCIALS.concat([['Google', LINKS.mapsPlace, 'map-link']])
        .map(([n, u, c]) => `<a class="social-link ${c}" href="${u}" target="_blank" rel="noopener">${ICONS[n]} ${n === 'Google' ? 'Google Maps' : n}</a>`).join('\n          ');
      vars.iconInstagram = ICONS.Instagram;
      vars.pSection = page.id === 'preachings' ? videoSection(t, lang, root) : '';
      const joinUrl = name => `${LINKS.whatsappUrl}?text=${encodeURIComponent(t.depWaMsg.replace('{name}', name))}`;
      vars.deptCards = '<div class="cards">' + t.departments.map(d => {
        const slug = DEPT_SLUG[d.icon], m = DEPT_MEDIA[slug];
        const hasGallery = m.count > 0;
        const cover = m.cover > 0
          ? `<div class="cover"><img src="${root}assets/departments/${slug}/t-${pad2(m.cover)}.jpg" alt="${d.name}" width="900" height="600" loading="lazy"></div>`
          : `<div class="cover ph" aria-hidden="true">${DEPT_ICONS[d.icon]}</div>`;
        const title = hasGallery ? `<a class="stretched" href="${root}${dirOf(lang, { slug: 'departments/' + slug })}">${d.name}</a>` : d.name;
        const more = hasGallery ? `<p class="dept-more">${t.depViewPhotos} →</p>` : '';
        return `
          <article class="card dept${hasGallery ? ' linked' : ''}">
            ${cover}
            <h3>${title}</h3>
            <p>${d.text}</p>
            ${more}
            <a class="btn btn-indigo btn-sm" href="${joinUrl(d.name)}" target="_blank" rel="noopener">${t.depJoin}</a>
          </article>`;
      }).join('') + '\n        </div>';
      if (deptInfo) {
        const slug = page.dept, m = DEPT_MEDIA[slug];
        vars.deptName = deptInfo.name;
        vars.deptText = deptInfo.text;
        vars.deptJoinUrl = joinUrl(deptInfo.name);
        vars.galleryGrid = '<ul class="gallery">' + Array.from({ length: m.count }, (_, i) => {
          const n = i + 1, alt = t.depPhotoAlt.replace('{name}', deptInfo.name).replace('{n}', n);
          return `
          <li><a href="${root}assets/departments/${slug}/${pad2(n)}.jpg" data-lightbox data-alt="${alt}"><img src="${root}assets/departments/${slug}/t-${pad2(n)}.jpg" alt="${alt}" width="900" height="600" loading="lazy"></a></li>`;
        }).join('') + '\n        </ul>';
      }
      // Search engines: the page's own address, its language versions, and (home page) the first image to fetch.
      const absUrl = l => SITE_URL + '/' + dirOf(l, page);
      vars.headLinks = `<link rel="canonical" href="${absUrl(lang)}">`
        + LANGS.map(l => `
  <link rel="alternate" hreflang="${l}" href="${absUrl(l)}">`).join('')
        + `
  <link rel="alternate" hreflang="x-default" href="${absUrl('en')}">`
        + (page.id === 'home' ? `
  <link rel="preload" as="image" href="${root}assets/hero/01.jpg" fetchpriority="high">` : '');
      // Structured data for Google: the church, its address, phone and weekly services (home and visit pages).
      vars.jsonLd = (page.id === 'home' || page.id === 'visit') ? '<script type="application/ld+json">' + JSON.stringify({
        '@context': 'https://schema.org', '@type': 'Church',
        name: 'The Light of God Ministries International', alternateName: 'Light of God Ministries Intl',
        url: absUrl(lang), logo: SITE_URL + '/assets/logo.png', image: SITE_URL + '/assets/share-preview.jpg',
        description: t[page.desc], inLanguage: lang, telephone: '+436769465931',
        address: { '@type': 'PostalAddress', streetAddress: 'Bräunlichgasse 24', postalCode: '2700', addressLocality: 'Wiener Neustadt', addressCountry: 'AT' },
        geo: { '@type': 'GeoCoordinates', latitude: 47.8055659, longitude: 16.2324733 },
        sameAs: [LINKS.facebook, LINKS.youtube, LINKS.instagram, LINKS.tiktok],
        openingHoursSpecification: [
          { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Sunday', opens: '10:00', closes: '12:30' },
          { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Wednesday', opens: '17:00', closes: '18:30' }
        ]
      }).replace(/</g, '\u003c') + '</script>' : '';
      vars.iconYoutubeButton = '<svg class="yt-mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="4.5" width="21" height="15" rx="4.5" fill="#fff"/><path d="M10 9l5.5 3-5.5 3z" fill="#e00000"/></svg>';
      vars.giveBankCard = GIVE.iban ? `<article class="card"><span class="day">${t.giveBankTitle}</span><h3>${GIVE.holder}</h3><dl class="bank"><dt>${t.giveIban}</dt><dd>${GIVE.iban}</dd>${GIVE.bic ? `<dt>${t.giveBic}</dt><dd>${GIVE.bic}</dd>` : ''}${GIVE.reference ? `<dt>${t.giveRef}</dt><dd>${GIVE.reference}</dd>` : ''}</dl></article>` : '';
      vars.giveLinkCard = GIVE.paymentLink ? `<article class="card featured"><span class="day">${t.giveEyebrow}</span><h3>${t.giveH1}</h3><p>${t.giveThanks}</p><a class="btn btn-gold" href="${GIVE.paymentLink}" target="_blank" rel="noopener">${t.giveLinkCta}</a></article>` : '';
      vars.iconTiktok = ICONS.TikTok;
      {
        const eur = n => (lang === 'en' ? '€' + n : n + ' €');
        const cfg = { currency: PAY.currency, stripe: PAY.stripe, paypalMe: PAY.paypalMe,
          bank: { holder: GIVE.holder, iban: GIVE.iban, bic: GIVE.bic },
          names: Object.fromEntries(t.giftTypes.map(g => [g.id, g.name])) };
        const types = t.giftTypes.map((g, i) => `
            <label class="gf-opt"><input type="radio" name="gf-type" value="${g.id}"><span class="gf-opt-body"><strong>${g.name}</strong><small>${g.text}</small></span></label>`).join('');
        const chips = PAY.presets.map(n => `
            <label class="gf-chip"><input type="radio" name="gf-amt" value="${n}"><span>${eur(n)}</span></label>`).join('');
        const bank = GIVE.iban ? `
            <button type="button" class="gf-method" data-m="bank" aria-expanded="false" aria-controls="gf-bank"><span class="gf-m-name">${t.gfBank}</span></button>` : '';
        vars.giveFlow = `<div class="gf" id="giveFlow" data-cfg="${attrEsc(JSON.stringify(cfg))}" data-err-type="${attrEsc(t.gfErrType)}" data-err-amount="${attrEsc(t.gfErrAmount)}" data-copied="${attrEsc(t.gfCopied)}" data-copy="${attrEsc(t.gfCopy)}" data-stripe-note="${attrEsc(t.gfStripeNote)}">
          <ol class="gf-steps" aria-hidden="true"><li data-s="1"><b>1</b> ${t.gfS1}</li><li data-s="2"><b>2</b> ${t.gfS2}</li><li data-s="3"><b>3</b> ${t.gfS3}</li></ol>
          <div class="gf-panel" data-step="1">
            <fieldset class="gf-fs"><legend><h3 tabindex="-1">${t.gfChooseType}</h3></legend><div class="gf-opts">${types}
            </div></fieldset>
            <p class="gf-err" role="alert"></p>
            <div class="gf-nav"><button type="button" class="btn btn-indigo" data-next>${t.gfNext}</button></div>
          </div>
          <div class="gf-panel" data-step="2" hidden>
            <fieldset class="gf-fs"><legend><h3 tabindex="-1">${t.gfChooseAmount}</h3></legend><div class="gf-chips">${chips}
            <label class="gf-chip"><input type="radio" name="gf-amt" value="other"><span>${t.gfOther}</span></label></div>
            <label class="gf-custom" hidden><span>${t.gfAmountLabel}</span><input type="number" id="gf-custom" min="1" step="any" inputmode="decimal" placeholder="0"></label></fieldset>
            <p class="gf-err" role="alert"></p>
            <div class="gf-nav"><button type="button" class="btn btn-outline" data-back>${t.gfBack}</button><button type="button" class="btn btn-indigo" data-next>${t.gfNext}</button></div>
          </div>
          <div class="gf-panel" data-step="3" hidden>
            <h3 tabindex="-1">${t.gfPayWith}</h3>
            <p class="gf-sum"><span>${t.gfSummary}:</span> <strong id="gf-sum"></strong></p>
            <div class="gf-methods">
              <a class="gf-method" data-m="card" target="_blank" rel="noopener"><span class="gf-m-name">${t.gfCard}<small>${t.gfCardSub}</small></span><span class="gf-soon">${t.gfSoon}</span></a>
              <a class="gf-method" data-m="paypal" target="_blank" rel="noopener"><span class="gf-m-name">${t.gfPaypal}</span><span class="gf-soon">${t.gfSoon}</span></a>${bank}
            </div>
            <p class="gf-note" id="gf-stripe-note" hidden>${t.gfStripeNote}</p>
            <div class="gf-bank" id="gf-bank" hidden>
              <p>${t.gfBankIntro}</p>
              <dl class="bank">
                <dt>${t.gfHolder}</dt><dd id="gf-holder"></dd>
                <dt>${t.giveIban}</dt><dd><span id="gf-iban"></span> <button type="button" class="gf-copy" data-copy-target="gf-iban">${t.gfCopy}</button></dd>
                ${GIVE.bic ? `<dt>${t.giveBic}</dt><dd id="gf-bic"></dd>` : ''}
                <dt>${t.giveRef}</dt><dd><span id="gf-ref"></span> <button type="button" class="gf-copy" data-copy-target="gf-ref">${t.gfCopy}</button></dd>
              </dl>
            </div>
            <p class="gf-note">${t.gfSecure}</p>
            <div class="gf-nav"><button type="button" class="btn btn-outline" data-back>${t.gfBack}</button></div>
          </div>
        </div>`;
        if (PAY_ON) vars.legalBody = t.legalBody.replace(/<\/ul>\s*$/, '<li>' + t.legalPay + '</li></ul>');
      }
      vars.i18nJson = JSON.stringify(t.js).replace(/</g, '\\u003c');

      const meet = s => s.online ? `
            <dl class="meet"><dt>${t.meetId}</dt><dd>${MEETING.id}</dd><dt>${t.meetCode}</dt><dd>${MEETING.code}</dd></dl>` : '';
      const svc = [
        { day: t.dayMon, name: t.svcBible, time: '17:30 – 19:00', text: t.svcBibleText, online: true },
        { day: t.dayWed, name: t.svcPrayer, time: '17:00 – 18:30', text: t.svcPrayerText },
        { day: t.daySun, name: t.svcService, time: '10:00 – 12:30', text: t.svcServiceText, featured: true }
      ];
      vars.serviceCards = '<div class="cards">' + svc.map(s => `
          <article class="card${s.featured ? ' featured' : ''}">
            <span class="day">${s.day}</span>
            <h3>${s.name}</h3>
            <p class="time">${s.time}</p>
            <p>${s.text}</p>${meet(s)}
            ${s.online
              ? `<a class="link" href="${LINKS.whatsappUrl}" target="_blank" rel="noopener">${t.askLink}</a>`
              : `<a class="link" href="${LINKS.mapsPlace}" target="_blank" rel="noopener">Bräunlichgasse 24 →</a>`}
          </article>`).join('') + '\n        </div>';
      vars.serviceCardsDetailed = '<div class="cards">' + svc.map(s => `
          <article class="card${s.featured ? ' featured' : ''}">
            <span class="day">${s.day}</span>
            <h3>${s.name}</h3>
            <p class="time">${s.time}</p>
            <p>${s.text}</p>${meet(s)}
            <p class="where-line">${s.online ? t.gathOnline : `<a href="${LINKS.mapsPlace}" target="_blank" rel="noopener">Bräunlichgasse 24</a>`}</p>
            ${s.online ? `<a class="link" href="${LINKS.whatsappUrl}" target="_blank" rel="noopener">${t.askLink}</a>` : ''}
          </article>`).join('') + '\n        </div>';

      // Home hero: photo row (main.js moves it), floating lights, running line of service times
      if (page.id === 'home') {
        const total = HERO_FOCUS.length;
        vars.heroRow = `<div class="hero-row" id="heroRow" role="group" aria-label="${attrEsc(t.heroPhotos)}">` + HERO_FOCUS.map((focus, i) => {
          const src = `${root}assets/hero/${pad2(i + 1)}.jpg`;
          return `
          <button type="button" data-focus="${focus}" aria-label="${attrEsc(t.heroPhotoShow.replace('{n}', i + 1).replace('{total}', total))}"><img ${i ? 'data-src' : 'src'}="${src}" alt="" width="840" height="700"></button>`;
        }).join('') + '\n        </div>';
        vars.heroDust = '<div class="hero-dust" aria-hidden="true">' + Array.from({ length: 16 }, (_, i) => {
          const s = 2 + i % 3;
          return `<i style="left:${(i * 37) % 100}%;top:${45 + (i * 23) % 55}%;width:${s}px;height:${s}px;animation-duration:${9 + i % 7}s;animation-delay:-${(i * 1.7).toFixed(1)}s"></i>`;
        }).join('') + '</div>';
        const line = [svc[2], svc[1], svc[0]].map(s => `${s.day}: ${s.name}, ${s.time}`).concat('Bräunlichgasse 24, 2700 Wiener Neustadt').map(x => `<span>${x}</span>`).join('');
        vars.heroTicker = `<div class="hero-tick"><div class="hero-tick-in"><p>${line}</p>` + `<p aria-hidden="true">${line}</p>`.repeat(3) + '</div></div>';
      }

      // resolve nested placeholders (page content may contain {{...}} from vars) in two passes
      const where = `${lang}/${page.id}`;
      let content = fill(pageSrc[page.id], vars, where);
      content = fill(content, vars, where);
      const html = fill(layout, { ...vars, content }, where);
      const out = path.join(__dirname, dir, 'index.html');
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, html, 'utf8');
      count++;
    }
  }
  // sitemap.xml, robots.txt and the 404 page (written next to index.html at the site root)
  const today = new Date().toISOString().slice(0, 10);
  const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + [...PAGES, ...DEPT_PAGES].flatMap(page => LANGS.map(l => {
      const alternates = LANGS.map(a => `    <xhtml:link rel="alternate" hreflang="${a}" href="${SITE_URL}/${dirOf(a, page)}"/>`).join('\n')
        + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/${dirOf('en', page)}"/>`;
      return `  <url>\n    <loc>${SITE_URL}/${dirOf(l, page)}</loc>\n    <lastmod>${today}</lastmod>\n${alternates}\n  </url>`;
    })).join('\n') + '\n</urlset>\n';
  fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), sitemap, 'utf8');
  fs.writeFileSync(path.join(__dirname, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /api/
Disallow: /thumb/

Sitemap: ${SITE_URL}/sitemap.xml
`, 'utf8');
  const notFound = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Page not found | The Light of God Ministries</title>
  <link rel="icon" href="/assets/logo-96.png">
  <link rel="stylesheet" href="/css/fonts.css">
  <link rel="stylesheet" href="/css/style.css">
</head>
<body>
  <main id="main" class="wrap" style="padding:96px 0;text-align:center">
    <img src="/assets/logo-96.png" alt="" width="64" height="64">
    <h1>Page not found</h1>
    <p>Diese Seite gibt es nicht. · Cette page n'existe pas.</p>
    <p><a class="btn btn-gold" href="/">English</a> <a class="btn btn-gold" href="/de/">Deutsch</a> <a class="btn btn-gold" href="/fr/">Français</a></p>
  </main>
</body>
</html>
`;
  fs.writeFileSync(path.join(__dirname, '404.html'), notFound, 'utf8');
  console.log(`Built ${count} pages`);
}
(async () => { await refreshVideos(); build(); })();
