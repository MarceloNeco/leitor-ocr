/* =====================================================================
   leitura/texto.js — entender o texto lido: valor, data, hora, CNPJ, chave da
   nota, estabelecimento, que tipo de documento é, e o resultado de cada papel.
   Vale para texto de foto (OCR) e para texto de arquivo (PDF, TXT, DOCX).
   O que é próprio de um tipo fica no leitor dele (pasta leitores/).
   ===================================================================== */
(function (L) {
  'use strict';

  // Ordered fields specification
  const ORDERED_FIELD_KEYS = [
    'Estabelecimento',
    'Razão social',
    'CNPJ',
    'Categoria',
    'Atividade',
    'Nota',
    'Valor',
    'Vencimento',
    'Data',
    'Hora',
    'Bandeira',
    'Cartão',
    'Modalidade',
    'Terminal',
    'NSU/DOC',
    'Autorização',
    'AID',
    'Via'
  ];

  // The access key of a nota fiscal (NF-e/NFC-e): 44 digits in groups of 4,
  // with a check digit (modulo 11) that tells a correct reading from a
  // wrong one. It carries the issuer's CNPJ, the month of issue and the
  // number of the nota.
  function parseChave(text) {
    const re = /(?:\d{4}[\s|.-]{0,3}){10}\d{4}/g;
    let m;
    while ((m = re.exec(text || '')) !== null) {
      const digits = m[0].replace(/\D/g, '');
      if (digits.length !== 44) continue;
      let sum = 0, w = 2;
      for (let i = 42; i >= 0; i--) { sum += +digits[i] * w; w = w === 9 ? 2 : w + 1; }
      const dv = (11 - (sum % 11)) % 11;
      if (dv > 9 || dv !== +digits[43]) continue;
      const modelo = digits.slice(20, 22);
      if (modelo !== '55' && modelo !== '65') continue;
      const c = digits.slice(6, 20);
      return {
        chave: digits,
        cnpj: `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`,
        ano: '20' + digits.slice(2, 4), mes: digits.slice(4, 6),
        numero: String(+digits.slice(25, 34)), modelo
      };
    }
    return null;
  }

  // The QR code of a nota fiscal is the address of its page at the state
  // tax office (Sefaz): the app can open it for the person to check the
  // nota. Only official addresses (.gov.br): never any address printed on
  // a paper. Returns the address, or null.
  function linkSefaz(texto) {
    try {
      const u = new URL(String(texto || '').trim());
      return /^https?:$/.test(u.protocol) && /\.gov\.br$/.test(u.hostname) ? u.href : null;
    } catch (e) { return null; }
  }

  // The establishment's name: among the lines of every reading, the one the
  // engine read with confidence that looks like a business name (LTDA,
  // RESTAURANTE, POSTO...), comes after "COMPRA" (Stone) or sits next to
  // the CNPJ, and is not an address, a city, a card brand or a label.
  // A linha que é só o rótulo de um quadro do papel ("prestador de serviços", "dados do pagador") e o programa da
  // maquininha no rodapé nunca são o nome da loja; a linha do pagador ou do tomador é a do cliente
  const ESTAB_ROTULO = /^(?:DADOS D[AEO]S? )?(?:PRESTADOR|TOMADOR|PAGADOR|BENEFICI[AÁ]RIO|FAVORECIDO|SACADO|CEDENTE)(?: D[AEO]S? SERVI[CÇ]OS?)?(?: FINAL)?\W*$|^(?:NOME\s?\/\s?)?RAZ[AÃ]O SOCIAL\W*$|^[A-Z0-9]?NP[JI1]\W*$|SITEF|FISERV|^(?:DADOS D[AEO]S? )?(?:TOMADOR|PAGADOR|SACADO)\b/;
  const ESTAB_SKIP = /VIA\s?CLIENTE|VIA DO CLIENTE|\bV\S{1,3}\s+C[LI1]\S{0,2}[EI]N\S{0,2}E\b|\bN\.\s?ESTAB|\bN\s?ESTAB\.|COMPROVANTE|CUPOM|DANFE|NFC-?E|DOCU|AUXILIAR|NOTA FISCAL|FISCAL|ELETR[OÔ]NIC|PROTOCOLO|CONSUMIDOR|CONSULTE|CHAVE|\bCPF\b|\bCEP\b|TELEFONE|\bTEL\b|FONE|CR[EÉ]DITO|D[EÉ]BITO|MASTERCARD|\bVISA\b|\bELO\b|AMEX|HIPERCARD|CART[AÃ]O|\bAUT\b|\bNSU\b|\bDOC\b|TERMINAL|SERIAL|\bAID\b|ARQC|VALOR|TOTAL|SUBTOTAL|TROCO|DESCONTO|\bITE[MN]|\bQTD|\bDATA\b|HORA|EMISS|PARCELA|SENHA|APROVAD|OBRIGADO|VOLTE SEMPRE|EXTRATO|RESUMO|PEDIDO|\bMESA\b|ATENDENTE|OPERADOR|\bOPERA[CÇ][AÃ]O\b|VENDEDOR|\bOPE\b|CAIXA|\bPDV\b|ORDER|CASHIER|SERVER|RECEIPT|SURVEY|CHECK|GUEST|IMPRESS[AÃ]O|PARA CONTROLE|CONFER[EÊ]NCIA|DETALHES DA VENDA|WELCOME|THANK|CUSTOMER|MERCHANT|\b(?:RUA|R\.|AV\.?|AVENIDA|ALAMEDA|AL\.|PRA[CÇ]A|ROD\.?|RODOVIA|ESTRADA|TRAVESSA|TV\.|LARGO|PKWY|PARKWAY|STREET|SUITE)\b|^\d|\b[A-Z]{3,}\/[A-Z]{2}\b|\b(?:SP|RJ|MG|RS|PR|SC|BA|PE|CE|GO|DF|ES|MT|MS|PA|AM|MA|PB|RN|PI|AL|SE|RO|TO|AC|AP|RR)\b\s*$/;
  // (com uma ou duas sujeiras de até duas letras em volta, "ZZ REDE II", continua sendo só o nome da maquininha)
  const ESTAB_ACQUIRER = /^(?:\S{1,2}\s+){0,2}(?:STONE|GETNET|CIELO|REDE|PAGSEGURO|PAGBANK|INFINITEPAY|SUMUP|SAFRAPAY|MERCADO PAGO|VERO|BIN|ELAVON|GLOBAL PAYMENTS|LARANJINHA(?: ITA[UÚ])?|TON|ALTEC)(?:\s+\S{1,2}){0,2}\s*$/;
  // The legal name has the company type: SA, LTDA, CIA, EIRELI, ME
  const ESTAB_LEGAL = /\bLTDA\b|\bS\.?\/?A\.?(?=\s|$)|\bCIA\b|COMPANHIA|EIRELI|\bME\b|\bEPP\b/;
  // Address, city, ZIP and phone lines: the neighborhood (bairro) of the store
  // shows up again inside them ("JARDIM EXEMPLO, CIDADE - SP")
  const ESTAB_ENDERECO = /\b(?:RUA|R\.|AV\.?|AVENIDA|ALAMEDA|AL\.|PRA[CÇ]A|ROD\.?|RODOVIA|ESTRADA|TRAVESSA)\b|\bCEP\b|\d{5}-?\d{3}|[,-]\s*(?:SP|RJ|MG|RS|PR|SC|BA|PE|CE|GO|DF|ES|MT|MS|PA|AM|MA|PB|RN|PI|AL|SE|RO|TO|AC|AP|RR)\b\s*$|\b[A-Z]{3,}\/[A-Z]{2}\b/;
  const ESTAB_CLUE = /LTDA|\bS\.?A\.?\b|\bS\/A\b|\bCIA\b|COMPANHIA|EIRELI|\bME\b|\bEPP\b|COM[EÉ]RCIO|RESTAURANTE|LANCHONETE|LANCHES|\bBAR\b|PIZZARIA|PADARIA|CAFE|CAF[EÉ]|POSTO|FARM[AÁ]CIA|DROGARIA|SUPERMERCADO|MERCADO|VAREJ[AÃ]O|LOJA|CL[IÍ]NICA|HOSPITAL|ESTACIONAMENTO|KITCHEN|GRILL|BURGER|HOTEL|ACADEMIA|PET|ATACAD/;
  // The establishment: the first line at the top that is not address,
  // neighborhood, city, ZIP, phone or CNPJ; a line with the company type (SA,
  // LTDA, CIA, EIRELI, ME) wins. The OCR confidence weighs in, because the
  // first line of a photo is often the border of the paper or the table.
  function pickEstablishment(readings) {
    const cands = [];
    readings.forEach(r => {
      const lines = r.lines || [];
      const enderecos = lines.map(l => l.text.toUpperCase()).filter(t => ESTAB_ENDERECO.test(t)).map(t => t.replace(/[^A-ZÀ-Ú]/g, ''));
      let rank = 0;
      lines.forEach((l, i) => {
        let text = l.text.toUpperCase();
        let score = l.conf / 25;                     // 0 a 4
        if (/CNPJ|\d{2}\.?\d{3}\.?\d{3}\/\d{4}-?\d{2}/.test(text)) {
          text = text.replace(/[\s.:-]*C\s?N\s?P\S*.*$/, '').replace(/\d{2}\.?\d{3}\.?\d{3}\/\d{4}-?\d{2}/, '')   // "CNPI", "CNP)": a foto lê o J errado
            .replace(/^(?:[^A-ZÀ-Ú\s]\s+)+/, '');   // the paper's edge read as "2 " or "= " before the name
          score += 1.5;
        }
        text = text.replace(/^[^A-ZÀ-Ú0-9]+|[^A-ZÀ-Ú0-9.&)]+$/g, '').replace(/\s[\d\s#\-]+$/, '');   // (um \s só: com \s+ a linha cheia de espaços custava o cubo do tamanho)
        if (/\d+[.,]\d{2}\b/.test(text)) return;   // a price: an item line, not a name
        if (ESTAB_ROTULO.test(text)) return;
        // o nome que vem depois do rótulo, na mesma linha ("PRESTADOR: ...", "RAZÃO SOCIAL: ..."), é o da loja
        const m = text.match(/^(?:COMPRA|ESTABELECIMENTO|LOJA)\s*[:\-]?\s+(.{3,})$/)
          || text.match(/^(?:PRESTADOR(?: D[EO]S? SERVI[CÇ]OS?)?|BENEFICI[AÁ]RIO|FAVORECIDO|CEDENTE|(?:NOME\s?\/\s?)?RAZ[AÃ]O SOCIAL)\s*[:\-]\s*(.{3,})$/);
        if (m) { text = m[1]; score += 2; }
        const letters = (text.match(/[A-ZÀ-Ú]/g) || []).length;
        if (text.length < 4 || text.length > 48 || letters < 0.6 * text.length) return;
        const tokens = text.split(/\s+/);
        const wordy = tokens.filter(t => /^[A-ZÀ-Ú&.'-]{2,}$/.test(t) && /[AEIOUÀ-Ú]/.test(t)).length;
        if (wordy < Math.max(1, Math.ceil(tokens.length * 0.6))) return;   // mostly garbage
        if (ESTAB_SKIP.test(text) || ESTAB_ACQUIRER.test(text)) return;
        const so = text.replace(/[^A-ZÀ-Ú]/g, '');
        if (!ESTAB_LEGAL.test(text) && enderecos.some(e => e !== so && so.length >= 6 && e.includes(so))) return;   // the neighborhood
        // "SA", "ME", "CIA" e "EPP" soltos numa linha que o motor leu sem confiança são ruído, não o tipo da
        // empresa: a linha embaralhada "SA OB U)" ganhava da loja lida inteira mais abaixo
        const tipoEmpresa = l.conf >= 40 ? text : text.replace(/\b(?:S\.?\/?A\.?|CIA|ME|EPP)(?=\s|$)/g, ' ');
        if (ESTAB_CLUE.test(tipoEmpresa)) score += 2;
        const legal = ESTAB_LEGAL.test(tipoEmpresa);
        if (legal) score += 2;
        if (i < 12 && l.conf >= 60) score += Math.max(0, 2 - rank++);   // the first lines at the top (read with confidence: the top of a photo is often the table)
        const near = [lines[i + 1], lines[i + 2], lines[i - 1]].filter(Boolean).map(x => x.text.toUpperCase());
        if (near.some(x => /CNPJ|\d{2}\.\d{3}\.\d{3}\/\d{4}/.test(x))) score += 1.5;
        if (i < 8) score += 1;
        if (tokens.length === 1 && text.length < 6) score -= 1;
        // a borda do papel lida como letra solta com acento ("Õ ", " À") sai do nome que já passou pelos filtros
        // (cortar antes faria a linha embaralhada, recusada por ter letras soltas demais, virar candidata)
        cands.push({ text: text.replace(/^(?:[À-Ú]\s+)+|(?:\s+[À-Ú])+$/g, ''), score, r, i, legal });
      });
    });
    // A razão social que quebra de linha ("... COMERCIO E SERVICOS DE" e, embaixo, "ALIMENTACAO LTDA"): as duas
    // linhas da mesma leitura valem juntas, e ganham da metade de baixo sozinha
    cands.filter(c => /\s(?:DE|DO|DA|DOS|DAS|E)$/.test(c.text)).forEach(c => {
      const baixo = cands.find(n => n.r === c.r && n.i === c.i + 1 && n.legal);
      if (baixo && c.text.length + baixo.text.length < 72) cands.push({ text: c.text + ' ' + baixo.text, score: Math.max(c.score, baixo.score) + 1 });
    });
    const best = cands.reduce((b, c) => !b || c.score > b.score ? c : b, null);
    if (!best) return '';
    // A letter lost at the paper's edge in one reading ("ADARIA" for "PADARIA"):
    // the other reading's whole word wins
    const inteiro = cands.find(c => c.text.length > best.text.length && c.text.length <= best.text.length + 2 &&
      c.text.endsWith(best.text) && /^[A-ZÀ-Ú]+$/.test(c.text.slice(0, c.text.length - best.text.length)));
    // E a borda lida como letra solta sem acento no fim ("CASA MODELO A"): vale o nome que outra leitura viu sem ela
    const semBorda = !inteiro && /\s[A-Z]$/.test(best.text) && cands.find(c => c.text === best.text.slice(0, -2));
    return (inteiro || semBorda || best).text;
  }

  // Guesses the document type from the words that give it away. A paper
  // with an amount in big letters read on its own (grandes) is a money
  // paper even when few of its words were read: the money reader with the
  // most signs, or a card slip.
  // Quantos sinais de um tipo o papel tem. O tipo pode dizer quais marcas são só dele ("proprios"): sem nenhuma
  // delas as palavras comuns ("rede", "serviço", "paciente", "agência") não contam, por mais que se repitam (o app
  // relê o mesmo papel de 2 a 6 vezes e soma tudo, e uma palavra comum repetida virava três sinais). Quando o tipo
  // dá uma lista de marcas, o papel precisa de todas (o laudo de exame de imagem: o nome do exame e uma seção)
  const igual = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  const pontos = (text, t) => [].concat(t.proprios || []).some(p => text.search(p) < 0) ? 0 : (text.match(t.sinais) || []).length;
  // A mesma marca própria em duas leituras do papel (na única, quando só há uma): a marca foi lida de verdade,
  // não é engano de uma leitura
  function proprioFirme(textos, t) {
    if (!t.proprios) return false;
    const re = new RegExp(t.proprios.source, 'g'), vezes = {};
    textos.forEach(x => new Set((x.match(re) || []).map(igual)).forEach(m => { vezes[m] = (vezes[m] || 0) + 1; }));
    return Object.values(vezes).some(n => n >= Math.min(2, textos.length));
  }
  // Quantos sinais diferentes (a mesma palavra repetida é um só)
  const distintos = (text, t) => new Set((text.match(t.sinais) || []).map(igual)).size;

  // O comprovante que diz como o pagamento vai aparecer "no extrato" ou "na fatura" só cita o outro papel: a
  // citação sai do texto antes de contar os sinais ("identificação no extrato" fazia do comprovante um extrato)
  const CITACAO = /\bN[OA] (?:SEU |SUA )?(?:EXTRATO|FATURA)\b/g;
  function detectDocType(readings, grandes = []) {
    const textos = readings.map(r => String(r.text || '').toUpperCase().replace(CITACAO, ' '));
    const text = textos.join('\n');
    if (valorGrande(grandes, 3)) {
      const dinheiro = ['cartao', 'conta', 'nfce'].filter(k => L.leitores[k]);
      const sinais = dinheiro.map(k => pontos(text, L.leitores[k]));
      const melhor = dinheiro[sinais.indexOf(Math.max(...sinais))];
      if (sinais.some(n => n > 0) && detectDocType(readings) === 'livre') return melhor;
    }
    // A bank slip's code line has check digits: one that checks out is a
    // boleto, even on a page that also has the condo's report or the bill
    if (L.leitores.boleto && readings.some(r => L.leitores.boleto.achar(r.text))) return 'boleto';
    // The same for the collection code of utility bills, taxes and fines (48
    // digits starting with 8): its 2nd digit says which of them it is
    const arrecadacao = L.leitores.arrecadacao && readings.map(r => L.leitores.arrecadacao.achar(r.text)).find(Boolean);
    if (arrecadacao && L.leitores.arrecadacao.tipoDe(arrecadacao)) return L.leitores.arrecadacao.tipoDe(arrecadacao);
    // A workshop's service order talks about services and totals like a
    // restaurant bill, but has its sections, totals of services and parts
    // and dates in and out: with its own signs it comes first (leitores/os-oficina.js)
    if (L.leitores['os-oficina'] && L.leitores['os-oficina'].reconhece(text)) return 'os_oficina';
    // A card bill or a condo's financial report talks about credit and debit
    // all the time, like a card slip, but no slip says "pagamento mínimo" or
    // "posição financeira": with 6 or more of their own signs, they come
    // before the money readers (and have no single amount). A nota fiscal que cita "apólice" e "segurado" nos dados
    // adicionais não é uma apólice: o seguro só conta com uma marca que é só dele (PROPRIOS, leitura/catalogo.js)
    let forte = null, forteScore = 5;
    L.catalogo.comSinais().forEach(t => {
      const score = t.forte ? pontos(text, t) : 0;
      if (score > forteScore) { forte = t.id; forteScore = score; }
    });
    if (forte) return forte;
    let best = 'livre', bestScore = 2;   // fewer than 3 signs: free text
    // Num papel comprido (mais de 150 palavras numa leitura), com três leituras ou mais, a marca própria vista numa
    // leitura só, com menos de três sinais diferentes e nenhum sinal lido em todas as leituras, é engano dessa leitura
    // ("VERO" e "ELO" soltos numa leitura ruim de uma folha escrita à mão não fazem dela um canhoto). O canhoto de
    // verdade em que a marca saiu certa numa leitura só é curto, ou tem um sinal (débito, crédito) nas leituras todas,
    // e continua canhoto. Com duas leituras ainda não dá para saber qual delas errou: o tipo fica, e a leitura segue
    const emTodas = t => {
      const vistos = textos.map(x => new Set((x.match(t.sinais) || []).map(igual)));
      return [...vistos[0]].some(s => vistos.every(v => v.has(s)));
    };
    const engano = t => textos.length >= 3 && t.proprios && textos.some(x => (x.match(/\S+/g) || []).length > 150)
      && distintos(text, t) < 3 && !proprioFirme(textos, t) && !emTodas(t);
    L.detectaveis().forEach(key => {
      const score = engano(L.leitores[key]) ? 0 : pontos(text, L.leitores[key]);
      if (score > bestScore) { best = key; bestScore = score; }
    });
    // A via da cozinha de um pedido de entrega fala de crédito e de bandeira como um canhoto de cartão, mas
    // traz a conta do pedido (total do pedido, taxas, o que foi pago): é conta (leitores/conta.js). O cupom
    // fiscal que cita o pedido continua cupom fiscal
    if (best !== 'nfce' && L.leitores.conta && L.leitores.conta.reconhece(text)) return 'conta';
    // The other types of the catalog by their own signs, so the category is found even before each type has its
    // own reader. Num papel com bastante texto, uma palavra só, repetida, não decide ("setor" não faz de um
    // relatório um ingresso); no papel curto (visor, placa, etiqueta) ela é tudo o que há
    const curto = Math.max(0, ...readings.map(r => (r.text.match(/\S+/g) || []).length)) <= 25;
    let outro = null, outroScore = 2;
    L.catalogo.comSinais().forEach(t => {
      const score = pontos(text, t);
      if (score > outroScore && (curto || distintos(text, t) >= 2 || (t.basta && text.search(t.basta) >= 0))) { outro = t; outroScore = score; }
    });
    // O papel que traz o próprio nome em sigla (IPTU, IPVA) em metade das leituras ou mais é esse papel, a menos que
    // a marca do leitor de dinheiro também esteja em duas leituras: três letras de canhoto lidas por engano uma vez
    // ("AID") num carnê de imposto cheio de "parcela" e "valor:" não fazem dele um canhoto
    const nomeado = best !== 'livre' && L.catalogo.comSinais().find(t => t.basta && textos.filter(x => x.search(t.basta) >= 0).length >= Math.max(2, textos.length / 2));
    if (nomeado && !(textos.length > 1 && proprioFirme(textos, L.leitores[best]))) return nomeado.id;
    // The money readers come first, because they read the amount. Mas o tipo do catálogo que tem o dobro dos sinais,
    // de três jeitos diferentes, ganha deles: o exame e o manual que esbarram em duas ou três palavras de conta ou
    // de canhoto não são papel de dinheiro. Os tipos de alimento e produto (garrafa, rótulo, tabela nutricional)
    // não ganham: a conta do bar e o cupom do mercado listam bebidas e comidas, e continuam conta e cupom
    if (best !== 'livre' && !(outro && outro.familia !== 'alimentos' && outroScore >= 2 * bestScore && distintos(text, outro) >= 3)) return best;
    // Nenhum tipo reconhecido: o papel que traz o título de um tipo ("receituário") e três sinais dele é desse tipo
    if (!outro) outro = L.catalogo.comSinais().find(t => t.titulo && text.search(t.titulo) >= 0 && (text.match(t.sinais) || []).length > 2);
    return outro ? outro.id : 'livre';
  }

  // A data de uma compra (canhoto, cupom, conta: leitores com dataDaCompra) não é futura nem de mais de
  // cinco anos atrás. Quando o ano lido dá uma data impossível, foi o ano que saiu errado ("28", "20",
  // "2076" no lugar de "26": o erro mais comum da leitura numa mesa com vários papéis) e a data inteira
  // era jogada fora. O dia e o mês passam a valer com o ano mais recente, se a data cair nos últimos
  // seis meses; mais velha que isso, o dia ou o mês também saíram errados e fica sem data (0).
  function anoDaCompra(d, mo, y) {
    const DIA = 86400000, agora = Date.now(), a = new Date().getFullYear(), t = ano => new Date(ano, mo - 1, d).getTime();
    if (y >= a - 5 && t(y) <= agora + DIA) return y;
    const recente = t(a) <= agora + DIA ? a : a - 1;
    return agora - t(recente) <= 183 * DIA ? recente : 0;
  }

  // A data com o mês em três letras ("15/JAN/2026", canhoto de algumas maquininhas) vira "15/01/2026". Vale com
  // uma letra trocada pela leitura ("0UT"), se só um mês serve ("JU?" não: junho ou julho). Só com barra ou
  // traço: com pontos é pedaço de CNPJ ou de número de lei
  const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  // A data por extenso ("10 de março de 2026", no fecho da carta, do atestado, do recibo e do contrato) vira
  // "10/03/2026". O nome do mês vale com uma letra trocada pela leitura, se só um mês serve. Só vira data a que é a
  // data do papel: a que abre a linha, ou vem logo depois da cidade ou de um rótulo ("Cidade Exemplo, 10 de...",
  // "Cidade Exemplo, em 10 de...", "Data: 10 de..."), com até 40 letras antes e nenhum número. A data no meio de uma
  // frase fica como está, texto: a ligada por uma preposição ("nasceu em...", "fundada em...", "no dia...", "até...",
  // e a de uma lei, mesmo quebrada em duas linhas: "de 11 de setembro de 1990") e a de uma linha que fala de lei,
  // nascimento, fundação, validade, vencimento, prazo, promoção ou sorteio (revisão independente da 0.9.23).
  // extenso (um Set, opcional) recebe as datas que viraram número: é a linha da data do papel (ver parseDocument)
  const NOMES = ['JANEIRO', 'FEVEREIRO', 'MARCO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
  const SEM_DATA = /\b(?:LEI|DECRETO|RESOLU[CÇ][AÃ]O|PORTARIA|MEDIDA PROVIS[OÓ]RIA|INSTRU[CÇ][AÃ]O NORMATIVA|NASC\w*|FUNDAD[OA]S?|V[AÁ]LID[OA]S?|VALIDADE|VENCIMENTO|PRAZO|SORTEIO|PROMO[CÇ]\w*|DESDE)\b/;
  const LIGADA = /(,?)\s*\b(EM|DIA|DE|D[OA]|AT[EÉ]|AOS?|N[OA])\W*$/;
  // "Emitido em 10 de março de 2026", "assembleia realizada em...": a data do próprio papel, apesar do "em"
  const ACONTECEU = /\b(?:EMITID|EXPEDID|REALIZAD|ASSINAD|LAVRAD|DATAD)[OA]S? EM\s*$/;
  const fechoDoPapel = linha => {
    if (!/^[^\d\n]{0,120}$/.test(linha) || SEM_DATA.test(linha)) return false;
    if (ACONTECEU.test(linha)) return true;
    if (linha.length > 40) return false;
    const fim = linha.match(LIGADA);
    return !fim || (fim[1] === ',' && fim[2] === 'EM');
  };
  function mesEmNumero(texto, extenso = null, aconteceu = null) {
    return texto.replace(/\b(\d{2})([\/-])([A-Z0-9]{3})\2(\d{2}|\d{4})\b/g, (tudo, d, sep, m, a) => {
      const serve = MESES.includes(m) ? [m] : MESES.filter(mes => [0, 1, 2].filter(i => mes[i] === m[i]).length === 2);
      return serve.length === 1 ? `${d}/${String(MESES.indexOf(serve[0]) + 1).padStart(2, '0')}/${a}` : tudo;
    }).replace(/(^|[^\d\/.,-])(\d{1,2})[º°]?\s+DE\s+([A-ZÇ]{4,9})\s+DE\s+(\d{4})(?!\d)/g, (tudo, antes, d, m, a, pos, inteiro) => {
      const nome = m.replace('Ç', 'C');
      const serve = NOMES.includes(nome) ? [nome] : NOMES.filter(n => n.length === nome.length && [...n].filter((c, i) => c !== nome[i]).length === 1);
      const linha = inteiro.slice(inteiro.lastIndexOf('\n', pos) + 1, pos) + antes;
      if (serve.length !== 1 || !fechoDoPapel(linha)) return tudo;
      const data = `${d.padStart(2, '0')}/${String(NOMES.indexOf(serve[0]) + 1).padStart(2, '0')}/${a}`;
      if (extenso) extenso.add(data);
      if (aconteceu && ACONTECEU.test(linha)) aconteceu.add(data);
      return antes + data;
    });
  }

  // Among all readings, the value most often read for a field (Data, Hora)
  function mostCommon(parsed, key, fallback) {
    const counts = {};
    parsed.forEach(p => { const f = p.fields.find(x => x.key === key); if (f) counts[f.val] = (counts[f.val] || 0) + 1; });
    const keys = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    return keys.length && (!fallback || counts[keys[0]] > counts[fallback]) ? keys[0] : fallback;
  }

  // Duas leituras feitas de jeitos diferentes (tamanho, contraste ou giro): só assim uma confirma a outra
  const outroJeito = (a, b) => a.size !== b.size || a.bin !== b.bin || a.rot !== b.rot || a.size === undefined;

  // The amount two differently processed readings agree on, or null. Two
  // readings of the same crop at the same size and rotation make the same
  // mistakes, so they do not confirm each other.
  function agreedValue(readings, tipo) {
    const bests = readings.map(r => { const c = parseDocument(r.text, tipo).candidatos[0]; return c ? c.num : null; });
    // Text that came from a file (PDF with text, TXT, DOCX) is exact: there is
    // no reading mistake to rule out, so one reading is enough
    if (readings.length === 1 && readings[0].exato) return bests[0];
    for (let i = 0; i < readings.length; i++) {
      if (bests[i] === null) continue;
      for (let j = i + 1; j < readings.length; j++) {
        if (bests[j] !== bests[i]) continue;
        if (outroJeito(readings[i], readings[j])) return bests[i];
      }
    }
    return null;
  }

  // The band of big digits (lerValorGrande in foto.js) read the same amount
  // at most of the four sizes, with confidence, and no reading of it was
  // doubtful (two alike symbols as different digits): an amount to trust
  // on its own. Read at two sizes only, it still counts to contest the
  // regular readings (see decidirValor).
  const valorGrande = (grandes, vezes) => {
    const [top, segundo] = grandes.slice().sort((a, b) => b.vezes - a.vezes || b.conf - a.conf);
    return top && top.vezes >= vezes && top.conf >= (vezes >= 3 ? 65 : 60) && !top.duvida && (!segundo || segundo.vezes < top.vezes) ? top : null;
  };

  // The amount of the paper: what two regular readings agree on
  // (agreedValue) and what the band of big digits says, put together. When
  // the regular readings read nothing, the band is the amount if read the
  // same at three sizes or more (two sizes agreeing read 178,18 on a slip
  // of 170,10). When the two disagree (47,09 in the regular readings, 47,00
  // in the band), nothing is decided and both are offered: empty beats
  // wrong. Returns { valor, fonte ('leituras' | 'grande' | null) }.
  // Two amounts that differ in a single digit (108,42 and 108,47): the
  // engine's usual slip (2/7, 0/8, 3/8...), not two different amounts
  const umDigito = (a, b) => { const x = a.toFixed(2), y = b.toFixed(2); return x.length === y.length && [...x].filter((c, i) => c !== y[i]).length === 1; };
  // O mesmo valor com um milhar na frente (234,56 e 1.234,56): a leitura que perde o ponto do milhar perde junto o
  // que vem antes dele, e duas leituras podem perder igual. Outra leitura com o milhar põe o valor em dúvida
  const comMilhar = (maior, menor) => maior >= 1000 && maior > menor && maior.toFixed(2).endsWith(menor.toFixed(2)) && maior.toFixed(2).length - menor.toFixed(2).length <= 3;

  // Os valores que estão sozinhos na linha (no máximo com a sujeira de um "R$" mal lido na frente)
  const SOZINHO = /^[^\dA-Za-zÀ-ÿ]{0,6}(?:[A-Za-z]{1,2}[^\dA-Za-zÀ-ÿ]{0,3})?(\d{1,3}(?:\.\d{3})*,\d{2})[^\dA-Za-zÀ-ÿ]{0,3}$/;
  const sozinhos = text => String(text || '').split('\n').map(l => (l.trim().match(SOZINHO) || [])[1]).filter(Boolean).map(v => parseFloat(v.replace(/\./g, '').replace(',', '.')));

  // Todo número escrito como dinheiro no texto (com centavos, ou com "R$" e ponto de milhar), nas linhas que o leitor
  // não manda pular: para saber se o papel traz um valor maior que o total achado (def.maior, em decidirValor)
  const valoresDoTexto = (text, def) => String(text || '').toUpperCase().split('\n').filter(l => !(def.ignorar && def.ignorar.test(l)))
    .flatMap(l => (l.match(/\d{1,3}(?:\.\d{3})+,\d{2}(?!\d)|\d+,\d{2}(?!\d)|R\$\s?\d{1,3}(?:\.\d{3})+(?![\d,])/g) || []))
    .map(v => parseFloat(v.replace(/[^\d,]/g, '').replace(',', '.')));

  function decidirValor(readings, tipo, grandes = []) {
    const regular = agreedValue(readings, tipo);
    const forte = valorGrande(grandes, 3), fraco = valorGrande(grandes, 2);
    if (regular !== null && fraco && fraco.valor !== regular) return { valor: null, fonte: null };
    // O recibo e o orçamento têm um valor só (def.unico). Outro valor diferente em qualquer leitura (o total do
    // serviço e o sinal recebido, duas opções de orçamento, um dígito lido errado) deixa o campo vazio, com todos
    // como opção; e sem duas leituras de acordo não vale o número em letra grande, que num orçamento é qualquer preço
    // O total do orçamento é o maior valor do papel (def.maior): com um valor maior em qualquer linha que o leitor
    // não manda pular ("total de materiais" ao lado de "valor final", "total de horas" ao lado do preço), o total
    // achado é um parcial, e o campo fica vazio com os dois como opção (revisão independente da 0.9.23)
    const def = L.tipo(tipo);
    if (def.unico) {
      const outros = [...new Set(readings.flatMap(r => parseDocument(r.text, tipo).candidatos.map(c => c.num)))].filter(n => n !== regular);
      if (regular === null) return { valor: null, fonte: null };
      const maiores = def.maior ? [...new Set(readings.flatMap(r => valoresDoTexto(r.text, def)))].filter(n => n > regular && !outros.includes(n)) : [];
      const duvida = outros.concat(maiores);
      return duvida.length ? { valor: null, fonte: null, opcoes: [regular].concat(duvida) } : { valor: regular, fonte: 'leituras' };
    }
    // two readings agree, but another reading of the same paper has an amount
    // one digit away (a cupom: "A PAGAR 108,47" twice, "MASTER CREDITO 108,42"):
    // in doubt, offer both instead of filling the wrong one
    // A leitura neural (leitura/neural.js) é outro leitor, que não erra os mesmos dígitos que o Tesseract.
    // Quando ela lê o mesmo valor que outra leitura, o vizinho de um dígito que só o Tesseract viu é
    // engano dele (o último dígito trocado nas leituras do Tesseract, o certo na neural e no papel)
    const neural = readings.find(r => r.bin === 'neural');
    const nCands = neural ? parseDocument(neural.text, tipo).candidatos.map(c => c.num) : [];
    const nBest = nCands.length ? nCands[0] : null;
    const rivais = regular === null || readings[0].exato ? []
      : [...new Set(readings.flatMap(r => parseDocument(r.text, tipo).candidatos.map(c => c.num)))].filter(n => umDigito(n, regular) || comMilhar(n, regular))
        .filter(n => regular !== nBest || nCands.includes(n));
    if (rivais.length) return { valor: null, fonte: null, opcoes: [regular].concat(rivais) };
    if (regular !== null) return { valor: regular, fonte: 'leituras' };
    // Nenhuma leitura concordou, mas o valor da leitura neural está entre os valores que uma leitura do
    // Tesseract achou (não como o primeiro) ou nos dígitos grandes: dois leitores diferentes viram o mesmo
    if (nBest !== null && !(fraco && fraco.valor !== nBest)) {
      const visto = readings.some(r => r !== neural && parseDocument(r.text, tipo).candidatos.slice(0, 2).some(c => c.num === nBest))
        || grandes.some(g => g.valor === nBest && g.conf >= 60);
      if (visto) return { valor: nBest, fonte: 'neural' };
    }
    // A tela do app do banco põe o valor sozinho na linha, em letra grande, e o "R$" dele sai como símbolo numa das
    // leituras. O valor que uma leitura achou (com "R$" ou palavra) e que outra, feita de outro jeito e sem valor
    // nenhum dela, leu igual sozinho na linha foi lido duas vezes. Só nos leitores que pedem (def.sozinho: os
    // comprovantes de banco, de poucos números), e só quando nenhuma leitura achou outro valor, nem como candidato
    // nem sozinho na linha (o valor pago com juros ao lado do valor do documento; o mesmo valor com o milhar na frente)
    if (L.tipo(tipo).sozinho && !fraco) {
      const ps = readings.map(r => parseDocument(r.text, tipo).candidatos[0]);
      const achados = [...new Set(ps.filter(Boolean).map(c => c.num))];
      const x = achados.length === 1 ? achados[0] : null;
      const soOEle = readings.every(r => sozinhos(r.text).every(v => v === x));
      const visto = x !== null && soOEle && readings.some((a, i) => ps[i] && readings.some((b, j) => !ps[j] && outroJeito(a, b) && sozinhos(b.text).includes(x)));
      if (visto) return { valor: x, fonte: 'leituras' };
    }
    // O papel inteiro só tem um número de dinheiro, igual em três leituras ou mais (duas delas feitas de jeitos
    // diferentes): é o valor, mesmo sem a palavra que o acompanha. Não vale o que alguma leitura viu numa linha que
    // nunca traz o valor (a parcela, o troco, a taxa de serviço; "serviços", no plural, é o que a nota descreve), nem
    // contra os dígitos grandes da foto
    const ignorar = L.tipo(tipo).ignorar, comEle = readings.filter(r => valoresDoTexto(r.text, {}).some(Boolean));
    const unicos = new Set(comEle.flatMap(r => valoresDoTexto(r.text, {})).filter(Boolean));
    if (unicos.size === 1 && !forte && !fraco && comEle.length >= 3 && comEle.some(r => outroJeito(r, comEle[0]))
      && comEle.every(r => valoresDoTexto(r.text.replace(/SERVI[CÇ]OS\b/gi, ''), { ignorar }).some(Boolean))) return { valor: [...unicos][0], fonte: 'leituras' };
    return forte ? { valor: forte.valor, fonte: 'grande' } : { valor: null, fonte: null };
  }

  // How many words the engine read with confidence: the measure of a
  // reading being right side up
  function goodWords(reading) {
    return (reading.words || []).filter(w => w.confidence >= 60 && w.text && w.text.replace(/[^0-9A-Za-zÀ-ÿ]/g, '').length >= 3).length;
  }

  // Printed text comes out as confident, word-like tokens; handwriting
  // comes out as low-confidence gibberish. This only labels the photo,
  // the person confirms.
  function classifyTextKind(words) {
    const ws = (words || []).filter(w => w.text && w.text.replace(/[^0-9A-Za-zÀ-ÿ]/g, '').length >= 3);
    if (ws.length < 5) return { label: 'Pouco texto', good: 0 };
    const good = ws.filter(w => w.confidence >= 70).length / ws.length;
    const pct = Math.round(good * 100);
    if (good >= 0.6) return { label: 'Texto impresso', good: pct };
    if (good <= 0.3) return { label: 'Parece escrito à mão ou apagado', good: pct };
    return { label: 'Impresso com partes à mão ou apagadas', good: pct };
  }

  function formatBRL(num) {
    return 'R$ ' + num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // Decides the final result from the readings of one photo: the amount
  // only when two readings agree, otherwise the candidates are offered as
  // buttons; every other field comes from the best reading.
  // Decides the result of one paper from its readings: the amount only
  // when two readings agree, otherwise the candidates are offered as
  // buttons; every other field comes from the best reading. Returns the
  // result object that renderFieldsEditor shows.
  function buildResult(readings, tipo, codes, tilt, grandes = [], datas = []) {
    const def = L.tipo(tipo);
    const expectsValue = def.vitais.includes('Valor');
    let parsed = readings.map(r => parseDocument(r.text, tipo));
    // Papel antigo: a data de mais de cinco anos que duas leituras feitas de jeitos diferentes leram igual (ou que
    // veio no texto exato de um arquivo) é a do papel, e as leituras são refeitas contando com ela. Antes o cupom
    // de 2021 saía com o ano atual, e o comprovante de Pix de 2021 saía sem data
    // Se alguma leitura traz uma data de agora com o ano como está escrito, o papel é de agora: a data antiga é outra
    // coisa ("contrato de...") ou é o ano mal lido ("2020" no lugar de "2026"), e fica como antes
    const deAgora = parsed.some(p => p.anosLidos.length);
    const antigas = new Set(deAgora ? [] : readings.flatMap((r, i) => parsed[i].velhas.filter(d => r.exato || readings.some((q, j) => j !== i && parsed[j].velhas.includes(d) && outroJeito(r, q)))));
    // a data que uma leitura chamou de nascimento não é a do papel nas outras, em que o rótulo saiu ilegível
    const nascimentos = new Set(parsed.flatMap(p => p.nascimentos));
    if (antigas.size || parsed.some(p => p.datas.some(d => nascimentos.has(d)))) parsed = readings.map(r => parseDocument(r.text, tipo, antigas, nascimentos));
    // A value carried by a code with check digits (boleto) is exact and wins
    const codigo = def.exato ? def.exato(readings, codes) : null;
    const decidido = expectsValue && !def.soCodigo && !(codigo && codigo.semTexto) ? decidirValor(readings, tipo, grandes) : { valor: null, fonte: null };
    const valor = codigo && codigo.valor ? codigo.valor : decidido.valor;
    // the amounts to offer as buttons: the first of each reading, and the big digits read with confidence.
    // Não é oferecido o número que alguma leitura do papel viu (igual, ou a um dígito dele) só numa linha
    // que nunca traz o valor: num pedaço de cupom, o total de desconto virava opção nas leituras em que
    // a palavra "desconto" saía ilegível. A leitura que também o viu numa linha de valor não tira nada
    const perto = (a, b) => a === b || umDigito(a, b);
    const engana = n => parsed.some(p => p.ignorados.some(v => perto(v, n)) && !p.candidatos.some(c => perto(c.num, n)));
    const candidates = expectsValue && valor === null
      ? [...new Set((decidido.opcoes || []).concat(parsed.map(p => p.candidatos[0] ? p.candidatos[0].num : null)).concat(grandes.filter(g => g.conf >= 60).map(g => g.valor)).filter(n => n !== null && !engana(n)))]
      : [];

    // The other fields come from the reading that found the agreed amount,
    // or from the most confident one
    let bestIdx = 0;
    readings.forEach((r, i) => {
      const has = valor !== null && parsed[i].candidatos.some(c => c.num === valor);
      const bestHas = valor !== null && parsed[bestIdx].candidatos.some(c => c.num === valor);
      if ((has && !bestHas) || (has === bestHas && r.conf > readings[bestIdx].conf)) bestIdx = i;
    });
    const fields = parsed[bestIdx].fields.slice();
    let estabelecimento = null;
    (codes || []).forEach(c => {
      fields.push(c.format === 'QR_CODE' ? { key: 'QR code', val: c.text } : { key: 'Código de barras', val: `${c.text} (${c.format.replace(/_/g, ' ')})` });
    });
    if (def.palavras && !def.texto) {
      const chave = readings.map(r => parseChave(r.text)).find(Boolean) || (codes || []).map(c => parseChave(c.text)).find(Boolean);
      if (chave) {
        const set = (key, val) => { const f = fields.find(x => x.key === key); if (f) f.val = val; else fields.push({ key, val }); };
        set('CNPJ', chave.cnpj);
        set('Nota', chave.numero);
        set('Chave', chave.chave);
        // the key says the month of issue: keep a date only if it agrees
        const ok = d => d && d.slice(3, 5) === chave.mes && d.slice(6) === chave.ano;
        const f = fields.find(x => x.key === 'Data');
        if (f && !ok(f.val)) {
          const alt = parsed.flatMap(p => p.fields.filter(x => x.key === 'Data').map(x => x.val)).find(ok);
          if (alt) f.val = alt; else fields.splice(fields.indexOf(f), 1);
        }
      }
      // O leitor que sabe onde a loja fica no seu papel responde por ela: { razao, cnpj } (razao '' = não foi
      // lida: campo vazio, nunca outra linha no lugar). O CNPJ é só o que ele disser: outro CNPJ do papel
      // pode ser de outra pessoa (o "CNPJ na nota" do cliente, num pedido de entrega). Os outros papéis,
      // pela busca geral
      const doLeitor = def.estabelecimento ? def.estabelecimento(readings) : null;
      const estab = doLeitor ? doLeitor.razao : pickEstablishment(readings);
      if (doLeitor && fields.some(x => x.key === 'CNPJ')) fields.splice(fields.findIndex(x => x.key === 'CNPJ'), 1);
      const f = fields.find(x => x.key === 'Estabelecimento');
      if (estab && f) f.val = estab;
      else if (estab) fields.unshift({ key: 'Estabelecimento', val: estab });
      else if (f) fields.splice(fields.indexOf(f), 1);
      // The CNPJ (checked by its digits) says the chain: the name people know
      // (nome fantasia) and the category; the legal name gets its own field
      if (L.estabelecimento) {
        const cnpjF = fields.find(x => x.key === 'CNPJ');
        const cnpj = doLeitor ? doLeitor.cnpj : [cnpjF && cnpjF.val].concat(readings.flatMap(r => String(r.text || '').match(/\d{2}[.\s]{0,2}\d{3}[.\s]{0,2}\d{3}\s?\/\s?\d{4}\s?-?\s?\d{2}/g) || [])).find(c => L.cnpjValido(c));
        const e = L.estabelecimento({ razao: estab, cnpj, cabecalho: String(readings[0].text || '').split('\n').slice(0, 8).join(' ') });
        if (e.razao || e.cnpj) {
          estabelecimento = e;
          const ef = fields.find(x => x.key === 'Estabelecimento');
          const nome = e.fantasia || e.razao;
          if (ef) ef.val = nome; else if (nome) fields.unshift({ key: 'Estabelecimento', val: nome });
          const depois = (key, val) => { const at = fields.findIndex(x => ORDERED_FIELD_KEYS.indexOf(x.key) > ORDERED_FIELD_KEYS.indexOf(key)); fields.splice(at === -1 ? fields.length : at, 0, { key, val }); };
          if (e.fantasia && e.razao && e.fantasia !== e.razao) depois('Razão social', e.razao);
          if (e.cnpj) { if (cnpjF) cnpjF.val = e.cnpj; else depois('CNPJ', e.cnpj); }
          if (e.categoria) depois('Categoria', e.categoria);
          else if (e.atividade) depois('Atividade', e.atividade);
        }
      }
    }
    ['Data', 'Hora'].forEach(key => {
      const f = fields.find(x => x.key === key);
      const common = mostCommon(parsed, key, f ? f.val : null);
      if (common && f) f.val = common;
      else if (common) fields.push({ key, val: common });
    });
    // A data de um papel de compra. O dia e o mês vêm das leituras do papel: a linha relida de perto
    // (datas, de leitura/foto.js) confirma ou desempata uma data que elas viram (a que cada uma
    // escolheu ou outra do mesmo papel: a entrada e a saída de um tíquete), nunca traz outro dia
    // (relida, a mesma letra confunde os mesmos dígitos: "8" lido "6" nas três releituras), e só
    // preenche sozinha, com duas releituras iguais, quando nenhuma leitura viu data. O ano em que
    // as leituras discordam é o mais recente (anoDaCompra já tirou os futuros): "25" e "26" se
    // confundem, e canhoto de mais de um ano quase ninguém fotografa
    if (def.dataDaCompra) {
      const dataDe = p => (p.fields.find(x => x.key === 'Data') || {}).val, dm = v => v.slice(0, 6);
      const lidas = parsed.map(dataDe).filter(Boolean), vistas = parsed.flatMap(p => p.datas);
      const relidasP = datas.map(t => parseDocument(t, tipo, antigas)), relidas = relidasP.map(dataDe).filter(Boolean);
      const vezes = (lista, v) => lista.filter(x => dm(x) === dm(v)).length;
      const votos = lidas.length ? lidas.concat(relidas.filter(v => vezes(vistas, v))) : relidas.filter(v => vezes(relidas, v) >= 2);
      const f = fields.find(x => x.key === 'Data');
      let melhor = f ? f.val : null;
      votos.forEach(v => { if (!melhor || vezes(votos, v) > vezes(votos, melhor)) melhor = v; });
      if (melhor) {
        // ...mas o ano que alguma leitura leu como está no papel ganha do ano que anoDaCompra trocou pelo mais
        // recente: a nota de dois anos atrás, com o ano mal lido numa das leituras, não vira nota deste ano
        const mesmas = [melhor].concat(vistas, relidas).filter(v => dm(v) === dm(melhor));
        const anosLidos = new Set(parsed.concat(relidasP).flatMap(p => p.anosLidos)), lidos = mesmas.filter(v => anosLidos.has(v));
        melhor = dm(melhor) + Math.max(...(lidos.length ? lidos : mesmas).map(v => +v.slice(6)));
        if (f) f.val = melhor; else fields.push({ key: 'Data', val: melhor });
      }
    }
    // A chave de acesso da nota diz o ano e o mês da emissão. O bloco da data de compra, acima, pode ter trocado ou
    // tirado o ano (a nota de mais de cinco anos) ou posto de volta a data que não bate com a chave: vale a data que
    // alguma leitura trouxe nesse mês e ano; sem nenhuma, a data que não bate sai
    const chaveNota = def.dataDaCompra ? readings.map(r => parseChave(r.text)).find(Boolean) : null;
    if (chaveNota) {
      const fim = `${chaveNota.mes}/${chaveNota.ano}`, curta = `${chaveNota.mes}/${chaveNota.ano.slice(2)}`, f = fields.find(x => x.key === 'Data');
      if (!f || f.val.slice(3) !== fim) {
        const doMes = readings.flatMap(r => (String(r.text || '').match(/\b\d{2}[\/.-]\d{2}[\/.-](?:\d{4}|\d{2})\b/g) || []).map(d => d.replace(/[.-]/g, '/'))).filter(d => d.slice(3) === fim || d.slice(3) === curta);
        const val = mostCommon(doMes.map(d => ({ fields: [{ key: 'Data', val: `${d.slice(0, 2)}/${fim}` }] })), 'Data', null);
        if (f) fields.splice(fields.indexOf(f), 1);
        if (val) fields.push({ key: 'Data', val });
      }
    }
    // Fields that came with the code (due date, bank) are exact too
    if (codigo) Object.entries(codigo.campos).forEach(([key, val]) => {
      const f = fields.find(x => x.key === key);
      if (f) { f.val = val; return; }
      const at = ORDERED_FIELD_KEYS.includes(key) ? fields.findIndex(x => ORDERED_FIELD_KEYS.indexOf(x.key) > ORDERED_FIELD_KEYS.indexOf(key)) : -1;
      fields.splice(at === -1 ? fields.length : at, 0, { key, val });
    });
    if (valor !== null) {
      const at = fields.findIndex(f => ORDERED_FIELD_KEYS.indexOf(f.key) > ORDERED_FIELD_KEYS.indexOf('Valor'));
      fields.splice(at === -1 ? fields.length : at, 0, { key: 'Valor', val: formatBRL(valor) });
    }

    let status;
    if (!expectsValue) status = { cls: 'neutral', text: 'Texto lido' };
    else if (valor !== null) status = { cls: 'ok', text: codigo && codigo.valor ? codigo.status : readings[0].exato ? 'Valor lido do arquivo' : decidido.fonte === 'grande' ? 'Valor em letra grande, confirmado em 2 leituras' : 'Valor confirmado em 2 leituras' };
    else if (candidates.length) status = { cls: 'warn', text: 'Valor incerto: confira' };
    else status = { cls: 'bad', text: 'Valor não lido' };

    // Suggest another type when the text looks like something else
    const detected = detectDocType(readings);
    const hint = (detected !== tipo && detected !== 'livre') ? detected : null;
    const textKind = readings[bestIdx].exato ? { label: 'Texto do arquivo (sem foto)', good: 100 } : classifyTextKind(readings[bestIdx].words);
    const far = readings.every(r => goodWords(r) < 8) && readings.some(r => r.region && r.frame && r.region.cw < 0.4 * r.frame.width);

    // Debug info for the console and the test script (testes/medir.js)
    const allText = readings.map(r => r.text).join('\n').toUpperCase();
    const sinais = {};
    L.detectaveis().forEach(k => { sinais[k] = (allText.match(L.leitores[k].sinais) || []).length; });
    const debug = {
      tipo, detected, sinais, valor, candidates, textKind, tilt, grandes, datas, codes: codes || [],
      readings: readings.map((r, i) => ({ text: r.text, conf: r.conf, words: r.words.length, good: goodWords(r), rot: r.rot, bin: r.bin, size: r.size, region: r.region, candidatos: parsed[i].candidatos }))
    };

    const r = { fields, tipo, expectsValue, valor, candidates, status, hint, textKind, far, debug };
    if (estabelecimento) r.estabelecimento = estabelecimento;
    const sefaz = (codes || []).map(c => c.format === 'QR_CODE' ? linkSefaz(c.text) : null).find(Boolean);
    if (sefaz) r.sefaz = sefaz;
    // The products of the receipt: detail of the one amount, not transactions
    const prod = def.produtos ? def.produtos(readings) : null;
    if (prod) Object.assign(r, { produtos: prod.produtos, produtosConferido: prod.conferido, produtosDiferenca: prod.diferenca !== null ? prod.diferenca / 100 : undefined });
    // the parts of the amount (boleto), in the same format as every transaction
    if (codigo && codigo.itens) r.itens = codigo.itens.map(i => L.leitores.extrato.contrato(i, { tipo, conferido: true, papel: '' }));
    // the reader finishes the result its own way (the two parts of a workshop's OS, its products, a better-photo request)
    if (codigo && codigo.ajustar) codigo.ajustar(r);
    return r;
  }

  const NASCIMENTO = /(?:\bDATA|\bDT\.?)\s?(?:DE\s|DO\s)?NASC\w*\.?\W*$|\bNASC(?:IMENTO)?\.?\s?:\W*$|\bD\.?\s?N\.?\s?:\W*$/;
  const IDADE = /^\s*\(?\d{1,3}\s?A(?:NOS?)?\b\W{0,3}(?:E\s)?\d{1,2}\s?M/;
  // antigas (opcional): as datas de mais de cinco anos que buildResult confirmou (antigasConfirmadas); só essas
  // valem com o ano como está escrito num papel de dinheiro
  function parseDocument(rawText, tipo, antigas = null, nascimentos = null) {
    const def = L.tipo(tipo);
    const textUpper = (rawText || '').toUpperCase();
    const lines = textUpper.split('\n').map(l => l.trim()).filter(Boolean);

    const fieldsMap = {};

    // 1. CNPJ: \d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2} -> 00.000.000/0000-00
    const cnpjMatch = textUpper.match(/\b(\d{2})[\.\s]?(\d{3})[\.\s]?(\d{3})[\/\s]?(\d{4})[-\s]?(\d{2})\b/);
    if (cnpjMatch) {
      fieldsMap['CNPJ'] = `${cnpjMatch[1]}.${cnpjMatch[2]}.${cnpjMatch[3]}/${cnpjMatch[4]}-${cnpjMatch[5]}`;
    }

    // 2. Valor: candidates ranked by findMoney; which one is shown is
    // decided by agreedValue, when two readings agree
    const ignorados = new Set();
    const candidatos = def.vitais.includes('Valor') ? findMoney(lines, def, ignorados) : [];

    // 3. Data: dd/mm/aaaa ou dd/mm/aa, only real dates; the most repeated wins
    const dates = {}, anosLidos = new Set();   // anosLidos: as datas cujo ano é o que está escrito (anoDaCompra não trocou)
    const deNascimento = new Set();
    const velhas = new Set();                  // as datas de papel de dinheiro com ano de mais de cinco anos atrás, como escritas
    const dateRe = /\b(\d{2})[\/\.-](\d{2})[\/\.-](\d{2,4})\b/g;
    // "05. 03. 2026" (ponto e espaço, como nos papéis de fora): a mesma data sem os espaços
    const fecho = new Set(), aconteceu = new Set();
    let textDatas = mesEmNumero(textUpper, fecho, aconteceu).replace(/\b(\d{2})\s?([\/.])\s?(\d{2})\s?\2\s?(\d{4})\b/g, '$1$2$3$2$4');
    // "5/3/2026", "05/3/2026" (laudo, carta, guia): a mesma data com os zeros. No papel da loja não: a impressora
    // sempre põe os dois números, e um número só é a leitura que perdeu o outro
    if (!def.dataDaCompra) textDatas = textDatas.replace(/(^|[^\d\/.-])(\d{1,2})\/(\d{1,2})\/(\d{4})(?![\d\/])/g, (tudo, a, d, m, y) => `${a}${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`);
    let dm;
    while ((dm = dateRe.exec(textDatas)) !== null) {
      let yr = dm[3];
      if (yr.length === 3) continue;
      if (yr.length === 2) yr = '20' + yr;
      const d = +dm[1], mo = +dm[2];
      let y = +yr;
      // a money paper older than five years is a misread year (thermal paper
      // does not last that long; "2020" and "2006" came out of "2026")
      const minYear = def.vitais.includes('Valor') && !def.texto ? new Date().getFullYear() - 5 : 1900;
      if (d < 1 || d > 31 || mo < 1 || mo > 12) continue;
      // O papel de dinheiro de mais de cinco anos (de 1990 para cá): uma leitura sozinha pode ter errado o ano
      // ("2020" no lugar de "2026"), e a data dela continua sendo tratada como ano mal lido; confirmada em outra
      // leitura (antigas), vale como está escrita
      const velha = y < minYear && y >= 1990;
      if (velha) velhas.add(`${dm[1]}/${dm[2]}/${y}`);
      if (velha && antigas && antigas.has(`${dm[1]}/${dm[2]}/${y}`)) { /* o ano é o que está escrito */ }
      else if (def.dataDaCompra) y = anoDaCompra(d, mo, y);
      else if (y < minYear || y > new Date().getFullYear() + 1) continue;
      if (!y) continue;
      const key = `${dm[1]}/${dm[2]}/${y}`;
      if (y === +yr) anosLidos.add(key);
      const lineStart = textDatas.lastIndexOf('\n', dm.index) + 1;
      const line = textDatas.slice(lineStart, textDatas.indexOf('\n', dm.index) === -1 ? undefined : textDatas.indexOf('\n', dm.index));
      // a data de nascimento não é a data do papel: a que vem logo depois do rótulo ("Data de nascimento:",
      // "Nasc.:", "DN:"), na mesma linha ou sozinha na linha de baixo. O sobrenome e a loja "Nascimento" não são rótulo
      const antes = line.slice(0, dm.index - lineStart);
      const acima = textDatas.slice(textDatas.lastIndexOf('\n', lineStart - 2) + 1, Math.max(0, lineStart - 1));
      // "cliente desde 10/05/2010", "estabelecimento desde...": não é a data do papel
      // nem a data seguida da idade ("10/05/1980 46a 2m 3d"), nem a que outra leitura da mesma foto chamou de nascimento
      if (NASCIMENTO.test(antes) || (/^\W*$/.test(antes) && NASCIMENTO.test(acima)) || IDADE.test(line.slice(dm.index - lineStart + dm[0].length))) { deNascimento.add(key); continue; }
      if ((nascimentos && nascimentos.has(key)) || /\bDESDE\W*$/.test(antes)) continue;
      // a data sozinha na linha, logo abaixo do rótulo da data do próprio acontecimento (a tela do app do banco:
      // "data da transferência" numa linha, a data na de baixo), vale como a data com o rótulo na mesma linha.
      // "data de vencimento", "data de validade" e "data do agendamento" em cima não contam
      const rotulada = /^\W*$/.test(antes) && /^\W*DATA(?: E HORA)?(?: D[AEO] (?:TRANSFER[EÊ]NCIA|PAGAMENTO|COMPRA|OPERA[CÇ][AÃ]O|TRANSA[CÇ][AÃ]O|EMISS[AÃ]O|VENDA))?\W*$/.test(acima);
      dates[key] = (dates[key] || 0) + (/EMISS|\bDATA\b|COMPRA|VENDA|PAGAMENTO/.test(line) || rotulada || fecho.has(`${dm[1]}/${dm[2]}/${yr}`) ? 2 : 1) + (aconteceu.has(`${dm[1]}/${dm[2]}/${yr}`) ? 10 : 0);
    }
    const dateKeys = Object.keys(dates).sort((a, b) => dates[b] - dates[a]);
    if (dateKeys.length) fieldsMap['Data'] = dateKeys[0];

    // 4. Hora: hh:mm ou 13H25, preferably on the same line as the date
    const timeRe = /\b([01]?\d|2[0-3])[:Hh]([0-5]\d)\b/;
    const dateLine = fieldsMap['Data'] ? lines.find(l => mesEmNumero(l).includes(fieldsMap['Data'].slice(0, 5))) : null;
    const timeMatch = (dateLine && dateLine.match(timeRe)) || textUpper.match(timeRe);
    if (timeMatch) fieldsMap['Hora'] = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`;

    // Fields only this type has (leitores/<tipo>.js)
    if (def.campos) def.campos(textUpper, fieldsMap);

    // O recibo e o orçamento têm valor, mas continuam papel de texto (def.texto): o texto inteiro fica guardado e
    // nenhuma loja é adivinhada (a primeira linha deles é "RECIBO" ou o nome do cliente)
    if (def.palavras && !def.texto) {
      // 12. Estabelecimento: line after ESTABELECIMENTO, or first containing S.A./LTDA/COMERCIO/RESTAURANTE/POSTO/LOJA
      let estab = '';
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('ESTABELECIMENTO') && lines[i + 1]) {
          estab = lines[i + 1];
          break;
        }
      }
      if (!estab) {
        for (const line of lines) {
          if (/(?:S\.A\.|LTDA|COMERCIO|COMÉRCIO|RESTAURANTE|POSTO|LOJA|DROGARIA|FARMACIA|PADARIA)/.test(line)) {
            estab = line;
            break;
          }
        }
      }
      if (!estab && lines.length > 0) {
        estab = lines[0];
      }
      if (estab) {
        fieldsMap['Estabelecimento'] = estab.replace(/CNPJ.*$/, '').trim();
      }
    } else {
      // Free text: everything that was read, to be kept as is
      fieldsMap['Texto'] = (rawText || '').trim();
    }

    // Order fields according to prompt specification
    const orderedResult = [];
    ORDERED_FIELD_KEYS.forEach(key => {
      if (fieldsMap[key]) {
        orderedResult.push({ key, val: fieldsMap[key] });
      }
    });

    // Add any additional extracted fields not in standard order
    Object.keys(fieldsMap).forEach(key => {
      if (!ORDERED_FIELD_KEYS.includes(key)) {
        orderedResult.push({ key, val: fieldsMap[key] });
      }
    });

    return { fields: orderedResult, candidatos, ignorados: [...ignorados], datas: dateKeys, anosLidos: [...anosLidos], velhas: [...velhas], nascimentos: [...deNascimento] };
  }

  // Every money-looking number in the text, ranked. Lines that never hold
  // the amount (items, taxes, tips, change...) are skipped; "R$" and words
  // like TOTAL add points; a number seen on more than one line gets a
  // bonus. Only numbers with "R$" or a keyword can win: a bare number is
  // never shown as the amount.
  // ignorados (um Set, opcional) recebe os números das linhas que nunca trazem o valor (ver as opções
  // em buildResult).
  function findMoney(lines, def, ignorados = null) {
    // O recibo e o orçamento (def.unico) passam de 100 mil (um carro, uma reforma); nos outros papéis um número
    // desse tamanho é código lido como dinheiro
    const teto = def.unico ? 100000000 : 100000;
    const seen = {};
    let lineNo = 0;
    const add = (num, score) => {
      const k = num.toFixed(2);
      if (!seen[k]) seen[k] = { num, score: 0, lines: new Set() };
      seen[k].score = Math.max(seen[k].score, score);
      seen[k].lines.add(lineNo);
    };
    lines.forEach((raw, idx) => {
      lineNo++;
      // R$ mal lido (RS, R5, H$...). O 5 só faz as vezes do "$" logo depois da letra: depois de um "$" ele é
      // do valor ("R$58,40" saía "R$8,40")
      const line = raw.replace(/\b(?:R|H|K|P)\s?(?:[$S§&]{1,2}|5[$S§&]?)(?=\s*[:\d])/g, 'R$');
      // O rótulo do total no fim da linha e o número na linha de baixo (def.embaixo: cada leitor diz qual é o
      // rótulo do papel dele; a nota em folha põe os nomes das colunas numa linha e os valores na outra, e o
      // comprovante do banco põe "Valor do pagamento (R$):" e o número embaixo). Vale o último número da linha de
      // baixo, como valor com palavra-chave; quem decide o campo é o acordo entre as leituras. A linha de baixo
      // que o leitor manda pular (desconto, troco, dinheiro entregue), com "%" ou terminada em data não entra
      if (def.embaixo && def.embaixo.test(line.replace(/\s+/g, ' '))) {
        const baixo = lines[idx + 1] || '';
        const m = !/%/.test(baixo) && !(def.ignorar && def.ignorar.test(baixo)) && baixo.match(/(?:^|[^\d.,\/-])(\d{1,3}(?:[.,]\d{3})*)[.,](\d{2})\W*$/);
        const num = m ? parseFloat(m[1].replace(/[.,]/g, '') + '.' + m[2]) : 0;
        if (num > 0 && num < teto) add(num, 3 + (/R\$/.test(line) ? 4 : 0));
      }
      const fora = !!(def.ignorar && def.ignorar.test(line)) && !(def.total && def.total(line, lines));
      if (fora && !ignorados) return;
      const clean = line
        .replace(/\d{2}[.,\s]?\d{3}[.,\s]?\d{3}\s?\/\s?\d{4}\s?-?\s?\d{2}/g, ' ')   // CNPJ
        .replace(/\d{1,2}\s?[\/-]\s?\d{1,2}\s?[\/-]\s?\d{2,4}/g, ' ')                // datas
        .replace(/\b\d{2}\s?\.\s?\d{2}\s?\.\s?\d{4}\b/g, ' ')                        // datas com ponto (05. 03. 2026)
        .replace(/\b\d{1,2}\s?[:H]\s?\d{2}(?:\s?:\s?\d{2})?/g, ' ')                  // horas
        .replace(/\*+\s?\d+/g, ' ');                                                 // cartão ****1234
      // "1otal" and "T0TAL" still count as TOTAL
      const keyword = def.palavras.test(clean.replace(/1/g, 'I').replace(/0/g, 'O'));
      const re = /((?:R|US)?\$\s?)?(\d{1,3}(?:[.,\s]\d{3})*|\d+)\s?[.,]\s?(\d{2})(?![\d\/])/g;
      let m, found = false;
      while ((m = re.exec(clean)) !== null) {
        const before = clean[m.index - 1];
        if (!m[1] && before && /[\d.\/-]/.test(before)) continue;
        // "CREDITO A VISTA 6 482,30": sem "R$" na frente, um espaço não é ponto de milhar (são dois
        // números que a leitura pôs lado a lado, e a opção saía com um milhar colado na frente do valor)
        if (!m[1] && /\s/.test(m[2])) continue;
        const num = parseFloat(m[2].replace(/[.,\s]/g, '') + '.' + m[3]);
        if (!(num > 0 && num < teto)) continue;
        if (fora) { ignorados.add(num); continue; }
        if (def.exigePalavra && !keyword) continue;   // cupom: "R$" sozinho não basta (ver leitores/nfce.js)
        found = true;
        add(num, (m[1] ? 4 : 0) + (keyword ? 3 : 0));
      }
      if (fora) return;
      // "R$42086" (vírgula perdida na leitura): só vale com palavra-chave
      // na linha, e ainda precisa de outra leitura concordando. Só no papel impresso na loja (def.dataDaCompra), que
      // sempre traz os centavos: no recibo, no orçamento e no comprovante de banco o valor redondo pode vir sem
      // centavos ("R$ 1500"), e a regra fazia dele 15,00 nas duas leituras
      if (!found && keyword && def.dataDaCompra) {
        // "R$ 276 49": a vírgula lida como espaço; os centavos são os dois dígitos depois do espaço
        // (antes a regra de baixo pegava só o "276" e dava 2,76, igual em três leituras)
        const spaced = clean.match(/R\$\s?(\d{1,5})\s(\d{2})(?![\d.,])/);
        const glued = !spaced && clean.match(/R\$\s?(\d{3,7})(?![\d.,])(?!\s\d)/);
        if (spaced) add(parseFloat(spaced[1] + '.' + spaced[2]), 3);
        else if (glued) add(parseInt(glued[1], 10) / 100, 3);
      }
    });
    return Object.values(seen)
      .map(c => ({ num: c.num, score: c.score + (c.lines.size > 1 ? 1 : 0) }))
      .filter(c => c.score >= 3)
      .sort((a, b) => b.score - a.score || b.num - a.num);
  }

  L.texto = { CAMPOS: ORDERED_FIELD_KEYS, parseDocument, findMoney, parseChave, pickEstablishment, detectDocType, mostCommon, agreedValue, decidirValor, valorGrande, goodWords, classifyTextKind, formatBRL, buildResult, linkSefaz };
})(window.Leitura);
