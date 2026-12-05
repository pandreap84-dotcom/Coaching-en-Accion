import { treeOrder, treeParts, treeStrengthLinks } from './arbol-model.js';
import { drawTree } from './arbol-ilustracion.js';

export function buildTreePdf(JsPDF, result, { name = '', image, date = new Date() } = {}) {
  const pdf = new JsPDF({ format: 'a4', unit: 'mm', compress: true, putOnlyUsedFonts: true });
  const margin = 17;
  const width = 176;
  const bottom = 274;
  const wine = '#651b43';
  const green = '#395d49';
  const ink = '#362832';
  let y = 19;

  function reserve(height) {
    if (y + height <= bottom) return;
    pdf.addPage();
    y = 19;
  }

  function paragraph(text, { size = 11, weight = 'normal', color = ink, indent = 0 } = {}) {
    if (!text?.trim()) return;
    const lineHeight = size * 0.46;
    pdf.setFont('helvetica', weight).setFontSize(size).setTextColor(color);
    const lines = pdf.splitTextToSize(text.normalize('NFC').replaceAll('\t', '    '), width - indent);
    for (const line of lines) {
      reserve(lineHeight);
      pdf.text(line, margin + indent, y, { baseline: 'top' });
      y += lineHeight;
    }
    y += 2;
  }

  function heading(title) {
    reserve(19);
    y += 3;
    paragraph(title, { size: 13, weight: 'bold', color: wine });
  }

  paragraph('COACHING DE VIDA', { size: 9, weight: 'bold', color: green });
  paragraph('Árbol de la Vida', { size: 25, weight: 'bold', color: wine });
  paragraph(name, { weight: 'bold' });
  paragraph(new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'America/Bogota' }).format(date));
  if (result.focus.trim()) {
    heading('Mi foco de hoy');
    paragraph(result.focus);
  }

  if (image) {
    const pictureWidth = 111;
    const pictureHeight = pictureWidth * 465 / 600;
    const left = (pdf.internal.pageSize.getWidth() - pictureWidth) / 2;
    reserve(pictureHeight + 7);
    pdf.setFillColor('#233d33').roundedRect(left, y, pictureWidth, pictureHeight, 4, 4, 'F');
    pdf.addImage(image, 'PNG', left, y, pictureWidth, pictureHeight);
    y += pictureHeight + 5;
  }

  for (const key of treeOrder) {
    const { label, meaning } = treeParts[key];
    heading(label + ' · ' + meaning);
    if (key === 'trunk' && result.strength) paragraph(result.strength, { weight: 'bold', color: green });
    if (!result.notes[key].length && !(key === 'trunk' && result.strength)) {
      paragraph('Sin notas');
    }
    for (const item of result.notes[key]) {
      paragraph('• ' + item.text, { indent: 2 });
    }
  }

  if (result.strength) {
    heading('Mi fortaleza en acción');
    const { used, next } = treeStrengthLinks(result);
    paragraph(result.strength, { weight: 'bold', color: green });
    if (used) paragraph('La usé cuando: ' + used);
    if (next) paragraph('Quiero aplicarla para: ' + next);
  }

  heading('Lo que descubrí');
  paragraph(result.insight.trim() || 'Sin respuesta');
  heading('Mi próximo paso');
  paragraph(result.step.trim() || 'Sin respuesta');

  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page);
    pdf.setDrawColor('#ded3c8').line(margin, 282, margin + width, 282);
    pdf.setFont('helvetica', 'normal').setFontSize(8).setTextColor(green);
    pdf.text('Herramientas de Coaching · Árbol de la Vida', margin, 287);
    pdf.text(page + ' / ' + pages, margin + width, 287, { align: 'right' });
  }
  pdf.setProperties({ title: 'Árbol de la Vida', subject: 'Coaching de vida', creator: 'Herramientas de Coaching' });
  return pdf;
}

export async function downloadTreePdf(result, { name, date, treeCanvas } = {}) {
  await import('/jspdf.js');
  if (!treeCanvas) {
    treeCanvas = document.createElement('canvas');
    treeCanvas.width = 1200;
    treeCanvas.height = 930;
    drawTree(treeCanvas);
  }
  const pdf = buildTreePdf(globalThis.jspdf.jsPDF, result, { name, date, image: treeCanvas.toDataURL('image/png') });
  pdf.save('Arbol-de-la-Vida.pdf');
}
