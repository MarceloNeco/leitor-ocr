/* =====================================================================
   leitura/datas.js — cada data do papel com o papel dela (ideia 96)

   O campo "Data" diz UMA data. Um papel costuma ter várias, e para lembrar de
   alguma coisa é preciso saber qual é qual: esta é o vencimento, aquela é a
   validade, a outra é só a emissão. Aqui, por regra e sem IA, cada data ganha
   o nome que está escrito perto dela no papel.

     Leitura.datas.daLeitura(leituras, tipo) → [{ data: '08/01/2027', iso: '2027-01-08',
       papel: 'vencimento', nome: 'Vencimento', porque: '...' }, ...]

   O resultado de cada papel já traz a lista em result.datasComPapel. O campo
   "Data" não muda, e nada disto vira campo nem lembrete sozinho.

   Regra do app: antes vazio do que errado. Sem um rótulo claro perto, a data
   vem com papel '' e nome "a conferir". Numa foto lida mais de uma vez, a data
   só ganha papel quando duas leituras concordam.
   Data sem ano ("dia 19/02") fica de fora.
   ===================================================================== */
(function (L) {
  'use strict';

  const NOMES = {
    vencimento: 'Vencimento', validade: 'Validade', emissao: 'Emissão', pagamento: 'Pagamento', nascimento: 'Nascimento',
    admissao: 'Admissão', demissao: 'Saída do emprego', realizacao: 'Feito em', retorno: 'Retorno ou próxima dose', prazo: 'Prazo',
    inicio: 'Início', fim: 'Fim', evento: 'Compromisso', compra: 'Compra', competencia: 'Mês de referência', alvo: 'Previsto para'
  };

  /* ---------- texto ---------- */
  const limpar = t => String(t || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // A palavra limpa vira uma busca que aceita as trocas comuns do OCR (O e 0, I e 1, S e 5...)
  const TROCAS = { A: '[A4]', B: '[B8]', E: '[E3]', G: '[G6]', I: '[I1L|!]', L: '[L1I|]', O: '[O0Q]', S: '[S5]', Z: '[Z2]' };
  function T(src) {
    let out = '';
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (c === '\\') out += c + src[++i];
      else if (c === '[') { const f = src.indexOf(']', i); out += src.slice(i, f + 1); i = f; }
      else if (c === ' ') { if (src[i + 1] === '?') { out += '\\s?'; i++; } else out += '\\s+'; }
      else out += TROCAS[c] || c;
    }
    return out;
  }

  /* ---------- achar as datas ---------- */
  const D = '[0-9OQIL|]';
  const digitos = s => +s.replace(/[OQ]/g, '0').replace(/[IL|]/g, '1');
  const MESES = ['JANEIRO', 'FEVEREIRO', 'MARCO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'].map(T);
  const ABREV = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'].map(T);
  const MES = '(?:' + MESES.join('|') + ')', ABR = '(?:' + ABREV.join('|') + ')';
  const mesDe = s => [MESES, ABREV].map(l => l.findIndex(m => new RegExp('^' + m + '$').test(s)) + 1).find(n => n > 0) || 0;
  const p2 = n => String(n).padStart(2, '0');
  function isoDe(d, m, a) {
    if (a < 100) a += a <= 40 ? 2000 : 1900;
    const x = new Date(Date.UTC(a, m - 1, d));
    return a >= 1900 && a <= 2100 && x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? `${a}-${p2(m)}-${p2(d)}` : '';
  }
  // 12/03/2027, 12.03.27, 1O/O3/2O27
  const NUMERICA = new RegExp('(?<![\\w/.,-])(' + D + '{1,2})\\s?[/.\\-]\\s?(' + D + '{1,2})\\s?[/.\\-]\\s?(' + D + '{4}|' + D + '{2})(?![\\w/]|[.,-]\\d)', 'g');
  // 12 de março de 2027, 12 MAR 2027, 12/MAR/2027, 04 MAI/MAY 2018 (passaporte)
  const EXTENSO = new RegExp('(?<![\\w/])(' + D + '{1,2})[º°]?\\s*(?:DE\\s+|[/\\-]\\s?)?(' + MES + '|' + ABR + ')(?:/[A-Z]{3})?\\.?\\s*(?:DE\\s+|[/\\-]\\s?|\\s)\\s*(' + D + '{4}|' + D + '{2})(?!\\w)', 'g');
  // só o mês: novembro de 2026, NOV/2026, 11/2026
  const SO_MES = new RegExp('(?<![\\w/])(' + MES + ')\\s*(?:DE\\s+|/\\s?)\\s*(' + D + '{4})(?!\\w)|(?<![\\w/])(' + ABR + ')\\s?[/.]\\s?(' + D + '{4}|' + D + '{2})(?![\\w/])', 'g');
  const MES_NUMERO = /(?<![\w\/.,-])(0?[1-9]|1[0-2])\s?\/\s?(20\d{2})(?![\w\/]|[.,-]\d)/g;

  // As datas de uma linha, com a posição: [{ ini, fim, iso, mes: só o mês?, solto: mês em número }]
  function acharNaLinha(linha) {
    if (!/\d/.test(linha)) return [];
    const achadas = [], usado = [];
    const passa = (re, faz) => {
      for (const m of linha.matchAll(re)) {
        const ini = m.index, fim = ini + m[0].length;
        if (usado.some(([a, b]) => ini < b && fim > a)) continue;
        const x = faz(m);
        if (x) usado.push([ini, fim]);
        if (x && x.iso) achadas.push(Object.assign({ ini, fim }, x));
      }
    };
    passa(NUMERICA, m => ({ iso: isoDe(digitos(m[1]), digitos(m[2]), digitos(m[3])) }));   // a que não existe (31/02) ocupa o lugar e não sai
    passa(EXTENSO, m => { const iso = isoDe(digitos(m[1]), mesDe(m[2]), digitos(m[3])); return iso && { iso }; });
    passa(SO_MES, m => {
      let ano = digitos(m[2] || m[4]); if (ano < 100) ano += 2000;
      return ano >= 1990 && ano <= 2100 && { iso: `${ano}-${p2(mesDe(m[1] || m[3]))}`, mes: true };
    });
    passa(MES_NUMERO, m => ({ iso: `${m[2]}-${p2(+m[1])}`, mes: true, solto: true }));
    return achadas.sort((a, b) => a.ini - b.ini);
  }

  /* ---------- os rótulos ---------- */
  // Vale o rótulo que termina mais perto da data, à esquerda; no empate, o mais comprido.
  // 'outra': rótulo conhecido que não interessa (a data fica "a conferir", sem pegar o rótulo de outra)
  const rotulos = lista => lista.map(([papel, src]) => [papel, new RegExp(T(src), 'g')]);
  const FORTES = rotulos([
    ['nascimento', 'DATA DE NASC\\w*|\\bNASC\\w*\\.?|\\bD\\. ?N\\.|\\bDN:|DATE OF BIRTH'],
    ['vencimento', '\\bVENC\\w*|PAGAVEL ATE|PAGAR ATE|\\d[AªO]? PARCELA|PARCELA \\d+|COTA UNICA|DATA LIMITE (DE|PARA) PAGAMENTO|\\d[AªO]? PRESTACAO ?:?|PRESTACAO \\d+'],
    ['validade', 'VALIDADE|VALID[OA] ATE|\\bVAL\\.?:|\\bVAL\\.|EXPIRA( EM)?|DATE OF EXPIRY|VIGENCIA ATE|GARANTIA ATE|GARANTIA VALIDA ATE|VALE ATE'],
    ['emissao', 'NOTA FISCAL .{0,20} DE|EMISSAO|EMITID[OA] EM|DATA DO DOCUMENTO|EXPEDICAO|EXPEDID[OA] EM|FIRMAD[OA] EM|\\bDATA ?:|DATE OF ISSUE|DATA DA SOLICITACAO|SOLICITADO EM|GERADO EM'],
    ['pagamento', 'DATA D[EO] PAGAMENTO|\\bPAG[OA] EM|PAGAMENTO EM|CREDITAD[OA] EM|DATA DO CREDITO|QUITAD[OA] EM|QUITACAO EM|DEPOSIT\\w+ (EM CONTA )?EM|CREDITO EM CONTA( EM)?|DATA DA TRANSACAO'],
    ['admissao', 'ADMISSAO|ADMITID[OA] EM|\\bADM\\.'],
    ['demissao', 'AFASTAMENTO|DEMISSAO|DESLIGAMENTO|DESLIGAD[OA] EM|RESCISAO EM|ULTIMO DIA (DE TRABALHO|TRABALHADO)'],
    ['realizacao', 'REALIZAD[OA] EM|REALIZAD[OA] NO DIA|DATA DA COLETA|COLETAD[OA]( EM)?|COLETA ?:|DATA DO EXAME|DATA DA INFRACAO|DATA DO ATENDIMENTO|ATENDID[OA] EM|\\bDOSE\\b|APLICAD[OA] EM|APLICACAO|DATA DA CONSULTA|COMETIDA EM|OCORRID[OA] EM'],
    ['retorno', 'PROXIMA DOSE( .{0,20})? EM|PROXIMA DOSE|RETORN\\w+( EM| ATE| PARA)?|REFORCO EM|PROXIMA (APLICACAO|CONSULTA|REVISAO)|REAVALIACAO EM|PROXIMO EXAME'],
    ['prazo', 'PRAZO( .{0,60})? ATE|PRAZO|DEFESA( .{0,25})? ATE|INDICACAO DO CONDUTOR( .{0,40})? ATE|RECURSO ATE|DATA LIMITE|ENTREG(AR|UES?) ATE|RESPONDER ATE|DEVOLVID[OA]S? ATE|IMPRETERIVELMENTE'],
    ['inicio', 'INICIO( EM| DA VIGENCIA)?|COMECAR EM|A PARTIR DE|VIGENCIA( D[AO] [A-Z ]{3,30})? ?: ?(DAS \\d+ ?(H|HORAS)? )?(DE|DO DIA)?|VIGENCIA ?(DE|DO DIA)?|PERIODO DE GOZO ?:?|GOZO( DE)?( FERIAS)? ?:? ?(DE)?|DE FERIAS DE|GARANTIA( DO FABRICANTE| LEGAL| CONTRATUAL| ESTENDIDA)? ?:'],
    ['fim', 'TERMINO( EM)?|TERMINAR EM|FECHAMENTO( PREVISTO)?|ENCERRAMENTO( EM)?|FIM( DA VIGENCIA)?( EM)?|FINAL DA VIGENCIA'],
    ['evento', 'INICIO DAS AULAS|VOLTA AS AULAS|REUNIAO( .{0,40})? (EM|DIA|NO DIA)|SERA (REALIZAD[OA] )?(EM|NO DIA|DIA)|REALIZAR-SE (EM|NO DIA|DIA)|ACONTECERA (EM|NO DIA|DIA)|AGENDAD[OA] PARA( O DIA)?|MARCAD[OA] PARA( O DIA)?|AUDIENCIA( EM)?|CONSULTA MARCADA( PARA)?|COMPARECER (EM|NO DIA|DIA)|(SEGUNDA|TERCA|QUARTA|QUINTA|SEXTA)(-FEIRA)?,?|SABADO,?|DOMINGO,?'],
    ['compra', 'DATA DA COMPRA|COMPRAD[OA] EM|ADQUIRID[OA] EM|DATA DA AQUISICAO|DATA DA VENDA'],
    ['outra', 'LEITURA( \\w+)?( PREVISTA)?|PROCESSAMENTO|IMPRESS[OA]( EM)?|IMPRESSAO|AVISO PREVIO|PERIODO AQUISITIVO ?:?|DATA D[AE] (SAIDA|ENTRADA)|SAIDA/ENTRADA|POSTAGEM|ATUALIZADO EM|ATUALIZACAO|1A HABILITACAO|PRIMEIRA HABILITACAO|CONSULTA EM|SALDO EM|POSICAO EM|PROTOCOLO|OPCAO|LIBERAD[OA] EM|ASSINAD[OA] (DIGITALMENTE )?EM'],
    ['competencia', 'COMPETENCIA|MES DE REFERENCIA|REFERENCIA|\\bREF\\b\\.?:?|MES/ANO|PERIODO DE APURACAO|REFERENTE A(O MES DE)?|FOLHA (DE|MENSAL)|\\bMES ?:'],
    ['alvo', 'REALIZAR (EM|NO MES DE|ATE)|FAZER (EM|NO MES DE)|AGENDAR PARA|COLHER EM|REPETIR( .{0,25})? EM|NO MES DE']
  ]);
  // Palavras comuns: só valem coladas na data e sem um rótulo forte por perto
  const FRACOS = rotulos([['prazo', '\\bATE( O DIA)?'], ['inicio', '\\bDE'], ['evento', '\\bDIA']]);

  function rotuloPerto(lista, texto, ate, longe) {
    let melhor = null;
    for (const [papel, re] of lista) for (const m of texto.matchAll(re)) {
      const fim = m.index + m[0].length;
      if (fim > ate || ate - fim > longe) continue;
      if (/\d/.test(texto.slice(fim, ate).replace(/\b\d[AªOº]?\b/, ''))) continue;   // outro número no meio: o rótulo não é desta data
      if (!melhor || fim > melhor.fim || (fim === melhor.fim && m[0].length > melhor.txt.length)) melhor = { papel, fim, txt: m[0] };
    }
    return melhor;
  }
  const rotuloDe = (texto, ate) => rotuloPerto(FORTES, texto, ate, 48) || Object.assign({ fraco: true }, rotuloPerto(FRACOS, texto, ate, 1));

  // Rótulos numa linha e valores na de baixo: "VENCIMENTO    TOTAL" / "08/01/2027    R$ 142,10"
  const celulas = linha => [...linha.matchAll(/\S+(?: \S+)*/g)].map(m => ({ txt: m[0], ini: m.index, fim: m.index + m[0].length }));
  function rotuloDeCima(acima, linha, data, quantas) {
    return rotuloPorColuna(acima, linha, data, quantas) || rotuloPorOrdem(acima, linha, data);
  }
  // Na foto as colunas saem coladas, com um espaço só: "DATA EMISSAO VALIDADE" / "11/02/2025 10/02/2035". Com tantos
  // rótulos em cima quantas datas embaixo, valem na ordem; com uma data só, no fim da linha, vale o rótulo do fim da de cima
  function rotuloPorOrdem(acima, linha, data) {
    const todos = FORTES.flatMap(([papel, re]) => [...acima.matchAll(re)].map(m => ({ papel, txt: m[0], ini: m.index, fim: m.index + m[0].length })))
      .filter((a, i, l) => !l.some(b => b !== a && b.ini <= a.ini && b.fim >= a.fim && b.txt.length > a.txt.length)).sort((a, b) => a.ini - b.ini);
    const datas = acharNaLinha(linha), i = datas.findIndex(d => d.ini === data.ini);
    if (datas.length > 1) return todos.length === datas.length ? todos[i] : null;
    const ultimo = todos[todos.length - 1];
    return ultimo && acima.trimEnd().length - ultimo.fim <= 1 && /^[\s.]*$/.test(linha.slice(data.fim)) ? ultimo : null;
  }
  function rotuloPorColuna(acima, linha, data, quantas) {
    const cab = celulas(acima), val = celulas(linha);
    const rotulo = c => { const a = rotuloPerto(FORTES, c.txt + ' ', c.txt.length + 1, 48); return a && c.txt.length + 1 - a.fim <= 3 ? a : null; };
    if (cab.length >= 2) {
      // a mesma quantidade de colunas: a de cima com a de baixo, na ordem; se não, a que está bem em cima da data
      const j = cab.length === val.length ? val.findIndex(c => data.ini >= c.ini && data.fim <= c.fim) : cab.findIndex(c => c.ini < data.fim && c.fim > data.ini);
      return j >= 0 ? rotulo(cab[j]) : null;
    }
    const curto = /:\s*$/.test(acima) || acima.trim().split(/\s+/).length <= 4;
    return cab.length === 1 && quantas === 1 && curto ? rotulo(cab[0]) : null;
  }

  // Quem recebe é a própria pessoa: "vencimentos" são ganhos e "pagamento até" é quando o dinheiro cai
  const RECEBE = new RegExp(T('HOLERITE|CONTRA-?CHEQUE|DEMONSTRATIVO DE PAGAMENTO|RECIBO DE PAGAMENTO DE SALARIO|(AVISO|RECIBO) DE FERIAS|TERMO DE RESCISAO|\\bTRCT\\b|CONTA VINCULADA'));
  const TRABALHO = new RegExp(T('EMPREGAD|\\bCTPS\\b|SAUDE OCUPACIONAL|\\bASO\\b'));
  const CONTAS = ['boleto', 'consumo', 'imposto', 'fatura', 'multa'];
  const SEM_DATA_FUTURA = ['emissao', 'nascimento', 'realizacao', 'admissao', 'compra'];
  const LOCAL_E = /^\s*[A-Z][A-Z .'\-]{2,40}(\/[A-Z]{2})?,\s*$/;   // "SAO PAULO, 12 de dezembro de 2026"
  const ATE = /^\s*(A|ATE|AO|-|–|AS \d+ ?(H|HORAS)?( DO DIA| DE)?)\s*$/;   // entre duas datas: "X a Y"

  const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };

  // As datas de um texto, com o papel de cada uma. opcoes.hoje ('aaaa-mm-dd') é para os testes
  function doTexto(texto, tipo, opcoes = {}) {
    const hoje = opcoes.hoje || hojeISO();
    const def = L.catalogo.tipo(tipo) || {}, leitor = def.leitor;
    const tudo = limpar(texto), linhas = tudo.split('\n');
    const recebe = tipo === 'informe-ir' || RECEBE.test(tudo), trabalho = recebe || tipo === 'ctps' || tipo === 'atestado' || TRABALHO.test(tudo);
    const porLinha = linhas.map(acharNaLinha), saida = [];

    linhas.forEach((linha, n) => porLinha[n].forEach((d, i) => {
      const antes = porLinha[n][i - 1], depois = porLinha[n][i + 1];
      const esquerda = linha.slice(0, d.ini), direita = linha.slice(d.fim);
      const fimDaLinha = /^[\s.]*$/.test(direita), local = !d.mes && fimDaLinha && LOCAL_E.test(esquerda);
      let papel = '', porque = 'sem rótulo';
      if (antes && ATE.test(linha.slice(antes.fim, d.ini)) && ['inicio', '', 'competencia'].includes(antes.papel)) {
        papel = antes.papel === 'inicio' ? 'fim' : antes.papel;
        porque = 'intervalo';
      } else {
        let r = rotuloDe(linha, d.ini);
        if (r.fraco && !local && n > 0 && !porLinha[n - 1].length) r = rotuloDeCima(linhas[n - 1], linha, d, porLinha[n].length) || r;
        if (r.papel) {
          papel = r.papel; porque = `"${r.txt.trim()}"`;
          if (r.fraco && papel === 'inicio' && !(depois && ATE.test(linha.slice(d.fim, depois.ini)))) papel = '';
          if (r.fraco && papel === 'evento' && tipo !== 'agenda' && tipo !== 'calendario-provas') papel = '';
          if (r.fraco && papel === 'prazo') {
            if (recebe && /PAGAMENTO/.test(esquerda)) papel = 'pagamento';
            else papel = CONTAS.includes(tipo) && !/DEFESA|RECURSO|INDICACAO|CONDUTOR|CONTRATAR|RECEBER/.test(linha) ? 'vencimento' : '';   // "até", sozinho, só diz alguma coisa em conta a pagar
          }
        } else if (!d.mes) {
          if (local) { papel = 'emissao'; porque = 'local e data'; }
          else if (/^\s+(AS\s+)?\d{1,2}[:H]\d{2}/.test(direita)) {
            // data com a hora colada: a hora da nota ou do pagamento (só a primeira)
            const p = leitor === 'nfce' ? 'emissao' : leitor === 'cartao' || leitor === 'transferencia' ? 'pagamento' : '';
            if (p && !saida.some(x => x.papel === p)) { papel = p; porque = 'data com hora'; }
          }
        }
      }
      if (papel === 'outra') papel = '';
      if (papel === 'demissao') papel = tipo === 'atestado' ? 'inicio' : trabalho ? papel : '';
      if (papel === 'vencimento' && recebe) papel = '';
      if ((papel === 'alvo' || papel === 'competencia') && !d.mes) papel = '';   // esses dois são de mês
      if (d.mes && !['competencia', 'alvo', 'validade', 'vencimento'].includes(papel)) papel = '';
      d.papel = papel;   // antes do corte do futuro: o fim de um intervalo olha para este
      if (d.solto && !papel) return;                                     // "11/2026" sem rótulo não é data
      if (SEM_DATA_FUTURA.includes(papel) && !d.mes && d.iso > hoje) { papel = ''; porque = 'data passada que caiu no futuro'; }
      saida.push({ data: d.iso.split('-').reverse().join('/'), iso: d.iso, papel, nome: NOMES[papel] || 'a conferir', porque });
    }));

    // Extrato, fatura e print de compras têm uma data por compra: só interessam as do documento
    const uteis = ['extrato', 'fatura', 'notificacao'].includes(tipo) ? saida.filter(d => ['vencimento', 'validade', 'emissao', 'competencia'].includes(d.papel)) : saida;
    return unicas(uteis);
  }

  // Tira as repetidas; a data que já tem papel não aparece de novo como "a conferir"
  function unicas(lista) {
    const vistas = new Set(), comPapel = new Set(lista.filter(d => d.papel).map(d => d.iso));
    return lista.filter(d => {
      const k = d.iso + d.papel;
      if (vistas.has(k) || (!d.papel && comPapel.has(d.iso))) return false;
      vistas.add(k);
      return true;
    });
  }

  // As leituras de um papel: com mais de uma, o papel da data só vale quando duas concordam
  function daLeitura(leituras, tipo, opcoes) {
    const listas = leituras.map(r => doTexto(r.text, tipo, opcoes));
    if (listas.length < 2) return listas[0] || [];
    const quantas = d => listas.filter(l => l.some(x => x.iso === d.iso && x.papel === d.papel)).length;
    return unicas(listas.flat().map(d => (!d.papel || quantas(d) > 1 ? d : Object.assign({}, d, { papel: '', nome: 'a conferir', porque: 'só uma leitura da foto viu' }))));
  }

  L.datas = { NOMES, doTexto, daLeitura };
})(window.Leitura);
