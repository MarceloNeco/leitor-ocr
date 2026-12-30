/* =====================================================================
   A TELA do Leitor de Comprovantes: tudo o que o index.html faz (abas, câmera,
   campos, histórico, relatório, Ajustes). Fala com o motor só por Leitura.*
   (ver ARQUITETURA.md). Mora em arquivo próprio, e não dentro do index.html,
   porque o cabeçalho de segurança da página (Content-Security-Policy) só deixa
   rodar script que vem de arquivo do próprio app.
   APP_VERSION e APP_UPDATED ficam aqui e sobem a cada versão, junto com a
   VERSAO do sw.js.
   ===================================================================== */
    /* =========================================================
       APP CORE LOGIC & STATE
       ========================================================= */
    const APP_VERSION = '0.9.18';
    const APP_UPDATED = '28/12/2026';   // data desta versão
    // From the reading engine (leitura/texto.js)
    const ORDERED_FIELD_KEYS = Leitura.texto.CAMPOS;
    const formatBRL = Leitura.texto.formatBRL;
    const STORAGE_KEY = 'comprovantes';
    const THEME_KEY = 'receipt_app_theme';

    let currentImage = null;
    let currentRotation = 0;
    let editingReceiptId = null;
    let activeDetailReceipt = null;

    const DOC_TYPE_KEY = 'leitor_tipo_doc';
    let currentDocType = 'auto';   // escolhido no pop-up
    let papers = [];               // papéis da última foto: { readings, tipo, codes, result, edited }
    let currentPaper = 0;          // aba mostrada
    let sources = [];              // o que vai ser lido: as fontes de Leitura.abrir ({ img, nome, boxes } numa foto)
    let arquivosAtuais = null;     // os arquivos escolhidos (para guardar o trabalho e continuar depois)
    let trabalhoAtual = null;      // o trabalho guardado no aparelho (ver "Leitura que não cancela")
    let lastTipo = 'livre';        // tipo que valeu na última leitura

    // Seed mock data if none exists
    const INITIAL_MOCK_DATA = [
      {
        id: 'rec_mock_1',
        savedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
        fields: [
          { key: 'Estabelecimento', val: 'POSTO IPIRANGA AUTO POSTO LTDA' },
          { key: 'CNPJ', val: '04.238.995/0001-42' },
          { key: 'Valor', val: 'R$ 150,00' },
          { key: 'Data', val: '14/10/2024' },
          { key: 'Hora', val: '14:26' },
          { key: 'Bandeira', val: 'MASTERCARD' },
          { key: 'Modalidade', val: 'Crédito à Vista' },
          { key: 'Terminal', val: 'POS94812' },
          { key: 'NSU/DOC', val: '084920' },
          { key: 'Autorização', val: '849102' },
          { key: 'AID', val: 'A0000000041010' },
          { key: 'Via', val: 'VIA CLIENTE' }
        ]
      },
      {
        id: 'rec_mock_2',
        savedAt: new Date(Date.now() - 3600000 * 28).toISOString(),
        fields: [
          { key: 'Estabelecimento', val: 'DROGASIL S.A. FARMACIA' },
          { key: 'CNPJ', val: '61.585.865/0240-19' },
          { key: 'Valor', val: 'R$ 68,90' },
          { key: 'Data', val: '13/10/2024' },
          { key: 'Hora', val: '18:45' },
          { key: 'Bandeira', val: 'VISA' },
          { key: 'Modalidade', val: 'Débito' },
          { key: 'Terminal', val: 'CIELO01' },
          { key: 'NSU/DOC', val: '019384' },
          { key: 'Autorização', val: '592014' },
          { key: 'AID', val: 'A0000000031010' },
          { key: 'Via', val: 'VIA CLIENTE' }
        ]
      },
      {
        id: 'rec_mock_3',
        savedAt: new Date(Date.now() - 3600000 * 72).toISOString(),
        fields: [
          { key: 'Estabelecimento', val: 'RESTAURANTE E PIZZARIA BELLA LTDA' },
          { key: 'CNPJ', val: '18.902.341/0001-88' },
          { key: 'Valor', val: 'R$ 124,50' },
          { key: 'Data', val: '11/10/2024' },
          { key: 'Hora', val: '21:10' },
          { key: 'Bandeira', val: 'ELO' },
          { key: 'Modalidade', val: 'Crédito Parcelado' },
          { key: 'Terminal', val: 'STN30129' },
          { key: 'NSU/DOC', val: '334910' },
          { key: 'Autorização', val: '002931' },
          { key: 'AID', val: 'A0000006582010' },
          { key: 'Via', val: 'VIA CLIENTE' }
        ]
      }
    ];

    /* =========================================================
       DOM ELEMENTS
       ========================================================= */
    const htmlEl = document.documentElement;
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    const btnToggleThemeSetting = document.getElementById('btnToggleThemeSetting');
    
    const navButtons = document.querySelectorAll('.nav-tab-btn');
    const tabPages = document.querySelectorAll('.tab-page');

    const btnCamera = document.getElementById('btnCamera');
    const btnUpload = document.getElementById('btnUpload');
    const fileInputCamera = document.getElementById('fileInputCamera');
    const fileInputGallery = document.getElementById('fileInputGallery');
    const previewContainer = document.getElementById('previewContainer');
    const previewCanvas = document.getElementById('previewCanvas');
    const previewEmpty = document.getElementById('previewEmpty');
    const imageControls = document.getElementById('imageControls');
    const btnRotate = document.getElementById('btnRotate');
    const btnResetPhoto = document.getElementById('btnResetPhoto');

    const samplePosto = document.getElementById('samplePosto');
    const sampleRest = document.getElementById('sampleRest');
    const sampleFarm = document.getElementById('sampleFarm');

    const ocrProgressWrap = document.getElementById('ocrProgressWrap');
    const ocrStatusText = document.getElementById('ocrStatusText');
    const ocrPercentText = document.getElementById('ocrPercentText');
    const ocrProgressBar = document.getElementById('ocrProgressBar');

    const fieldsEditorCard = document.getElementById('fieldsEditorCard');
    const fieldsListContainer = document.getElementById('fieldsListContainer');
    const btnAddField = document.getElementById('btnAddField');
    const btnSaveReceipt = document.getElementById('btnSaveReceipt');
    const btnDiscardReceipt = document.getElementById('btnDiscardReceipt');
    const confidenceVal = document.getElementById('confidenceVal');

    const historySearchInput = document.getElementById('historySearchInput');
    const historyListContainer = document.getElementById('historyListContainer');
    const historyEmptyState = document.getElementById('historyEmptyState');
    const historyCountBadge = document.getElementById('historyCountBadge');

    const statTotalCount = document.getElementById('statTotalCount');
    const statAvgValue = document.getElementById('statAvgValue');
    const statTotalValue = document.getElementById('statTotalValue');
    const btnDownloadCsv = document.getElementById('btnDownloadCsv');
    const btnCopyAll = document.getElementById('btnCopyAll');
    const btnPrintReport = document.getElementById('btnPrintReport');

    const btnClearAllData = document.getElementById('btnClearAllData');

    const detailDialog = document.getElementById('detailDialog');
    const detailDialogTitle = document.getElementById('detailDialogTitle');
    const detailDialogBody = document.getElementById('detailDialogBody');
    const btnDetailClose = document.getElementById('btnDetailClose');
    const btnDetailEdit = document.getElementById('btnDetailEdit');
    const btnDetailDelete = document.getElementById('btnDetailDelete');

    const confirmDialog = document.getElementById('confirmDialog');
    const confirmDialogTitle = document.getElementById('confirmDialogTitle');
    const confirmDialogMessage = document.getElementById('confirmDialogMessage');
    const btnConfirmCancel = document.getElementById('btnConfirmCancel');
    const btnConfirmOk = document.getElementById('btnConfirmOk');

    const toastContainer = document.getElementById('toastContainer');

    const confidenceDisplay = document.getElementById('confidenceDisplay');
    const docTypeDialog = document.getElementById('docTypeDialog');
    const docTypeGrid = document.getElementById('docTypeGrid');
    const btnDocTypeCancel = document.getElementById('btnDocTypeCancel');
    const docTypeLabel = document.getElementById('docTypeLabel');
    const textKindLabel = document.getElementById('textKindLabel');
    const btnChangeDocType = document.getElementById('btnChangeDocType');
    const docTypeHint = document.getElementById('docTypeHint');
    const docTypeHintText = document.getElementById('docTypeHintText');
    const btnUseDetectedType = document.getElementById('btnUseDetectedType');
    const paperTabs = document.getElementById('paperTabs');
    const papersDialog = document.getElementById('papersDialog');
    const papersDialogTitle = document.getElementById('papersDialogTitle');
    const papersDialogText = document.getElementById('papersDialogText');
    const papersPreview = document.getElementById('papersPreview');
    const btnPapersOne = document.getElementById('btnPapersOne');
    const btnPapersMany = document.getElementById('btnPapersMany');
    const passwordDialog = document.getElementById('passwordDialog');
    const passwordForm = document.getElementById('passwordForm');
    const passwordDialogText = document.getElementById('passwordDialogText');
    const passwordInput = document.getElementById('passwordInput');
    const passwordError = document.getElementById('passwordError');
    const btnPasswordSkip = document.getElementById('btnPasswordSkip');
    const cameraDialog = document.getElementById('cameraDialog');
    const cameraVideo = document.getElementById('cameraVideo');
    const btnCameraShot = document.getElementById('btnCameraShot');
    const btnCameraCancel = document.getElementById('btnCameraCancel');
    const offlineStatus = document.getElementById('offlineStatus');
    const btnInstallApp = document.getElementById('btnInstallApp');
    const offlineParts = document.getElementById('offlineParts');
    const btnSaveAllOffline = document.getElementById('btnSaveAllOffline');
    const itemsBox = document.getElementById('itemsBox');
    const productsBox = document.getElementById('productsBox');
    const installHint = document.getElementById('installHint');

    /* =========================================================
       THEME MANAGEMENT
       ========================================================= */
    function initTheme() {
      const saved = localStorage.getItem(THEME_KEY);
      const isLight = saved === 'light';
      applyTheme(isLight ? 'light' : 'dark');
    }

    function applyTheme(theme) {
      htmlEl.setAttribute('data-theme', theme);
      localStorage.setItem(THEME_KEY, theme);
      const icon = theme === 'light' ? '☀️' : '🌙';
      themeToggleBtn.textContent = icon;
      btnToggleThemeSetting.textContent = theme === 'light' ? 'Mudar para Escuro' : 'Mudar para Claro';
    }

    function toggleTheme() {
      const cur = htmlEl.getAttribute('data-theme') || 'dark';
      applyTheme(cur === 'dark' ? 'light' : 'dark');
      showToast('Tema atualizado!', 'ok');
    }

    themeToggleBtn.addEventListener('click', toggleTheme);
    btnToggleThemeSetting.addEventListener('click', toggleTheme);

    // Ajustes → descobrir a loja pelo CNPJ (consulta nos dados abertos da
    // Receita, só com internet; leitura/estabelecimentos.js)
    const chkConsultaCnpj = document.getElementById('chkConsultaCnpj');
    chkConsultaCnpj.checked = Leitura.consultaCnpjLigada();
    chkConsultaCnpj.addEventListener('change', () => {
      Leitura.ligarConsultaCnpj(chkConsultaCnpj.checked);
      showToast(chkConsultaCnpj.checked ? 'Com internet, a loja passa a ser descoberta pelo CNPJ.' : 'O app não consulta mais o CNPJ da loja.', 'ok');
    });

    /* =========================================================
       CUSTOM TOAST & CONFIRM MODAL (NO ALERT/CONFIRM)
       ========================================================= */
    function showToast(message, type = 'ok', duration = 3200) {
      const toast = document.createElement('div');
      toast.className = `toast-msg ${type}`;
      const icon = type === 'ok' ? '✓' : type === 'err' ? '✕' : 'ℹ';
      toast.innerHTML = `<span style="font-size:16px;">${icon}</span><span>${message}</span>`;
      toastContainer.appendChild(toast);
      setTimeout(() => {
        toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        setTimeout(() => toast.remove(), 300);
      }, duration);
    }

    let confirmResolver = null;
    function promptConfirm(title, message, okText = 'Confirmar', isDanger = true) {
      return new Promise((resolve) => {
        confirmResolver = resolve;
        confirmDialogTitle.textContent = title;
        confirmDialogMessage.textContent = message;
        btnConfirmOk.textContent = okText;
        if (isDanger) {
          btnConfirmOk.className = 'btn btn-danger';
        } else {
          btnConfirmOk.className = 'btn btn-primary';
        }
        confirmDialog.showModal();
      });
    }

    btnConfirmCancel.addEventListener('click', () => {
      confirmDialog.close();
      if (confirmResolver) confirmResolver(false);
    });

    btnConfirmOk.addEventListener('click', () => {
      confirmDialog.close();
      if (confirmResolver) confirmResolver(true);
    });

    /* =========================================================
       POP-UP DO TIPO DE DOCUMENTO
       ========================================================= */
    let docTypeResolver = null;
    function askDocType() {
      return new Promise((resolve) => {
        docTypeResolver = resolve;
        const suggested = localStorage.getItem(DOC_TYPE_KEY) || 'auto';
        docTypeGrid.innerHTML = '';
        const header = (text, parent) => {
          const h = document.createElement('div');
          h.className = 'doc-type-family';
          h.textContent = text;
          parent.appendChild(h);
        };
        const button = (tipo, nome, parent) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'doc-type-btn' + (tipo === suggested ? ' suggested' : '');
          b.dataset.tipo = tipo;
          b.innerHTML = escapeHtml(nome) + (tipo === suggested ? '<small>sugerido (último usado)</small>' : '');
          b.addEventListener('click', () => {
            localStorage.setItem(DOC_TYPE_KEY, tipo);
            docTypeDialog.close();
            const r = docTypeResolver; docTypeResolver = null;
            if (r) r(tipo);
          });
          parent.appendChild(b);
        };
        // First the types the app already reads, then every other type of the
        // catalog (leitura/catalogo.js): those are read as free text for now,
        // but the record keeps the chosen type
        header('Deixar o app decidir', docTypeGrid);
        button('auto', Leitura.catalogo.tipo('auto').pt, docTypeGrid);
        const more = document.createElement('details');
        more.className = 'doc-type-more';
        more.innerHTML = '<summary>Outros tipos de documento (por enquanto lidos como texto)</summary>';
        const moreGrid = document.createElement('div');
        moreGrid.className = 'doc-type-grid';
        more.appendChild(moreGrid);
        Leitura.catalogo.familias.forEach(f => {
          const ready = f.tipos.filter(t => t.id === 'livre' || Leitura.tipo(t.id).leitor);
          const others = f.tipos.filter(t => !ready.includes(t));
          if (ready.length) { header(f.pt, docTypeGrid); ready.forEach(t => button(t.id, t.pt, docTypeGrid)); }
          if (others.length) { header(f.pt, moreGrid); others.forEach(t => button(t.id, t.pt, moreGrid)); }
          if (others.some(t => t.id === suggested)) more.open = true;
        });
        docTypeGrid.appendChild(more);
        docTypeDialog.showModal();
      });
    }

    function cancelDocType() {
      if (docTypeDialog.open) docTypeDialog.close();
      const r = docTypeResolver; docTypeResolver = null;
      if (r) r(null);
    }
    btnDocTypeCancel.addEventListener('click', cancelDocType);
    docTypeDialog.addEventListener('cancel', (e) => { e.preventDefault(); cancelDocType(); });

    /* =========================================================
       PDF COM SENHA: asked when the file needs it; the password is
       only handed to the PDF reader, never saved
       ========================================================= */
    let passwordResolver = null;
    function askPassword(nome, errou) {
      return new Promise((resolve) => {
        passwordResolver = resolve;
        passwordDialogText.textContent = `${nome || 'Este arquivo'} tem senha. Digite a senha para abrir.`;
        passwordError.style.display = errou ? '' : 'none';
        passwordInput.value = '';
        passwordDialog.showModal();
        passwordInput.focus();
      });
    }
    function closePassword(senha) {
      if (passwordDialog.open) passwordDialog.close();
      passwordInput.value = '';
      const r = passwordResolver; passwordResolver = null;
      if (r) r(senha || null);
    }
    passwordForm.addEventListener('submit', (e) => { e.preventDefault(); closePassword(passwordInput.value); });
    btnPasswordSkip.addEventListener('click', () => closePassword(null));
    passwordDialog.addEventListener('cancel', (e) => { e.preventDefault(); closePassword(null); });

    // Rebuilds the paper on screen with another type, without reading again
    function retype(tipo) {
      const p = papers[currentPaper];
      if (!p) return;
      if (p.fonte && !p.fonte.img) {
        // A file (PDF with text, TXT, spreadsheet...): its text again, with the new type
        Object.assign(p, Leitura.lerArquivo(p.fonte, tipo), { label: p.label });
      } else {
        const resolved = tipo === 'auto' ? Leitura.texto.detectDocType(p.readings) : tipo;
        // A money type needs two readings to confirm the amount: read again if there is only one
        if ((Leitura.tipo(resolved).vitais.length || Leitura.tipo(resolved).itens) && p.readings.length < 2 && currentImage) { executeOCR(); return; }
        p.tipo = resolved;
      }
      p.result = Leitura.resultado(p);
      p.edited = null;
      Leitura.relacionar(papers);
      showPaper(currentPaper);
    }

    btnChangeDocType.addEventListener('click', async () => {
      if (!papers.length) return;
      const tipo = await askDocType();
      if (!tipo) return;
      currentDocType = tipo;
      retype(tipo);
    });

    btnUseDetectedType.addEventListener('click', () => {
      const tipo = btnUseDetectedType.dataset.tipo;
      if (!tipo || !papers.length) return;
      currentDocType = tipo;
      localStorage.setItem(DOC_TYPE_KEY, tipo);
      retype(tipo);
    });

    /* =========================================================
       VÁRIOS PAPÉIS NA FOTO
       ========================================================= */
    // Shows where the papers were found and asks whether to read them apart
    function askPapers(img, boxes, name) {
      return new Promise((resolve) => {
        const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
        const sc = Math.min(1, 700 / Math.max(w0, h0));
        papersPreview.width = Math.round(w0 * sc);
        papersPreview.height = Math.round(h0 * sc);
        const x = papersPreview.getContext('2d');
        x.drawImage(img, 0, 0, papersPreview.width, papersPreview.height);
        x.lineWidth = 4; x.strokeStyle = '#ef4444'; x.fillStyle = '#ef4444';
        x.font = 'bold 28px sans-serif';
        boxes.forEach((b, i) => {
          x.strokeRect(b.cx * sc, b.cy * sc, b.cw * sc, b.ch * sc);
          x.fillText(String(i + 1), b.cx * sc + 8, b.cy * sc + 30);
        });
        papersDialogTitle.textContent = `Encontrei ${boxes.length} papéis` + (name ? ` em ${name}` : '');
        papersDialogText.textContent = 'Posso ler cada um separado. Se for um papel só, toque em "É um papel só".';
        btnPapersMany.textContent = `Ler os ${boxes.length} separados`;
        const done = (answer) => { papersDialog.close(); btnPapersOne.onclick = btnPapersMany.onclick = null; resolve(answer); };
        btnPapersOne.onclick = () => done(false);
        btnPapersMany.onclick = () => done(true);
        papersDialog.showModal();
      });
    }
    papersDialog.addEventListener('cancel', (e) => { e.preventDefault(); if (btnPapersOne.onclick) btnPapersOne.onclick(); });

    // Puts the chosen paper on screen (its tab, its fields, its chip)
    function showPaper(i) {
      currentPaper = i;
      const p = papers[i];
      lastTipo = p.tipo;
      window.ocrDebug = p.result.debug;
      paperTabs.innerHTML = '';
      paperTabs.style.display = papers.length > 1 ? 'flex' : 'none';
      (papers.length > 1 ? papers : []).forEach((q, k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'paper-tab' + (k === i ? ' active' : '');
        const v = (q.edited || q.result.fields).find(f => f.key === 'Valor');
        b.textContent = (q.label || `Papel ${k + 1}`) + (v && v.val ? ' · ' + v.val : '');
        b.addEventListener('click', () => { if (k !== currentPaper) { stashEdits(); showPaper(k); } });
        paperTabs.appendChild(b);
      });
      if (p.img && p.img !== currentImage) { currentImage = p.img; processImageToCanvas(currentImage, 0); }
      renderFieldsEditor(Object.assign({}, p.result, { fields: p.edited || p.result.fields }));
    }

    // Keeps what the person typed in the current paper before switching tabs
    function stashEdits() {
      const p = papers[currentPaper];
      if (!p) return;
      p.edited = readFieldRows();
      if (trabalhoAtual && trabalhoAtual.estado === 'pronto') guardarPronto();   // o que a pessoa digitou também espera no aparelho
    }

    function readFieldRows() {
      const out = [];
      fieldsListContainer.querySelectorAll('.field-row').forEach(r => {
        const k = r.querySelector('.fld-key').value.trim();
        const v = r.querySelector('.fld-val').value.trim();
        if (k || v) out.push({ key: k || 'Campo', val: v, missing: !v && r.classList.contains('field-missing'), ia: r.classList.contains('field-ia') });
      });
      return out;
    }

    /* =========================================================
       NAVIGATION TABS    /* =========================================================
       NAVIGATION TABS
       ========================================================= */
    function switchTab(tabId) {
      navButtons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabId);
      });
      tabPages.forEach(page => {
        page.classList.toggle('active', page.id === tabId);
      });
      if (tabId === 'tab-history') {
        renderHistory();
      } else if (tabId === 'tab-export') {
        renderExportStats();
      } else if (tabId === 'tab-settings') {
        renderOfflineStatus();
      }
    }

    navButtons.forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    /* =========================================================
       LOCAL STORAGE REPOSITORY
       ========================================================= */
    function getReceipts() {
      try {
        const data = localStorage.getItem(STORAGE_KEY);
        if (!data) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_MOCK_DATA));
          return INITIAL_MOCK_DATA;
        }
        return JSON.parse(data);
      } catch (e) {
        console.error(e);
        return [];
      }
    }

    function saveReceipts(list) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }

    /* =========================================================
       IMAGE PREPROCESSING & OCR (THERMAL RECEIPT OPTIMIZATION)
       ========================================================= */
    function processImageToCanvas(img, rotation = 0) {
      const MAX_DIM = 1400;
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;

      // Scale down if larger than MAX_DIM preserving aspect ratio
      if (width > MAX_DIM || height > MAX_DIM) {
        if (width > height) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }
      }

      const isRotated90 = (rotation % 180) !== 0;
      previewCanvas.width = isRotated90 ? height : width;
      previewCanvas.height = isRotated90 ? width : height;

      const ctx = previewCanvas.getContext('2d');
      ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);

      ctx.save();
      ctx.translate(previewCanvas.width / 2, previewCanvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(img, -width / 2, -height / 2, width, height);
      ctx.restore();

      // Thermal paper preprocessing: Grayscale + Contrast boost formula
      // (g - 128) * 1.6 + 128 clamped to 0..255
      const imgData = ctx.getImageData(0, 0, previewCanvas.width, previewCanvas.height);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        const boosted = Math.min(255, Math.max(0, (gray - 128) * 1.6 + 128));
        data[i] = boosted;
        data[i + 1] = boosted;
        data[i + 2] = boosted;
      }
      ctx.putImageData(imgData, 0, 0);

      previewContainer.classList.add('has-image');
      previewEmpty.style.display = 'none';
      imageControls.style.display = 'flex';
    }

    /* =========================================================
       LEITURA QUE NÃO CANCELA (pedido 29): tela acesa enquanto lê; o trabalho
       (arquivos, escolhas e, no fim, o resultado de cada papel) fica guardado
       no aparelho para continuar sozinho se o Android recarregar a página;
       aviso antes de sair com leitura em andamento; pílula de andamento
       quando a pessoa está em outra aba do app.
       ========================================================= */
    const Trabalho = {
      db: null,
      abrir() {
        return this.db ? Promise.resolve(this.db) : new Promise((ok, erro) => {
          const r = indexedDB.open('leitor-ocr', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('trabalho');
          r.onsuccess = () => { this.db = r.result; ok(this.db); };
          r.onerror = () => erro(r.error);
        });
      },
      async op(modo, fn) {
        const db = await this.abrir();
        return new Promise((ok, erro) => { const q = fn(db.transaction('trabalho', modo).objectStore('trabalho')); q.onsuccess = () => ok(q.result); q.onerror = () => erro(q.error); });
      },
      salvar(obj) { return this.op('readwrite', s => s.put(obj, 'atual')).catch(err => console.warn('Trabalho não guardado:', err)); },
      ler() { return this.op('readonly', s => s.get('atual')).catch(() => null); },
      apagar() { return this.op('readwrite', s => s.delete('atual')).catch(() => {}); }
    };

    // A tela não apaga enquanto lê (Wake Lock); sem suporte, segue sem
    let wakeLock = null;
    async function segurarTela() {
      try {
        if (navigator.wakeLock && !wakeLock) {
          wakeLock = await navigator.wakeLock.request('screen');
          wakeLock.addEventListener('release', () => { wakeLock = null; });
        }
      } catch (err) { /* bateria baixa ou sem permissão: segue sem */ }
    }
    function soltarTela() {
      if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stashEdits();
      else if (lendo) segurarTela();   // o navegador solta a trava quando a aba some; ao voltar, pede de novo
    });
    window.addEventListener('beforeunload', e => { if (lendo) { e.preventDefault(); e.returnValue = ''; } });

    const pilulaLeitura = document.getElementById('pilulaLeitura');
    const pilulaTexto = document.getElementById('pilulaTexto');
    function atualizarPilula() {
      const ativa = document.querySelector('.nav-tab-btn.active');
      pilulaLeitura.hidden = !(lendo && ativa && ativa.dataset.tab !== 'tab-capture');
    }
    pilulaLeitura.addEventListener('click', () => { switchTab('tab-capture'); atualizarPilula(); });
    document.querySelectorAll('.nav-tab-btn').forEach(b => b.addEventListener('click', () => setTimeout(atualizarPilula, 0)));

    // Um papel do jeito que cabe no aparelho: sem a imagem (ela volta do arquivo) e sem o texto palavra a palavra
    function papelGuardavel(p) {
      const r = Object.assign({}, p.result);
      delete r.debug;
      return { tipo: p.tipo, label: p.label, fonte: sources.indexOf(p.fonte), box: p.box || null, codes: p.codes || [], tilt: p.tilt, grandes: p.grandes || [], datas: p.datas || [],
        edited: p.edited || null, result: r, readings: (p.readings || []).map(x => Object.assign({}, x, { words: [] })) };
    }
    async function guardarPronto() {
      if (!trabalhoAtual || !papers.length) return;
      trabalhoAtual.estado = 'pronto';
      trabalhoAtual.papeis = papers.map(papelGuardavel);
      await Trabalho.salvar(trabalhoAtual);
    }
    // Ao abrir o app: um trabalho interrompido continua sozinho; um pronto volta para a tela
    async function retomarTrabalho() {
      const t = await Trabalho.ler();
      if (!t || !t.arquivos || !t.arquivos.length) return;
      if (Date.now() - (t.quando || 0) > 24 * 3600 * 1000) { Trabalho.apagar(); return; }   // de ontem: não vale mais
      switchTab('tab-capture');
      ocrProgressWrap.style.display = 'flex';
      ocrStatusText.textContent = t.estado === 'pronto' ? 'Recuperando a leitura que ficou pronta...' : 'Continuando a leitura que foi interrompida...';
      const { fontes } = await Leitura.abrir(t.arquivos, text => { ocrStatusText.textContent = text; });
      if (!fontes.length) { Trabalho.apagar(); ocrProgressWrap.style.display = 'none'; return; }
      fontes.forEach((f, i) => { f.boxes = (t.boxes && t.boxes[i]) || null; });
      arquivosAtuais = t.arquivos;
      sources = fontes;
      currentDocType = t.tipo;
      currentRotation = t.rotacao || 0;
      const firstPhoto = fontes.find(f => f.img);
      currentImage = firstPhoto ? firstPhoto.img : textPreview(fontes[0]);
      processImageToCanvas(currentImage, currentRotation);
      btnRotate.style.display = fontes.length > 1 || !firstPhoto ? 'none' : '';
      trabalhoAtual = t;
      if (t.estado === 'pronto' && t.papeis && t.papeis.length) {
        if (firstPhoto) await Leitura.precisa('foto');   // o recorte do papel para a IA
        papers = t.papeis.map(q => { const fonte = sources[q.fonte] || sources[0]; return Object.assign({}, q, { fonte, img: fonte && fonte.img ? fonte.img : undefined, result: Object.assign({ debug: {} }, q.result) }); });
        ocrProgressWrap.style.display = 'none';
        showPaper(0);
        showToast('A leitura terminou enquanto você estava fora. Aqui está o resultado.', 'ok', 6000);
      } else {
        showToast('Continuando a leitura que foi interrompida.', 'ok', 5000);
        executeOCR();
      }
    }

    // Reads what was chosen (photos, PDF pages, files) with the reading engine
    // (leitura.js) and shows one tab per paper
    // While a reading runs, a new version waits: its banner shows at the end
    let lendo = false;
    let atualizacaoPendente = false;
    async function executeOCR() {
      lendo = true;
      segurarTela();
      atualizarPilula();
      try {
        await lerAgora();
      } finally {
        lendo = false;
        soltarTela();
        atualizarPilula();
        if (atualizacaoPendente) showUpdateToast();
      }
    }

    async function lerAgora() {
      ocrProgressWrap.style.display = 'flex';
      ocrProgressBar.style.width = '10%';
      ocrPercentText.textContent = '10%';
      ocrStatusText.textContent = 'Preparando a leitura...';

      let list;
      try {
        list = await Leitura.ler(sources, {
          tipo: currentDocType,
          rotacao: currentRotation,
          aviso: text => { ocrStatusText.textContent = text; pilulaTexto.textContent = text; },
          progresso: p => { ocrProgressBar.style.width = `${Math.max(15, p)}%`; ocrPercentText.textContent = `${p}%`; pilulaTexto.textContent = `${ocrStatusText.textContent} ${p}%`; }
        });
      } catch (err) {
        console.warn('OCR falhou:', err);
        // The demo receipts carry their own text. A real photo never gets
        // made-up fields: better nothing than a wrong amount.
        const preset = sources.length === 1 && sources[0].img && sources[0].img._presetText;
        if (!preset) {
          ocrProgressWrap.style.display = 'none';
          Trabalho.apagar(); trabalhoAtual = null;
          showToast(navigator.onLine ? 'Não consegui ler. Tente de novo.'
            : 'Sem internet, e o leitor de fotos ainda não está guardado neste aparelho. Com internet, abra Ajustes → Usar sem internet → Guardar tudo.', 'err', 8000);
          return;
        }
        const lines = preset.split('\n').map(t => ({ text: t.trim(), conf: 90 })).filter(l => l.text);
        const readings = [{ text: preset, conf: 0, words: [], lines }, { text: preset, conf: 0, words: [], lines }];
        const p = { readings, tipo: currentDocType === 'auto' ? Leitura.texto.detectDocType(readings) : currentDocType, codes: [], label: '', img: currentImage, fonte: sources[0] };
        p.result = Leitura.resultado(p);
        list = [p];
      }

      ocrProgressBar.style.width = '100%';
      ocrPercentText.textContent = '100%';
      ocrStatusText.textContent = 'Concluído!';
      setTimeout(() => {
        ocrProgressWrap.style.display = 'none';
      }, 500);

      list.forEach(p => { p.edited = null; });
      papers = list;
      const { pares, divisoes } = Leitura.relacionar(papers);
      showPaper(0);
      guardarPronto();   // o resultado espera no aparelho, mesmo se a página for recarregada

      const first = papers[0].result;
      if (papers.length > 1) {
        const ok = papers.filter(p => p.result.valor !== null).length;
        const money = papers.filter(p => p.result.expectsValue).length;
        showToast(`${papers.length} papéis lidos${money ? `, ${ok} com valor confirmado` : ''}. Confira cada aba.`, ok === money ? 'ok' : 'warn', 5000);
        pares.forEach(([a, b]) => showToast(`Papéis ${a} e ${b} parecem a mesma compra.`, 'ok', 5000));
        divisoes.forEach(d => showToast(`Conta paga em partes: veja ${papers[d.conta].label || 'o papel ' + (d.conta + 1)}.`, 'ok', 6000));
      } else if (first.modelo && !first.modelo.conferido) showToast(`O documento parece ter mudado de formato (modelo "${first.modelo.modelo.nome}"): ${first.modelo.falhas[0]}. Confira os campos.`, 'warn', 8000);
      else if (first.modelo) showToast(`Lido pelo modelo "${first.modelo.modelo.nome}", tudo conferido.`, 'ok');
      else if (first.itens && first.itens.length && first.valor === null) showToast(`${first.itens.length} lançamentos lidos.`, 'ok');
      else if (!first.expectsValue) showToast('Texto lido. Confira os campos.', 'ok');
      else if (first.valor !== null) showToast('Comprovante processado com sucesso!', 'ok');
      else if (first.candidates.length) showToast('Não tenho certeza do valor. Toque no valor certo.', 'warn');
      else showToast('Não consegui ler o valor. Digite no campo em vermelho.', 'warn');
      if (first.far) showToast('O texto está pequeno na foto. Tire mais de perto.', 'warn', 5000);
      // o leitor não leu tudo (OS da oficina: item que faltou, conta que não fecha): outra foto, e como tirar
      if (first.pedirFoto) showToast(`Não li tudo: ${first.pedirFoto.motivo}. Tire outra foto: ${first.pedirFoto.dicas.join(', ')}.`, 'warn', 9000);

      // Ajustes → "usar a IA sozinho": os papéis de dinheiro que ficaram sem valor vão para a IA
      if (Leitura.ia.sozinha() && Leitura.ia.temChave()) {
        for (let i = 0; i < papers.length; i++) {
          const p = papers[i], classe = Leitura.tipo(p.tipo).privacidade;
          // cofre das chaves trancado e a pessoa disse "Agora não": o PIN não é pedido de novo a cada papel
          if (p.img && p.result.expectsValue && p.result.valor === null && (classe === 'financeiro' || classe === 'comum') && !Leitura.tipo(p.tipo).semIA && await lerComIA(i, true) === 'trancado') break;
        }
      }
    }

    // Lê a foto do papel com a IA (nível C), pela chave da pessoa. A foto sai
    // do aparelho: a pessoa confirma antes (sempre, para saúde, documento
    // pessoal e rosto; para os outros, até pedir para não perguntar mais).
    // semPerguntar: a opção "usar a IA sozinho" de Ajustes já é a permissão
    // para comprovantes e notas. A chave vem do cofre: trancado, ele pede o PIN
    // (ou a digital); se a pessoa não abrir, nada sai e a função devolve 'trancado'.
    async function lerComIA(i, semPerguntar = false) {
      const p = papers[i];
      if (!p || !p.img) return;
      const prov = Leitura.ia.provedorAtual(), barrado = Leitura.ia.barrado(p, prov);
      if (barrado) { showToast(Leitura.ia.explicar({ codigo: barrado }), 'warn', 6000); return; }
      if (!prov) { showToast('Falta a chave da IA: Ajustes → Ler com IA.', 'warn', 6000); return; }
      const classe = Leitura.tipo(p.tipo).privacidade;
      const perguntar = Leitura.ia.precisaPerguntar(p.tipo, prov) && !(semPerguntar && (classe === 'financeiro' || classe === 'comum'));
      if (perguntar && !(await confirmarIA(p.tipo, prov))) return;
      stashEdits();
      const b = document.getElementById('btnLerIA');
      if (b) { b.disabled = true; b.textContent = '🤖 Lendo com a IA...'; }
      try {
        // numa foto com vários papéis, só o recorte deste papel vai para a IA
        const foto = p.box && p.fonte && p.fonte.img && Leitura.foto ? Leitura.foto.cropBox(p.fonte.img, p.box) : p.img;
        const lido = await Leitura.ia.lerFoto(foto, { provedor: prov, papel: p });
        const ia = Leitura.ia.aplicar(p, lido, p.edited);
        p.edited = null;
        if (i === currentPaper) showPaper(i);
        const temSugestao = ia.sugestao !== undefined && ia.sugestao !== null;
        showToast(temSugestao ? 'A IA leu um valor: confira e toque em "Usar" se estiver certo.' : ia.concorda ? 'A IA leu o mesmo valor.' : ia.campos ? `A IA preencheu ${ia.campos} campo${ia.campos > 1 ? 's' : ''}: confira.` : 'A IA não achou nada a mais nesta foto.', temSugestao ? 'warn' : 'ok', 6000);
      } catch (err) {
        console.warn('IA falhou:', err);
        showToast(Leitura.ia.explicar(err), 'err', 8000);
        if (i === currentPaper) showPaper(i);
        if (err && err.codigo === 'cofre-trancado') return 'trancado';
      }
    }

    // "Mandar a foto para a IA?": devolve true quando a pessoa confirma
    const iaDialog = document.getElementById('iaDialog');
    function confirmarIA(tipo, prov) {
      const t = Leitura.tipo(tipo), empresa = (Leitura.ia.provedores().find(x => x.id === prov) || {}).empresa || 'a empresa da IA';
      const sensivel = t.privacidade === 'saude' || t.privacidade === 'pessoal' || t.privacidade === 'biometrico';
      document.getElementById('iaDialogText').textContent = `A foto deste papel (${t.nome}) vai para ${empresa}, pela sua chave, para a IA ler. Só a foto vai: nada do histórico nem de outros papéis.`
        + (sensivel ? ` Este documento é ${t.privacidade === 'saude' ? 'de saúde' : t.privacidade === 'pessoal' ? 'pessoal' : 'de uma pessoa (rosto)'}: pense duas vezes antes de mandar para fora do aparelho.` : '')
        + (t.id === 'livre' ? ' Se for exame, receita ou outro papel de saúde, não mande.' : '');
      document.getElementById('iaDialogLembrar').style.display = sensivel ? 'none' : 'flex';
      document.getElementById('chkIaNaoPerguntar').checked = false;
      return new Promise(ok => {
        const fecha = sim => {
          btnIaSim.removeEventListener('click', simH); btnIaNao.removeEventListener('click', naoH); iaDialog.removeEventListener('cancel', cancelH);
          if (sim && !sensivel && document.getElementById('chkIaNaoPerguntar').checked) Leitura.ia.naoPerguntarMais();
          if (iaDialog.open) iaDialog.close();
          ok(sim);
        };
        const btnIaSim = document.getElementById('btnIaSim'), btnIaNao = document.getElementById('btnIaNao');
        const simH = () => fecha(true), naoH = () => fecha(false), cancelH = e => { e.preventDefault(); fecha(false); };
        btnIaSim.addEventListener('click', simH); btnIaNao.addEventListener('click', naoH); iaDialog.addEventListener('cancel', cancelH);
        iaDialog.showModal();
      });
    }

    /* =========================================================
       FIELDS EDITOR (CAPTURE TAB)
       ========================================================= */
    function renderFieldsEditor(result) {
      fieldsListContainer.innerHTML = '';
      confidenceVal.textContent = result.status.text;
      confidenceDisplay.className = 'confidence-chip ' + result.status.cls;

      // The amount is the point of the reading, so for money documents its
      // field is always on screen: empty and in red when not confirmed
      const list = result.fields.slice();
      if (result.expectsValue && !list.some(f => f.key === 'Valor')) {
        const at = list.findIndex(f => ORDERED_FIELD_KEYS.indexOf(f.key) > ORDERED_FIELD_KEYS.indexOf('Valor'));
        list.splice(at === -1 ? list.length : at, 0, { key: 'Valor', val: '', missing: true });
      }

      list.forEach(f => {
        const row = createFieldRow(f.key, f.val, f.missing, f.ia);
        // A card slip: "this card is mine" teaches the app the person's card
        // (only the last 4 digits, kept on this device), to tell her part of a
        // bill paid by several people
        const last4 = f.key === 'Cartão' && (String(f.val).match(/\d{4}$/) || [])[0];
        if (last4 && !Leitura.meusCartoes().includes(last4)) {
          const mine = document.createElement('button');
          mine.type = 'button';
          mine.className = 'btn btn-secondary btn-sm card-mine-btn';
          mine.textContent = `💳 O cartão final ${last4} é meu`;
          mine.addEventListener('click', () => {
            Leitura.marcarCartaoMeu(last4);
            showToast(`Cartão final ${last4} guardado como seu (só neste aparelho).`, 'ok');
            if (!papers.length) { mine.remove(); return; }
            stashEdits();
            Leitura.relacionar(papers);
            showPaper(currentPaper);
          });
          fieldsListContainer.appendChild(mine);
        }
        // Readings that disagreed: offer each amount as a button
        if (f.key === 'Valor' && f.missing && result.candidates.length) {
          const box = document.createElement('div');
          box.className = 'valor-candidates';
          box.innerHTML = '<span>Li valores diferentes, toque no certo:</span>';
          result.candidates.forEach(num => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'valor-chip';
            chip.textContent = formatBRL(num);
            chip.addEventListener('click', () => {
              const input = row.querySelector('.fld-val');
              input.value = formatBRL(num);
              input.dispatchEvent(new Event('input'));
              box.remove();
            });
            box.appendChild(chip);
          });
          fieldsListContainer.appendChild(box);
        }
        // The amount the AI read: a one-tap suggestion right under the field, never filled in by itself
        if (f.key === 'Valor' && result.ia && result.ia.sugestao !== undefined && result.ia.sugestao !== null) {
          const sugestao = result.ia.sugestao, nome = (Leitura.ia.provedores().find(p => p.id === result.ia.provedor) || {}).nome || 'A IA';
          const box = document.createElement('div');
          box.className = 'valor-candidates ia-resumo';
          box.innerHTML = `<span>🤖 ${escapeHtml(nome)} leu o valor ${escapeHtml(formatBRL(sugestao))}${f.val ? ', diferente da leitura do aparelho' : ''}:</span>`;
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'valor-chip';
          chip.id = 'btnUsarValorIA';
          chip.textContent = `Usar ${formatBRL(sugestao)}`;
          chip.addEventListener('click', () => {
            const input = row.querySelector('.fld-val');
            input.value = formatBRL(sugestao);
            input.dispatchEvent(new Event('input'));
            row.classList.add('field-ia');
            box.remove();
          });
          box.appendChild(chip);
          fieldsListContainer.appendChild(box);
        }
      });

      // The nota fiscal has a QR code with its official page: a button opens
      // it (with internet) for the person to check the nota at the Sefaz
      if (result.sefaz) {
        const ver = document.createElement('button');
        ver.type = 'button';
        ver.id = 'btnVerSefaz';
        ver.className = 'btn btn-secondary btn-sm card-mine-btn';
        ver.textContent = '🧾 Ver a nota no site da Sefaz (com internet)';
        ver.addEventListener('click', () => {
          if (navigator.onLine === false) { showToast('Sem internet agora. Tente de novo quando tiver.', 'warn'); return; }
          window.open(result.sefaz, '_blank', 'noopener');
        });
        fieldsListContainer.appendChild(ver);
      }

      // As datas com o papel de cada uma (leitura/datas.js): só para ver, ao lado do campo "Data", que não muda
      const datas = (result.datasComPapel || []).filter(d => d.papel);
      if (datas.length) {
        const lista = document.createElement('p');
        lista.id = 'datasComPapel';
        lista.className = 'fields-note';
        lista.textContent = '📅 Datas no papel, a conferir: ' + datas.map(d => `${d.nome} ${d.data}`).join(' · ') + '.';
        fieldsListContainer.appendChild(lista);
      }

      // Read with AI (level C): photos only, only with a key; once read, the
      // amount it found is a one-tap suggestion, never filled in by itself
      const paper = papers[currentPaper];
      if (paper && paper.img && Leitura.ia.temChave() && !result.ia && Leitura.ia.barrado(paper, Leitura.ia.provedorAtual()) === 'saude') {
        // papel de saúde e IA gratuita: em vez do botão, o motivo
        const aviso = document.createElement('p');
        aviso.id = 'avisoSaudeIA';
        aviso.className = 'fields-note';
        aviso.textContent = '🔒 ' + Leitura.ia.explicar({ codigo: 'saude' });
        fieldsListContainer.appendChild(aviso);
      } else if (paper && paper.img && Leitura.ia.temChave() && !result.ia && !Leitura.tipo(result.tipo).semIA) {
        const b = document.createElement('button');
        b.type = 'button';
        b.id = 'btnLerIA';
        b.className = 'btn btn-secondary btn-sm card-mine-btn';
        b.textContent = '🤖 Ler com IA (a foto sai do aparelho)';
        b.addEventListener('click', () => lerComIA(currentPaper));
        fieldsListContainer.appendChild(b);
      }
      if (result.ia && (result.ia.sugestao === undefined || result.ia.sugestao === null)) {
        const box = document.createElement('div');
        box.className = 'valor-candidates ia-resumo';
        const nome = (Leitura.ia.provedores().find(p => p.id === result.ia.provedor) || {}).nome || 'A IA', n = result.ia.campos;
        box.innerHTML = `<span>🤖 ${escapeHtml(nome)} leu esta foto${result.ia.concorda ? ' e leu o mesmo valor' : ''}${n ? `; preencheu ${n} campo${n > 1 ? 's' : ''} (borda tracejada: confira)` : ''}.${result.ia.observacao ? ' Ilegível: ' + escapeHtml(result.ia.observacao) : ''}</span>`;
        fieldsListContainer.appendChild(box);
      }

      // Transactions of a bank statement or card bill (file, PDF or photo),
      // or the purchases of a notification screenshot; a payment and its
      // refund on the same day stay on the list, struck through
      const items = result.itens || [];
      itemsBox.style.display = items.length ? '' : 'none';
      const MAX_ITEMS = 200;
      itemsBox.innerHTML = items.length ? `<table class="items-table"><thead><tr><th>Data</th><th>Descrição</th><th>Valor</th></tr></thead><tbody>${
        items.slice(0, MAX_ITEMS).map(i => `<tr${i.anulado ? ' class="anulado"' : i.repetido ? ' class="repetido"' : ''}><td>${escapeHtml(i.data + (i.hora ? ' ' + i.hora : ''))}</td><td>${escapeHtml(i.descricao)}${i.anulado ? '<small class="tag">anulado</small>' : ''}${i.repetido ? `<small class="tag">já em ${escapeHtml(i.repetido)}</small>` : ''}${i.mesmaCompra ? `<small class="tag">mesma compra: ${escapeHtml(i.mesmaCompra)}</small>` : ''}</td><td class="${i.valor < 0 ? 'neg' : ''}">${escapeHtml((i.valor < 0 ? '-' : '') + (result.moeda ? result.moeda + ' ' + Math.abs(i.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : formatBRL(Math.abs(i.valor))))}</td></tr>`).join('')
      }</tbody></table>${items.length > MAX_ITEMS ? `<p>e mais ${items.length - MAX_ITEMS} lançamentos (todos são guardados ao salvar)</p>` : ''}` : '';

      // The products of a receipt: detail of its one amount, folded under the fields
      const prods = result.produtos || [];
      productsBox.style.display = prods.length ? '' : 'none';
      productsBox.open = false;
      const qtd = p => p.unidade === 'kg' ? `${String(p.qtd).replace('.', ',')} kg` : `${p.qtd} ${p.unidade} × ${formatBRL(p.precoUnit)}`;
      productsBox.innerHTML = prods.length ? `<summary>${result.produtosResumo ? escapeHtml(result.produtosResumo) : prods.length + ' produtos · ' + (result.produtosConferido ? 'a soma confere com o valor a pagar'
        : 'confira: a soma não fecha com o valor a pagar' + (result.produtosDiferenca ? ` (diferença de ${formatBRL(Math.abs(result.produtosDiferenca))})` : ''))}</summary>
        <table class="items-table"><thead><tr><th>Produto</th><th>Quantidade</th><th>Valor</th></tr></thead><tbody>${
        prods.map(p => `<tr><td>${escapeHtml(p.descricao)}${p.desconto ? `<small class="tag">desconto ${escapeHtml(formatBRL(p.desconto))}</small>` : ''}</td><td>${escapeHtml(qtd(p))}</td><td>${escapeHtml(formatBRL(p.valor))}</td></tr>`).join('')
      }</tbody></table>` : '';

      // Category and type: "Saúde › Pedido de exame"
      const shownType = Leitura.tipo(result.tipo), family = Leitura.catalogo.familia(shownType.familia);
      const homes = Leitura.appsDoTipo(shownType.id).map(a => a.nome);
      docTypeLabel.textContent = '📄 ' + (family && shownType.id !== 'livre' ? family.pt + ' › ' : '') + shownType.nome + (homes.length ? ' · ' + homes.join(', ') : '')
        + (result.modelo ? ` · modelo "${result.modelo.modelo.nome}" v${result.modelo.modelo.versao}` : '');
      textKindLabel.textContent = '✍️ ' + result.textKind.label;
      if (result.hint) {
        docTypeHintText.textContent = 'Parece ser: ' + Leitura.tipo(result.hint).nome + '.';
        btnUseDetectedType.dataset.tipo = result.hint;
        docTypeHint.style.display = 'flex';
      } else {
        docTypeHint.style.display = 'none';
      }

      fieldsEditorCard.style.display = 'flex';
      fieldsEditorCard.scrollIntoView({ behavior: 'smooth' });
    }

    function createFieldRow(key = '', val = '', missing = false, ia = false) {
      const row = document.createElement('div');
      row.className = missing ? 'field-row field-missing' : 'field-row';
      if (ia) { row.classList.add('field-ia'); row.title = 'Lido pela IA: confira'; }
      const multiline = key === 'Texto';
      row.innerHTML = `
        <input type="text" class="fld fld-sm fld-key" value="${escapeHtml(key)}" placeholder="Campo">
        ${multiline
          ? `<textarea class="fld fld-sm fld-val" placeholder="Texto">${escapeHtml(val)}</textarea>`
          : `<input type="text" class="fld fld-sm fld-val" value="${escapeHtml(val)}" placeholder="${missing ? 'Não detectado — digite aqui' : 'Valor'}">`}
        <button type="button" class="btn-field-del" title="Remover">✕</button>
      `;
      row.querySelector('.btn-field-del').addEventListener('click', () => {
        row.remove();
      });
      if (missing) {
        // The red alert clears as soon as the amount is typed in
        const valInput = row.querySelector('.fld-val');
        valInput.addEventListener('input', () => {
          row.classList.toggle('field-missing', !valInput.value.trim());
        });
      }
      fieldsListContainer.appendChild(row);
      return row;
    }

    btnAddField.addEventListener('click', () => {
      createFieldRow('', '');
    });

    btnDiscardReceipt.addEventListener('click', () => {
      Trabalho.apagar(); trabalhoAtual = null;
      fieldsEditorCard.style.display = 'none';
      fieldsListContainer.innerHTML = '';
      editingReceiptId = null;
      showToast('Edição descartada', 'warn');
    });

    btnSaveReceipt.addEventListener('click', () => {
      stashEdits();
      // One record per paper; empty fields (an amount not typed in) are left out
      const records = papers.length
        ? papers.map(p => ({ tipo: p.tipo, fields: (p.edited || p.result.fields).filter(f => f.val).map(f => ({ key: f.key, val: f.val })), itens: p.result.itens, moeda: p.result.moeda,
          produtos: p.result.produtos, estabelecimento: p.result.estabelecimento, operacional: p.result.operacional, financeiro: p.result.financeiro }))
        : [{ tipo: lastTipo, fields: readFieldRows().filter(f => f.val).map(f => ({ key: f.key, val: f.val })) }];
      // The person corrected the store's name: this device remembers it for that CNPJ
      papers.forEach(p => {
        const e = p.result.estabelecimento, antes = (p.result.fields.find(f => f.key === 'Estabelecimento') || {}).val;
        const agora = ((p.edited || []).find(f => f.key === 'Estabelecimento') || {}).val;
        if (e && e.cnpj && p.edited && agora !== undefined && agora !== antes) Leitura.lembrarNomeEstabelecimento(e.cnpj, agora.trim());
      });

      if (records.every(r => r.fields.length === 0)) {
        showToast('Adicione ao menos um campo para salvar!', 'warn');
        return;
      }

      const list = getReceipts();

      if (editingReceiptId) {
        const idx = list.findIndex(item => item.id === editingReceiptId);
        if (idx !== -1) {
          list[idx].fields = records[0].fields;
          list[idx].updatedAt = new Date().toISOString();
        }
        editingReceiptId = null;
        showToast('Comprovante atualizado com sucesso!', 'ok');
      } else {
        const now = Date.now();
        records.filter(r => r.fields.length).forEach((r, i) => {
          list.unshift(Object.assign({ id: 'rec_' + (now + i), savedAt: new Date().toISOString(), tipo: r.tipo, fields: r.fields }, r.itens ? { itens: r.itens } : {}, r.moeda ? { moeda: r.moeda } : {},
            r.produtos ? { produtos: r.produtos } : {}, r.estabelecimento ? { estabelecimento: r.estabelecimento } : {}, r.operacional ? { operacional: r.operacional, financeiro: r.financeiro } : {}));
        });
        showToast(records.length > 1 ? `${records.length} comprovantes salvos!` : 'Comprovante salvo com sucesso!', 'ok');
      }

      saveReceipts(list);
      Trabalho.apagar(); trabalhoAtual = null;
      fieldsEditorCard.style.display = 'none';
      papers = [];
      resetPhotoState();
      switchTab('tab-history');
    });

    /* =========================================================
       IMAGE CAPTURE & ROTATION HANDLERS
       ========================================================= */
    function resetPhotoState() {
      currentImage = null;
      sources = [];
      btnRotate.style.display = '';
      currentRotation = 0;
      previewCanvas.width = 0;
      previewCanvas.height = 0;
      previewContainer.classList.remove('has-image');
      previewEmpty.style.display = 'flex';
      imageControls.style.display = 'none';
      fileInputCamera.value = '';
      fileInputGallery.value = '';
    }

    // Photos and files chosen by the person: the engine opens each one (photos,
    // PDF pages, TXT, CSV, OFX, spreadsheets, Word) and says which it could not
    async function handleFiles(fileList) {
      const files = Array.from(fileList || []).filter(Boolean);
      if (!files.length) return;
      arquivosAtuais = files;
      ocrProgressWrap.style.display = 'flex';
      const { fontes, recusados } = await Leitura.abrir(files, text => { ocrStatusText.textContent = text; }, askPassword);
      ocrProgressWrap.style.display = 'none';
      recusados.forEach(r => showToast(`${r.nome}: ${r.motivo}.`, r.parcial ? 'warn' : 'err', 6000));
      if (fontes.length) startReading(fontes);
    }

    async function startReading(fontes) {
      const firstPhoto = fontes.find(f => f.img);
      currentImage = firstPhoto ? firstPhoto.img : textPreview(fontes[0]);
      currentRotation = 0;
      processImageToCanvas(currentImage, 0);
      // Ask what the document is before reading, so the right fields are
      // expected; an OFX file already says it is a statement or a card bill
      const suggested = [...new Set(fontes.map(f => f.tipoSugerido))];
      const tipo = suggested.length === 1 && suggested[0] ? suggested[0] : await askDocType();
      if (!tipo) { resetPhotoState(); return; }
      currentDocType = tipo;
      // Several papers in a photo? Show them and ask before reading apart
      for (const fonte of fontes) {
        fonte.boxes = null;
        if (tipo === 'livre' || !fonte.img) continue;
        const boxes = await Leitura.acharPapeis(fonte.img);
        if (boxes.length >= 2 && await askPapers(fonte.img, boxes, fonte.nome)) fonte.boxes = boxes;
        else if (boxes.length === 1 && boxes[0].sozinho) fonte.boxes = boxes;   // um papel grande e pedaços de outros na borda: lê o recorte dele
      }
      sources = fontes;
      btnRotate.style.display = fontes.length > 1 || !firstPhoto ? 'none' : '';   // turning one photo at a time only
      // o trabalho fica guardado para continuar se a página for recarregada no meio
      trabalhoAtual = arquivosAtuais ? { estado: 'lendo', arquivos: arquivosAtuais, tipo, rotacao: currentRotation, boxes: fontes.map(f => f.boxes || null), quando: Date.now() } : null;
      if (trabalhoAtual) Trabalho.salvar(trabalhoAtual); else Trabalho.apagar();
      executeOCR();
    }

    // A file without a picture (PDF with text, TXT, spreadsheet...): its first
    // lines drawn on the preview, so the person sees what was opened
    function textPreview(fonte) {
      const text = fonte.texto || (fonte.linhas || []).map(l => l.join('  ')).join('\n');
      const lines = text.split('\n').filter(l => l.trim()).slice(0, 40);
      const c = document.createElement('canvas');
      c.width = 900; c.height = Math.max(200, 30 + lines.length * 22);
      const x = c.getContext('2d');
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = '#111111'; x.font = '16px monospace';
      lines.forEach((l, k) => x.fillText(l.slice(0, 90), 16, 28 + k * 22));
      return c;
    }

    // On a computer the camera is a live preview; on the phone the camera app opens
    let cameraStream = null;
    const hasLiveCamera = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && matchMedia('(hover: hover) and (pointer: fine)').matches;
    async function openLiveCamera() {
      try {
        cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 3840 }, height: { ideal: 2160 } }, audio: false });
      } catch (err) {
        console.warn('Câmera:', err);
        showToast('Não consegui abrir a câmera. Escolha um arquivo.', 'warn');
        if (cameraParaCartao) { cameraParaCartao = false; fileInputCartao.click(); } else fileInputGallery.click();
        return;
      }
      cameraVideo.srcObject = cameraStream;
      cameraDialog.showModal();
    }
    function closeLiveCamera() {
      if (cameraStream) cameraStream.getTracks().forEach(t => t.stop());
      cameraStream = null;
      cameraVideo.srcObject = null;
      if (cameraDialog.open) cameraDialog.close();
    }
    btnCameraCancel.addEventListener('click', closeLiveCamera);
    cameraDialog.addEventListener('cancel', (e) => { e.preventDefault(); closeLiveCamera(); });
    btnCameraShot.addEventListener('click', () => {
      if (!cameraVideo.videoWidth) return;
      const c = document.createElement('canvas');
      c.width = cameraVideo.videoWidth; c.height = cameraVideo.videoHeight;
      c.getContext('2d').drawImage(cameraVideo, 0, 0);
      closeLiveCamera();
      // foto do cartão: vai direto para o leitor de cartão, sem virar arquivo nem trabalho guardado
      if (cameraParaCartao) { cameraParaCartao = false; lerCartao(c); return; }
      // vira um arquivo, para o trabalho poder ser guardado e continuado
      c.toBlob(b => handleFiles([new File([b], 'camera.jpg', { type: 'image/jpeg' })]), 'image/jpeg', 0.92);
    });

    btnCamera.addEventListener('click', () => { cameraParaCartao = false; hasLiveCamera() ? openLiveCamera() : fileInputCamera.click(); });

    // Cartão de crédito ou débito: a leitura não passa pelo histórico nem pelo trabalho guardado
    let cameraParaCartao = false;
    const cartaoDialog = document.getElementById('cartaoDialog');
    const cartaoResultado = document.getElementById('cartaoResultado');
    const fileInputCartao = document.getElementById('fileInputCartao');
    const abrirCameraCartao = () => { cameraParaCartao = true; hasLiveCamera() ? openLiveCamera() : (cameraParaCartao = false, fileInputCartao.click()); };
    document.getElementById('btnCartao').addEventListener('click', abrirCameraCartao);
    document.getElementById('btnCartaoOutra').addEventListener('click', () => { cartaoDialog.close(); abrirCameraCartao(); });
    document.getElementById('btnCartaoFechar').addEventListener('click', () => cartaoDialog.close());
    fileInputCartao.addEventListener('change', e => { const f = e.target.files[0]; fileInputCartao.value = ''; if (f) lerCartao(f); });
    // print da tela do app do banco (cartão virtual) ou uma foto da galeria
    const fileInputCartaoImagem = document.getElementById('fileInputCartaoImagem');
    document.getElementById('btnCartaoImagem').addEventListener('click', () => fileInputCartaoImagem.click());
    fileInputCartaoImagem.addEventListener('change', e => { const f = e.target.files[0]; fileInputCartaoImagem.value = ''; if (f) lerCartao(f); });
    async function lerCartao(foto) {
      cartaoResultado.textContent = 'Lendo o cartão...';
      if (!cartaoDialog.open) cartaoDialog.showModal();
      let c = null;
      try { c = await Leitura.lerCartao(foto, { aviso: t => { cartaoResultado.textContent = t; } }); }
      catch (err) { console.warn('Cartão:', err && err.message); }
      cartaoResultado.textContent = '';
      if (!c) { cartaoResultado.textContent = 'Não achei um cartão nesta foto. Tire de perto, com o cartão deitado e sem reflexo.'; return; }
      const linha = (rotulo, valor) => { const d = document.createElement('div'); const b = document.createElement('strong'); b.textContent = rotulo + ': '; d.append(b, valor || '—'); cartaoResultado.append(d); };
      linha('Número', c.final ? '•••• ' + c.final + ' ✓' : c.virtual ? 'não lido (no app do banco, toque em "mostrar número" antes do print, ou digite o final)' : 'não lido (tire outra foto, mais de perto)');
      linha('Bandeira', c.bandeira);
      linha('Nome', c.nome);
      linha('Validade', c.validade);
      linha('Banco', c.emissor);
      if (c.virtual) linha('Tipo', c.virtual === 'temporario' ? 'Cartão virtual temporário' : 'Cartão virtual');
    }
    btnUpload.addEventListener('click', () => fileInputGallery.click());

    fileInputCamera.addEventListener('change', (e) => handleFiles(e.target.files));
    fileInputGallery.addEventListener('change', (e) => handleFiles(e.target.files));

    btnRotate.addEventListener('click', () => {
      if (!currentImage) return;
      currentRotation = (currentRotation + 90) % 360;
      processImageToCanvas(currentImage, currentRotation);
      if (trabalhoAtual) { trabalhoAtual.rotacao = currentRotation; trabalhoAtual.estado = 'lendo'; delete trabalhoAtual.papeis; Trabalho.salvar(trabalhoAtual); }
      executeOCR();
    });

    btnResetPhoto.addEventListener('click', () => {
      resetPhotoState();
      fieldsEditorCard.style.display = 'none';
      showToast('Foto removida', 'warn');
    });

    /* =========================================================
       OFFLINE (SERVICE WORKER) & INSTALL
       ========================================================= */
    let offlineReady = false;
    let installPrompt = null;

    // sw.js keeps a copy of every file of the app on the device, so it opens
    // and reads without internet. sw.js takes over as soon as a new version is
    // installed (skipWaiting + clients.claim): the banner to reload shows when
    // that happens (controllerchange), not on the first visit, when there was
    // no version before.
    async function setupOffline() {
      if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) {
        offlineStatus.textContent = 'Este navegador não guarda o app para uso sem internet.';
        renderOfflineStatus();
        return;
      }
      try {
        let tinhaVersao = !!navigator.serviceWorker.controller;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (tinhaVersao) showUpdateToast();
          tinhaVersao = true;
        });
        await navigator.serviceWorker.register('./sw.js');
        await navigator.serviceWorker.ready;
        offlineReady = true;
      } catch (err) {
        console.warn('Sem cópia offline:', err);
      }
      renderOfflineStatus();
    }

    // "Atualizar" reloads into the new version; "Depois" closes the banner,
    // and the new version opens the next time the app is opened
    function showUpdateToast() {
      if (lendo) { atualizacaoPendente = true; return; }
      atualizacaoPendente = false;
      if (toastContainer.querySelector('.update-toast')) return;
      const toast = document.createElement('div');
      toast.className = 'toast-msg ok update-toast';
      toast.innerHTML = '<span>Nova versão pronta.</span>'
        + '<button type="button" class="btn btn-ghost btn-sm" data-acao="depois">Depois</button>'
        + '<button type="button" class="btn btn-primary btn-sm" data-acao="atualizar">Atualizar</button>';
      toast.querySelector('[data-acao="atualizar"]').addEventListener('click', () => location.reload());
      toast.querySelector('[data-acao="depois"]').addEventListener('click', () => toast.remove());
      toastContainer.appendChild(toast);
    }

    function renderOfflineStatus() {
      const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
      if (offlineReady) offlineStatus.textContent = `Versão ${APP_VERSION} guardada neste aparelho: o app abre sem internet. Para ler sem internet, as partes abaixo precisam estar guardadas.`;
      else if (offlineStatus.textContent === 'Verificando...') offlineStatus.textContent = 'Guardando os arquivos do app neste aparelho...';
      btnInstallApp.style.display = installPrompt ? '' : 'none';
      installHint.textContent = standalone ? 'Você está usando o app instalado.'
        : installPrompt ? 'Instalar cria um ícone na tela inicial, como um aplicativo.'
        : 'Para ter um ícone na tela inicial: no Chrome, menu ⋮ → "Adicionar à tela inicial"; no iPhone, botão Compartilhar → "Adicionar à Tela de Início".';
      renderOfflineParts();
    }

    // The heavy parts of the reading engine (photo reader, PDF, codes) are kept
    // on the device the first time they are used, or all at once here
    const HEAVY_PARTS = ['foto', 'neural', 'pdf', 'codigos'];
    async function partSaved(id) {
      if (!('caches' in window)) return false;
      for (const f of Leitura.catalogo.capacidades[id].pesados) {
        // a list inside the list: alternatives, the device uses one of them
        const any = [].concat(f);
        let saved = false;
        for (const g of any) if (await caches.match(Leitura.url(g))) saved = true;
        if (!saved) return false;
      }
      return true;
    }
    async function renderOfflineParts() {
      let missing = 0;
      const rows = [];
      for (const id of HEAVY_PARTS) {
        const c = Leitura.catalogo.capacidades[id];
        const ok = await partSaved(id);
        if (!ok) missing += c.mb;
        rows.push(`<li>${ok ? '✅' : '⬜'} ${escapeHtml(c.pt)} <small>(${String(c.mb).replace('.', ',')} MB, ${ok ? 'guardado' : 'baixa na primeira vez que for usado'})</small></li>`);
      }
      offlineParts.innerHTML = `<ul>${rows.join('')}</ul>`;
      btnSaveAllOffline.style.display = offlineReady && missing ? '' : 'none';
      if (!btnSaveAllOffline.disabled) btnSaveAllOffline.querySelector('span').textContent = `⬇️ Guardar tudo para usar sem internet (${missing.toFixed(1).replace('.', ',')} MB)`;
    }
    btnSaveAllOffline.addEventListener('click', async () => {
      btnSaveAllOffline.disabled = true;
      try {
        for (const id of HEAVY_PARTS) for (const f of Leitura.catalogo.capacidades[id].pesados.flat()) {
          btnSaveAllOffline.querySelector('span').textContent = 'Guardando ' + f.split('/').pop() + '...';
          const r = await fetch(Leitura.url(f));
          if (!r.ok) throw new Error(f);
          await r.arrayBuffer();   // sw.js keeps a copy as it passes
        }
        // sw.js não guarda o que não cabe no aparelho; o arquivo chega aqui do mesmo jeito
        if ((await Promise.all(HEAVY_PARTS.map(partSaved))).includes(false)) showToast('Falta espaço neste aparelho para guardar tudo. Com internet, o app lê do mesmo jeito.', 'err', 8000);
        else showToast('Tudo guardado: o app lê fotos (com os dois leitores), PDF e códigos sem internet.', 'ok', 5000);
      } catch (err) {
        showToast('Não consegui guardar tudo. Confira a internet e tente de novo.', 'err');
      }
      btnSaveAllOffline.disabled = false;
      renderOfflineParts();
    });

    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; renderOfflineStatus(); });
    window.addEventListener('appinstalled', () => { installPrompt = null; renderOfflineStatus(); showToast('App instalado! Procure o ícone na tela inicial.', 'ok', 5000); });
    btnInstallApp.addEventListener('click', async () => {
      if (!installPrompt) return;
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null;
      renderOfflineStatus();
    });

    /* =========================================================
       SAMPLE RECEIPT PRESETS (DEMO HELPERS)
       ========================================================= */
    function loadSampleReceipt(title, text) {
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 800;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#111111';
      ctx.font = 'bold 20px monospace';
      
      const lines = text.trim().split('\n');
      lines.forEach((l, idx) => {
        ctx.fillText(l.trim(), 40, 60 + idx * 28);
      });

      const img = new Image();
      img.onload = () => {
        img._presetText = text;
        currentImage = img;
        currentRotation = 0;
        currentDocType = 'cartao';
        sources = [{ img, nome: '', boxes: null }];
        arquivosAtuais = null; trabalhoAtual = null; Trabalho.apagar();   // o exemplo não é guardado
        processImageToCanvas(img, 0);
        executeOCR();
      };
      img.src = canvas.toDataURL('image/png');
    }

    samplePosto.addEventListener('click', () => {
      loadSampleReceipt('Posto', `
POSTO IPIRANGA AUTO POSTO LTDA
CNPJ: 04.238.995/0001-42
AV BANDEIRANTES 2400 - SP
COMPROVANTE DE PAGAMENTO
VIA CLIENTE
DATA: 14/10/2024 HORA: 14:26
MASTERCARD CREDITO
A VISTA
TERMINAL: POS94812
NSU: 084920
AUTORIZACAO: 849102
AID: A0000000041010
VALOR TOTAL: R$ 150,00
      `);
    });

    sampleRest.addEventListener('click', () => {
      loadSampleReceipt('Restaurante', `
RESTAURANTE E PIZZARIA BELLA LTDA
CNPJ: 18.902.341/0001-88
RUA DOS PINHEIROS 450 - SP
ESTABELECIMENTO: BELLA PIZZA
VIA CLIENTE
DATA: 11/10/2024 HORA: 21:10
ELO CREDITO
PARCELADO 2X
TERMINAL: STN30129
NSU: 334910
AUTORIZACAO: 002931
AID: A0000006582010
VALOR TOTAL: R$ 124,50
      `);
    });

    sampleFarm.addEventListener('click', () => {
      loadSampleReceipt('Farmacia', `
DROGASIL S.A. FARMACIA
CNPJ: 61.585.865/0240-19
AV REBOUCAS 1200 - SP
COMPROVANTE CLIENTE
DATA: 13/10/2024 HORA: 18:45
VISA DEBITO
TERMINAL: CIELO01
NSU: 019384
AUTORIZACAO: 592014
AID: A0000000031010
VALOR TOTAL: R$ 68,90
      `);
    });

    /* =========================================================
       HISTÓRICO TAB
       ========================================================= */
    function renderHistory() {
      const query = (historySearchInput.value || '').toLowerCase().trim();
      const list = getReceipts();
      historyCountBadge.textContent = list.length;

      const filtered = list.filter(item => {
        if (!query) return true;
        return item.fields.some(f => 
          (f.key && f.key.toLowerCase().includes(query)) ||
          (f.val && f.val.toLowerCase().includes(query))
        );
      });

      historyListContainer.innerHTML = '';

      if (filtered.length === 0) {
        historyEmptyState.style.display = 'flex';
        return;
      }

      historyEmptyState.style.display = 'none';

      filtered.forEach(item => {
        const map = {};
        item.fields.forEach(f => map[f.key] = f.val);

        const estab = map['Estabelecimento'] || 'Comprovante';
        const valor = map['Valor'] || 'R$ --';
        const data = map['Data'] || '';
        const band = map['Bandeira'] || '';
        const mod = map['Modalidade'] || '';
        const tipoNome = item.tipo && Leitura.catalogo.tipo(item.tipo) ? Leitura.catalogo.tipo(item.tipo).pt : '';

        const card = document.createElement('div');
        card.className = 'history-card-item';
        card.innerHTML = `
          <div class="history-header-row">
            <span class="history-title" title="${escapeHtml(estab)}">${escapeHtml(estab)}</span>
            <span class="history-value">${escapeHtml(valor)}</span>
          </div>
          <div class="history-meta-row">
            ${data ? `<span class="meta-tag">📅 ${escapeHtml(data)}</span>` : ''}
            ${band ? `<span class="meta-tag">💳 ${escapeHtml(band)}</span>` : ''}
            ${mod ? `<span class="meta-tag">🏷️ ${escapeHtml(mod)}</span>` : ''}
            ${tipoNome ? `<span class="meta-tag">📄 ${escapeHtml(tipoNome)}</span>` : ''}
          </div>
        `;

        card.addEventListener('click', () => openDetailModal(item));
        historyListContainer.appendChild(card);
      });
    }

    historySearchInput.addEventListener('input', renderHistory);

    /* =========================================================
       DETAIL MODAL & ACTIONS
       ========================================================= */
    function openDetailModal(receipt) {
      activeDetailReceipt = receipt;
      const map = {};
      receipt.fields.forEach(f => map[f.key] = f.val);
      detailDialogTitle.textContent = map['Estabelecimento'] || 'Comprovante';

      detailDialogBody.innerHTML = '';
      receipt.fields.forEach(f => {
        const row = document.createElement('div');
        row.className = 'detail-kv-row';
        row.innerHTML = `
          <span class="detail-k">${escapeHtml(f.key)}</span>
          <span class="detail-v">${escapeHtml(f.val)}</span>
        `;
        detailDialogBody.appendChild(row);
      });

      detailDialog.showModal();
    }

    btnDetailClose.addEventListener('click', () => detailDialog.close());

    btnDetailEdit.addEventListener('click', () => {
      if (!activeDetailReceipt) return;
      detailDialog.close();

      editingReceiptId = activeDetailReceipt.id;
      switchTab('tab-capture');
      // A saved receipt comes back as a single "paper" with its fields
      papers = [];
      lastTipo = activeDetailReceipt.tipo || 'livre';
      paperTabs.style.display = 'none';
      renderFieldsEditor({ fields: activeDetailReceipt.fields, tipo: lastTipo, expectsValue: false, candidates: [], status: { cls: 'neutral', text: 'Editando comprovante salvo' }, hint: null, textKind: { label: 'salvo antes' } });
      showToast('Campos carregados para edição', 'ok');
    });

    btnDetailDelete.addEventListener('click', async () => {
      if (!activeDetailReceipt) return;
      const ok = await promptConfirm(
        'Excluir Comprovante',
        'Tem certeza que deseja apagar este comprovante? Esta ação não pode ser desfeita.',
        'Sim, excluir',
        true
      );
      if (ok) {
        const list = getReceipts().filter(r => r.id !== activeDetailReceipt.id);
        saveReceipts(list);
        detailDialog.close();
        renderHistory();
        renderExportStats();
        showToast('Comprovante excluído', 'warn');
      }
    });

    /* =========================================================
       EXPORTAR TAB (STATS, CSV & CLIPBOARD)
       ========================================================= */
    function renderExportStats() {
      const list = getReceipts();
      let totalSum = 0;
      let validCount = 0;

      list.forEach(r => {
        const valObj = r.fields.find(f => f.key === 'Valor');
        if (valObj) {
          const num = parseMoney(valObj.val);
          if (!isNaN(num) && num > 0) {
            totalSum += num;
            validCount++;
          }
        }
      });

      const avg = list.length > 0 ? (totalSum / list.length) : 0;

      statTotalCount.textContent = list.length;
      statTotalValue.textContent = formatMoney(totalSum);
      statAvgValue.textContent = formatMoney(avg);
    }

    function parseMoney(str) {
      if (!str) return 0;
      const cleaned = str.replace(/[^\d,\.]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.');
      return parseFloat(cleaned) || 0;
    }

    function formatMoney(num) {
      return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    btnDownloadCsv.addEventListener('click', () => {
      const list = getReceipts();
      if (list.length === 0) {
        showToast('Nenhum comprovante para exportar!', 'warn');
        return;
      }

      // Collect union of all column headers in preferred order
      const allKeys = new Set(ORDERED_FIELD_KEYS);
      list.forEach(item => {
        item.fields.forEach(f => allKeys.add(f.key));
      });
      const columns = Array.from(allKeys);

      // Build CSV with BOM and semicolon delimiter
      const lines = [];
      lines.push(columns.map(csvEscape).join(';'));

      list.forEach(item => {
        const map = {};
        item.fields.forEach(f => map[f.key] = f.val);
        const row = columns.map(col => csvEscape(map[col] || ''));
        lines.push(row.join(';'));
      });

      const csvContent = '\uFEFF' + lines.join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'comprovantes.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast('Arquivo comprovantes.csv baixado!', 'ok');
    });

    function csvEscape(text) {
      if (text === null || text === undefined) return '""';
      const str = String(text).replace(/"/g, '""');
      return `"${str}"`;
    }

    btnCopyAll.addEventListener('click', async () => {
      const list = getReceipts();
      if (list.length === 0) {
        showToast('Nenhum comprovante para copiar!', 'warn');
        return;
      }

      let textOutput = '--- COMPROVANTES DE MAQUININHA ---\n\n';
      list.forEach((item, index) => {
        textOutput += `[#${index + 1}] Salvo em: ${new Date(item.savedAt).toLocaleString('pt-BR')}\n`;
        item.fields.forEach(f => {
          textOutput += `${f.key}: ${f.val}\n`;
        });
        textOutput += '\n----------------------------------\n\n';
      });

      try {
        await navigator.clipboard.writeText(textOutput);
        showToast('Todos os comprovantes copiados!', 'ok');
      } catch (err) {
        showToast('Erro ao copiar para a área de transferência', 'err');
      }
    });

    btnPrintReport.addEventListener('click', () => {
      window.print();
    });

    /* =========================================================
       AJUSTES TAB
       ========================================================= */
    /* ---------- Ler com IA (nível C): chaves, provedor e a opção de usar sozinho ---------- */
    const iaProvedores = document.getElementById('iaProvedores');
    const chkIaSozinha = document.getElementById('chkIaSozinha');
    function renderIaCard() {
      const provs = Leitura.ia.provedores(), atual = Leitura.ia.provedorAtual(), varios = provs.filter(p => p.temChave).length > 1;
      iaProvedores.innerHTML = provs.map(p => `
        <div class="ia-prov" data-prov="${p.id}">
          <div class="ia-prov-cabeca"><strong>${escapeHtml(p.nome)}</strong><span class="ia-prov-status${p.temChave ? ' ok' : ''}">${p.temChave ? '✓ chave guardada' + (p.modelo ? ' · ' + escapeHtml(p.modelo) : '') : 'sem chave'}</span></div>
          <p class="ia-prov-custo">${escapeHtml(p.custo)}</p>
          ${p.copiaAberta ? `<p class="ia-prov-copia">⚠ Esta chave também está numa cópia antiga, fora do cofre e sem PIN, de antes de o app ter cofre. Os apps SolverONE mais antigos ainda usam essa cópia: se você tirar, eles vão pedir a chave de novo. <button type="button" class="btn btn-secondary btn-sm" data-acao="tirar-copia">Tirar a cópia antiga</button></p>` : ''}
          ${p.temChave
            ? `<div class="ia-prov-acoes">${varios ? `<label class="ia-usar"><input type="radio" name="iaUsar" value="${p.id}"${atual === p.id ? ' checked' : ''}> Usar esta para ler</label>` : ''}<button type="button" class="btn btn-secondary btn-sm" data-acao="apagar">Apagar a chave</button></div>`
            : `<ol class="ia-passos"><li>Toque em <strong>Abrir o site da chave</strong>.</li>${p.passos.map(s => `<li>${escapeHtml(s)}</li>`).join('')}<li>Toque em <strong>Colar</strong> e depois em <strong>Salvar e testar</strong>.</li></ol>
               <div class="ia-prov-acoes"><button type="button" class="btn btn-secondary btn-sm" data-acao="abrir">🔗 Abrir o site da chave</button></div>
               <div class="ia-prov-acoes"><input type="password" class="fld fld-sm ia-chave" autocomplete="off" placeholder="Cole a chave aqui"><button type="button" class="btn btn-secondary btn-sm" data-acao="colar">📋 Colar</button><button type="button" class="btn btn-primary btn-sm" data-acao="salvar">Salvar e testar</button></div>`}
          <p class="ia-prov-msg" aria-live="polite"></p>
        </div>`).join('');
      chkIaSozinha.checked = Leitura.ia.sozinha();
    }
    iaProvedores.addEventListener('click', async e => {
      const b = e.target.closest('button[data-acao]');
      if (!b) return;
      const box = b.closest('.ia-prov'), prov = box.dataset.prov, msg = box.querySelector('.ia-prov-msg'), campo = box.querySelector('.ia-chave');
      const p = Leitura.ia.provedores().find(x => x.id === prov);
      if (b.dataset.acao === 'abrir') {
        // marca a volta: ao voltar do site (outra aba ou o app reaberto), Ajustes já fica pronto para colar
        try { sessionStorage.setItem('leitor_ia_volta', prov); } catch (err) { /* sem sessionStorage: segue */ }
        window.open(p.onde, '_blank', 'noopener');
        msg.textContent = 'Abri o site em outra aba. Crie a chave, copie e volte para cá.';
      } else if (b.dataset.acao === 'colar') {
        try {
          campo.value = (await navigator.clipboard.readText()).trim();
          msg.textContent = campo.value ? 'Colei. Agora toque em Salvar e testar.' : 'Nada copiado ainda. Copie a chave no site e toque em Colar.';
        } catch (err) { msg.textContent = 'O navegador não deixou colar sozinho: toque e segure no campo e escolha "Colar".'; }
        campo.focus();
      } else if (b.dataset.acao === 'salvar') {
        b.disabled = true;
        msg.textContent = 'Testando a chave...';
        try {
          const modelo = await Leitura.ia.guardarChave(prov, campo.value);
          showToast(`Chave guardada. ${p.nome} vai ler com ${modelo}.`, 'ok', 6000);
          renderIaCard();
        } catch (err) { msg.textContent = Leitura.ia.explicar(err); b.disabled = false; }
      } else if (b.dataset.acao === 'tirar-copia') {
        Leitura.ia.tirarCopiaAberta(prov);
        showToast('Cópia antiga apagada. A chave continua guardada no cofre.', 'ok', 6000);
        renderIaCard();
      } else if (b.dataset.acao === 'apagar') {
        // com o cofre trancado, ele pede o PIN antes de apagar
        b.disabled = true;
        try {
          await Leitura.ia.apagarChave(prov);
          showToast('Chave apagada deste navegador.', 'ok');
          renderIaCard();
        } catch (err) { msg.textContent = Leitura.ia.explicar(err); b.disabled = false; }
      }
    });
    iaProvedores.addEventListener('change', e => {
      if (e.target.name === 'iaUsar') { Leitura.ia.usarPara(e.target.value); showToast('Essa IA vai ler as próximas fotos.', 'ok'); }
    });
    chkIaSozinha.addEventListener('change', () => {
      Leitura.ia.ligarSozinha(chkIaSozinha.checked);
      showToast(chkIaSozinha.checked ? 'Quando o valor ficar vazio ou em dúvida, a foto vai para a IA sozinha.' : 'A IA só lê quando você tocar em "Ler com IA".', 'ok', 5000);
    });
    // Voltando do site da chave: Ajustes, no provedor certo, pronto para colar
    function voltaDaChave() {
      let prov = null;
      try { prov = sessionStorage.getItem('leitor_ia_volta'); if (prov) sessionStorage.removeItem('leitor_ia_volta'); } catch (err) { /* segue */ }
      if (!prov) return;
      switchTab('tab-settings');
      const campo = document.querySelector(`.ia-prov[data-prov="${prov}"] .ia-chave`);
      if (campo) { campo.scrollIntoView({ behavior: 'smooth', block: 'center' }); campo.focus(); }
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) voltaDaChave(); });
    window.addEventListener('pageshow', voltaDaChave);
    renderIaCard();
    // Cofre comum das chaves (cofre.js). Regras do PIN ligadas, o padrão da plataforma para app com dado pessoal:
    // com chave guardada, o PIN é pedido ao abrir o app, e o cofre tranca ao sair, depois de 1 minuto escondido e
    // de 5 minutos sem uso (uma leitura em andamento só adia). "Agora não" deixa usar o app com o cofre trancado:
    // o PIN volta a ser pedido quando a IA for usada. Sem chave guardada, nunca pede nada.
    if (window.SolverCofre) {
      SolverCofre.proteger({ motivo: { pt: 'O Leitor de Comprovantes usa as suas chaves de IA guardadas neste navegador.', en: 'Leitor de Comprovantes uses your AI keys saved in this browser.' }, ocupado: () => lendo });
      // abrir com a digital do aparelho: o cofre desenha o quadro sozinho (só aparece depois que o cofre existe)
      SolverCofre.painelDigital(document.getElementById('iaDigital'));
      // "Esqueci o PIN" apaga o cofre e as chaves que estavam nele: o quadro de Ajustes acompanha
      document.addEventListener('cofre:trancado', e => { if (e.detail && e.detail.motivo === 'apagado') renderIaCard(); });
      // o cofre mudou (por outro app SolverONE ou outra aba): o quadro acompanha, menos com uma chave sendo digitada
      document.addEventListener('cofre:mudou', () => { if (![...iaProvedores.querySelectorAll('.ia-chave')].some(c => c.value)) renderIaCard(); });
    }

    btnClearAllData.addEventListener('click', async () => {
      const confirmed = await promptConfirm(
        'Limpar Todos os Dados',
        'Deseja realmente apagar todos os comprovantes salvos? Esta operação é irreversível.',
        'Sim, apagar tudo',
        true
      );
      if (confirmed) {
        localStorage.removeItem(STORAGE_KEY);
        renderHistory();
        renderExportStats();
        showToast('Todos os dados foram apagados!', 'warn');
      }
    });

    /* =========================================================
       UTILITIES
       ========================================================= */
    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    /* =========================================================
       APP INITIALIZATION
       ========================================================= */
    document.addEventListener('DOMContentLoaded', () => {
      initTheme();
      document.getElementById('brandSub').textContent = `Via do Cliente · OCR · v${APP_VERSION} de ${APP_UPDATED}`;
      setupOffline();
      getReceipts(); // initialize mock data if first load
      renderHistory();
      renderExportStats();
      retomarTrabalho();
    });

/* ---------------------------------------------------------------------
   Ajudantes de gráfico que vieram junto com a tela (skipShell, skipChart).
   Hoje nada no app usa: ficaram como estavam (ver PENDENCIAS.md).
   --------------------------------------------------------------------- */
/* Skip artifact shell — fixed helpers served beside every artifact. */
(function () {
  "use strict";

  var fmt = {
    num: function (v, opts) { return new Intl.NumberFormat("pt-BR", opts || {}).format(v); },
    brl: function (v) { return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v); },
    pct: function (v) { return new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 }).format(v); }
  };

  // axisFmt keeps axis tick labels short (compact notation) so long values
  // (e.g. full BRL amounts) never clip against the plot edge.
  function axisFmt(v) {
    return fmt.num(v, { notation: "compact", maximumFractionDigits: 1 });
  }

  // format accepts a function OR one of the fmt names ("num" | "brl" | "pct").
  function coerceFormat(spec) {
    if (typeof spec === "function") return spec;
    if (typeof spec === "string" && fmt[spec]) return fmt[spec];
    return function (v) { return fmt.num(v); };
  }

  function accent() {
    return getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#2563eb";
  }
  function mutedColor() {
    return getComputedStyle(document.documentElement).getPropertyValue("--text-muted").trim() || "#5b6472";
  }
  function svgEl(tag, attrs) {
    var el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }
  function frame(el, w, h) {
    var svg = svgEl("svg", { viewBox: "0 0 " + w + " " + h, role: "img" });
    el.innerHTML = "";
    el.appendChild(svg);
    return svg;
  }

  // maxOf guards the axis scale: empty values would give -Infinity (truthy,
  // so "|| 1" can't catch it) and a non-positive max would flip the chart.
  function maxOf(values) {
    var m = values.length ? Math.max.apply(null, values) : 0;
    return m > 0 ? m : 1;
  }

  // bar(el, {labels:[], values:[], color?, format?}) — vertical bar chart.
  function bar(el, cfg) {
    var W = 640, H = 280, padL = 46, padB = 30, padT = 12;
    var svg = frame(el, W, H);
    var max = maxOf(cfg.values);
    var n = cfg.values.length;
    var plotW = W - padL - 12, plotH = H - padT - padB;
    var step = plotW / n, bw = Math.min(step * 0.62, 64);
    var color = cfg.color || accent();
    var f = coerceFormat(cfg.format);
    for (var g = 0; g <= 4; g++) {
      var gy = padT + plotH - (plotH * g) / 4;
      svg.appendChild(svgEl("line", { x1: padL, y1: gy, x2: W - 12, y2: gy, stroke: "currentColor", "stroke-opacity": 0.08 }));
      var lbl = svgEl("text", { x: padL - 8, y: gy + 4, "text-anchor": "end", "font-size": 10, fill: mutedColor() });
      lbl.textContent = axisFmt((max * g) / 4);
      svg.appendChild(lbl);
    }
    cfg.values.forEach(function (v, i) {
      var bh = Math.max(0, (v / max) * plotH);
      var x = padL + i * step + (step - bw) / 2;
      var y = padT + plotH - bh;
      var r = svgEl("rect", { x: x, y: y, width: bw, height: bh, rx: 4, fill: color });
      var t = svgEl("title", {});
      t.textContent = cfg.labels[i] + ": " + f(v);
      r.appendChild(t);
      svg.appendChild(r);
      var tx = svgEl("text", { x: x + bw / 2, y: H - 10, "text-anchor": "middle", "font-size": 11, fill: mutedColor() });
      tx.textContent = cfg.labels[i];
      svg.appendChild(tx);
    });
  }

  // line(el, {labels:[], values:[], color?, format?}) — single-series line.
  function line(el, cfg) {
    var W = 640, H = 280, padL = 46, padB = 30, padT = 12;
    var svg = frame(el, W, H);
    var max = maxOf(cfg.values);
    var n = cfg.values.length;
    var plotW = W - padL - 16, plotH = H - padT - padB;
    var color = cfg.color || accent();
    var f = coerceFormat(cfg.format);
    for (var g = 0; g <= 4; g++) {
      var gy = padT + plotH - (plotH * g) / 4;
      svg.appendChild(svgEl("line", { x1: padL, y1: gy, x2: W - 16, y2: gy, stroke: "currentColor", "stroke-opacity": 0.08 }));
      var lbl = svgEl("text", { x: padL - 8, y: gy + 4, "text-anchor": "end", "font-size": 10, fill: mutedColor() });
      lbl.textContent = axisFmt((max * g) / 4);
      svg.appendChild(lbl);
    }
    var pts = cfg.values.map(function (v, i) {
      var x = padL + (n === 1 ? plotW / 2 : (plotW * i) / (n - 1));
      var y = padT + plotH - (v / max) * plotH;
      return [x, y];
    });
    var d = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
    svg.appendChild(svgEl("path", { d: d, fill: "none", stroke: color, "stroke-width": 2, "stroke-linejoin": "round" }));
    pts.forEach(function (p, i) {
      var c = svgEl("circle", { cx: p[0], cy: p[1], r: 3.5, fill: color });
      var t = svgEl("title", {});
      t.textContent = cfg.labels[i] + ": " + f(cfg.values[i]);
      c.appendChild(t);
      svg.appendChild(c);
      var tx = svgEl("text", { x: p[0], y: H - 10, "text-anchor": "middle", "font-size": 11, fill: mutedColor() });
      tx.textContent = cfg.labels[i];
      svg.appendChild(tx);
    });
  }

  // donut(el, {labels:[], values:[], colors?}) — donut with center total.
  function donut(el, cfg) {
    var W = 320, H = 280, cx = W / 2, cy = H / 2, R = 92, r = 58;
    var svg = frame(el, W, H);
    var total = cfg.values.reduce(function (a, b) { return a + b; }, 0) || 1;
    var palette = cfg.colors || [accent(), "#1baf7a", "#eda100", "#e34948", "#4a3aa7", "#e87ba4"];
    var a0 = -Math.PI / 2;
    cfg.values.forEach(function (v, i) {
      var a1 = a0 + (v / total) * Math.PI * 2;
      var large = a1 - a0 > Math.PI ? 1 : 0;
      var p = ["M", cx + R * Math.cos(a0), cy + R * Math.sin(a0),
        "A", R, R, 0, large, 1, cx + R * Math.cos(a1), cy + R * Math.sin(a1),
        "L", cx + r * Math.cos(a1), cy + r * Math.sin(a1),
        "A", r, r, 0, large, 0, cx + r * Math.cos(a0), cy + r * Math.sin(a0), "Z"].join(" ");
      var path = svgEl("path", { d: p, fill: palette[i % palette.length] });
      var t = svgEl("title", {});
      t.textContent = cfg.labels[i] + ": " + fmt.num(v) + " (" + fmt.pct(v / total) + ")";
      path.appendChild(t);
      svg.appendChild(path);
      a0 = a1;
    });
    var center = svgEl("text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 20, "font-weight": 650, fill: "currentColor" });
    center.textContent = fmt.num(total);
    svg.appendChild(center);
  }

  window.skipShell = { fmt: fmt };
  window.skipChart = { bar: bar, line: line, donut: donut };
})();

