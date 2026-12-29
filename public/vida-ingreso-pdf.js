import {
  ingresoFecha, ingresoFirmaMetodo, ingresoLogo, ingresoMarca, ingresoPdfFilas,
  ingresoTextoAceptacion, ingresoTextoFirmaElectronica, ingresoTitulos, ingresoVersionAcuerdo,
} from './vida-ingreso-model.js';

export function construirPdfIngreso(Pdf, tipo, documento, firma = null) {
  const { acuerdo, pre, codigo, fecha, muestra = false } = documento;
  return construirPdfVida(Pdf, {
    title: ingresoTitulos[tipo], coach: acuerdo.coach, name: acuerdo.nombre, code: codigo, date: fecha,
    sample: muestra, rows: ingresoPdfFilas(tipo, acuerdo, pre), signed: tipo === 'acuerdo',
    firma: tipo === 'acuerdo' ? firma : null,
  });
}

export function construirPdfVida(Pdf, { title, coach, name, nameLabel = 'Coachee', code, date, sample, rows, signed, figure, firma }) {
  const pdf = new Pdf({ format: 'a4', unit: 'mm', compress: true, putOnlyUsedFonts: true });
  const margin = 20;
  const width = 170;
  let y = 38;
  const green = '#103e35';
  const muted = '#455951';

  function logo() {
    const xy = (x, y) => [margin + x * .23, 10 + y * .23];
    for (const { color, line, paths } of ingresoLogo) {
      const curve = points => ({ op: 'c', c: [...xy(...points.slice(2, 4)), ...xy(...points.slice(4, 6)), ...xy(...points.slice(6, 8))] });
      const start = points => ({ op: 'm', c: xy(...points.slice(0, 2)) });
      pdf.setDrawColor(color).setFillColor(color).setLineWidth(.55);
      if (line) {
        pdf.path(paths.flatMap(points => [start(points), curve(points)])).stroke();
      } else {
        pdf.path([start(paths[0]), ...paths.map(curve), { op: 'h' }]).fill();
      }
    }
    pdf.setFont('helvetica', 'bold').setFontSize(11).setTextColor(green);
    pdf.text(ingresoMarca, 36, 17);
    pdf.setDrawColor('#b39154').setLineWidth(.3).line(margin, 27, 190, 27);
  }
  function remaining(space) {
    if (y + space <= 273) return;
    pdf.addPage();
    logo();
    y = 38;
  }
  function write(value, { size = 10, bold = false, color = green, after = 2 } = {}) {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(color);
    const lines = pdf.splitTextToSize(String(value || '—'), width);
    const height = size * .46;
    for (const text of lines) {
      remaining(height);
      pdf.text(text, margin, y);
      y += height;
    }
    y += after;
  }
  function firmaBox(data) {
    const boxWidth = 82;
    const boxHeight = 30;
    remaining(boxHeight + 4);
    const top = y;
    pdf.setDrawColor('#b39154').setLineWidth(.4).roundedRect(margin, top, boxWidth, boxHeight, 2.5, 2.5, 'S');
    let drawn = false;
    if (data.imagen) {
      try {
        const props = pdf.getImageProperties(data.imagen);
        const scale = Math.min((boxWidth - 6) / props.width, (boxHeight - 4) / props.height);
        const imageWidth = props.width * scale;
        const imageHeight = props.height * scale;
        pdf.addImage(data.imagen, 'PNG', margin + (boxWidth - imageWidth) / 2, top + (boxHeight - imageHeight) / 2, imageWidth, imageHeight);
        drawn = true;
      } catch { drawn = false; }
    }
    if (!drawn) {
      pdf.setDrawColor(green).setLineWidth(.8);
      const baseX = margin + 12;
      const baseY = top + 21;
      const points = [[0, 0], [8, -10], [15, -3], [24, -13], [31, -5], [40, -14], [48, -4], [58, -12], [66, -6]];
      for (let index = 1; index < points.length; index++) {
        pdf.line(baseX + points[index - 1][0], baseY + points[index - 1][1], baseX + points[index][0], baseY + points[index][1]);
      }
      pdf.setFont('helvetica', 'italic').setFontSize(7).setTextColor(muted);
      pdf.text('Firma de ejemplo', margin + boxWidth - 3, top + boxHeight - 2, { align: 'right' });
    }
    y = top + boxHeight + 2.5;
  }

  logo();
  if (sample) write('Demostración · Datos ficticios', { color: muted, bold: true });
  write(title, { size: 22, bold: true, after: 4 });
  if (coach) write('Coach responsable: ' + coach);
  write(nameLabel + ': ' + name);
  if (code) write('Código del proceso: ' + code);
  write('Fecha de diligenciamiento: ' + ingresoFecha(date), { after: 5 });
  function placeFigure(block) {
    remaining(block.height);
    block.draw(pdf, { x: margin, y, width });
    y += block.height;
  }
  if (figure) placeFigure(figure);
  for (const row of rows) {
    if (typeof row === 'function') {
      placeFigure(row(pdf, width));
      continue;
    }
    const [section, ...entries] = row;
    remaining(23);
    write(section, { size: 13, bold: true });
    for (const [label, value] of entries) {
      remaining(12);
      write(label, { bold: true, after: 0 });
      write(value, { color: muted, after: 3 });
    }
  }
  if (signed) {
    if (firma && firma.radicado) {
      const demo = Boolean(sample || firma.demo);
      remaining(70);
      write('Constancia de firma electrónica', { size: 13, bold: true });
      write(ingresoTextoAceptacion + ' ' + ingresoTextoFirmaElectronica, { color: muted });
      write('Versión del acuerdo: ' + (firma.versionAcuerdo || ingresoVersionAcuerdo) + ' · Radicado: ' + firma.radicado);
      firmaBox(firma);
      write('Firmante: ' + (firma.nombre || name) + ' · Documento: ' + (firma.documento || '—'), { after: 1 });
      write('Fecha y hora de firma: ' + ingresoFecha(firma.firmadoEn || date) + ' (hora de Colombia)');
      if (demo) write('Demostración · Datos ficticios. Sin validez.', { color: muted, bold: true });
      remaining(64);
      write('Resumen de evidencia', { size: 13, bold: true });
      const evidencia = [
        ['Firmante', (firma.nombre || name) + ' · Documento: ' + (firma.documento || '—')],
        ['Correo registrado', firma.correo || '—'],
        ['Teléfono registrado', firma.telefono || '—'],
        ['Versión del acuerdo', firma.versionAcuerdo || ingresoVersionAcuerdo],
        ['Método de verificación', ingresoFirmaMetodo(firma.canal)],
        ['Código solicitado', firma.solicitadoEn ? ingresoFecha(firma.solicitadoEn) + ' (hora de Colombia)' : '—'],
        ['Código verificado', firma.verificadoEn ? ingresoFecha(firma.verificadoEn) + ' (hora de Colombia)' : '—'],
        ['Aceptaciones', 'Términos del acuerdo: Sí · Firma electrónica: Sí'],
        ['Dirección IP', firma.ip || '—'],
        ['Dispositivo', firma.dispositivo || '—'],
        ['Navegador', firma.userAgent || '—'],
        ['Huella del acuerdo (SHA-256)', firma.hashAcuerdo || '—'],
        ['Huella de la firma (SHA-256)', firma.hashFirma || '—'],
        ['Huella de evidencia (SHA-256)', firma.hashEvidencia || '—'],
      ];
      for (const [label, value] of evidencia) {
        remaining(12);
        write(label, { bold: true, after: 0 });
        write(value, { color: muted, after: 2 });
      }
      if (!demo) {
        remaining(16);
        write('Este documento fue firmado electrónicamente. La firma dibujada, el código de verificación de un solo uso y la evidencia anterior constan en el expediente del proceso.', { color: muted });
      }
    } else {
      remaining(39);
      write('Constancia de aceptación', { size: 13, bold: true });
      write(ingresoTextoAceptacion, { color: muted });
      write('Aceptación registrada: ' + ingresoFecha(date));
      write('Firma del coachee: __________________________________');
      write('Estado: pendiente de firma', { color: muted });
    }
  }
  for (let page = 1; page <= pdf.getNumberOfPages(); page++) {
    pdf.setPage(page).setFontSize(9).setFont('helvetica', 'normal').setTextColor(muted);
    pdf.text('Coaching Paola · Confidencial', margin, 285);
    pdf.text(page + ' / ' + pdf.getNumberOfPages(), 190, 285, { align: 'right' });
  }
  pdf.setProperties({ title, creator: ingresoMarca });
  return pdf;
}
