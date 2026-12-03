const encoder = new TextEncoder();
const hex = bytes => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
const randomHex = length => hex(crypto.getRandomValues(new Uint8Array(length)));
const sha256 = async text => hex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
const usernamePattern = /^[a-z0-9._-]{3,40}$/;
const sessionLifetime = 8 * 60 * 60 * 1000;
const windowDuration = 10 * 60 * 1000;
const cookieName = 'rueda_coach';
const authReply = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

function equalHex(left, right) {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let index = 0; index < left.length; index++) diff |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return diff === 0;
}

async function passwordDigest(password, salt, pepper) {
  const secret = await crypto.subtle.importKey('raw', encoder.encode(pepper), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const prehash = await crypto.subtle.sign('HMAC', secret, encoder.encode(password));
  const input = await crypto.subtle.importKey('raw', prehash, 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 100000,
  }, input, 256));
}

function loginToken(request) {
  const cookie = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)rueda_coach=([a-f0-9]{64})(?:;|$)/);
  return cookie?.[1];
}

export async function hasCoachSession(request, db, settings) {
  const token = loginToken(request);
  if (!token || !settings.pepper) return false;
  return Boolean(await db.first('SELECT 1 FROM coach_logins WHERE token_hash = ? AND expires_at > ?', await sha256(token), Date.now()));
}

function sessionCookie(value, age, secure) {
  return cookieName + '=' + value + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + age + (secure ? '; Secure' : '');
}

async function loginAttempt(db, request, pepper, now) {
  const remote = request.headers.get('CF-Connecting-IP') || 'local';
  const bucket = await sha256(pepper + ':rate:' + remote);
  const attempt = await db.first(`INSERT INTO coach_login_attempts (bucket, starts_at, attempts) VALUES (?, ?, 1)
    ON CONFLICT(bucket) DO UPDATE SET
      attempts = CASE WHEN starts_at < ? THEN 1 ELSE attempts + 1 END,
      starts_at = CASE WHEN starts_at < ? THEN excluded.starts_at ELSE starts_at END
    RETURNING attempts`, bucket, now, now - windowDuration, now - windowDuration);
  return { allowed: attempt.attempts <= 10, bucket };
}

export async function coachAuth(request, db, settings, readBody) {
  const { pepper, setupCode, secureCookies = true } = settings;
  const method = request.method;
  if (!pepper) return authReply({ error: 'El acceso del coach aún no está configurado.' }, 503);
  if (method === 'GET') {
    const account = await db.first('SELECT 1 FROM coach_account WHERE id = 1');
    return authReply({ needsSetup: !account && Boolean(setupCode) });
  }

  const origin = request.headers.get('Origin');
  if ((origin && origin !== new URL(request.url).origin) || !request.headers.get('Content-Type')?.startsWith('application/json')) {
    return authReply({ error: 'Solicitud de acceso no válida.' }, 403);
  }
  if (method === 'DELETE') {
    const token = loginToken(request);
    if (token) await db.run('DELETE FROM coach_logins WHERE token_hash = ?', await sha256(token));
    return authReply({ saved: true }, 200, { 'Set-Cookie': sessionCookie('', 0, secureCookies) });
  }
  if (method !== 'POST') return authReply({ error: 'Operación no disponible.' }, 405);

  const form = await readBody();
  const username = typeof form.username === 'string' ? form.username.trim().toLowerCase() : '';
  const password = form.password;
  if (!usernamePattern.test(username) || typeof password !== 'string' || password.length < 12 || password.length > 128) {
    return authReply({ error: 'Usa un usuario de 3 a 40 caracteres y una contraseña de 12 a 128 caracteres.' }, 400);
  }
  const account = await db.first('SELECT username, password_salt, password_hash FROM coach_account WHERE id = 1');
  const now = Date.now();
  const attempt = await loginAttempt(db, request, pepper, now);
  if (!attempt.allowed) return authReply({ error: 'Demasiados intentos. Inténtalo de nuevo en unos minutos.' }, 429);

  if (form.action === 'setup') {
    if (account) return authReply({ error: 'El usuario del coach ya está configurado.' }, 409);
    if (!setupCode || typeof form.code !== 'string' || !equalHex(await sha256(form.code.trim()), await sha256(setupCode))) {
      return authReply({ error: 'El código de activación es incorrecto.' }, 401);
    }
    const salt = randomHex(16);
    const hash = await passwordDigest(password, salt, pepper);
    await db.run('INSERT OR IGNORE INTO coach_account VALUES (1, ?, ?, ?)', username, salt, hash);
    const saved = await db.first('SELECT password_hash FROM coach_account WHERE id = 1');
    if (!equalHex(saved.password_hash, hash)) return authReply({ error: 'El usuario del coach ya está configurado.' }, 409);
  } else if (form.action === 'login') {
    const hash = await passwordDigest(password, account?.password_salt || '00000000000000000000000000000000', pepper);
    if (!account || !equalHex(account.password_hash, hash) || account.username !== username) {
      return authReply({ error: 'El usuario o la contraseña no coinciden.' }, 401);
    }
  } else {
    return authReply({ error: 'Operación no disponible.' }, 400);
  }

  const token = randomHex(32);
  await db.batch([
    ['DELETE FROM coach_login_attempts WHERE bucket = ? OR starts_at < ?', attempt.bucket, now - 86400000],
    ['DELETE FROM coach_logins WHERE expires_at <= ?', now],
    ['INSERT INTO coach_logins (token_hash, expires_at) VALUES (?, ?)', await sha256(token), now + sessionLifetime],
  ]);
  return authReply({ saved: true }, 200, { 'Set-Cookie': sessionCookie(token, sessionLifetime / 1000, secureCookies) });
}
