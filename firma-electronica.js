// Utilidades de firma electrónica simple con código de verificación.
// Se usan en la Inscripción y acuerdo de Coaching de Vida y quedan disponibles
// para reutilizarlas en futuras inscripciones (equipos, logros u otras sesiones).

export const firmaCodigoMinutos = 10;
export const firmaCodigoMaxIntentos = 3;
export const firmaCodigoMaxPorHora = 20;
const firmaCorreoPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function firmaNormalizaCodigo(value) {
  return String(value ?? '').replace(/[-\s]/g, '');
}

export function firmaCodigoValido(value) {
  return /^\d{6}$/.test(firmaNormalizaCodigo(value));
}

export async function firmaHashTexto(text) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function firmaCodigoAleatorio() {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return String(buffer[0] % 1000000).padStart(6, '0');
}

export function firmaHashCodigo(processId, code) {
  return firmaHashTexto('firma:' + processId + ':' + firmaNormalizaCodigo(code));
}

export function firmaRadicado(year, seq) {
  return 'INS-' + year + '-' + String(seq).padStart(6, '0');
}

export function firmaAnio(now) {
  return Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota', year: 'numeric' }).format(now));
}

export function firmaDispositivo(userAgent) {
  const ua = String(userAgent || '');
  if (!ua) return 'Dispositivo no identificado';
  const tablet = /iPad|Tablet/i.test(ua);
  const mobile = !tablet && /Mobi|Android|iPhone|iPod/i.test(ua);
  const kind = tablet ? 'Tableta' : mobile ? 'Móvil' : 'Escritorio';
  const os = /Windows/i.test(ua) ? 'Windows'
    : /Android/i.test(ua) ? 'Android'
      : /iPhone|iPad|iPod/i.test(ua) ? 'iOS'
        : /Mac OS X|Macintosh/i.test(ua) ? 'macOS'
          : /Linux/i.test(ua) ? 'Linux' : 'sistema no identificado';
  const browser = /Edg\//i.test(ua) ? 'Edge'
    : /OPR\//i.test(ua) ? 'Opera'
      : /CriOS\//i.test(ua) ? 'Chrome'
        : /Chrome\//i.test(ua) ? 'Chrome'
          : /Firefox\//i.test(ua) ? 'Firefox'
            : /Safari\//i.test(ua) ? 'Safari' : 'navegador no identificado';
  return kind + ' · ' + os + ' · ' + browser;
}

export function firmaIp(request) {
  const value = request.headers.get('cf-connecting-ip') ||
    (request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  return String(value || '').slice(0, 80) || 'No registrada';
}

export function firmaImagenPngValida(value) {
  if (typeof value !== 'string' || value.length < 80 || value.length > 320000) return false;
  const match = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;
  let binary;
  try { binary = atob(match[1]); } catch { return false; }
  if (binary.length < 60 || binary.length > 240000) return false;
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  const png = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!png.every((byte, index) => bytes[index] === byte)) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  return width >= 80 && width <= 1600 && height >= 30 && height <= 800;
}

export function firmaConfigCorreo(settings = {}) {
  const apiKey = typeof settings.brevoKey === 'string' ? settings.brevoKey.trim() : '';
  const from = typeof settings.mailFrom === 'string' ? settings.mailFrom.trim() : '';
  const fromName = typeof settings.mailFromName === 'string' && settings.mailFromName.trim()
    ? settings.mailFromName.trim().slice(0, 120) : 'Paola Andrea Peña — Coaching';
  return apiKey && firmaCorreoPattern.test(from) ? { apiKey, from, fromName } : null;
}

const firmaEscapaHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

// Envío automático opcional por correo (API de Brevo). Si no hay clave configurada
// en Cloudflare, devuelve false y el código queda disponible en el panel del coach.
export async function firmaEnviarCodigoCorreo(settings, { to, name, code }) {
  const config = firmaConfigCorreo(settings);
  if (!config || !firmaCorreoPattern.test(String(to || ''))) return false;
  const subject = 'Tu código para firmar la Inscripción y acuerdo de Coaching de Vida';
  const textContent = (name ? 'Hola ' + name + ',\n\n' : 'Hola,\n\n') +
    'Tu código de verificación para firmar la Inscripción y acuerdo de Coaching de Vida es ' + code + '.\n' +
    'Vence en ' + firmaCodigoMinutos + ' minutos, sirve una sola vez y se bloquea tras ' +
    firmaCodigoMaxIntentos + ' intentos fallidos.\n\n' +
    'Si no solicitaste este código, ignora este mensaje.\n\nPaola Andrea Peña — Coaching';
  const htmlContent = '<p>' + (name ? 'Hola ' + firmaEscapaHtml(name) + ',' : 'Hola,') + '</p>' +
    '<p>Tu código de verificación para firmar la <strong>Inscripción y acuerdo de Coaching de Vida</strong> es:</p>' +
    '<p style="font-size:26px;font-weight:700;letter-spacing:6px;color:#103e35">' + firmaEscapaHtml(code) + '</p>' +
    '<p>Vence en ' + firmaCodigoMinutos + ' minutos, sirve una sola vez y se bloquea tras ' +
    firmaCodigoMaxIntentos + ' intentos fallidos.</p>' +
    '<p>Si no solicitaste este código, ignora este mensaje.</p>' +
    '<p>Paola Andrea Peña — Coaching</p>';
  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': config.apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: config.fromName, email: config.from },
        to: [{ email: to, name: name || to }],
        subject, textContent, htmlContent,
      }),
    });
    return Boolean(response && response.ok);
  } catch { return false; }
}
