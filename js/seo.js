/* Bongo Vibes Blog SEO helpers. Uses the live hosting origin; no domain is hard-coded. */
(() => {
  const origin = location.origin;
  const canonicalPath = location.pathname.replace(/index\.html$/, '') || '/';
  const canonical = origin + canonicalPath;
  const setMeta = (key, value, attr = 'name') => {
    if (!value) return;
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
    el.setAttribute('content', String(value).slice(0, 300));
  };
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
  link.href = canonical;
  const title = document.title || 'Bongo Vibes Blog | Habari, Burudani na Maisha';
  const description = document.querySelector('meta[name="description"]')?.content || 'Habari za Tanzania na dunia, muziki, burudani, michezo, biashara na teknolojia.';
  setMeta('og:type', 'website', 'property');
  setMeta('og:title', title, 'property');
  setMeta('og:description', description, 'property');
  setMeta('og:url', canonical, 'property');
  setMeta('twitter:card', 'summary_large_image');
  setMeta('twitter:title', title);
  setMeta('twitter:description', description);
  if (!document.getElementById('bvb-site-schema')) {
    const schema = {
      '@context': 'https://schema.org', '@type': 'WebSite', name: 'Bongo Vibes Blog',
      url: origin + '/', inLanguage: ['sw', 'en'],
      description,
      publisher: { '@type': 'Organization', name: 'Bongo Vibes Blog', url: origin + '/', address: { '@type': 'PostalAddress', addressCountry: 'TZ' } }
    };
    const script = document.createElement('script'); script.id = 'bvb-site-schema'; script.type = 'application/ld+json'; script.textContent = JSON.stringify(schema); document.head.appendChild(script);
  }
})();
