/* =====================================================================
   leitura/neural.js — o segundo leitor: PaddleOCR (PP-OCRv5 mobile) no aparelho

   Um leitor de outro tipo que o Tesseract: uma rede que acha as linhas de
   texto (det) e outra que lê cada linha (rec, alfabeto latino). Roda no
   navegador com o onnxruntime-web, sem internet: os arquivos ficam em
   libs/onnx/ e libs/ppocr/ e são guardados no aparelho no primeiro uso.

   L.neural.ler(canvas) → { text, lines: [{ text, conf }], words: [{ text, confidence }], conf }
   O canvas é o recorte já em pé (buildOcrCanvas). Devolve null se o leitor
   não puder rodar neste aparelho: a leitura segue só com o Tesseract.
   Modelos: PaddlePaddle/PP-OCRv5_mobile_det_onnx e latin_PP-OCRv5_mobile_rec_onnx
   (Hugging Face, Apache-2.0). onnxruntime-web: MIT.
   ===================================================================== */
(function (L) {
  'use strict';

  let pronto = null;
  function iniciar() {
    return pronto || (pronto = (async () => {
      if (typeof WebAssembly === 'undefined') throw new Error('sem WebAssembly');
      if (!window.ort) await L.carregarScript('libs/onnx/ort.wasm.min.js');
      const ort = window.ort;
      ort.env.wasm.wasmPaths = L.url('libs/onnx/');
      ort.env.logLevel = 'error';
      ort.env.wasm.numThreads = 1;          // o site não é "isolado" (sem SharedArrayBuffer): um fio só
      const op = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
      const [det, rec, dic] = await Promise.all([
        ort.InferenceSession.create(L.url('libs/ppocr/det.onnx'), op),
        ort.InferenceSession.create(L.url('libs/ppocr/rec.onnx'), op),
        fetch(L.url('libs/ppocr/dict.txt')).then(r => r.text())
      ]);
      // índice 0 é o "vazio" do CTC; o espaço é o último
      const chars = [''].concat(dic.split('\n').filter((c, i, a) => c !== '' || i < a.length - 1)).concat([' ']);
      return { ort, det, rec, chars };
    })().catch(e => {
      // O navegador recusa o WebAssembly (aparelho antigo, ou o cabeçalho de segurança sem a permissão
      // 'wasm-unsafe-eval' num navegador que não a conhece): não adianta tentar de novo a cada papel.
      // Outras falhas (arquivo que não baixou, falta de memória) tentam de novo no próximo papel
      if (!/sem WebAssembly|Refused to compile|unsafe-eval|CompileError/i.test(String((e && e.message) || e))) pronto = null;
      console.warn('Leitor neural indisponível:', e);
      return null;
    }));
  }

  // Pixels do canvas em tensor [1,3,h,w], canais na ordem B,G,R (como o PaddleOCR treina)
  function tensor(ort, data, w, h, mean, std) {
    const t = new Float32Array(3 * w * h), n = w * h;
    for (let i = 0; i < n; i++) {
      const r = data[i * 4] / 255, g = data[i * 4 + 1] / 255, b = data[i * 4 + 2] / 255;
      t[i] = (b - mean[0]) / std[0];
      t[n + i] = (g - mean[1]) / std[1];
      t[2 * n + i] = (r - mean[2]) / std[2];
    }
    return new ort.Tensor('float32', t, [1, 3, h, w]);
  }

  function redimensionar(fonte, sx, sy, sw, sh, w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(fonte, sx, sy, sw, sh, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h).data;
  }

  // As linhas de texto: mapa de probabilidade > 0,3, regiões ligadas; cada região vira uma caixa
  // girada no sentido dela (pelos momentos dos pixels: linha torta ou papel amassado), alargada como o
  // PaddleOCR faz (unclip 1,6)
  async function achar(m, canvas) {
    const W = canvas.width, H = canvas.height;
    const lado = Math.min(1920, Math.max(960, Math.round(Math.max(W, H) / 32) * 32)), k = lado / Math.max(W, H);
    const w = Math.max(32, Math.round(W * k / 32) * 32), h = Math.max(32, Math.round(H * k / 32) * 32);
    const kx = w / W, ky = h / H;
    const px = redimensionar(canvas, 0, 0, W, H, w, h);
    const out = await m.det.run({ [m.det.inputNames[0]]: tensor(m.ort, px, w, h, [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]) });
    const p = out[m.det.outputNames[0]].data;
    const lab = new Uint8Array(w * h), caixas = [];
    for (let i = 0; i < w * h; i++) {
      if (p[i] <= 0.3 || lab[i]) continue;
      const pix = [i], pilha = [i];
      lab[i] = 1;
      let soma = 0;
      while (pilha.length) {
        const j = pilha.pop(), x = j % w;
        soma += p[j];
        for (const v of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) {
          if (v >= 0 && v < w * h && !lab[v] && p[v] > 0.3) { lab[v] = 1; pilha.push(v); pix.push(v); }
        }
      }
      if (pix.length < 9 || soma / pix.length < 0.5) continue;
      let mx = 0, my = 0;
      for (const j of pix) { mx += j % w; my += (j - j % w) / w; }
      mx /= pix.length; my /= pix.length;
      let sxx = 0, syy = 0, sxy = 0;
      for (const j of pix) { const dx = j % w - mx, dy = (j - j % w) / w - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
      const t = 0.5 * Math.atan2(2 * sxy, sxx - syy), c = Math.cos(t), sn = Math.sin(t);
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (const j of pix) {
        const dx = j % w - mx, dy = (j - j % w) / w - my, u = dx * c + dy * sn, v = -dx * sn + dy * c;
        if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
      }
      let L = u1 - u0 + 1, A = v1 - v0 + 1;
      if (Math.min(L, A) < 3) continue;
      const d = L * A * 1.6 / (2 * (L + A));
      L += 2 * d; A += 2 * d;
      const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
      const cx = (mx + cu * c - cv * sn) / kx, cy = (my + cu * sn + cv * c) / ky;
      caixas.push({ cx, cy, L: L / kx, A: A / ky, t, x: cx - L / kx / 2, h: A / ky });
    }
    return caixas;
  }

  // Uma linha: endireitada, altura 48, largura proporcional; CTC guloso (repetidos e vazios saem)
  async function lerLinha(m, canvas, b) {
    const lw = Math.max(8, Math.min(3200, Math.ceil(48 * b.L / b.A)));
    const c = document.createElement('canvas');
    c.width = lw; c.height = 48;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, lw, 48);
    ctx.translate(lw / 2, 24); ctx.scale(lw / b.L, 48 / b.A); ctx.rotate(-b.t);
    ctx.drawImage(canvas, -b.cx, -b.cy);
    const px = ctx.getImageData(0, 0, lw, 48).data;
    const out = await m.rec.run({ [m.rec.inputNames[0]]: tensor(m.ort, px, lw, 48, [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]) });
    const o = out[m.rec.outputNames[0]], [, T, C] = o.dims, d = o.data;
    let texto = '', soma = 0, n = 0, ult = 0;
    for (let t = 0; t < T; t++) {
      let best = 0, bv = -Infinity;
      for (let j = 0; j < C; j++) if (d[t * C + j] > bv) { bv = d[t * C + j]; best = j; }
      if (best !== 0 && best !== ult) { texto += m.chars[best] || ''; soma += bv; n++; }
      ult = best;
    }
    return { text: texto.trim(), score: n ? soma / n : 0 };
  }

  async function ler(canvas) {
    const m = await iniciar();
    if (!m) return null;
    const caixas = await achar(m, canvas), itens = [];
    for (const c of caixas) {
      const r = await lerLinha(m, canvas, c);
      if (r.text) itens.push(Object.assign(r, c));
    }
    // as caixas da mesma altura viram uma linha, da esquerda para a direita
    itens.sort((a, b) => a.cy - b.cy);
    const linhas = [];
    for (const it of itens) {
      const l = linhas.find(r => Math.abs(r[0].cy - it.cy) < 0.5 * Math.min(r[0].h, it.h));
      if (l) l.push(it); else linhas.push([it]);
    }
    const lines = linhas.map(l => {
      l.sort((a, b) => a.x - b.x);
      return { text: l.map(i => i.text).join(' '), conf: Math.round(1000 * Math.min(...l.map(i => i.score))) / 10 };
    });
    const words = itens.flatMap(i => i.text.split(/\s+/).map(t => ({ text: t, confidence: Math.round(i.score * 1000) / 10 })));
    const conf = itens.length ? Math.round(1000 * itens.reduce((s, i) => s + i.score, 0) / itens.length) / 10 : 0;
    return { text: lines.map(l => l.text).join('\n'), lines, words, conf };
  }

  L.neural = { ler, iniciar };
})(window.Leitura);
