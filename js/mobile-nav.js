document.querySelectorAll('[data-mobile-nav-toggle]').forEach(toggle => {
  const panelId = toggle.getAttribute('aria-controls');
  const panel = panelId ? document.getElementById(panelId) : null;
  const icon = toggle.querySelector('[data-mobile-nav-icon]');

  if (!panel || !icon) {
    throw new Error('The mobile navigation toggle requires a linked panel and icon.');
  }

  panel.classList.remove('flex');
  panel.classList.add('hidden');
  toggle.classList.remove('hidden');
  toggle.classList.add('inline-flex');

  function setExpanded(expanded) {
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Close navigation menu' : 'Open navigation menu');
    panel.classList.toggle('hidden', !expanded);
    panel.classList.toggle('flex', expanded);
    icon.setAttribute('d', expanded ? 'M6 6l12 12M18 6L6 18' : 'M4 6h16M4 12h16M4 18h16');
  }

  toggle.addEventListener('click', () => {
    setExpanded(toggle.getAttribute('aria-expanded') !== 'true');
  });

  panel.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('a')) {
      setExpanded(false);
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setExpanded(false);
      toggle.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 768 && toggle.getAttribute('aria-expanded') === 'true') {
      setExpanded(false);
    }
  });
});
