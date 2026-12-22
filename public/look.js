// US-GB-01 AK-3, Architecture 12.4: runs before the first frame, so the app never starts in "Holz"
// and then jumps to the chosen design. The database answers only later; the app keeps this small
// copy in src/infra/platform/look.ts (same key and attributes) and corrects it once the settings
// are read. A file of its own, because the Content Security Policy forbids scripts in the page.
(() => {
  try {
    const look = JSON.parse(localStorage.getItem('boardbrain-look') ?? '{}');
    const root = document.documentElement;
    if (typeof look.theme === 'string') {
      root.setAttribute('data-theme', look.theme);
    }
    if (typeof look.accent === 'string') {
      root.setAttribute('data-accent', look.accent);
    }
    if (look.showsPattern === true) {
      root.setAttribute('data-pattern', '');
    }
    if (typeof look.surface === 'string') {
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', look.surface);
    }
  } catch (error) {
    console.warn('The chosen design is shown once the settings are read', error);
  }
})();
