const menuToggle = document.querySelector('[data-nav-toggle], .nav-toggle, .menu-toggle');
const drawerId = menuToggle?.getAttribute('aria-controls');
const globalMenu = (drawerId && document.getElementById(drawerId))
  || document.querySelector('[data-mobile-drawer], .mobile-drawer, #global-menu');

if (menuToggle && globalMenu) {
  const mobileNav = window.matchMedia('(max-width: 833px)');
  const menuIsOpen = () => menuToggle.getAttribute('aria-expanded') === 'true';

  function setMenuOpen(open) {
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    globalMenu.dataset.open = String(open);
    globalMenu.inert = !open && (mobileNav.matches || !globalMenu.classList.contains('global-menu'));
  }

  setMenuOpen(false);
  menuToggle.addEventListener('click', () => setMenuOpen(!menuIsOpen()));
  mobileNav.addEventListener('change', () => setMenuOpen(false));

  globalMenu.addEventListener('click', (event) => {
    if (menuIsOpen() && event.target.closest('a')) {
      menuToggle.focus();
      setMenuOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuIsOpen()) {
      menuToggle.focus();
      setMenuOpen(false);
    }
  });

  document.addEventListener('click', (event) => {
    if (menuIsOpen() && !menuToggle.contains(event.target) && !globalMenu.contains(event.target)) {
      setMenuOpen(false);
    }
  });
}

const subNav = document.querySelector('.sub-nav, .sub-nav-frosted');

if (subNav) {
  const sections = Array.from(subNav.querySelectorAll('.sub-nav-link'), (link) => ({
    link,
    section: document.getElementById(link.hash.slice(1)),
  })).filter(({ section }) => section);
  let frame = null;

  function updateCurrentSection() {
    frame = null;
    const activeLine = subNav.getBoundingClientRect().bottom + 24;
    const atPageEnd = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight;
    const current = atPageEnd ? sections.at(-1) : sections.findLast(({ section }) =>
      section.getBoundingClientRect().top <= activeLine
    ) ?? sections[0];

    for (const entry of sections) {
      if (entry === current) {
        entry.link.setAttribute('aria-current', 'location');
      } else {
        entry.link.removeAttribute('aria-current');
      }
    }
  }

  function scheduleSectionUpdate() {
    if (frame === null) {
      frame = window.requestAnimationFrame(updateCurrentSection);
    }
  }

  window.addEventListener('scroll', scheduleSectionUpdate, { passive: true });
  window.addEventListener('resize', scheduleSectionUpdate);
  window.addEventListener('hashchange', scheduleSectionUpdate);
  window.addEventListener('pageshow', scheduleSectionUpdate);
  scheduleSectionUpdate();
}

const bibtexTarget = '[data-bibtex-target]:not([data-copy-bibtex])';

function findCitation(button) {
  const reference = button.dataset.bibtexTarget || button.dataset.copyBibtex;

  if (reference) {
    const byId = document.getElementById(reference.replace(/^#/, ''));
    if (byId) return byId;

    return Array.from(document.querySelectorAll(bibtexTarget))
      .find((target) => target.dataset.bibtexTarget === reference);
  }

  return button.closest('.bibtex-box, .citation-block')?.querySelector(bibtexTarget)
    || document.querySelector(bibtexTarget);
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const previousFocus = document.activeElement;
    const field = document.createElement('textarea');
    field.value = value;
    field.readOnly = true;
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);

    try {
      field.select();
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
      previousFocus?.focus({ preventScroll: true });
    }
  }
}

for (const button of document.querySelectorAll('[data-copy-bibtex]')) {
  const citation = findCitation(button);
  if (!citation) continue;

  const status = button.parentElement.querySelector('[role="status"]');
  const originalContent = Array.from(button.childNodes);
  let resetLabel;

  button.addEventListener('click', async () => {
    const copied = await copyText(citation.textContent.trim());

    if (status) {
      status.textContent = copied
        ? 'BibTeX copied.'
        : 'Clipboard unavailable. Select the BibTeX below and copy it manually.';
    }

    if (!copied) return;

    button.textContent = 'Copied';
    window.clearTimeout(resetLabel);
    resetLabel = window.setTimeout(() => {
      button.replaceChildren(...originalContent);
    }, 2000);
  });
}

document.querySelector('[data-print-cv]')?.addEventListener('click', () => window.print());
