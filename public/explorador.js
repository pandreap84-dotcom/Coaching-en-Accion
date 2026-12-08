export function explorerStages(content, stages, render, initial = stages[0][0]) {
  const nav = document.createElement('nav');
  nav.className = 'explorer-stages';
  nav.setAttribute('aria-label', 'Etapas del explorador');
  content.before(nav);

  function control(label, id, className) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = label;
    button.addEventListener('click', () => open(id));
    return button;
  }

  function open(id, focus = true) {
    const index = stages.findIndex(([key]) => key === id);
    if (index < 0) return;
    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    for (const [key, label] of stages) {
      const tab = control(label, key, 'tab' + (key === id ? ' active' : ''));
      if (key === id) tab.setAttribute('aria-current', 'step');
      tabs.append(tab);
    }
    const actions = document.createElement('div');
    actions.className = 'explorer-directions';
    if (index > 0) actions.append(control('Anterior', stages[index - 1][0], 'button'));
    if (index + 1 < stages.length) actions.append(control('Siguiente', stages[index + 1][0], 'button primary'));
    nav.replaceChildren(tabs, actions);
    render(id);
    if (focus) {
      const heading = [...content.querySelectorAll('h2[tabindex], h3[tabindex], h2, h3')].find(item => item.getClientRects().length);
      if (heading) {
        if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        nav.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  open(initial, false);
  return open;
}
