import { ingresoFecha, ingresoLogo, ingresoMarca, ingresoPdfFilas, ingresoTextoAceptacion, ingresoTitulos } from './vida-ingreso-model.js';

export function construirPdfIngreso(Pdf, tipo, { acuerdo, pre, codigo, fecha, muestra = false }) {
  return construirPdfVida(Pdf, {
    title: ingresoTitulos[tipo], coach: acuerdo.coach, name: acuerdo.nombre, code: codigo, date: fecha,
    sample: muestra, rows: ingresoPdfFilas(tipo, acuerdo, pre), signed: tipo === 'acuerdo',
  });
}

export function construirPdfVida(Pdf, { title, coach, name, nameLabel = 'Coachee', code, date, sample, rows, signed, figure }) {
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
    remaining(39);
    write('Constancia de aceptación', { size: 13, bold: true });
    write(ingresoTextoAceptacion, { color: muted });
    write('Aceptación registrada: ' + ingresoFecha(date));
    write('Firma del coachee: __________________________________');
    write('Estado: pendiente de firma', { color: muted });
  }
  for (let page = 1; page <= pdf.getNumberOfPages(); page++) {
    pdf.setPage(page).setFontSize(9).setFont('helvetica', 'normal').setTextColor(muted);
    pdf.text('Coaching Paola · Confidencial', margin, 285);
    pdf.text(page + ' / ' + pdf.getNumberOfPages(), 190, 285, { align: 'right' });
  }
  pdf.setProperties({ title, creator: ingresoMarca });
  return pdf;
}
