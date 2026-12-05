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

export function buildRetosPdf(JsPDF, report) {
  const pdf = new JsPDF({ format: 'a4', unit: 'mm', compress: true, putOnlyUsedFonts: true });
  const colors = {
    wine: '#50223c', green: '#244f47', ink: '#33262d', muted: '#61565b',
    ivory: '#f7f0e6', sage: '#edf3ef', line: '#ded4d7', white: '#ffffff',
  };
  const margin = 18;
  const width = 174;
  const bottom = 272;
  const fallback = 'Sin anotaciones';
  const number = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });
  let y = margin;

  function style(size, { bold = false, color = colors.ink, font = 'helvetica' } = {}) {
    pdf.setFont(font, bold ? 'bold' : 'normal').setFontSize(size).setTextColor(color);
  }

  function rule(at) {
    pdf.setDrawColor(colors.line).setLineWidth(0.25).line(margin, at, margin + width, at);
  }

  function reserve(height) {
    if (y + height <= bottom) return;
    pdf.addPage();
    y = margin;
  }

  function paragraph(text, { size = 10.5, gap = 3, ...typography } = {}) {
    style(size, typography);
    const lineHeight = size * 0.43;
    for (const line of pdf.splitTextToSize(String(text || fallback), width)) {
      reserve(lineHeight);
      pdf.text(line, margin, y, { baseline: 'top' });
      y += lineHeight;
    }
    y += gap;
  }

  function heading(title) {
    reserve(25);
    y += 3;
    rule(y);
    y += 4;
    paragraph(title, { size: 17, font: 'times', bold: true, color: colors.wine, gap: 4 });
  }

  function subheading(title) {
    reserve(20);
    paragraph(title, { size: 11, bold: true, color: colors.green, gap: 2.5 });
  }

  function entry(label, value) {
    reserve(13);
    paragraph(label, { size: 9.5, bold: true, color: colors.green, gap: 0.8 });
    paragraph(value);
  }

  function table(columns, rows, title) {
    const padding = 3;
    const lineHeight = 4.35;
    const headerHeight = 9;
    const titleSize = 11;
    const titleGap = 3;
    const headerSpace = headerHeight + (title ? titleSize * 0.43 + titleGap : 0);
    function header() {
      if (title) paragraph(title, { size: titleSize, bold: true, color: colors.green, gap: titleGap });
      pdf.setFillColor(colors.green).rect(margin, y, width, headerHeight, 'F');
      style(9, { bold: true, color: colors.white });
      let x = margin;
      for (const [title, size, align = 'left'] of columns) {
        pdf.text(title, align === 'right' ? x + size - padding : x + padding, y + 2.5, { align, baseline: 'top' });
        x += size;
      }
      y += headerHeight;
    }
    const laidOut = rows.map(row => {
      style(10);
      const cells = row.map((value, index) =>
        pdf.splitTextToSize(String(value || fallback), columns[index][1] - padding * 2));
      return { cells, height: Math.max(...cells.map(cell => cell.length)) * lineHeight + padding * 2 };
    });
    reserve(headerSpace + laidOut[0].height);
    header();
    laidOut.forEach(({ cells, height }, index) => {
      if (y + height > bottom) {
        reserve(headerSpace + height);
        header();
      }
      pdf.setFillColor(index % 2 === 0 ? colors.sage : colors.white).rect(margin, y, width, height, 'F');
      style(10);
      let x = margin;
      cells.forEach((lines, cell) => {
        const [, size, align = 'left'] = columns[cell];
        const origin = align === 'right' ? x + size - padding : x + padding;
        lines.forEach((line, lineIndex) => {
          pdf.text(line, origin, y + padding + lineIndex * lineHeight, { align, baseline: 'top' });
        });
        x += size;
      });
      y += height;
      rule(y);
    });
    y += 5;
  }

  const { team, focus, reason, scores, action, reference, proposalGroups, matrix, goal, commitments } = report;
  pdf.setFillColor(colors.wine).rect(margin, y, width, 1.2, 'F');
  y += 7;
  paragraph('PAOLA ANDREA PEÑA  /  COACHING DE EQUIPOS', { size: 9, bold: true, color: colors.green, gap: 4 });
  paragraph('Retos del equipo', { size: 29, font: 'times', bold: true, color: colors.wine, gap: 3 });
  paragraph(team, { size: 13, bold: true, gap: 6 });
  pdf.setFillColor(colors.ivory).rect(margin, y, width, 12, 'F');
  style(12, { bold: true, color: colors.wine });
  pdf.text('Resumen ejecutivo', margin + 4, y + 3.5, { baseline: 'top' });
  y += 16;
  entry('Foco acordado', focus);
  entry('Meta del equipo', goal.objective);
  entry('Acción acordada', action);
  entry('Fecha de revisión', goal.review);

  heading('1. Foco y puntajes de la Rueda');
  entry('Por qué eligieron este foco', reason);
  if (scores.length) table([['Factor', 92], ['Promedio / 10', 41, 'right'], ['Meta / 10', 41, 'right']],
    scores.map(row => [row.factor, number.format(row.current), number.format(row.goal)]));
  else paragraph('No hay puntajes grupales registrados.', { color: colors.muted });

  heading('2. Círculo FEAR');
  if (reference) entry('Propuesta de referencia para la acción', reference);
  for (const group of proposalGroups) {
    subheading(group.theme);
    for (const proposal of group.proposals) {
      entry(proposal.author, proposal.idea || 'Propuesta en audio disponible en la sesión.');
      entry('Fortaleza aplicada', proposal.strength);
      entry('Cómo la usará', proposal.contribution);
      if (proposal.idea && proposal.hasAudio) {
        paragraph('Grabación disponible en la sesión.', { size: 9, color: colors.muted });
      }
    }
  }

  heading('3. Matriz de acuerdos');
  matrix.forEach(([label, value]) => entry(label, value));

  heading('4. Meta SMART');
  entry('Indicador de éxito', goal.indicator);
  entry('Fecha límite de la meta', goal.deadline);
  if (goal.actions.length) table([['Acción', 80], ['Responsable', 52], ['Fecha de ejecución', 42]], goal.actions, 'Plan de ejecución');
  else paragraph('Sin acciones de ejecución registradas.', { color: colors.muted });

  heading('5. Compromisos de los integrantes');
  for (const commitment of commitments) {
    subheading(commitment.member);
    commitment.fields.forEach(([label, value]) => entry(label, value));
  }

  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page);
    rule(281);
    style(8.5, { color: colors.muted });
    pdf.text('Paola Andrea Peña · Retos del equipo', margin, 287);
    pdf.text(page + ' / ' + pages, margin + width, 287, { align: 'right' });
  }
  pdf.setProperties({
    title: 'Retos del equipo · ' + team,
    subject: 'Foco, meta, plan de ejecución y compromisos',
    author: 'Paola Andrea Peña',
    creator: 'Herramientas de Coaching',
  });
  return pdf;
}

export async function saveRetosPdf(report) {
  await import('/jspdf.js');
  const pdf = buildRetosPdf(globalThis.jspdf.jsPDF, report);
  pdf.save('Retos-del-equipo.pdf');
}
