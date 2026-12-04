function renderSitemap(routes, canonicalFor, meaningfulUpdates = {}) {
  const list = [...routes];
  const urls = list.map(canonicalFor);
  if (new Set(urls).size !== urls.length) throw new Error('The sitemap contains duplicate canonicals.');
  const items = list.map((route, index) => {
    const date = Object.hasOwn(meaningfulUpdates, route) ? meaningfulUpdates[route] : undefined;
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Invalid sitemap lastmod: ' + date);
    return `  <url><loc>${urls[index].replaceAll('&', '&amp;')}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`;
  }).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
  if (urls.length > 50000 || Buffer.byteLength(xml) > 50 * 1024 * 1024) {
    throw new RangeError('Split the published URLs into separate sitemaps before publishing this inventory.');
  }
  return xml;
}

function renderIndex(segments, site) {
  const items = [...segments].sort().map(segment => `  <sitemap><loc>${site}/sitemaps/${segment}.xml</loc></sitemap>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join('\n')}\n</sitemapindex>\n`;
}

module.exports = { renderSitemap, renderIndex };
