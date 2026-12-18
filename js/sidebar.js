// Site sidebar: slide-out drawer on phones, collapse to icons on wide screens.
(() => {
  const sidebar = document.getElementById('site-sidebar');
  if (!sidebar) return;
  const toggle = document.querySelector('[data-sidebar-toggle]');
  const scrim = document.querySelector('[data-sidebar-scrim]');
  const collapse = document.querySelector('[data-sidebar-collapse]');
  const KEY = 'baghchal:sidebarCollapsed';

  function setOpen(open) {
    sidebar.classList.toggle('is-open', open);
    if (scrim) scrim.hidden = !open;
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    }
    if (open) sidebar.querySelector('a')?.focus();
  }

  toggle?.addEventListener('click', () => setOpen(!sidebar.classList.contains('is-open')));
  scrim?.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && sidebar.classList.contains('is-open')) {
      setOpen(false);
      toggle?.focus();
    }
  });
  window.matchMedia('(min-width: 768px)').addEventListener('change', event => { if (event.matches) setOpen(false); });

  function setCollapsed(collapsed) {
    document.documentElement.classList.toggle('sidebar-collapsed', collapsed);
    collapse?.setAttribute('aria-pressed', String(collapsed));
    collapse?.setAttribute('title', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
    const label = collapse?.querySelector('.side-label');
    if (label) label.textContent = collapsed ? 'Expand' : 'Collapse';
  }

  setCollapsed(document.documentElement.classList.contains('sidebar-collapsed'));
  collapse?.addEventListener('click', () => {
    const collapsed = !document.documentElement.classList.contains('sidebar-collapsed');
    setCollapsed(collapsed);
    try { localStorage.setItem(KEY, collapsed ? '1' : '0'); } catch (error) { /* private mode */ }
  });

  // On the game page, "Online" and "Computer" links only change the hash;
  // reload so the menu opens on the chosen screen.
  sidebar.addEventListener('click', event => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link) return;
    const url = new URL(link.href, location.href);
    if (url.pathname === location.pathname && url.hash) {
      event.preventDefault();
      location.hash = url.hash;
      location.reload();
    }
    setOpen(false);
  });
})();
