(() => {
  const placement = document.querySelector('[data-commercial]');
  if (!placement) return;
  const ad = placement.querySelector('[data-ad-slot]');
  let marketing = false;
  let analytics = false;
  // An approved consent adapter may dispatch this event. Silence means no consent.
  window.addEventListener('salarydecoded:consent', event => {
    marketing = event.detail?.marketing === true;
    analytics = event.detail?.analytics === true;
    if (ad) {
      ad.hidden = !marketing;
      if (!marketing) ad.replaceChildren();
      else window.dispatchEvent(new CustomEvent('salarydecoded:ad-slot', { detail: { slot: ad } }));
    }
  });
  placement.addEventListener('click', event => {
    if (analytics && placement.dataset.engagement === 'on' && event.target.closest('[data-commercial-link]')) {
      window.dispatchEvent(new CustomEvent('salarydecoded:commercial-engagement', { detail: { type: 'sponsored-link' } }));
    }
  });
})();
