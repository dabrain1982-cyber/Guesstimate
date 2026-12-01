(() => {
  const tabs = [...document.querySelectorAll("[data-profile-tab]")];
  const panels = [...document.querySelectorAll("[data-profile-panel]")];
  if (!tabs.length) return;

  const rowsFor = (panel) => {
    const items = [...panel.querySelectorAll('.profile-item')];
    if (!items.length || !panel.getClientRects().length) return [];
    const first = items[0].offsetTop;
    return [...new Set(items.map(item => item.offsetTop - first))].sort((a, b) => a - b);
  };
  const nearestRow = (rows, top) => rows.reduce((best, row, index) =>
    Math.abs(row - top) < Math.abs(rows[best] - top) ? index : best, 0);
  const refreshRows = (panel) => {
    const rows = rowsFor(panel);
    if (!rows.length) return;
    const items = [...panel.querySelectorAll('.profile-item')];
    const lastTop = items[0].offsetTop + rows.at(-1);
    const lastHeight = Math.max(...items.filter(item => item.offsetTop === lastTop).map(item => item.offsetHeight));
    const tail = `${Math.max(0, panel.clientHeight - lastHeight)}px`;
    if (panel.style.getPropertyValue('--profile-scroll-tail') !== tail)
      panel.style.setProperty('--profile-scroll-tail', tail);
    panel.tabIndex = rows.length > 1 ? 0 : -1;
    const top = rows[nearestRow(rows, panel.scrollTop)];
    if (Math.abs(panel.scrollTop - top) > 1) panel.scrollTo({top, behavior: 'instant'});
  };
  const moveRow = (panel, direction) => {
    const rows = rowsFor(panel);
    if (rows.length < 2) return false;
    const index = Math.max(0, Math.min(rows.length - 1, nearestRow(rows, panel.scrollTop) + direction));
    panel.scrollTo({top: rows[index], behavior: 'instant'});
    return true;
  };
  const resizeObserver = new ResizeObserver(entries => entries.forEach(entry => refreshRows(entry.target)));
  panels.forEach(panel => {
    resizeObserver.observe(panel);
    let lastStep = -Infinity;
    panel.addEventListener('wheel', event => {
      if (event.ctrlKey || !event.deltaY || rowsFor(panel).length < 2) return;
      event.preventDefault();
      const now = performance.now();
      if (now - lastStep < 140) return;
      lastStep = now;
      moveRow(panel, Math.sign(event.deltaY));
    }, {passive: false});
    panel.addEventListener('keydown', event => {
      if (event.target !== panel || !['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(event.key)) return;
      if (moveRow(panel, ['ArrowDown', 'PageDown'].includes(event.key) ? 1 : -1)) event.preventDefault();
    });
  });
  document.addEventListener('profile:updated', () => panels.forEach(refreshRows));

  const select = (name) => {
    tabs.forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.profileTab === name)));
    panels.forEach((panel) => { panel.hidden = panel.dataset.profilePanel !== name; });
    requestAnimationFrame(() => panels.forEach(refreshRows));
  };

  tabs.forEach((tab) => tab.addEventListener("click", () => select(tab.dataset.profileTab)));
  const requested = new URLSearchParams(window.location.search).get("section");
  if (["avatar", "plaque", "background", "phrase"].includes(requested)) select(requested);

  document.addEventListener("submit", async (event) => {
    const form = event.target.closest('form[action*="/profil/ausruesten/"]');
    if (!form || form.dataset.submitting === "true") return;

    event.preventDefault();
    form.dataset.submitting = "true";
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = true;

    const currentPanel = form.closest("[data-profile-panel]");
    const panelScrollTop = currentPanel?.scrollTop ?? 0;
    const pageScrollY = window.scrollY;

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error(`Ausrüsten fehlgeschlagen (${response.status})`);

      const nextDocument = new DOMParser().parseFromString(await response.text(), "text/html");
      const nextPreview = nextDocument.querySelector(".profile-window-copy");
      const nextPanel = nextDocument.querySelector(
        `[data-profile-panel="${currentPanel?.dataset.profilePanel}"]`,
      );
      const preview = document.querySelector(".profile-window-copy");
      if (!preview || !currentPanel || !nextPreview || !nextPanel) {
        window.location.assign(response.url);
        return;
      }

      preview.replaceChildren(...nextPreview.childNodes);
      currentPanel.replaceChildren(...nextPanel.childNodes);
      currentPanel.scrollTop = panelScrollTop;
      window.scrollTo(0, pageScrollY);
      window.history.replaceState(null, "", response.url);
      document.dispatchEvent(new CustomEvent("profile:updated"));
    } catch (_error) {
      form.dataset.submitting = "true";
      form.submit();
    }
  });
})();
