const cuiBrandTitle = 'Paola Andrea Peña';
const cuiBrandSubtitle = 'COACHING & DESARROLLO HUMANO';

export const coachingEsc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[ch]);

export function coachingScrollTop(el) {
  const target = el || document.documentElement;
  try {
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
  } catch {}
  try { window.scrollTo({ top: 0, behavior: 'smooth' }); }
  catch { window.scrollTo(0, 0); }
}

export function coachingStepNavHtml(steps, currentId, attrName = 'step-nav') {
  const index = steps.findIndex(step => step.id === currentId);
  if (index < 0) return '';
  const prev = index > 0 ? steps[index - 1] : null;
  const next = index < steps.length - 1 ? steps[index + 1] : null;
  return '<nav class="cui-step-nav" aria-label="Navegación entre etapas">' +
    (prev
      ? '<button class="button cui-step-prev" type="button" data-' + attrName + '="' + coachingEsc(prev.id) + '">← Anterior: ' + coachingEsc(prev.shortLabel || prev.label) + '</button>'
      : '<span class="cui-step-spacer" aria-hidden="true"></span>') +
    '<span class="cui-step-counter">Paso ' + (index + 1) + ' de ' + steps.length + '</span>' +
    (next
      ? '<button class="button primary cui-step-next" type="button" data-' + attrName + '="' + coachingEsc(next.id) + '">Siguiente: ' + coachingEsc(next.shortLabel || next.label) + ' →</button>'
      : '<span class="cui-step-spacer" aria-hidden="true"></span>') +
  '</nav>';
}

let activeToastCleanup = null;

export function coachingShowConfirmToast({
  title = 'Guardado con éxito',
  message = '',
  nextLabel = '',
  onNext = null,
  variant = 'saved',
  duration = 6000,
} = {}) {
  if (typeof document === 'undefined') return () => {};
  if (activeToastCleanup) {
    try { activeToastCleanup(); } catch {}
    activeToastCleanup = null;
  }
  const kind = variant === 'sent' ? 'sent' : 'saved';
  const defaultTitle = kind === 'sent' ? 'Se envió con éxito' : 'Guardado con éxito';
  const resolvedTitle = title || defaultTitle;
  const toast = document.createElement('div');
  toast.className = 'cui-toast cui-toast--' + kind;
  toast.setAttribute('role', 'dialog');
  toast.setAttribute('aria-live', 'polite');
  toast.setAttribute('aria-label', resolvedTitle);
  toast.innerHTML =
    '<div class="cui-toast-icon" aria-hidden="true">' + (kind === 'sent' ? '✓' : '✓') + '</div>' +
    '<div class="cui-toast-body">' +
      '<strong class="cui-toast-title">' + coachingEsc(resolvedTitle) + '</strong>' +
      (message ? '<p class="cui-toast-msg">' + coachingEsc(message) + '</p>' : '') +
      '<div class="cui-toast-actions">' +
        '<button class="button cui-toast-ok" type="button" data-cui-toast-close>Aceptar</button>' +
        (nextLabel && typeof onNext === 'function'
          ? '<button class="button primary cui-toast-next" type="button" data-cui-toast-next>' + coachingEsc(nextLabel) + '</button>'
          : '') +
      '</div>' +
    '</div>' +
    '<button class="cui-toast-x" type="button" aria-label="Cerrar aviso" data-cui-toast-close>×</button>';

  let timer = null;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    document.removeEventListener('keydown', onKey);
    toast.remove();
    if (activeToastCleanup === close) activeToastCleanup = null;
  };
  const onKey = event => {
    if (event.key === 'Escape') close();
  };
  const schedule = () => {
    clearTimeout(timer);
    if (duration > 0) timer = setTimeout(close, duration);
  };
  toast.addEventListener('mouseenter', () => clearTimeout(timer));
  toast.addEventListener('mouseleave', schedule);
  toast.addEventListener('focusin', () => clearTimeout(timer));
  toast.addEventListener('focusout', schedule);
  toast.addEventListener('click', event => {
    if (event.target.closest('[data-cui-toast-close]')) {
      close();
      return;
    }
    if (event.target.closest('[data-cui-toast-next]') && typeof onNext === 'function') {
      const fn = onNext;
      close();
      fn();
    }
  });
  document.addEventListener('keydown', onKey);
  document.body.append(toast);
  activeToastCleanup = close;
  schedule();
  return close;
}

export function coachingShowDeleteModal({
  title = 'Eliminar definitivamente',
  entityLabel = '',
  warning = 'Esta acción no se puede deshacer.',
  expectedText = 'ELIMINAR',
  hint = '',
  confirmLabel = 'Eliminar definitivamente',
  onConfirm,
} = {}) {
  if (typeof document === 'undefined') return Promise.resolve(false);
  const expected = String(expectedText || 'ELIMINAR').trim().toUpperCase();
  const prevFocus = document.activeElement;

  return new Promise(resolve => {
    const backdrop = document.createElement('div');
    backdrop.className = 'cui-modal-backdrop';
    backdrop.innerHTML =
      '<div class="cui-modal" role="dialog" aria-modal="true" aria-labelledby="cui-delete-title">' +
        '<h3 id="cui-delete-title">' + coachingEsc(title) + '</h3>' +
        (entityLabel ? '<p class="cui-modal-entity"><strong>' + coachingEsc(entityLabel) + '</strong></p>' : '') +
        '<p class="cui-modal-warning">' + coachingEsc(warning) + '</p>' +
        (hint ? '<p class="cui-modal-hint">' + coachingEsc(hint) + '</p>' : '') +
        '<form class="cui-modal-form" novalidate>' +
          '<label class="cui-modal-label">Escribe <code>' + coachingEsc(expected) + '</code> para confirmar' +
            '<input type="text" name="confirm" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="' + coachingEsc(expected) + '" required>' +
          '</label>' +
          '<p class="cui-modal-error" role="alert" hidden></p>' +
          '<div class="cui-modal-actions">' +
            '<button class="button" type="button" data-cui-modal-cancel>Cancelar</button>' +
            '<button class="button danger" type="submit" data-cui-modal-submit>' + coachingEsc(confirmLabel) + '</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    const form = backdrop.querySelector('form');
    const input = form.elements.confirm;
    const errEl = backdrop.querySelector('.cui-modal-error');
    const submitBtn = backdrop.querySelector('[data-cui-modal-submit]');
    const cancelBtn = backdrop.querySelector('[data-cui-modal-cancel]');
    let busy = false;

    const close = result => {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
      try { prevFocus?.focus?.(); } catch {}
      resolve(result);
    };
    const onKey = event => {
      if (event.key === 'Escape' && !busy) close(false);
    };
    backdrop.addEventListener('click', event => {
      if (event.target === backdrop && !busy) close(false);
    });
    cancelBtn.addEventListener('click', () => { if (!busy) close(false); });
    document.addEventListener('keydown', onKey);

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (busy) return;
      const typed = String(input.value || '').trim().toUpperCase();
      if (typed !== expected) {
        errEl.textContent = 'Debes escribir exactamente ' + expected + ' para confirmar.';
        errEl.hidden = false;
        input.focus();
        return;
      }
      errEl.hidden = true;
      busy = true;
      submitBtn.disabled = true;
      cancelBtn.disabled = true;
      submitBtn.textContent = 'Eliminando…';
      try {
        if (typeof onConfirm === 'function') await onConfirm(typed);
        close(true);
      } catch (error) {
        busy = false;
        submitBtn.disabled = false;
        cancelBtn.disabled = false;
        submitBtn.textContent = confirmLabel;
        errEl.textContent = error?.message || 'No pudimos completar la eliminación.';
        errEl.hidden = false;
      }
    });

    document.body.append(backdrop);
    setTimeout(() => { try { input.focus(); } catch {} }, 20);
  });
}

// ---------- Sanitización WinAnsi y Motor PDF Ejecutivo ----------

export function coachingPdfSafeText(value) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u2192\u2794\u279C]/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2194/g, '<->')
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/[\u2713\u2714]/g, '(OK)')
    .replace(/[\u2022\u2726\u2605\u25CF\u25AA]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\u00A0/g, ' ')
    .replace(/[^\t\n\x20-\x7E\xA1-\xFF]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([.,;:!?])/g, '$1')
    .trim();
}

export async function coachingPdfLibrary() {
  if (globalThis.jspdf?.jsPDF) return globalThis.jspdf.jsPDF;
  const url = new URL('/jspdf.js', location.origin);
  try { url.search = new URL(import.meta.url).search; } catch {}
  await import(url);
  if (!globalThis.jspdf?.jsPDF) throw new Error('No se pudo cargar el generador de PDF.');
  return globalThis.jspdf.jsPDF;
}

export function coachingCreatePdfWriter(Pdf, rightSubtitle = 'Coaching en Acción') {
  const pdf = new Pdf({ unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 17;
  const colors = {
    green: [16, 62, 53],
    greenMid: [29, 92, 78],
    gold: [174, 133, 65],
    goldDark: [133, 95, 41],
    ink: [25, 53, 46],
    muted: [93, 107, 101],
    paper: [250, 248, 244],
    sand: [244, 237, 224],
    mint: [232, 242, 236],
    line: [227, 218, 203],
    white: [255, 255, 255],
  };
  let y = 26;

  const safe = coachingPdfSafeText;

  function drawHeader() {
    pdf.setFillColor(...colors.green).rect(0, 0, pageWidth, 2.2, 'F');
    pdf.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...colors.green)
      .text(safe(cuiBrandTitle), margin, 11.5);
    pdf.setFont('helvetica', 'normal').setFontSize(7.2).setTextColor(...colors.goldDark)
      .text(safe(cuiBrandSubtitle), margin, 15.8, { charSpace: 0.45 });
    pdf.setFont('helvetica', 'normal').setFontSize(8.2).setTextColor(...colors.muted)
      .text(safe(rightSubtitle), pageWidth - margin, 13.5, { align: 'right' });
    pdf.setDrawColor(...colors.gold).setLineWidth(0.45).line(margin, 19.5, pageWidth - margin, 19.5);
    y = 26;
  }

  function newPage() {
    pdf.addPage();
    drawHeader();
  }

  function ensure(space) {
    if (y + space > bottomLimit) newPage();
  }

  function coverHeader({ title, subtitle = '', metaPairs = [], kpis = [] }) {
    ensure(46);
    pdf.setFillColor(...colors.green).rect(margin, y - 3.5, 22, 1.3, 'F');
    y += 5.5;
    pdf.setFont('helvetica', 'bold').setFontSize(17.5).setTextColor(...colors.green);
    const titleLines = pdf.splitTextToSize(safe(title), contentWidth);
    pdf.text(titleLines, margin, y);
    y += titleLines.length * 6.8 + 1;
    if (subtitle) {
      pdf.setFont('helvetica', 'normal').setFontSize(9.8).setTextColor(...colors.muted);
      const subLines = pdf.splitTextToSize(safe(subtitle), contentWidth);
      pdf.text(subLines, margin, y);
      y += subLines.length * 4.5 + 3;
    }
    const filteredMeta = metaPairs.filter(([, v]) => safe(v));
    if (filteredMeta.length) {
      const colW = (contentWidth - 8) / 2;
      const rows = Math.ceil(filteredMeta.length / 2);
      const boxH = rows * 9.6 + 6;
      ensure(boxH + 4);
      pdf.setFillColor(...colors.paper).setDrawColor(...colors.line).setLineWidth(0.35)
        .roundedRect(margin, y, contentWidth, boxH, 2.8, 2.8, 'FD');
      filteredMeta.forEach(([label, val], i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = margin + 4.5 + col * (colW + 4);
        const ry = y + 6 + row * 9.6;
        pdf.setFont('helvetica', 'bold').setFontSize(7.2).setTextColor(...colors.goldDark)
          .text(safe(label).toUpperCase(), x, ry);
        const valText = pdf.splitTextToSize(safe(val), colW - 2)[0] || '-';
        pdf.setFont('helvetica', 'normal').setFontSize(9.2).setTextColor(...colors.ink)
          .text(valText, x, ry + 4.1);
      });
      y += boxH + 4.5;
    }
    if (kpis.length) {
      const count = Math.min(kpis.length, 4);
      const gap = 3;
      const cardW = (contentWidth - gap * (count - 1)) / count;
      const cardH = 19;
      ensure(cardH + 4);
      kpis.slice(0, count).forEach((kpi, i) => {
        const x = margin + i * (cardW + gap);
        const accent = kpi.accent || colors.green;
        pdf.setFillColor(...colors.white).setDrawColor(...colors.line).setLineWidth(0.35)
          .roundedRect(x, y, cardW, cardH, 2.5, 2.5, 'FD');
        pdf.setFillColor(...accent).rect(x, y, cardW, 1.5, 'F');
        pdf.setFont('helvetica', 'bold').setFontSize(7).setTextColor(...colors.muted)
          .text(safe(kpi.label).toUpperCase(), x + 3.2, y + 6.2);
        pdf.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...accent)
          .text(safe(kpi.value), x + 3.2, y + 12.8);
        if (kpi.note) {
          pdf.setFont('helvetica', 'normal').setFontSize(7.2).setTextColor(...colors.muted)
            .text(safe(kpi.note).slice(0, 26), x + 3.2, y + 16.8);
        }
      });
      y += cardH + 6;
    }
  }

  function sectionHeader(num, title, subtitle = '') {
    ensure(30);
    y += 2;
    const badge = safe(String(num));
    const badgeW = Math.max(8, badge.length * 3.1 + 4);
    pdf.setFillColor(...colors.green).roundedRect(margin, y - 4.4, badgeW, 6.2, 1.8, 1.8, 'F');
    pdf.setFont('helvetica', 'bold').setFontSize(8.8).setTextColor(...colors.white)
      .text(badge, margin + badgeW / 2, y, { align: 'center' });
    pdf.setFont('helvetica', 'bold').setFontSize(12.2).setTextColor(...colors.green)
      .text(safe(title), margin + badgeW + 3.5, y);
    pdf.setDrawColor(...colors.line).setLineWidth(0.35)
      .line(margin, y + 2.8, pageWidth - margin, y + 2.8);
    y += 6.5;
    if (subtitle) {
      pdf.setFont('helvetica', 'normal').setFontSize(8.8).setTextColor(...colors.muted);
      const lines = pdf.splitTextToSize(safe(subtitle), contentWidth);
      pdf.text(lines, margin, y);
      y += lines.length * 4 + 2.5;
    }
  }

  function subHeading(title, tag = '', tagKind = 'grupal') {
    ensure(40);
    y += 2.4;
    let x = margin;
    if (tag) {
      const label = safe(tag).toUpperCase();
      const bg = tagKind === 'individual' || tagKind === 'en_curso'
        ? colors.sand
        : tagKind === 'pendiente'
          ? colors.paper
          : colors.mint;
      const fg = tagKind === 'individual' || tagKind === 'en_curso'
        ? colors.goldDark
        : tagKind === 'pendiente'
          ? colors.muted
          : colors.green;
      const w = Math.max(18, label.length * 2.1 + 5);
      pdf.setFillColor(...bg).roundedRect(x, y - 3.6, w, 5, 1.5, 1.5, 'F');
      pdf.setFont('helvetica', 'bold').setFontSize(6.8).setTextColor(...fg)
        .text(label, x + w / 2, y - 0.3, { align: 'center' });
      x += w + 3;
    }
    pdf.setFont('helvetica', 'bold').setFontSize(10.2).setTextColor(...colors.ink)
      .text(safe(title), x, y);
    y += 5.5;
  }

  function paragraph(text, { muted = false, size = 9.2, indent = 0 } = {}) {
    const clean = safe(text);
    if (!clean) return;
    pdf.setFont('helvetica', 'normal').setFontSize(size)
      .setTextColor(...(muted ? colors.muted : colors.ink));
    const lines = pdf.splitTextToSize(clean, contentWidth - indent);
    const step = size * 0.45;
    for (const line of lines) {
      ensure(step + 2);
      pdf.text(line, margin + indent, y);
      y += step;
    }
    y += 2;
  }

  function drawCard({ title = '', badge = '', accent = colors.green, fill = colors.paper, meta = '', lines = [], body = '', images = [] }) {
    const padX = 5.5;
    const innerW = contentWidth - padX * 2 - 2.5;
    const textBlocks = [];
    if (meta) {
      pdf.setFont('helvetica', 'normal').setFontSize(8);
      textBlocks.push({ font: 'normal', size: 8, color: colors.muted, gap: 3.6, lines: pdf.splitTextToSize(safe(meta), innerW) });
    }
    for (const item of lines) {
      const lbl = item.label ? safe(item.label) + ': ' : '';
      const val = safe(item.value ?? item);
      if (!val && !lbl) continue;
      pdf.setFont('helvetica', 'normal').setFontSize(8.8);
      textBlocks.push({ font: 'normal', size: 8.8, color: colors.ink, gap: 4.1, lines: pdf.splitTextToSize(lbl + val, innerW) });
    }
    if (body) {
      pdf.setFont('helvetica', 'normal').setFontSize(8.8);
      textBlocks.push({ font: 'normal', size: 8.8, color: colors.ink, gap: 4.1, lines: pdf.splitTextToSize(safe(body), innerW) });
    }
    const headerH = title || badge ? 7 : 0;
    const bodyH = textBlocks.reduce((acc, blk) => acc + blk.lines.length * blk.gap + 1.4, 0);
    // Fotos: 1 fila de miniaturas + pie + aire
    const imgCols = Math.min(images.length, 4) || 0;
    const imgTw = imgCols ? Math.min(30, (innerW - (imgCols - 1) * 6) / imgCols) : 0;
    const imageH = imgCols ? imgTw + 9 : 0;
    const totalH = Math.max(14, 5.5 + headerH + bodyH + imageH + 2.5);

    if (totalH <= bottomLimit - 28) {
      ensure(totalH + 3);
      pdf.setFillColor(...fill).setDrawColor(...colors.line).setLineWidth(0.32)
        .roundedRect(margin, y, contentWidth, totalH, 2.5, 2.5, 'FD');
      pdf.setFillColor(...accent).rect(margin, y, 2.2, totalH, 'F');
      let cy = y + 5.8;
      if (title || badge) {
        if (title) {
          pdf.setFont('helvetica', 'bold').setFontSize(9.8).setTextColor(...colors.ink)
            .text(safe(title), margin + padX, cy);
        }
        if (badge) {
          const b = safe(badge).toUpperCase();
          const bw = Math.max(16, b.length * 2.0 + 5);
          pdf.setFillColor(...accent).roundedRect(margin + contentWidth - bw - 4, cy - 3.6, bw, 5, 1.5, 1.5, 'F');
          pdf.setFont('helvetica', 'bold').setFontSize(6.8).setTextColor(...colors.white)
            .text(b, margin + contentWidth - bw / 2 - 4, cy - 0.3, { align: 'center' });
        }
        cy += 5.8;
      }
      for (const blk of textBlocks) {
        pdf.setFont('helvetica', blk.font).setFontSize(blk.size).setTextColor(...blk.color);
        for (const line of blk.lines) {
          pdf.text(line, margin + padX, cy);
          cy += blk.gap;
        }
        cy += 1.2;
      }
      // Fotos dentro de la tarjeta
      if (imgCols) {
        cy += 3;
        let cx = margin + padX;
        images.slice(0, 4).forEach((ph, i) => {
          drawImage(ph.src, { x: cx, y: cy, w: imgTw, h: imgTw });
          if (ph.caption) {
            pdf.setFont('helvetica', 'normal').setFontSize(6.4).setTextColor(...colors.muted);
            const cap = pdf.splitTextToSize(safe(ph.caption), imgTw)[0] || '';
            pdf.text(cap, cx + imgTw / 2, cy + imgTw + 4.2, { align: 'center' });
          }
          cx += imgTw + 6;
        });
      }
      y += totalH + 3.4;
      return;
    }

    // Long card fallback with clean pagination
    ensure(24);
    if (title) subHeading(title, badge);
    for (const blk of textBlocks) {
      paragraph(blk.lines.join(' '), { size: blk.size, muted: blk.color === colors.muted, indent: 2 });
    }
  }

  function drawTable(headers, rows, colWidths, aligns = []) {
    const headerH = 7.4;
    const drawHead = () => {
      ensure(headerH + 8);
      pdf.setFillColor(...colors.green).rect(margin, y, contentWidth, headerH, 'F');
      let x = margin;
      pdf.setFont('helvetica', 'bold').setFontSize(8.2).setTextColor(...colors.white);
      headers.forEach((h, i) => {
        const w = colWidths[i];
        const align = aligns[i] || 'left';
        const tx = align === 'right' ? x + w - 2.5 : align === 'center' ? x + w / 2 : x + 2.5;
        pdf.text(safe(h), tx, y + 5, { align });
        x += w;
      });
      y += headerH;
    };
    drawHead();
    rows.forEach((row, rIdx) => {
      pdf.setFont('helvetica', 'normal').setFontSize(8.3);
      const cellLines = row.map((cell, i) => pdf.splitTextToSize(safe(cell), Math.max(8, colWidths[i] - 4.5)));
      const maxLines = Math.max(1, ...cellLines.map(l => l.length));
      const rowH = maxLines * 3.9 + 3.6;
      if (y + rowH > bottomLimit) {
        newPage();
        drawHead();
      }
      pdf.setFillColor(...(rIdx % 2 === 1 ? colors.paper : colors.white))
        .setDrawColor(...colors.line).setLineWidth(0.25)
        .rect(margin, y, contentWidth, rowH, 'FD');
      let x = margin;
      cellLines.forEach((lines, i) => {
        const w = colWidths[i];
        const align = aligns[i] || 'left';
        const tx = align === 'right' ? x + w - 2.5 : align === 'center' ? x + w / 2 : x + 2.5;
        pdf.setFont('helvetica', i === 0 ? 'bold' : 'normal').setFontSize(8.3).setTextColor(...colors.ink);
        lines.forEach((line, lIdx) => {
          pdf.text(line, tx, y + 4.4 + lIdx * 3.9, { align });
        });
        x += w;
      });
      y += rowH;
    });
    y += 4;
  }

  function drawBars(items, color = colors.green) {
    if (!items?.length) return;
    const maxVal = Math.max(1, ...items.map(item => Number(item.value || item.count || 0)));
    const labelW = 54;
    const countW = 14;
    const barMaxW = contentWidth - labelW - countW - 6;
    for (const item of items) {
      ensure(7.5);
      const val = Number(item.value || item.count || 0);
      const barW = Math.max(2, (val / maxVal) * barMaxW);
      pdf.setFont('helvetica', 'normal').setFontSize(8.4).setTextColor(...colors.ink)
        .text(safe(item.label || item.name).slice(0, 32), margin, y + 3.5);
      pdf.setFillColor(...colors.paper).roundedRect(margin + labelW, y, barMaxW, 4.4, 1.4, 1.4, 'F');
      pdf.setFillColor(...color).roundedRect(margin + labelW, y, barW, 4.4, 1.4, 1.4, 'F');
      pdf.setFont('helvetica', 'bold').setFontSize(8.2).setTextColor(...color)
        .text(safe(item.display ?? String(val)), margin + labelW + barMaxW + countW, y + 3.5, { align: 'right' });
      y += 6.6;
    }
    y += 2;
  }

  function drawRadarWheel(labels, scores, { baselineScores = null, maxScore = 10, caption = '' } = {}) {
    const count = labels.length;
    if (count < 3) return;
    const boxH = 74;
    ensure(boxH + 4);
    const cx = pageWidth / 2;
    const cy = y + 36;
    const radius = 24;
    pdf.setFillColor(...colors.paper).setDrawColor(...colors.line).setLineWidth(0.32)
      .roundedRect(margin, y, contentWidth, boxH, 3, 3, 'FD');

    for (let ring = 2; ring <= maxScore; ring += 2) {
      const r = (radius * ring) / maxScore;
      pdf.setDrawColor(218, 211, 198).setLineWidth(0.22).circle(cx, cy, r, 'S');
    }
    const point = (index, val) => {
      const angle = -Math.PI / 2 + (index * Math.PI * 2) / count;
      const r = (radius * Math.max(0, Math.min(maxScore, Number(val || 0)))) / maxScore;
      return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
    };
    for (let i = 0; i < count; i++) {
      const [ex, ey] = point(i, maxScore);
      pdf.setDrawColor(218, 211, 198).setLineWidth(0.2).line(cx, cy, ex, ey);
      const angle = -Math.PI / 2 + (i * Math.PI * 2) / count;
      const lx = cx + Math.cos(angle) * (radius + 6);
      const ly = cy + Math.sin(angle) * (radius + 6);
      const align = Math.cos(angle) > 0.25 ? 'left' : Math.cos(angle) < -0.25 ? 'right' : 'center';
      pdf.setFont('helvetica', 'bold').setFontSize(7.2).setTextColor(...colors.ink);
      const lines = pdf.splitTextToSize(safe(labels[i]), 34).slice(0, 2);
      pdf.text(lines, lx, ly + (Math.sin(angle) > 0.5 ? 2 : 0), { align });
    }
    const drawPoly = (vals, strokeColor, dashed = false) => {
      const pts = vals.map((v, i) => point(i, v));
      pdf.setDrawColor(...strokeColor).setLineWidth(dashed ? 0.65 : 0.9);
      if (dashed && pdf.setLineDashPattern) pdf.setLineDashPattern([1.6, 1.2], 0);
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[(i + 1) % pts.length];
        pdf.line(x1, y1, x2, y2);
      }
      if (dashed && pdf.setLineDashPattern) pdf.setLineDashPattern([], 0);
      pts.forEach(([px, py]) => {
        pdf.setFillColor(...strokeColor).circle(px, py, 1.1, 'F');
      });
    };
    if (baselineScores) drawPoly(baselineScores, colors.gold, true);
    drawPoly(scores, colors.green, false);
    if (caption) {
      pdf.setFont('helvetica', 'normal').setFontSize(7.6).setTextColor(...colors.muted)
        .text(safe(caption), cx, y + boxH - 3.2, { align: 'center' });
    }
    y += boxH + 4;
  }

  const imageFormat = (src) => {
    if (typeof src !== 'string') return 'JPEG';
    const m = src.match(/^data:image\/([^;]+);/i);
    if (!m) return 'JPEG';
    const f = m[1].toLowerCase();
    if (f === 'jpg') return 'JPEG';
    if (f === 'jpeg') return 'JPEG';
    if (f === 'png') return 'PNG';
    if (f === 'webp') return 'WEBP';
    if (f === 'svg+xml') return 'JPEG';
    return 'JPEG';
  };

  // Dibuja una imagen (data-URL o URL remota ya cargada) dentro del PDF.
  // Devuelve el alto ocupado o 0 si no se pudo dibujar.
  function drawImage(src, { x, y, w, h, cover = false } = {}) {
    if (!src) return 0;
    try {
      const format = imageFormat(src);
      // jspdf acepta data-URL directamente. Para remote URLs usa undefined y deja que intente.
      pdf.addImage(src, format, x, y, w, h);
      return h;
    } catch {
      return 0;
    }
  }

  // Dibuja una hilera de fotos con pie de foto, respetando paginación.
  // photos: [{src, caption}]. Devuelve el alto total usado.
  function drawPhotos(photos, { x, y, w, thumbW = 34, gap = 6, captionSize = 7 } = {}) {
    if (!photos || !photos.length) return 0;
    const cols = Math.floor((w + gap) / (thumbW + gap)) || 1;
    const usableW = w;
    const tw = Math.min(thumbW, (usableW - gap * (cols - 1)) / cols);
    const rows = Math.ceil(photos.length / cols);
    const capH = captionSize + 2;
    const totalH = rows * (tw + capH + 4) + 4;
    ensure(totalH + 6);
    let cy = y + 3;
    for (let r = 0; r < rows; r++) {
      let cx = x;
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const ph = photos[idx];
        if (!ph) break;
        const drawnH = drawImage(ph.src, { x: cx, y: cy, w: tw, h: tw });
        if (ph.caption && drawnH) {
          pdf.setFont('helvetica', 'normal').setFontSize(captionSize).setTextColor(...colors.muted);
          const capLines = pdf.splitTextToSize(safe(ph.caption), tw);
          pdf.text(capLines, cx, cy + tw + capH - 1, { align: 'center' });
        }
        cx += tw + gap;
      }
      cy += tw + capH + 7;
    }
    return totalH;
  }

  function finish(footerLabel = 'Paola Andrea Peña · Coaching & Desarrollo Humano') {
    const total = pdf.getNumberOfPages();
    for (let p = 1; p <= total; p++) {
      pdf.setPage(p);
      pdf.setDrawColor(...colors.line).setLineWidth(0.3)
        .line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
      pdf.setFont('helvetica', 'normal').setFontSize(7.8).setTextColor(...colors.muted)
        .text(safe(footerLabel), margin, pageHeight - 8.5);
      pdf.text('Página ' + p + ' de ' + total, pageWidth - margin, pageHeight - 8.5, { align: 'right' });
    }
    return pdf;
  }

  drawHeader();
  return {
    pdf, colors, margin, contentWidth, safe,
    newPage, ensure, coverHeader, sectionHeader, subHeading, paragraph,
    drawCard, drawTable, drawBars, drawRadarWheel, drawImage, drawPhotos,
    getY: () => y, advanceY: (space) => { y += space; },
    finish,
  };
}
