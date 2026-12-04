function renderSitemap(routes, canonicalFor) {
  const urls = [...routes].map(canonicalFor);
  if (new Set(urls).size !== urls.length) throw new Error('The sitemap contains duplicate canonicals.');
  const items = urls.map(url => `  <url><loc>${url.replaceAll('&', '&amp;')}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
  if (urls.length > 50000 || Buffer.byteLength(xml) > 50 * 1024 * 1024) {
    throw new RangeError('Split the published URLs into separate sitemaps before publishing this inventory.');
  }
  return xml;
}

module.exports = { renderSitemap };
