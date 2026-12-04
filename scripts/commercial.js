// Enabling a placement requires a separate hosting, provider and privacy review.
const config = {
  enabled: false,
  ads: false,
  affiliates: false,
  engagement: false,
  offers: []
};

function escape(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function placements(route, settings = config) {
  if (!settings.enabled || !/^(uk|us|tools)\//.test(route)) return '';
  const candidates = settings.affiliates ? settings.offers.filter(offer => offer.route === route) : [];
  const offers = candidates.map(offer => {
    if (new URL(offer.url).protocol !== 'https:') throw new Error('Sponsored URLs must use HTTPS');
    return `<li><a href="${escape(offer.url)}" rel="sponsored noopener" data-commercial-link>${escape(offer.label)}</a></li>`;
  });
  if (!offers.length && !settings.ads) return '';
  return `<aside class="section commercial" aria-label="Commercial resources" data-commercial data-engagement="${settings.engagement ? 'on' : 'off'}">
    ${settings.ads ? '<div class="commercial-ad"><div data-ad-slot hidden aria-label="Advertisement"></div></div>' : ''}
    ${offers.length ? '<h2>Sponsored resources</h2><p>SalaryDecoded may receive a commission from these links. Sponsorship does not change the calculations.</p><ul>' + offers.join('') + '</ul>' : ''}
  </aside>`;
}

module.exports = { placements };
