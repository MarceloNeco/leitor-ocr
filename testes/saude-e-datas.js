// Testa, sem navegador e sem dependência nenhuma, duas regras do motor:
//   1. papel de saúde não sai pela IA gratuita (leitura/ia.js);
//   2. cada data do papel com o papel dela: vencimento, validade, emissão (leitura/datas.js).
//
//   node testes/saude-e-datas.js
//
// Todos os textos são inventados. O que é da tela (botão, lista de datas) é conferido à parte, no navegador.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');

// O motor carregado como na página: os mesmos arquivos, na mesma ordem do index.html, menos a tela
function motor() {
  const guardado = {}, pedidos = [];
  const caixa = {
    console, URL, TextDecoder, setTimeout, clearTimeout, AbortController,
    navigator: { onLine: true },
    localStorage: { getItem: k => (k in guardado ? guardado[k] : null), setItem: (k, v) => { guardado[k] = String(v); }, removeItem: k => { delete guardado[k]; } },
    fetch: async (url, o) => { pedidos.push({ url: String(url), corpo: (o && o.body) || '' }); return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"tipo":"livre"}' }] } }], content: [{ text: '{"tipo":"livre"}' }], models: [], data: [] }), text: async () => '' }; },
    document: { currentScript: { src: 'https://exemplo.invalid/leitura.js' }, addEventListener() {},
      createElement: () => ({ getContext: () => ({ fillRect() {}, drawImage() {} }), toDataURL: () => 'data:image/jpeg;base64,AAAA' }) }
  };
  caixa.window = caixa;
  // cofre de mentira: diz que as duas chaves existem
  caixa.SolverCofre = { __carregado: true, tem: () => true, ler: async () => 'chave-de-mentira', fontes: () => [] };
  vm.createContext(caixa);
  const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
  [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(s => !/^(app|janela|cofre)\.js$/.test(s))
    .forEach(s => vm.runInContext(fs.readFileSync(path.join(RAIZ, s), 'utf8'), caixa, { filename: s }));
  guardado['dgo:global:ia-modelos'] = JSON.stringify({ gemini: 'modelo-x', anthropic: 'modelo-y' });
  return { L: caixa.window.Leitura, pedidos };
}

let falhas = 0, certos = 0;
const check = (ok, nome) => { if (ok) { certos++; console.log('  ✓ ' + nome); } else { falhas++; console.log('  ✗ ' + nome); } };

(async () => {
  const { L, pedidos } = motor();
  const hoje = '2026-12-30';
  const foto = { width: 10, height: 10 };
  const papel = (texto, tipo) => ({ tipo, readings: [{ text: texto }] });
  const gratis = L.ia.provedores().find(p => p.gratis).id, pago = L.ia.provedores().find(p => !p.gratis).id;

  console.log('1. Papel de saúde e a IA gratuita');
  const saude = L.catalogo.familia('saude').tipos.map(t => t.id);
  check(saude.length === 9 && saude.every(t => L.ia.barrado(papel('', t), gratis) === 'saude'), 'os 9 tipos de Saúde ficam barrados na IA gratuita');
  check(saude.every(t => L.ia.barrado(papel('', t), pago) === ''), 'numa IA que não é gratuita nada muda: a pessoa continua confirmando a cada foto');
  check(['cartao', 'nfce', 'conta', 'boleto', 'rg', 'boletim'].every(t => L.ia.barrado(papel('', t), gratis) === ''), 'os outros tipos continuam podendo ir');
  check(L.ia.barrado(papel('CLINICA EXEMPLO\nPACIENTE: FULANA TESTE\nCRM 00000', 'livre'), gratis) === 'saude', 'papel sem tipo, com palavras de saúde no texto, também fica barrado');
  check(L.ia.barrado(papel('PADARIA EXEMPLO\nPAO FRANCES 8,00\nOBRIGADO', 'livre'), gratis) === '', 'papel sem tipo e sem palavra de saúde pode ir');
  check(L.ia.barrado(papel('DROGARIA EXEMPLO\nFARM. RESP. FULANA CRF 0000\nVALOR A PAGAR 20,00', 'nfce'), gratis) === '', 'nota de farmácia é nota: continua podendo ir');
  check(L.ia.barrado(papel('PACIENTE', 'os_oficina'), pago) === 'terceiros', 'a ordem de serviço da oficina continua sem ir para IA nenhuma');
  let erro = null;
  try { await L.ia.lerFoto(foto, { provedor: gratis, papel: papel('', 'resultado-exame') }); } catch (e) { erro = e; }
  check(erro && erro.codigo === 'saude' && pedidos.length === 0, 'mesmo chamando direto o motor, a foto de saúde não sai (nenhum pedido à rede)');
  check(/sa[uú]de/i.test(L.ia.explicar(erro)) && !/Tente de novo/.test(L.ia.explicar(erro)), 'a explicação diz que é por ser de saúde');
  await L.ia.lerFoto(foto, { provedor: gratis, papel: papel('', 'nfce') });
  check(pedidos.length === 1, 'a foto de uma nota continua saindo quando a pessoa pede');
  await L.ia.lerFoto(foto, { provedor: gratis });
  check(pedidos.length === 2, 'app que chama o motor do jeito antigo (sem dizer o papel) continua funcionando');
  L.ia.naoPerguntarMais();
  check(L.ia.precisaPerguntar('livre', gratis) === true && L.ia.precisaPerguntar('nfce', gratis) === false && L.ia.precisaPerguntar('livre') === false,
    'papel sem tipo, na IA gratuita: pergunta sempre, porque pode ser um exame só com a imagem');

  console.log('2. Cada data com o papel dela');
  const datas = (texto, tipo) => L.datas.doTexto(texto, tipo || 'livre', { hoje });
  const tem = (r, data, qual) => r.some(d => d.data === data && d.papel === qual);
  let r = datas('REFERENCIA     VENCIMENTO     TOTAL A PAGAR\nDEZ/2026       08/01/2027     R$ 142,10\nEMISSAO 19/12/2026', 'consumo');
  check(tem(r, '08/01/2027', 'vencimento') && tem(r, '19/12/2026', 'emissao'), 'conta de água: vencimento com o rótulo na linha de cima, e emissão');
  check(tem(r, '12/2026', 'competencia'), 'mês de referência sai como referência, não como vencimento');
  check(tem(datas('Nome: FULANA TESTE\nValidade 14/03/2031\nData de nascimento 02/05/1980', 'cnh'), '14/03/2031', 'validade'), 'CNH: validade');
  r = datas('4a DATA EMISSAO 4b VALIDADE ACC\n11/02/2025 10/02/2035', 'cnh');
  check(tem(r, '11/02/2025', 'emissao') && tem(r, '10/02/2035', 'validade'), 'CNH em foto, com as colunas coladas: cada data com o rótulo da vez');
  check(tem(datas('Local de Pagamento Vencimento\nPAGAVEL EM QUALQUER BANCO 15/01/2027', 'boleto'), '15/01/2027', 'vencimento'), 'boleto em foto: o vencimento no fim da linha, embaixo do rótulo');
  check(tem(datas('Data de nascimento: 02/05/1980', 'rg'), '02/05/1980', 'nascimento'), 'nascimento');
  check(tem(datas('VENC. 1O/O2/2O27', 'boleto'), '10/02/2027', 'vencimento'), 'letra O no lugar do zero (erro comum do OCR)');
  check(tem(datas('Válido até 8 de março de 2027', 'orcamento'), '08/03/2027', 'validade'), 'data por extenso, com acento');
  r = datas('RECIBO DE PAGAMENTO DE SALARIO\nVencimentos 05/12/2026', 'livre');
  check(!r.some(d => d.papel === 'vencimento'), '"vencimentos" do holerite são ganhos, nunca conta a vencer');
  r = datas('Vacina exemplo   Reforço 10/12/2026', 'vacina');
  check(!r.some(d => d.papel === 'competencia'), '"Reforço" não é "Ref." (erro achado na prova da ideia 96)');
  r = datas('Texto qualquer 11/11/2026 mais texto', 'livre');
  check(r.length === 1 && r[0].papel === '' && r[0].nome === 'a conferir', 'sem rótulo claro, a data fica "a conferir"');
  check(datas('Emissão 15/01/2027', 'nfce').every(d => d.papel === ''), 'emissão no futuro é erro de leitura: a conferir');
  check(datas('Vencimento 31/02/2027', 'boleto').length === 0, '31 de fevereiro não existe: fica de fora');
  check(datas('Lote 12.345.678  Tel 11 5555-0000  R$ 1.234,56  IP 10.12.20', 'livre').every(d => d.papel === ''), 'preço, telefone e lote não ganham papel');
  check(datas('', 'livre').length === 0 && datas(null, 'livre').length === 0, 'texto vazio não quebra');

  // várias leituras da mesma foto: o papel da data só vale quando duas concordam
  const ler = (textos, tipo) => L.datas.daLeitura(textos.map(text => ({ text })), tipo, { hoje });
  r = ler(['Vencimento 08/01/2027', 'Vencimento 08/01/2027', 'Vencimento 03/01/2027'], 'boleto');
  check(tem(r, '08/01/2027', 'vencimento') && !tem(r, '03/01/2027', 'vencimento'), 'três leituras da foto: a data que só uma viu não ganha papel');
  check(tem(ler(['Vencimento 08/01/2027'], 'boleto'), '08/01/2027', 'vencimento'), 'uma leitura só (PDF, texto): vale ela');

  console.log('3. Nada do que já existia muda');
  const leitura = [{ text: 'Vencimento 08/01/2027\nEmissão 19/12/2026\nEmissão 19/12/2026', words: [], lines: [], conf: 100, exato: true }];
  const p = { tipo: 'livre', readings: leitura, codes: [] };
  const res = L.resultado(p);
  check(res.fields.some(f => f.key === 'Data' && f.val === '19/12/2026'), 'o campo "Data" continua igual');
  check(!res.fields.some(f => /venc|validade/i.test(f.key)), 'nenhum campo novo entra na lista de campos');
  check(Array.isArray(res.datasComPapel) && res.datasComPapel.some(d => d.papel === 'vencimento'), 'as datas com papel vêm ao lado, em datasComPapel');
  const semModulo = L.datas; delete L.datas;
  check(L.resultado(p).datasComPapel === undefined, 'app que copiou o motor sem leitura/datas.js continua lendo');
  L.datas = semModulo;
  const longo = Array.from({ length: 4000 }, (_, i) => `COMPRA ${i} 10/12/2026 PAGAMENTO EM LOJA 12,00`).join('\n'), t0 = Date.now();
  L.datas.doTexto(longo, 'fatura', { hoje });
  check(Date.now() - t0 < 1500, `fatura de 4.000 linhas em ${Date.now() - t0} ms`);

  console.log(falhas ? `\n${falhas} falha(s), ${certos} certo(s)` : `\nOK: ${certos} conferências`);
  process.exit(falhas ? 1 : 0);
})();
