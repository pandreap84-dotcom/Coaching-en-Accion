// Sección privada del panel del coach: archivo documental de Discamus servido desde D1.
function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

async function archiveFetch(path) {
  const response = await fetch(path, {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { Accept: 'application/json', 'X-Coach-Mode': '1' },
  });
  let data = null;
  try { data = await response.json(); } catch {}
  if (!response.ok) {
    const error = new Error(data?.error || 'No se pudo cargar el archivo privado.');
    error.status = response.status;
    throw error;
  }
  return data;
}

function formatBytes(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value < 0) return '';
  if (value < 1024) return value + ' B';
  if (value < 1024 * 1024) return (value / 1024).toFixed(value < 10240 ? 1 : 0).replace('.', ',') + ' KB';
  return (value / (1024 * 1024)).toFixed(2).replace('.', ',') + ' MB';
}

function fileTypeLabel(mimeType, fileName) {
  const type = String(mimeType || '');
  const name = String(fileName || '');
  if (type.includes('wordprocessingml') || /\.docx$/i.test(name)) return 'DOCX';
  if (type.startsWith('application/pdf') || /\.pdf$/i.test(name)) return 'PDF';
  if (type.startsWith('text/markdown') || /\.md$/i.test(name)) return 'Markdown';
  if (type.includes('json') || /\.json$/i.test(name)) return 'JSON';
  return 'Archivo';
}

function appendInline(parent, text) {
  const value = String(text ?? '');
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  for (const match of value.matchAll(pattern)) {
    if (match.index > last) parent.append(document.createTextNode(value.slice(last, match.index)));
    const token = match[0];
    if (token.startsWith('**')) parent.append(node('strong', '', token.slice(2, -2)));
    else parent.append(node('code', 'archive-inline-code', token.slice(1, -1)));
    last = match.index + token.length;
  }
  if (last < value.length) parent.append(document.createTextNode(value.slice(last)));
}

function splitTableRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());
}

function isTableSeparator(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function renderMarkdown(container, markdown) {
  const article = node('article', 'archive-markdown');
  const lines = String(markdown || '').replace(/\r\n?/g, '\n').split('\n');
  let index = 0;
  let list = null;
  let listType = '';

  const closeList = () => { list = null; listType = ''; };
  const openList = (tag) => {
    const next = node(tag, 'archive-md-list');
    article.append(next);
    list = next;
    listType = tag;
  };
  const addListItem = (tag, text, indented = false) => {
    if (listType !== tag) openList(tag);
    const item = node('li');
    if (indented && list && list.lastElementChild) {
      let nested = list.lastElementChild.querySelector(':scope > .archive-md-sublist');
      if (!nested) {
        nested = node('ul', 'archive-md-list archive-md-sublist');
        list.lastElementChild.append(nested);
      }
      nested.append(item);
    } else {
      list.append(item);
    }
    appendInline(item, text);
  };

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();
    if (!trimmed) {
      index++;
      closeList();
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      const element = node(level === 1 ? 'h3' : level === 2 ? 'h4' : 'h5', 'archive-md-heading');
      appendInline(element, heading[2].trim());
      article.append(element);
      index++;
      continue;
    }

    if (trimmed.startsWith('|') && index + 1 < lines.length && isTableSeparator(lines[index + 1])) {
      closeList();
      const headers = splitTableRow(trimmed);
      const alignment = splitTableRow(lines[index + 1]).map(cell =>
        cell.startsWith(':') && cell.endsWith(':') ? 'center' : cell.endsWith(':') ? 'right' : 'left');
      index += 2;
      const wrap = node('div', 'archive-table-wrap');
      const table = node('table', 'archive-md-table');
      const thead = node('thead');
      const headRow = node('tr');
      headers.forEach((cell, column) => {
        const th = node('th');
        th.scope = 'col';
        th.dataset.align = alignment[column] || 'left';
        appendInline(th, cell);
        headRow.append(th);
      });
      thead.append(headRow);
      table.append(thead);
      const tbody = node('tbody');
      while (index < lines.length && lines[index].trim().startsWith('|')) {
        const cells = splitTableRow(lines[index]);
        const row = node('tr');
        headers.forEach((_, column) => {
          const td = node('td');
          td.dataset.align = alignment[column] || 'left';
          appendInline(td, cells[column] ?? '');
          row.append(td);
        });
        tbody.append(row);
        index++;
      }
      table.append(tbody);
      wrap.append(table);
      article.append(wrap);
      continue;
    }

    if (trimmed.startsWith('>')) {
      closeList();
      const quote = node('blockquote', 'archive-md-quote');
      let paragraph = [];
      const flush = () => {
        if (!paragraph.length) return;
        const p = node('p');
        appendInline(p, paragraph.join(' '));
        quote.append(p);
        paragraph = [];
      };
      while (index < lines.length && lines[index].trim().startsWith('>')) {
        const content = lines[index].trim().replace(/^>\s?/, '').trim();
        if (!content) flush();
        else paragraph.push(content);
        index++;
      }
      flush();
      if (quote.childNodes.length) article.append(quote);
      continue;
    }

    const bullet = line.match(/^(\s*)[-*]\s+(.*)$/);
    if (bullet) {
      addListItem('ul', bullet[2], bullet[1].length >= 2);
      index++;
      continue;
    }
    const numbered = line.match(/^(\s*)\d+\.\s+(.*)$/);
    if (numbered) {
      addListItem('ol', numbered[2], false);
      index++;
      continue;
    }

    closeList();
    const paragraphLines = [];
    while (index < lines.length) {
      const current = lines[index];
      const t = current.trim();
      if (!t || /^#{1,4}\s+/.test(current) || t.startsWith('>') || /^\s*[-*]\s+/.test(current) ||
          /^\s*\d+\.\s+/.test(current) || (t.startsWith('|') && index + 1 < lines.length && isTableSeparator(lines[index + 1]))) break;
      paragraphLines.push(t);
      index++;
    }
    if (paragraphLines.length) {
      const p = node('p');
      appendInline(p, paragraphLines.join(' '));
      article.append(p);
    }
  }
  container.append(article);
}

function renderFiles(doc) {
  const section = node('section', 'archive-files-section');
  section.append(node('h4', 'archive-subtitle', 'Archivos para descarga'));
  if (!doc.files?.length) {
    section.append(node('p', 'muted', 'Este documento no tiene archivos adjuntos.'));
    return section;
  }
  const list = node('ul', 'archive-files');
  for (const file of doc.files) {
    const item = node('li', 'archive-file');
    const link = node('a', 'button archive-download');
    link.href = '/api/coach-archive/file/' + encodeURIComponent(file.id);
    link.download = file.fileName;
    link.setAttribute('aria-label', 'Descargar ' + file.fileName);
    const badge = node('span', 'archive-file-type', fileTypeLabel(file.mimeType, file.fileName));
    const copy = node('span', 'archive-file-copy');
    copy.append(node('strong', '', file.fileName));
    copy.append(node('span', 'archive-file-meta', formatBytes(file.sizeBytes) + ' · ' + (file.mimeType || 'archivo')));
    link.append(badge, copy);
    item.append(link);
    if (file.sha256) {
      const hash = node('code', 'archive-file-hash', 'SHA-256 ' + file.sha256.slice(0, 16) + '…');
      hash.title = file.sha256;
      item.append(hash);
    }
    list.append(item);
  }
  section.append(list);
  return section;
}

function renderDetail(container, doc) {
  container.replaceChildren();
  const header = node('header', 'archive-detail-header');
  const kicker = node('p', 'archive-kicker', 'Documento del archivo privado');
  header.append(kicker);
  const titleRow = node('div', 'archive-title-row');
  titleRow.append(node('h3', 'archive-document-title', doc.title));
  if (doc.fidelity) titleRow.append(node('span', 'archive-badge', doc.fidelity));
  header.append(titleRow);
  if (doc.summary) header.append(node('p', 'archive-summary', doc.summary));
  const privacy = node('p', 'archive-privacy-note',
    'Contenido privado: se sirve solo con tu sesión de coach. No lo compartas con participantes ni lo publiques.');
  header.append(privacy);
  container.append(header);

  container.append(renderFiles(doc));

  const preview = node('section', 'archive-preview');
  if (doc.previewMarkdown) {
    const previewHead = node('div', 'archive-preview-head');
    previewHead.append(node('h4', 'archive-subtitle', 'Vista previa'));
    previewHead.append(node('p', 'muted archive-preview-note',
      'Texto completo del documento. La descarga conserva el formato original.'));
    preview.append(previewHead);
    renderMarkdown(preview, doc.previewMarkdown);
  } else {
    preview.append(node('h4', 'archive-subtitle', 'Vista previa'));
    const message = doc.kind === 'visual'
      ? 'La rueda es un documento gráfico en PDF. Descárgala para verla completa en tu dispositivo.'
      : 'Este documento no tiene vista previa de texto. Descarga el archivo para consultarlo.';
    preview.append(node('p', 'archive-empty-preview', message));
  }
  container.append(preview);
}

export async function setupCoachArchive(target) {
  target.replaceChildren();
  const shell = node('section', 'panel coach-archive-shell');
  const loading = node('p', 'archive-loading', 'Cargando archivo privado de Discamus…');
  loading.setAttribute('role', 'status');
  shell.append(loading);
  target.append(shell);

  let index;
  try {
    index = await archiveFetch('/api/coach-archive');
  } catch (error) {
    if (error.status === 401) throw error;
    loading.textContent = error.message;
    loading.classList.add('archive-error');
    return;
  }

  const documents = Array.isArray(index.documents) ? index.documents : [];
  shell.replaceChildren();

  const hero = node('header', 'coach-archive-hero');
  const heroKicker = node('p', 'archive-kicker', 'Archivo privado del coach');
  const heroTitle = node('h2', '', 'Discamus · recuperación');
  const heroText = node('p', 'archive-hero-text',
    'Documentos reconstruidos y recuperados del proceso de Discamus (S-09). Esta sección es privada: solo se muestra con tu sesión de coach y su contenido no forma parte de la página pública.');
  const heroMeta = node('div', 'archive-hero-meta');
  heroMeta.append(node('span', 'archive-badge archive-badge-private', 'Privado · solo coach'));
  heroMeta.append(node('span', 'archive-badge', documents.length + (documents.length === 1 ? ' documento' : ' documentos')));
  const teamsLink = node('a', 'button primary', 'Integrar en Equipos de trabajo →');
  teamsLink.href = '/coach?herramienta=equipos';
  heroMeta.append(teamsLink);
  hero.append(heroKicker, heroTitle, heroText, heroMeta);
  shell.append(hero);

  if (!documents.length) {
    const empty = node('section', 'panel archive-empty');
    empty.append(node('h3', '', 'Aún no hay documentos publicados'));
    empty.append(node('p', 'muted', 'El archivo privado está disponible, pero todavía no tiene documentos cargados.'));
    shell.append(empty);
    return;
  }

  const layout = node('div', 'coach-archive-layout');
  const indexPanel = node('aside', 'panel coach-archive-index');
  indexPanel.setAttribute('aria-label', 'Documentos del archivo privado');
  indexPanel.append(node('h3', 'archive-index-title', 'Documentos'));
  const list = node('ol', 'archive-doc-list');
  const detailPanel = node('section', 'panel coach-archive-detail');
  detailPanel.setAttribute('aria-live', 'polite');
  detailPanel.setAttribute('aria-busy', 'false');

  const cache = new Map();
  const buttons = new Map();
  const selectDocument = async (id) => {
    for (const [docId, button] of buttons) {
      const active = docId === id;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    detailPanel.setAttribute('aria-busy', 'true');
    detailPanel.replaceChildren(node('p', 'archive-loading', 'Cargando documento…'));
    try {
      let detail = cache.get(id);
      if (!detail) {
        detail = await archiveFetch('/api/coach-archive/' + encodeURIComponent(id));
        cache.set(id, detail);
      }
      renderDetail(detailPanel, detail);
    } catch (error) {
      if (error.status === 401) {
        detailPanel.replaceChildren(node('p', 'archive-error',
          'Tu sesión de coach expiró. Recarga la página e inicia sesión de nuevo.'));
      } else {
        detailPanel.replaceChildren(node('p', 'archive-error', error.message));
      }
    } finally {
      detailPanel.setAttribute('aria-busy', 'false');
    }
  };

  documents.forEach((doc, position) => {
    const item = node('li');
    const button = node('button', 'archive-doc-button');
    button.type = 'button';
    button.dataset.documentId = doc.id;
    const number = node('span', 'archive-doc-number', String(position).padStart(2, '0'));
    const copy = node('span', 'archive-doc-copy');
    copy.append(node('strong', '', doc.title));
    if (doc.fidelity) copy.append(node('span', '', doc.fidelity));
    const arrow = node('span', 'archive-doc-arrow', '›');
    arrow.setAttribute('aria-hidden', 'true');
    button.append(number, copy, arrow);
    button.addEventListener('click', () => selectDocument(doc.id));
    buttons.set(doc.id, button);
    item.append(button);
    list.append(item);
  });

  indexPanel.append(list);
  layout.append(indexPanel, detailPanel);
  shell.append(layout);

  const requested = new URLSearchParams(location.search).get('documento');
  const initial = documents.find(doc => doc.id === requested || doc.docKey === requested) || documents[0];
  await selectDocument(initial.id);
}
