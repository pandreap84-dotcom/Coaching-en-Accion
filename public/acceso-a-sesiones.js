const form = document.querySelector('#session-entry');
const input = form.elements.code;
const button = form.querySelector('button');
const status = document.querySelector('#entry-status');

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.disabled) return;
  const code = input.value.trim();
  input.removeAttribute('aria-invalid');
  status.classList.remove('inline-error');
  status.textContent = 'Comprobando el código…';
  button.disabled = true;
  button.textContent = 'Comprobando…';

  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    if (!response.ok) {
      const incorrectCode = [400, 404, 409].includes(response.status);
      const error = incorrectCode ? (await response.json()).error : '';
      if (incorrectCode) input.setAttribute('aria-invalid', 'true');
      throw new Error(error || 'No pudimos comprobar el código. Intenta de nuevo.');
    }
    const { destination } = await response.json();
    const next = new URL(destination, location.origin);
    if (!destination || next.origin !== location.origin) throw new Error('No pudimos abrir tu sesión.');
    location.assign(next.href);
  } catch (error) {
    status.classList.add('inline-error');
    status.textContent = error instanceof TypeError ? 'No pudimos conectar. Intenta de nuevo.' : error.message;
    button.disabled = false;
    button.textContent = 'Entrar a mi sesión';
    input.focus();
  }
});
