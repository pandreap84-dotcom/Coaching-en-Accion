export function coachTabs(label, tabs) {
  return '<nav class="tabs" aria-label="' + label + '" data-coach-tabs>' + tabs.map(([id, name]) =>
    '<button class="tab" type="button" data-coach-tab="' + id + '" aria-controls="' + id + '">' + name + '</button>'
  ).join('') + '</nav>';
}

export function activateCoachTab(root, requested) {
  const buttons = [...root.querySelectorAll('[data-coach-tab]')];
  const selected = buttons.find(button => button.dataset.coachTab === requested) || buttons[0];
  if (!selected) return;
  for (const button of buttons) {
    const active = button === selected;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
    root.querySelector('#' + button.dataset.coachTab).hidden = !active;
  }
}

export function setupCoachTabs(root, initial) {
  const nav = root.querySelector('[data-coach-tabs]');
  if (!nav) return;
  activateCoachTab(root, initial);
  nav.addEventListener('click', event => {
    const button = event.target.closest('[data-coach-tab]');
    if (button) activateCoachTab(root, button.dataset.coachTab);
  });
}
