export function buildDevelopmentPdf(JsPDF, { team, participant, scores, wheelImage, signatureStrengths, development, reflections, teamPlan }, generatedAt = new Date()) {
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
  paragraph('Plan de desarrollo personal', 25, 'bold', colors.plum);
  paragraph('Participante: ' + participant + '   |   Equipo: ' + team, 11, 'bold');
  paragraph('Fecha de generación: ' + date, 10, 'normal', colors.muted);
  section('Resultados de la evaluación');
  paragraph('Escala de 1 a 10. La meta es 10 en todos los factores.', 9, 'normal', colors.muted);

  if (wheelImage) {
    space(79);
    pdf.addImage(wheelImage, 'PNG', margin + (width - 88) / 2, y - 3, 88, 74.5);
    y += 72;
    paragraph('Rueda grupal. Línea continua: promedio. Línea punteada: meta.', 8.5, 'normal', colors.muted);
  }

  const columns = [margin, 98, 146, 193];
  function tableHeader() {
    pdf.setFillColor(colors.cream).rect(margin, y - 4, width, 8, 'F');
    style(9, 'bold', colors.plum);
    pdf.text('Factor', columns[0] + 2, y + 1);
    for (const [index, label] of ['Promedio grupal', 'Mi percepción del equipo', 'Mi aporte'].entries()) {
      pdf.text(label, columns[index + 1] - 2, y + 1, { align: 'right' });
    }
    y += 8;
  }

  space(18);
  tableHeader();
  for (const row of scores) {
    style(9);
    const lines = pdf.splitTextToSize(row.factor, 44);
    const height = Math.max(7, lines.length * 4.2 + 2.5);
    if (y + height > bottom) {
      space(height);
      tableHeader();
      style(9);
    }
    pdf.text(lines, columns[0] + 2, y, { lineHeightFactor: 1.3 });
    [row.team, row.perception, row.personal].forEach((value, index) => {
      pdf.text(score(value), columns[index + 1] - 2, y, { align: 'right' });
    });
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

  section('Fortalezas seleccionadas y reflexiones');
  paragraph('Mis cinco fortalezas principales: ' + signatureStrengths.join(', '));
  for (const [use, heading] of [['mejora', 'Para mejorar'], ['aplicada', 'Para sostener el buen desempeño']]) {
    space(28);
    paragraph(heading, 12, 'bold', colors.plum);
    for (const item of development.selections.filter(row => row.use === use)) {
      question(item.factor, 'Fortalezas: ' + item.strengths.join(', '));
      question(use === 'mejora' ? 'Situación en la que las aplicaré' : 'Cómo contribuyeron al resultado', item.reflection);
      if (item.continuation) question('Cómo seguiré aprovechándolas', item.continuation);
    }
  }

  section('Mi compromiso de acción');
  question('Acción concreta', development.commitment);
  question('Fecha y forma de revisar el avance', development.followUp);

  if (reflections.length) {
    section('Reflexiones del equipo');
    for (const item of reflections) question(item.question, item.answer);
  }
  if (teamPlan.length) {
    section('Acuerdos del equipo');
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
  pdf.setProperties({ title: 'Plan de desarrollo personal', subject: 'Rueda de Equipos', creator: 'Herramientas de Coaching' });
  return pdf;
}

export async function saveDevelopmentPdf(report) {
  await import('/jspdf.js');
  const pdf = buildDevelopmentPdf(globalThis.jspdf.jsPDF, report);
  pdf.save('Plan-de-desarrollo-personal.pdf');
}
