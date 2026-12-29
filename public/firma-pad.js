// Componente reutilizable para dibujar una firma con el dedo, lápiz o mouse.
// Se usa en la Inscripción y acuerdo de Coaching de Vida y puede montarse en
// cualquier otra inscripción que necesite firma dibujada.

export const firmaPadMedidas = { ancho: 640, alto: 220 };

export function crearFirmaCanvas(canvas, { onChange, color = '#103e35', ancho = firmaPadMedidas.ancho, alto = firmaPadMedidas.alto } = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext('2d');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.8;
  let drawing = false;
  let lastX = 0;
  let lastY = 0;
  let pointerId = null;
  let recorrido = 0;

  function punto(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width ? canvas.width / rect.width : 1;
    const scaleY = rect.height ? canvas.height / rect.height : 1;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }
  function down(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (drawing) return;
    event.preventDefault();
    const { x, y } = punto(event);
    drawing = true;
    pointerId = event.pointerId;
    lastX = x;
    lastY = y;
    try { canvas.setPointerCapture(event.pointerId); } catch { /* algunos navegadores no lo permiten */ }
    ctx.beginPath();
    ctx.arc(x, y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    onChange?.();
  }
  function move(event) {
    if (!drawing || (pointerId !== null && event.pointerId !== pointerId)) return;
    event.preventDefault();
    const { x, y } = punto(event);
    const dx = x - lastX;
    const dy = y - lastY;
    const distancia = Math.hypot(dx, dy);
    if (distancia < 0.6) return;
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();
    recorrido += distancia;
    lastX = x;
    lastY = y;
    onChange?.();
  }
  function up(event) {
    if (pointerId !== null && event.pointerId !== pointerId) return;
    drawing = false;
    try {
      if (pointerId !== null && canvas.hasPointerCapture?.(pointerId)) canvas.releasePointerCapture(pointerId);
    } catch { /* sin captura activa */ }
    pointerId = null;
    onChange?.();
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('lostpointercapture', up);

  function clear() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawing = false;
    pointerId = null;
    recorrido = 0;
    onChange?.();
  }
  function toDataURL() {
    return canvas.toDataURL('image/png');
  }
  function restore(dataUrl) {
    return new Promise(resolve => {
      if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png')) { resolve(false); return; }
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        recorrido = Math.max(recorrido, 24);
        resolve(true);
      };
      img.onerror = () => resolve(false);
      img.src = dataUrl;
    });
  }
  function destroy() {
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', up);
    canvas.removeEventListener('pointercancel', up);
    canvas.removeEventListener('lostpointercapture', up);
  }
  function hasStroke() {
    return recorrido >= 24;
  }

  return { clear, toDataURL, restore, destroy, hasStroke, get recorrido() { return recorrido; } };
}
