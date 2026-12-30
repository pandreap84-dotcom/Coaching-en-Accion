
    const TOTAL_PAGES = 6;
    const AREAS = [
      'Espiritualidad', 'Personal', 'Disfrute', 'Social/Familia',
      'Finanzas', 'Trabajo', 'Pareja', 'Salud', 'Propósito/Sueños'
    ];
    const MONTHS = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    const PALETTE_CUR = ['#263F34', '#3E6B58', '#4A6FA5', '#7B5E57', '#354F52'];
    const PALETTE_EXP = ['#B3904F', '#D97757', '#4EA8DE', '#679436', '#C8553D'];

    const CHALLENGES = {
      personal: [
        'Dedica 15 minutos sin pantallas esta semana para agradecer 3 aprendizajes de 2026.',
        'Escribe una afirmación inspirada en Jeremías 29:11 y déjala visible en enero.',
        'Regálate una caminata en silencio para conectar con tu propósito 2027.'
      ],
      familiar: [
        'Organicen una cena en enero donde cada uno comparta un sueño y un motivo de gratitud.',
        'Creen un frasco de bendiciones: cada domingo escriban algo bueno de la semana.',
        'Dediquen una tarde sin celulares para jugar, reír y celebrar en familia.'
      ]
    };

    // 5 Ilustraciones SVG curadas para el banco de fotos (100% offline)
    const PHOTO_BANK = [
      {
        id: 'viajes',
        name: 'Viajes',
        svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DFECF2"/><stop offset="1" stop-color="#F3E8D8"/></linearGradient></defs>
          <rect width="320" height="220" fill="url(#gSky)"/>
          <circle cx="240" cy="62" r="28" fill="#D8BF89" opacity="0.85"/>
          <path d="M0 165 L75 95 L145 155 L215 88 L320 170 L320 220 L0 220 Z" fill="#5D8170"/>
          <path d="M0 185 L95 128 L175 178 L255 125 L320 182 L320 220 L0 220 Z" fill="#263F34"/>
          <path d="M60 66 Q90 48 122 66" stroke="#263F34" stroke-width="2" fill="none" stroke-dasharray="4 4"/>
          <polygon points="126,64 114,61 117,71" fill="#B3904F"/>
        </svg>`
      },
      {
        id: 'hogar',
        name: 'Hogar / Familia',
        svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg">
          <rect width="320" height="220" fill="#F3E8D8"/>
          <rect y="160" width="320" height="60" fill="#DDE6DF"/>
          <polygon points="160,55 82,118 238,118" fill="#B3904F"/>
          <rect x="102" y="118" width="116" height="64" rx="4" fill="#FAF7F2" stroke="#263F34" stroke-width="2"/>
          <rect x="148" y="142" width="24" height="40" rx="3" fill="#263F34"/>
          <rect x="115" y="132" width="22" height="20" rx="2" fill="#DFECF2" stroke="#B3904F"/>
          <rect x="183" y="132" width="22" height="20" rx="2" fill="#DFECF2" stroke="#B3904F"/>
          <path d="M160 40 C150 28 140 42 160 52 C180 42 170 28 160 40Z" fill="#D97757"/>
        </svg>`
      },
      {
        id: 'bienestar',
        name: 'Bienestar',
        svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg">
          <rect width="320" height="220" fill="#DDE6DF"/>
          <circle cx="160" cy="112" r="68" fill="#FAF7F2"/>
          <path d="M160 165 C160 165 112 136 112 88 C142 88 160 118 160 165Z" fill="#263F34"/>
          <path d="M160 165 C160 165 208 136 208 88 C178 88 160 118 160 165Z" fill="#B3904F"/>
          <circle cx="160" cy="68" r="10" fill="#D8BF89"/>
          <path d="M90 176 Q160 192 230 176" stroke="#263F34" stroke-width="2" fill="none" opacity="0.4"/>
        </svg>`
      },
      {
        id: 'proyectos',
        name: 'Proyectos',
        svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg">
          <rect width="320" height="220" fill="#DFECF2"/>
          <rect x="65" y="140" width="38" height="50" rx="6" fill="#B3904F"/>
          <rect x="118" y="110" width="38" height="80" rx="6" fill="#5D8170"/>
          <rect x="171" y="78" width="38" height="112" rx="6" fill="#263F34"/>
          <circle cx="242" cy="66" r="18" fill="#D8BF89"/>
          <path d="M68 128 L135 90 L190 58 L240 64" stroke="#B3904F" stroke-width="3" fill="none" stroke-linecap="round"/>
        </svg>`
      },
      {
        id: 'espiritualidad',
        name: 'Espiritualidad',
        svg: `<svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg">
          <defs><radialGradient id="gSun" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#FFF7E2"/><stop offset="1" stop-color="#F2DDD4"/></radialGradient></defs>
          <rect width="320" height="220" fill="url(#gSun)"/>
          <circle cx="160" cy="96" r="36" fill="#D8BF89"/>
          <g stroke="#B3904F" stroke-width="2.2" opacity="0.65">
            <line x1="160" y1="32" x2="160" y2="50"/><line x1="106" y1="54" x2="120" y2="66"/>
            <line x1="214" y1="54" x2="200" y2="66"/><line x1="88" y1="96" x2="108" y2="96"/>
            <line x1="212" y1="96" x2="232" y2="96"/>
          </g>
          <path d="M0 158 Q160 120 320 158 L320 220 L0 220 Z" fill="#263F34"/>
          <path d="M110 152 Q160 138 210 152" stroke="#D8BF89" stroke-width="2" fill="none"/>
        </svg>`
      }
    ];

    function svgToDataUrl(svg) {
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    const htmlEsc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

    // Estado global
    let currentMode = 'familiar';
    let albumYear = 2027;
    let currentPage = 1;
    let soundEnabled = true;
    let envelopeOpen = false;
    let bankTarget = null; // 'cover' o índice de polaroid
    let editingMonthIdx = null;
    let audioCtx = null;

    function getKey(mode) {
      return mode === 'personal' ? 'album2027_personal' : 'album2027_familiar';
    }

    function defaultData(mode) {
      const fam = mode === 'familiar';
      return {
        title: fam ? `${albumYear}: Nuestro Álbum de los Sueños` : `${albumYear}: Mi Álbum de los Sueños`,
        gratitude2026: '',
        yearAnswer: '',
        coverPhoto: svgToDataUrl(PHOTO_BANK[1].svg),
        wheelCurrent: [8, 7, 7, 8, 6, 7, 7, 7, 8],
        wheelExpected: [10, 9, 9, 10, 9, 9, 9, 9, 10],
        colorCurrent: '#263F34',
        colorExpected: '#B3904F',
        letter: {
          body: '',
          signature: fam ? 'Familia Silva Peña' : 'Paola Andrea Peña',
          sealed: false
        },
        polaroids: [
          { title: fam ? 'Viaje en familia' : 'Viaje para el alma', why: fam ? 'Crear memorias inolvidables juntos.' : 'Renovar mi energía y gratitud.', step: 'Elegir destino en enero.', owner: fam ? 'Todos · Q2' : 'Yo · Q2', photo: svgToDataUrl(PHOTO_BANK[0].svg) },
          { title: fam ? 'Hogar en armonía' : 'Bienestar integral', why: fam ? 'Disfrutar tiempo de calidad en casa.' : 'Cuidar mente, cuerpo y espíritu.', step: 'Crear una rutina semanal.', owner: fam ? 'Familia · Enero' : 'Yo · Enero', photo: svgToDataUrl(PHOTO_BANK[2].svg) },
          { title: fam ? 'Proyectos con propósito' : 'Crecimiento profesional', why: fam ? 'Apoyarnos en cada meta.' : 'Servir con coaching y propósito.', step: 'Definir prioridad del Q1.', owner: fam ? 'Equipo Silva Peña' : 'Yo · Q1', photo: svgToDataUrl(PHOTO_BANK[3].svg) },
          { title: fam ? 'Fe y esperanza' : 'Propósito y fe', why: fam ? 'Confiar en Jeremías 29:11.' : 'Caminar en paz y certeza.', step: 'Momento semanal de gratitud.', owner: fam ? `Todos · ${albumYear}` : `Yo · ${albumYear}`, photo: svgToDataUrl(PHOTO_BANK[4].svg) }
        ],
        challengeIdx: 0,
        months: MONTHS.map(() => ({ text: '', done: false }))
      };
    }

    function loadData(mode) { return defaultData(mode); }

    let appData = loadData(currentMode);
    let albumSuenosContent = null;
    let albumSuenosReadOnly = false;

    function normalizeAlbumContent(content) {
      const source = content && typeof content === 'object' ? content : {};
      const familiar = Object.assign(defaultData('familiar'), source.modes?.familiar ||
        (source.modes ? {} : source));
      const personal = Object.assign(defaultData('personal'), source.modes?.personal || {});
      return { modes: { familiar, personal }, selectedMode: source.selectedMode === 'personal' ? 'personal' : 'familiar' };
    }

    function persist() {
      if (albumSuenosReadOnly || !albumSuenosContent) return;
      albumSuenosContent.modes[currentMode] = appData;
      albumSuenosContent.selectedMode = currentMode;
      if (window.__ALBUM_SUENOS__) window.__ALBUM_SUENOS__.content = albumSuenosContent;
      clearTimeout(window._albumSaveTimer);
      window._albumSaveTimer = setTimeout(() => window.__ALBUM_SUENOS_SAVE?.(albumSuenosContent), 700);
    }

    function showToast(msg) {
      const toast = document.getElementById('toast');
      document.getElementById('toast-msg').textContent = msg || '¡Guardado con éxito!';
      toast.classList.add('show');
      clearTimeout(window._tTimer);
      window._tTimer = setTimeout(() => toast.classList.remove('show'), 2600);
    }

    function saveWithToast(msg) {
      persist();
      showToast(msg);
    }

    // Sonido realista de cambio de página con Web Audio API
    function playPaperSound() {
      if (!soundEnabled) return;
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const duration = 0.22;
        const bufferSize = Math.floor(audioCtx.sampleRate * duration);
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          const env = Math.sin((i / bufferSize) * Math.PI);
          data[i] = (Math.random() * 2 - 1) * env * 0.12;
        }
        const src = audioCtx.createBufferSource();
        src.buffer = buffer;
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1400;
        filter.Q.value = 0.9;
        src.connect(filter);
        filter.connect(audioCtx.destination);
        src.start();
      } catch (e) {}
    }

    function toggleSound() {
      soundEnabled = !soundEnabled;
      document.getElementById('sound-icon').textContent = soundEnabled ? '🔊' : '🔇';
      document.getElementById('sound-label').textContent = soundEnabled ? 'Sonido: ON' : 'Sonido: OFF';
      if (soundEnabled) playPaperSound();
    }

    // Cambio de modo Personal / Familiar
    function switchMode(mode) {
      if (albumSuenosContent) albumSuenosContent.modes[currentMode] = appData;
      currentMode = mode === 'personal' ? 'personal' : 'familiar';
      appData = albumSuenosContent?.modes[currentMode] || defaultData(currentMode);
      envelopeOpen = false;
      persist();
      renderAll();
      showToast(currentMode === 'personal' ? 'Modo Personal activo' : 'Modo Familiar activo');
    }

    function updateField(key, val) {
      appData[key] = val;
      if (key === 'title') {
        document.getElementById('cover-title').textContent = val || (currentMode === 'familiar' ? `${albumYear}: Nuestro Álbum de los Sueños` : `${albumYear}: Mi Álbum de los Sueños`);
      }
      persist();
    }

    // Navegación con volteo 3D
    function goToPage(n, dir) {
      const target = Math.max(1, Math.min(TOTAL_PAGES, n));
      const direction = dir || (target >= currentPage ? 'next' : 'prev');
      if (target !== currentPage) playPaperSound();
      currentPage = target;

      for (let i = 1; i <= TOTAL_PAGES; i++) {
        const el = document.getElementById('page-' + i);
        el.classList.remove('active', 'turn-next', 'turn-prev');
        if (i === target) {
          el.classList.add('active', direction === 'next' ? 'turn-next' : 'turn-prev');
        }
      }

      document.getElementById('top-page-indicator').textContent = `Página ${target} / ${TOTAL_PAGES}`;
      document.getElementById('footer-indicator').textContent = `Página ${target} de ${TOTAL_PAGES}`;
      document.getElementById('btn-prev').disabled = target === 1;
      document.getElementById('btn-next').disabled = target === TOTAL_PAGES;

      document.querySelectorAll('.nav-pill').forEach(p => {
        p.classList.toggle('active', Number(p.dataset.page) === target);
      });

      if (target === 2) requestAnimationFrame(drawWheel);
      if (target === 5) requestAnimationFrame(() => initScratch(false));
    }
    function prevPage() { goToPage(currentPage - 1, 'prev'); }
    function nextPage() { goToPage(currentPage + 1, 'next'); }

    // ========== RENDER PÁGINA 1 ==========
    function renderPage1() {
      const fam = currentMode === 'familiar';
      document.getElementById('btn-mode-personal').classList.toggle('active', !fam);
      document.getElementById('btn-mode-familiar').classList.toggle('active', fam);

      const defTitle = fam ? `${albumYear}: Nuestro Álbum de los Sueños` : `${albumYear}: Mi Álbum de los Sueños`;
      document.getElementById('cover-title').textContent = appData.title || defTitle;
      document.getElementById('cover-title-input').value = appData.title || defTitle;
      document.getElementById('label-gratitude-2026').textContent = fam ? 'Gratitud familiar por 2026' : 'Mi gratitud por 2026';
      document.getElementById('input-gratitude-2026').value = appData.gratitude2026 || '';
      document.getElementById('text-year-q').textContent = fam
        ? `¿Qué experiencia nos haría sentir más unidos y agradecidos al cerrar el ${albumYear}?`
        : `¿Qué decisión valiente o pequeño hábito diario me acercará a mi propósito en ${albumYear}?`;
      document.getElementById('input-year-q').value = appData.yearAnswer || '';
      document.getElementById('cover-caption').textContent = fam ? 'Familia Silva Peña · 31 dic 2026' : 'Mi propósito · 31 dic 2026';
      document.getElementById('cover-upload-label').textContent = fam ? 'Subir foto familiar' : 'Subir foto personal';

      const box = document.getElementById('cover-photo-box');
      box.innerHTML = appData.coverPhoto
        ? `<img src="${appData.coverPhoto}" alt="Foto de portada" />`
        : PHOTO_BANK[1].svg;
    }

    function handleCoverFile(e) {
      const file = e.target.files[0];
      if (!file) return;
      const r = new FileReader();
      r.onload = ev => {
        appData.coverPhoto = ev.target.result;
        persist();
        renderPage1();
        showToast('¡Guardado con éxito!');
      };
      r.readAsDataURL(file);
    }

    // ========== RENDER PÁGINA 2 (RUEDA DE LA VIDA) ==========
    function hexToRgba(hex, a) {
      const h = (hex || '#263F34').replace('#', '');
      const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
      const num = parseInt(full, 16);
      return `rgba(${(num >> 16) & 255},${(num >> 8) & 255},${num & 255},${a})`;
    }

    function renderWheelUI() {
      const fam = currentMode === 'familiar';
      document.getElementById('wheel-title').textContent = fam ? `Rueda de la Vida Familiar ${albumYear}` : `Mi Rueda de la Vida ${albumYear}`;
      document.getElementById('wheel-desc').textContent = fam
        ? 'Ajusten juntos cada área del 1 al 10: primero su nivel actual y luego el nivel esperado a corto y mediano plazo.'
        : 'Ajusta cada área del 1 al 10: primero tu nivel actual y luego el nivel esperado a corto y mediano plazo.';

      document.getElementById('picker-current').value = appData.colorCurrent;
      document.getElementById('picker-expected').value = appData.colorExpected;

      document.getElementById('swatches-current').innerHTML = PALETTE_CUR.map(c =>
        `<button type="button" class="swatch ${appData.colorCurrent.toLowerCase()===c.toLowerCase()?'active':''}" style="background:${c}" onclick="setWheelColor('current','${c}')"></button>`
      ).join('');
      document.getElementById('swatches-expected').innerHTML = PALETTE_EXP.map(c =>
        `<button type="button" class="swatch ${appData.colorExpected.toLowerCase()===c.toLowerCase()?'active':''}" style="background:${c}" onclick="setWheelColor('expected','${c}')"></button>`
      ).join('');

      document.getElementById('wheel-sliders').innerHTML = AREAS.map((area, i) => `
        <div class="slider-item">
          <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:700;">
            <span style="color:var(--forest);">${area}</span>
            <span>
              <span style="color:${appData.colorCurrent};">● ${appData.wheelCurrent[i]}</span>
              <span style="color:var(--muted); margin:0 4px;">→</span>
              <span style="color:${appData.colorExpected};">● ${appData.wheelExpected[i]}</span>
            </span>
          </div>
          <div class="slider-row">
            <label>Actual <input type="range" min="1" max="10" value="${appData.wheelCurrent[i]}" oninput="setWheelVal('current',${i},this.value)" /></label>
            <label>Esperado <input type="range" min="1" max="10" value="${appData.wheelExpected[i]}" oninput="setWheelVal('expected',${i},this.value)" /></label>
          </div>
        </div>
      `).join('');

      updateOpportunity();
      drawWheel();
    }

    function setWheelColor(layer, c) {
      if (layer === 'current') appData.colorCurrent = c;
      else appData.colorExpected = c;
      persist();
      renderWheelUI();
    }

    function setWheelVal(layer, i, v) {
      if (layer === 'current') appData.wheelCurrent[i] = Number(v);
      else appData.wheelExpected[i] = Number(v);
      persist();
      updateOpportunity();
      renderWheelUI();
    }

    function updateOpportunity() {
      let maxGap = -99, idx = 0;
      AREAS.forEach((_, i) => {
        const g = appData.wheelExpected[i] - appData.wheelCurrent[i];
        if (g > maxGap) { maxGap = g; idx = i; }
      });
      document.getElementById('opportunity-text').textContent = maxGap > 0
        ? `${AREAS[idx]} (${appData.wheelCurrent[idx]} → ${appData.wheelExpected[idx]})`
        : '¡Equilibrio alineado!';
      document.getElementById('opportunity-badge').textContent = maxGap > 0 ? `+${maxGap}` : '✓';
    }

    function drawWheel() {
      const c = document.getElementById('wheel-canvas');
      if (!c) return;
      const ctx = c.getContext('2d');
      const W = c.width, H = c.height, cx = W/2, cy = H/2, R = 156, n = AREAS.length;
      ctx.clearRect(0, 0, W, H);

      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = '#FAF7F2';
      ctx.fill();

      for (let lvl = 1; lvl <= 10; lvl++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (R * lvl) / 10, 0, Math.PI * 2);
        ctx.strokeStyle = lvl === 10 ? '#263F34' : 'rgba(179,144,79,0.34)';
        ctx.lineWidth = lvl === 10 ? 1.4 : 1;
        ctx.setLineDash(lvl === 10 ? [] : [3, 4]);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      for (let i = 0; i < n; i++) {
        const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + R * Math.cos(ang), cy + R * Math.sin(ang));
        ctx.strokeStyle = 'rgba(38,63,52,0.2)';
        ctx.stroke();

        const lx = cx + (R + 36) * Math.cos(ang);
        const ly = cy + (R + 30) * Math.sin(ang);
        ctx.fillStyle = '#263F34';
        ctx.font = '600 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const parts = AREAS[i].split('/');
        if (parts.length === 2) {
          ctx.fillText(parts[0], lx, ly - 6);
          ctx.fillText(parts[1], lx, ly + 7);
        } else {
          ctx.fillText(AREAS[i], lx, ly);
        }
      }

      ctx.fillStyle = '#665F56';
      ctx.font = '600 9px sans-serif';
      for (let lvl = 1; lvl <= 10; lvl++) {
        ctx.fillText(String(lvl), cx + 9, cy - (R * lvl) / 10 + 3);
      }

      const drawPoly = (vals, col, alpha, dashed) => {
        ctx.beginPath();
        vals.forEach((v, i) => {
          const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
          const x = cx + ((R * v) / 10) * Math.cos(ang);
          const y = cy + ((R * v) / 10) * Math.sin(ang);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = hexToRgba(col, alpha);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.setLineDash(dashed ? [6, 4] : []);
        ctx.stroke();
        ctx.setLineDash([]);
        vals.forEach((v, i) => {
          const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
          ctx.beginPath();
          ctx.arc(cx + ((R * v) / 10) * Math.cos(ang), cy + ((R * v) / 10) * Math.sin(ang), 4, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        });
      };

      drawPoly(appData.wheelExpected, appData.colorExpected, 0.16, true);
      drawPoly(appData.wheelCurrent, appData.colorCurrent, 0.30, false);
    }

    function downloadWheelPNG() {
      const c = document.getElementById('wheel-canvas');
      if (!c) return;
      const a = document.createElement('a');
      a.download = `Rueda-de-la-Vida-${albumYear}-${currentMode}.png`;
      a.href = c.toDataURL('image/png');
      a.click();
      showToast('Rueda descargada en PNG');
    }

    // ========== RENDER PÁGINA 3 (CARTA) ==========
    function renderPage3() {
      const fam = currentMode === 'familiar';
      document.getElementById('letter-question').textContent = fam
        ? `Si nos reencontramos el 31 de diciembre de ${albumYear} con gratitud, ¿qué nos gustaría celebrar juntos?`
        : `Si me reencuentro el 31 de diciembre de ${albumYear} en paz, ¿qué me gustaría celebrar de mí?`;
      document.getElementById('letter-body').value = appData.letter.body || '';
      document.getElementById('letter-sign').value = appData.letter.signature || '';
      document.getElementById('envelope-wrap').classList.toggle('open', envelopeOpen);
      document.getElementById('letter-panel').style.display = envelopeOpen ? 'block' : 'none';
      document.getElementById('envelope-status').textContent = envelopeOpen
        ? 'Carta abierta (toca para cerrar)'
        : (appData.letter.sealed ? `Carta sellada · Abrir el 31 dic ${albumYear}` : 'Toca el sello dorado para abrir la carta');
    }
    function toggleEnvelope() { envelopeOpen = !envelopeOpen; renderPage3(); }
    function updateLetter(k, v) { appData.letter[k] = v; persist(); }
    function sealLetter() {
      appData.letter.sealed = true;
      envelopeOpen = false;
      persist();
      renderPage3();
      showToast('¡Guardado con éxito!');
    }

    // ========== RENDER PÁGINA 4 (POLAROIDS) ==========
    const WASHI_CLS = ['washi-sand', 'washi-sage', 'washi-sky', 'washi-terra'];
    function renderPage4() {
      const fam = currentMode === 'familiar';
      document.getElementById('polaroids-title').textContent = fam ? `Nuestros Sueños ${albumYear}` : `Mis Sueños ${albumYear}`;
      document.getElementById('polaroids-grid').innerHTML = appData.polaroids.map((p, idx) => `
        <div>
          <div class="washi ${WASHI_CLS[idx % 4]}"></div>
          <div class="flip-scene">
            <div class="flip-card" onclick="this.classList.toggle('is-flipped')">
              <div class="flip-face flip-front">
                <div class="polaroid-img">
                   <img src="${p.photo}" alt="${htmlEsc(p.title)}" />
                  <div class="polaroid-actions" onclick="event.stopPropagation()">
                    <label class="mini-chip">Subir foto<input type="file" accept="image/*" style="display:none" onchange="uploadPolaroidFile(${idx},event)" /></label>
                    <button type="button" class="mini-chip" onclick="openPhotoBank(${idx})">Banco</button>
                  </div>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; padding-top:8px;">
                   <strong style="font-family:var(--serif); color:var(--forest); font-size:17px;">${htmlEsc(p.title)}</strong>
                  <span style="font-size:11px; color:var(--gold); font-weight:700;">Girar ↻</span>
                </div>
              </div>
              <div class="flip-face flip-back" onclick="event.stopPropagation()">
                <div style="display:flex; flex-direction:column; gap:7px;">
                   <input type="text" value="${htmlEsc(p.title)}" oninput="updatePolaroid(${idx},'title',this.value)" style="font-family:var(--serif); font-weight:700;" />
                  <div>
                    <label class="field-label" style="font-size:9px; margin-bottom:3px;">${fam ? 'Por qué nos ilusiona' : 'Por qué me ilusiona'}</label>
                     <textarea rows="2" oninput="updatePolaroid(${idx},'why',this.value)" style="font-size:12px; padding:6px;">${htmlEsc(p.why)}</textarea>
                  </div>
                  <div>
                    <label class="field-label" style="font-size:9px; margin-bottom:3px;">Primer paso en enero</label>
                     <input type="text" value="${htmlEsc(p.step)}" oninput="updatePolaroid(${idx},'step',this.value)" style="font-size:12px; padding:6px;" />
                  </div>
                  <div>
                    <label class="field-label" style="font-size:9px; margin-bottom:3px;">Responsable / Fecha</label>
                     <input type="text" value="${htmlEsc(p.owner)}" oninput="updatePolaroid(${idx},'owner',this.value)" style="font-size:12px; padding:6px;" />
                  </div>
                </div>
                <button type="button" class="btn-light" style="align-self:flex-end; padding:5px 12px;" onclick="this.closest('.flip-card').classList.remove('is-flipped')">Volver ↺</button>
              </div>
            </div>
          </div>
        </div>
      `).join('');
    }
    function updatePolaroid(idx, field, val) { appData.polaroids[idx][field] = val; persist(); }
    function uploadPolaroidFile(idx, e) {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = ev => {
        appData.polaroids[idx].photo = ev.target.result;
        persist(); renderPage4(); showToast('¡Guardado con éxito!');
      };
      r.readAsDataURL(f);
    }

    // ========== BANCO DE FOTOS MODAL ==========
    function openPhotoBank(target) {
      bankTarget = target;
      document.getElementById('photo-bank-grid').innerHTML = PHOTO_BANK.map(item => `
        <button type="button" class="bank-item" onclick="selectBankPhoto('${item.id}')">
          ${item.svg}
          <span>${item.name}</span>
        </button>
      `).join('');
      document.getElementById('photo-bank-modal').classList.add('open');
    }
    function closePhotoBank() { document.getElementById('photo-bank-modal').classList.remove('open'); }
    function selectBankPhoto(id) {
      const item = PHOTO_BANK.find(x => x.id === id);
      if (!item) return;
      const url = svgToDataUrl(item.svg);
      if (bankTarget === 'cover') {
        appData.coverPhoto = url;
        renderPage1();
      } else {
        appData.polaroids[bankTarget].photo = url;
        renderPage4();
      }
      persist();
      closePhotoBank();
      showToast('Foto seleccionada del banco');
    }

    // ========== PÁGINA 5: RASPA Y GANA ==========
    let isScratching = false;
    function initScratch(next) {
      const list = CHALLENGES[currentMode];
      if (next) { appData.challengeIdx = (appData.challengeIdx + 1) % list.length; persist(); }
      document.getElementById('scratch-text').textContent = list[appData.challengeIdx % list.length];
      document.getElementById('scratch-pct').textContent = 'Raspado: 0%';

      const canvas = document.getElementById('scratch-canvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = rect.width || 520;
      canvas.height = rect.height || 226;
      const ctx = canvas.getContext('2d');
      ctx.globalCompositeOperation = 'source-over';
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, '#D8BF89');
      grad.addColorStop(0.5, '#C0C5CE');
      grad.addColorStop(1, '#B3904F');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#263F34';
      ctx.font = '700 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Raspa aquí con tu dedo o mouse', canvas.width / 2, canvas.height / 2 - 4);
      ctx.font = '700 11px sans-serif';
      ctx.fillText(`MICRO-RETO DE ENERO ${albumYear}`, canvas.width / 2, canvas.height / 2 + 18);

      const scratchAt = e => {
        if (!isScratching) return;
        e.preventDefault();
        const r = canvas.getBoundingClientRect();
        const pt = e.touches ? e.touches[0] : e;
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(pt.clientX - r.left, pt.clientY - r.top, 24, 0, Math.PI * 2);
        ctx.fill();
      };
      const calcPct = () => {
        try {
          const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          let zero = 0, total = 0;
          for (let i = 3; i < d.length; i += 16) { total++; if (d[i] === 0) zero++; }
          document.getElementById('scratch-pct').textContent = `Raspado: ${Math.min(100, Math.round((zero / total) * 100))}%`;
        } catch (e) {}
      };
      canvas.onmousedown = e => { isScratching = true; scratchAt(e); };
      canvas.onmousemove = scratchAt;
      canvas.onmouseup = () => { isScratching = false; calcPct(); };
      canvas.onmouseleave = () => { isScratching = false; };
      canvas.ontouchstart = e => { isScratching = true; scratchAt(e); };
      canvas.ontouchmove = scratchAt;
      canvas.ontouchend = () => { isScratching = false; calcPct(); };
    }
    function resetScratch(next) { initScratch(next); }

    // ========== PÁGINA 6: AGRADECIMIENTOS 2027 ==========
    function renderMonths() {
      document.getElementById('months-grid').innerHTML = MONTHS.map((m, i) => {
        const item = appData.months[i] || { text: '', done: false };
        return `
          <button type="button" class="month-tile ${item.done ? 'completed' : ''}" onclick="openMonthModal(${i})">
            <div style="font-family:var(--serif); font-size:20px; font-weight:700;">${m}</div>
            <div style="font-size:11px; opacity:0.85; margin-top:4px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
               ${item.text ? htmlEsc(item.text) : 'Toca para escribir...'}
            </div>
            <span class="seal-badge">${item.done ? '✦ Sello dorado' : 'Pendiente'}</span>
          </button>
        `;
      }).join('');
    }
    function openMonthModal(idx) {
      editingMonthIdx = idx;
      const item = appData.months[idx] || { text: '', done: false };
      document.getElementById('month-modal-title').textContent = `${MONTHS[idx]} ${albumYear}`;
      document.getElementById('month-modal-text').value = item.text || '';
      document.getElementById('month-modal').classList.add('open');
    }
    function closeMonthModal() { document.getElementById('month-modal').classList.remove('open'); }
    function saveMonthEntry() {
      if (editingMonthIdx === null) return;
      const txt = document.getElementById('month-modal-text').value.trim();
      appData.months[editingMonthIdx] = { text: txt, done: true };
      persist();
      renderMonths();
      closeMonthModal();
      showToast('¡Guardado con éxito!');
    }

    function renderAll() {
      renderPage1();
      renderWheelUI();
      renderPage3();
      renderPage4();
      renderMonths();
      goToPage(currentPage, 'next');
    }

    function applyAlbumReadOnly() {
      if (!albumSuenosReadOnly) return;
      document.querySelectorAll('.book-page input, .book-page textarea').forEach(element => { element.disabled = true; });
      document.querySelectorAll('.book-page button').forEach(button => {
        const action = button.getAttribute('onclick') || '';
        if (!/downloadWheelPNG|window\.print/.test(action)) button.disabled = true;
      });
    }

    function applyAlbumYearLabels() {
      const walker = document.createTreeWalker(document.querySelector('.topbar'), NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) walker.currentNode.nodeValue = walker.currentNode.nodeValue.replace(/\b2027\b/g, String(albumYear));
      const pages = document.querySelector('.pages-viewport');
      const pageWalker = document.createTreeWalker(pages, NodeFilter.SHOW_TEXT);
      while (pageWalker.nextNode()) pageWalker.currentNode.nodeValue = pageWalker.currentNode.nodeValue.replace(/\b2027\b/g, String(albumYear));
      pages.querySelectorAll('[placeholder],[aria-label]').forEach(element => {
        for (const attribute of ['placeholder', 'aria-label']) {
          if (element.hasAttribute(attribute)) element.setAttribute(attribute, element.getAttribute(attribute).replace(/\b2027\b/g, String(albumYear)));
        }
      });
    }

    window.albumSuenosEditorReady = function () {
      const boot = window.__ALBUM_SUENOS__ || {};
      albumSuenosReadOnly = Boolean(boot.readOnly);
      albumYear = Number(boot.year) || 2027;
      albumSuenosContent = normalizeAlbumContent(boot.content);
      if (window.__ALBUM_SUENOS__) window.__ALBUM_SUENOS__.content = albumSuenosContent;
      currentMode = albumSuenosContent.selectedMode;
      appData = albumSuenosContent.modes[currentMode];
      renderAll();
      applyAlbumYearLabels();
      applyAlbumReadOnly();
    };
  
