export function buildDiagnosisPdf(JsPDF, { team, scores, wheelImage, selections, dialogue, conclusions, teamPlan }, generatedAt = new Date()) {
  const pdf = new JsPDF({ unit: 'mm', format: 'a4', compress: true });
  const colors = { plum: '#502840', text: '#342c31', muted: '#675b61', gold: '#856520', cream: '#f9f1e4' };
  const margin = 17;
  const width = 176;
  const bottom = 275;
  let y = 21;
  const number = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
  const score = value => typeof value === 'number' ? number.format(value) : '-';
  const date = new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'long', timeZone: 'America/Bogota',
  }).format(generatedAt);

  function style(size, weight = 'normal', color = colors.text) {
    pdf.setFont('helvetica', weight).setFontSize(size).setTextColor(color);
  }

  function space(required) {
    if (y + required <= bottom) return;
    pdf.addPage();
    y = 21;
  }

  function paragraph(text, size = 10, weight = 'normal', color = colors.text) {
    if (!text) return;
    const lineHeight = size * 0.46;
    style(size, weight, color);
    const lines = pdf.splitTextToSize(String(text), width);
    for (const line of lines) {
      space(lineHeight);
      pdf.text(line, margin, y);
      y += lineHeight;
    }
    y += 2.2;
  }

  function section(title) {
    space(23);
    y += 5;
    paragraph(title, 15, 'bold', colors.plum);
  }

  function question(title, answer) {
    space(17);
    paragraph(title, 10, 'bold', colors.plum);
    paragraph(answer);
  }

  paragraph('RUEDA DE EQUIPOS', 10, 'bold', colors.gold);
  paragraph('Diagnóstico del equipo', 25, 'bold', colors.plum);
  paragraph('Equipo: ' + team, 11, 'bold');
  paragraph('Fecha de generación: ' + date, 10, 'normal', colors.muted);
  section('Resultados de la evaluación');
  paragraph('Escala de 1 a 10. La meta es 10 en todos los factores.', 9, 'normal', colors.muted);

  if (wheelImage) {
    space(79);
    pdf.addImage(wheelImage, 'PNG', margin + (width - 88) / 2, y - 3, 88, 74.5);
    y += 72;
    paragraph('Rueda grupal. Línea continua: promedio. Línea punteada: meta.', 8.5, 'normal', colors.muted);
  }

  function tableHeader() {
    pdf.setFillColor(colors.cream).rect(margin, y - 4, width, 8, 'F');
    style(9, 'bold', colors.plum);
    pdf.text('Factor', margin + 2, y + 1);
    pdf.text('Resultado grupal / 10', margin + width - 2, y + 1, { align: 'right' });
    y += 8;
  }

  space(18);
  tableHeader();
  for (const row of scores) {
    style(9);
    const lines = pdf.splitTextToSize(row.factor, 116);
    const height = Math.max(7, lines.length * 4.2 + 2.5);
    if (y + height > bottom) {
      space(height + 8);
      tableHeader();
      style(9);
    }
    pdf.text(lines, margin + 2, y, { lineHeightFactor: 1.3 });
    pdf.text(score(row.team), margin + width - 2, y, { align: 'right' });
    pdf.setDrawColor('#e6d8cc').setLineWidth(0.2).line(margin, y + height - 4, margin + width, y + height - 4);
    y += height;
  }

  const values = scores.map(row => row.team).filter(value => typeof value === 'number');
  if (values.length) {
    const high = Math.max(...values);
    const low = Math.min(...values);
    const namesAt = value => scores.filter(row => row.team === value).map(row => row.factor).join(', ');
    section('Factores con menor y mayor puntuación');
    question('Menor promedio · ' + score(low) + '/10', namesAt(low));
    question('Mayor promedio · ' + score(high) + '/10', namesAt(high));
  }

  for (const [use, heading] of [['mejora', 'Puntajes bajos seleccionados'], ['aplicada', 'Puntajes altos seleccionados']]) {
    section(heading);
    const chosen = selections.filter(row => row.use === use);
    if (!chosen.length) paragraph('Sin factores registrados en este bloque.');
    for (const item of chosen) {
      question(item.factor + ' · ' + score(item.score) + '/10', 'Fortalezas: ' + item.strengths.join(', '));
      if (item.reflection) question(use === 'mejora' ? 'Situación para aplicar las fortalezas' : 'Cómo contribuyeron al resultado', item.reflection);
      if (item.continuation) question('Cómo seguiremos aprovechándolas', item.continuation);
    }
  }

  section('Respuestas y conclusiones grupales');
  if (!dialogue.length && !conclusions.length) paragraph('La conversación se realizó sin notas escritas.');
  for (const item of [...dialogue, ...conclusions]) question(item.question, item.answer);
  if (teamPlan.length) {
    section('Compromisos y acuerdos del equipo');
    for (const item of teamPlan) question(item.question, item.answer);
  }

  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page);
    pdf.setDrawColor('#e6d8cc').line(margin, 282, margin + width, 282);
    style(8, 'normal', colors.muted);
    pdf.text('Herramientas de Coaching · Rueda de Equipos', margin, 287);
    pdf.text(page + ' / ' + pages, margin + width, 287, { align: 'right' });
  }
  pdf.setProperties({ title: 'Diagnóstico del equipo', subject: 'Rueda de Equipos', creator: 'Herramientas de Coaching' });
  return pdf;
}

export async function saveDiagnosisPdf(report) {
  await import('/jspdf.js');
  const pdf = buildDiagnosisPdf(globalThis.jspdf.jsPDF, report);
  pdf.save('Diagnostico-Rueda-de-Equipos.pdf');
}
