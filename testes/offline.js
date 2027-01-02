// Testa o app instalável e os arquivos que ele abre, sem fotos pessoais: tudo
// é gerado na hora (lojas, banco e cartões fictícios).
//
//   node testes/offline.js
//
// 0. Os apps do solverone.com.br dividem o endereço: a cópia sem internet de
//    outro app tem que continuar lá depois de o leitor se instalar.
// 1. Na primeira visita só o básico é guardado (nada pesado baixa sozinho).
//    Lê o comprovante de exemplo com internet (o leitor de fotos baixa e fica
//    guardado), desliga a internet e lê de novo: tem que ler pelo OCR.
// 2. Ajustes → "Guardar tudo": o leitor de PDF e o de códigos ficam guardados.
// 3. PDF com texto (2 páginas, lido sem OCR) e PDF escaneado (lido com OCR).
//    PDF com senha: pede a senha, avisa quando está errada, abre com a certa
//    e não guarda a senha no aparelho.
// 4. Duas fotos de uma vez: 2 abas, cada uma com seu valor. Espiada rápida e
//    app certo: um comprovante espiado "dentro do HyperNutry" manda para o MoneyTRIO.
// 5. TXT, CSV (de banco, em Windows-1252), OFX de fatura, XLSX e DOCX.
//    Boleto: valor e vencimento da linha digitável e as partes do valor
//    (que somam o total); com um número trocado, o código não vale e o
//    valor fica vazio.
//    Detecção automática: uma receita médica fictícia vira "Saúde › Receita médica".
// 6. Arquivo em formato antigo (.xls): recusado com o motivo.
// 7. Pagamento dividido: uma conta e duas vias de cartão; "O cartão final ...
//    é meu" mostra a minha parte.
// 8. Lançamentos: o mesmo leitor para extrato, fatura e print, de qualquer
//    banco. Documentos de mentira, cada um com uma forma: valor na linha de
//    baixo (com saldo no fim, e pagamento e estorno do mesmo dia, que ficam
//    anulados), débito e crédito em colunas (sem saldo), fatura com parcela
//    3/10, print com uma compra, soma que não fecha com o saldo (aparece
//    assim mesmo, para conferir) e extrato sem lançamento (mostra o texto e
//    diz por quê). Todo lançamento sai no formato combinado (ARQUITETURA.md).
// 9. Câmera de computador (câmera falsa do Chromium).
// 10. Versão nova do app (o sw.js servido muda): a faixa "Nova versão pronta"
//    não aparece na primeira visita; quando a versão nova assume no meio de
//    uma leitura, espera a leitura terminar; recebe o toque: "Depois" fecha e
//    "Atualizar" recarrega.
// 11. Loja e produtos: um cupom de mentira com o CNPJ de uma rede da base
//    (dados/estabelecimentos.json, escolhida na hora) mostra o nome fantasia,
//    a razão social e a categoria; os produtos nos dois jeitos de linha (tudo
//    numa linha, e o peso com o desconto do item nas linhas de baixo) somam o
//    valor a pagar. Um cupom que não fecha mostra a lista para conferir; o
//    nome corrigido de uma loja fica guardado para a próxima leitura.
//    Dois prints com um aviso repetido, um Pix só com a hora e o canhoto da
//    mesma compra de um dos avisos: o repetido não conta duas vezes, o Pix
//    fica sem data, a categoria vem da base e o canhoto fica ligado ao aviso.
// 12. Canhotos de mentira com o valor em letra grande: inclinado, de cabeça
//    para baixo, de lado (e com ponto, "23.00"), e dois girados numa foto só,
//    lidos separados: cada um com o valor certo; e o "R$" colado num valor que
//    começa com 5 ("R$58,40") não come o 5. A nota de mentira fica
//    ligada ao aviso do banco da mesma compra (mesmo valor, dia e hora perto).
// 13. Loja pelo CNPJ na Receita (com internet; o serviço público é simulado
//    por uma rota, nada sai de verdade): um cupom com um CNPJ fora da base
//    ganha o nome fantasia, a razão social exata e a categoria pela
//    atividade; sem internet, a resposta guardada vale; se o primeiro
//    serviço falha, o segundo responde; loja sem nome fantasia registrado
//    mostra a razão social, ou o nome impresso no papel quando é outro;
//    atividade sem categoria mostra a descrição; a chave em Ajustes desliga
//    a consulta (e religa). Só o
//    número do CNPJ sai do aparelho. O QR code de uma nota (endereço .gov.br
//    da Sefaz) ganha o botão "Ver a nota no site da Sefaz"; outro endereço
//    impresso num papel não ganha botão.
// 15. Leitura que não cancela: a página recarregada no meio continua sozinha
//    e termina; recarregada depois de pronta, o resultado (e o que a pessoa
//    digitou) volta na hora, sem ler de novo; a tela é segurada acesa (Wake
//    Lock) enquanto lê e solta no fim; a pílula de andamento aparece em outra
//    aba do app; descartar apaga o trabalho guardado. Cupom: a linha dos
//    impostos ("Lei Fed 12.741") nunca vira o valor, e "R$" sozinho não basta;
//    ano velho demais num comprovante é erro de leitura (data vazia).
// 16. Modelos (MODELOS.md): PDFs de mentira lidos por modelo, sem IA: boleto
//    da matrícula (valores, vencimento na coluna, beneficiário, aluno; a soma
//    conferida), extrato do FGTS (campos e a tabela de lançamentos) e contrato
//    da escola (escola, ano, aluno, tabela de etapas). Boleto com a conta que
//    não fecha: aviso "mudou de formato", valor vazio com a opção para
//    conferir, falha contada. Modelo ensinado no aparelho tem preferência.
//    O esqueleto troca dígitos por 0 e nomes por X e mantém os rótulos. Ler
//    só arquivo não carrega o leitor de fotos (Tesseract).
// 14. Ler com IA (nível C), com o Gemini e o Claude simulados por rotas (nada
//    sai de verdade): sem chave, o botão não aparece; a chave colada em
//    Ajustes é testada (lista de modelos) e guardada no cofre comum dos apps
//    SolverONE (cofre.js), trancada por um PIN que a pessoa cria: nunca em texto
//    aberto no navegador; com chave guardada, o app pede o PIN ao abrir, e
//    "Agora não" deixa usar o app trancado (o PIN volta a ser pedido quando a
//    IA for usada); a chave guardada em texto aberto por uma versão antiga
//    continua valendo e vai para o cofre; apagar tira do cofre e da cópia
//    antiga; um canhoto sem o valor impresso ganha o botão "Ler com IA",
//    que pede confirmação (a foto sai do aparelho) e só manda a foto e o
//    pedido; o valor lido pela IA vira um botão de um toque, os outros campos
//    entram marcados; a opção "usar a IA sozinho" lê sem perguntar; saúde
//    sempre pergunta; a cota esgotada vira aviso em linguagem simples; a
//    chave do Claude vai com os cabeçalhos certos; apagar a chave tira tudo.
// 19. Mesas com vários papéis (fotos de mentira, sem moldura, como as de verdade):
//    granito escuro com pintas e três canhotos, um deles comprido e quase todo em
//    branco (a caixa dele é a da parte escrita, e o valor sai); um cupom grande
//    com pedaços de outros papéis cortados pela borda da foto (é um papel só:
//    não pergunta "ler separados?" e lê pelo recorte dele); um canhoto pequeno de
//    impressão clara ao lado de dois normais, numa foto grande (é achado e lido;
//    o valor dele sai certo ou fica em dúvida com a opção certa, nunca errado).
//    Regras de texto: canhoto com palavras lidas pela metade ("laraninha",
//    "MASTERCARÇ", "AUTO X7K2QP") é reconhecido como cartão; a bandeira não
//    vira grade de horários ("TERCA" dentro da palavra); total de promoção,
//    de desconto e a linha da lei dos impostos nunca são o valor; "VIA CLIENTE"
//    lida torta e "N.ESTAB." não viram nome de loja.
// 20. Opções de valor que enganam e a data da compra (regras de texto, dados
//    inventados): sem "R$" na frente, um espaço não é ponto de milhar ("6 482,30"
//    não vira a opção 6.482,30); uma opção não é oferecida
//    quando alguma leitura do mesmo papel viu esse número (ou um a um dígito dele)
//    só numa linha de desconto; o número que a mesma leitura também viu numa
//    linha de valor (subtotal igual ao total) continua; a linha "des... no cartão"
//    é de desconto mesmo com a palavra ilegível; o "R$" colado num valor que
//    começa com 5 não come o 5, e "R5" continua sendo "R$" mal lido. Num papel de
//    compra, o ano lido impossível (futuro, ou de mais de cinco anos) não joga a
//    data fora: o dia e o mês valem com o ano mais recente, se a data cair nos
//    últimos seis meses; data futura não é data de compra; em texto livre nada muda.
//    A linha da data é relida de perto (três tamanhos): a releitura confirma ou
//    desempata o dia e o mês que as leituras do papel viram, nunca traz outro, e só
//    preenche sozinha com duas releituras iguais; o ano em que as leituras
//    discordam é o mais recente. Na foto de três canhotos, a linha de cada um é achada.
//    O mês em letras ("15/JAN/2026") vale inteiro e com uma letra trocada pela leitura,
//    se só um mês serve; na foto, a linha dessa data também é relida.
//    O nome da loja: "SA" e "ME" soltos numa linha mal lida não contam, "OPERAÇÃO" e a
//    linha do vendedor não são a loja, e a razão social em duas linhas sai inteira.
// 21. Aparelho lento (cada leitura do OCR leva 13 segundos no relógio do app): na
//    foto de um canhoto de lado junto de uma área clara sem texto (a primeira leitura
//    pega a área clara, e a posição certa é a última das quatro), a procura da posição
//    não desiste antes de tentar as quatro: o canhoto é lido na mesma posição que na
//    velocidade normal. E as leituras de conferência não olham o relógio: o aparelho
//    lento faz as mesmas do rápido (a em preto e branco entre elas) e chega ao mesmo valor.
//    A procura da posição também não: um canhoto fotografado na diagonal, lido só na
//    quinta posição tentada, sai igual nos dois (mesmo valor, mesmas leituras e a mesma
//    conta de passadas do OCR). E as tentativas de ler QR code e código de barras: o código
//    que só sai na quarta tentativa é lido mesmo com cada tentativa levando 3 segundos.
// 22. Diretriz da plataforma: janela.js, cofre.js e o conferidor do manifesto
//    são cópias sem mexer dos mestres; a tela não tem script escrito dentro
//    dela e carrega o cofre antes do motor; o cabeçalho de segurança só deixa
//    rodar script do próprio app e só deixa o app falar com os quatro serviços
//    de fora declarados (script injetado não roda, pedido para outro endereço
//    não sai), sem nenhuma recusa no uso normal; num navegador que não aceita
//    a permissão de WebAssembly do cabeçalho, a foto é lida assim mesmo; o
//    arquitetura.json passa no conferidor da plataforma e o código bate com ele.
// 24. Folha que ocupa a imagem inteira (página escaneada ou fotografada de perto,
//    sem mesa em volta). O achador de papéis nunca junta pedaços sozinho: numa
//    foto de vários canhotos que, juntos, ocupam a imagem (de perto numa mesa
//    escura; encostados, ou cortados pela borda, numa mesa clara), juntar faria
//    uma compra sumir. Ele continua devolvendo os pedaços (o app pergunta, e
//    Leitura.lerVarios lê cada um) e, quando a foto parece uma folha só, entrega
//    junto a caixa da imagem inteira (`folha`). Quando a pessoa responde "É um
//    papel só", o app lê por essa caixa: a folha inteira, do cabeçalho ao rodapé,
//    sem o recorte do papel. Três canhotos brancos numa mesa quase branca são
//    três papéis, sem `folha`. O recorte de um papel nunca passa de 4096 pontos de
//    lado (uma tela maior que isso falha em celular). A folha inteira é lida como
//    a foto inteira que ela é: numa folha com uma tabela de colunas estreitas, em
//    que a medida da inclinação se engana (acha a folha deitada), a leitura começa
//    em pé, sem procurar a posição.
// Também avisa se a versão do sw.js não bate com a do app.js.

const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const zlib = require('zlib');
const crypto = require('crypto');

const REPO = path.resolve(__dirname, '..');
let chromium;
try { ({ chromium } = require('playwright')); }
catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.json': 'application/json',
  '.gz': 'application/gzip', '.wasm': 'application/wasm', '.png': 'image/png', '.webmanifest': 'application/manifest+json',
  '.pfb': 'application/octet-stream', '.ttf': 'font/ttf' };

// Com swNovo > 0, o sw.js servido é o de uma versão nova (só muda a VERSAO)
let swNovo = 0;
function serveRepo() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const rel = decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html');
      const file = path.join(REPO, rel);
      if (!file.startsWith(REPO) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      if (rel === '/sw.js' && swNovo) return res.end(fs.readFileSync(file, 'utf8').replace(/const VERSAO = '([^']+)'/, `const VERSAO = '$1-nova${swNovo}'`));
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

// Um .zip mínimo (é o que são o .xlsx e o .docx), comprimido como o Excel faz
function zip(files) {
  const local = [], central = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.from(content, 'utf8'), comp = zlib.deflateRawSync(data), nb = Buffer.from(name);
    const crc = zlib.crc32 ? zlib.crc32(data) : 0;
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nb.length, 26);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(offset, 42);
    local.push(lh, nb, comp); central.push(ch, nb);
    offset += 30 + nb.length + comp.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, cd, end]);
}

// Um PDF fictício de uma página com senha (o padrão mais simples do PDF:
// RC4 de 40 bits), com o texto das linhas dadas
function pdfComSenha(linhas, senha) {
  const md5 = (...partes) => crypto.createHash('md5').update(Buffer.concat(partes)).digest();
  const rc4 = (chave, dados) => {
    const S = [...Array(256).keys()];
    for (let i = 0, j = 0; i < 256; i++) { j = (j + S[i] + chave[i % chave.length]) & 255; [S[i], S[j]] = [S[j], S[i]]; }
    const out = Buffer.alloc(dados.length);
    for (let k = 0, i = 0, j = 0; k < dados.length; k++) {
      i = (i + 1) & 255; j = (j + S[i]) & 255; [S[i], S[j]] = [S[j], S[i]];
      out[k] = dados[k] ^ S[(S[i] + S[j]) & 255];
    }
    return out;
  };
  const PAD = Buffer.from('28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A', 'hex');
  const pad = s => Buffer.concat([Buffer.from(s, 'latin1'), PAD]).subarray(0, 32);
  const id = crypto.randomBytes(16), P = -44, p4 = Buffer.alloc(4);
  p4.writeInt32LE(P);
  const O = rc4(md5(pad(senha)).subarray(0, 5), pad(senha));
  const chave = md5(pad(senha), O, p4, id).subarray(0, 5);
  const texto = Buffer.from('BT /F1 18 Tf 40 780 Td 26 TL ' + linhas.map(l => `(${l}) '`).join(' ') + ' ET', 'latin1');
  const cifrado = rc4(md5(chave, Buffer.from([4, 0, 0, 0, 0])).subarray(0, 10), texto);   // o objeto 4 é o texto da página
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    Buffer.concat([Buffer.from(`<< /Length ${cifrado.length} >>\nstream\n`), cifrado, Buffer.from('\nendstream')]),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Filter /Standard /V 1 /R 2 /O <${O.toString('hex')}> /U <${rc4(chave, PAD).toString('hex')}> /P ${P} >>`
  ];
  const partes = [Buffer.from('%PDF-1.4\n')], onde = [];
  let pos = partes[0].length;
  objs.forEach((o, n) => {
    const b = Buffer.concat([Buffer.from(`${n + 1} 0 obj\n`), Buffer.from(o), Buffer.from('\nendobj\n')]);
    onde.push(pos); partes.push(b); pos += b.length;
  });
  partes.push(Buffer.from(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + onde.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')
    + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Encrypt 6 0 R /ID [<${id.toString('hex')}> <${id.toString('hex')}>] >>\nstartxref\n${pos}\n%%EOF\n`));
  return Buffer.concat(partes);
}

// Linha digitável fictícia que confere (banco 237), com o vencimento e o valor dados
function linhaBoleto(venc, centavos) {
  const mod10 = s => { let soma = 0, p = 2; for (let i = s.length - 1; i >= 0; i--) { const x = +s[i] * p; soma += x > 9 ? x - 9 : x; p = 3 - p; } return (10 - soma % 10) % 10; };
  const [d, m, a] = venc.split('/').map(Number);
  const fator = 1000 + Math.round((Date.UTC(a, m - 1, d) - Date.UTC(2025, 1, 22)) / 86400000);
  const valor = String(centavos).padStart(10, '0'), livre = '1234567890123456789012345';
  const barras = '2379' + fator + valor + livre;
  let soma = 0;
  for (let i = barras.length - 1, p = 2; i >= 0; i--, p = p === 9 ? 2 : p + 1) soma += +barras[i] * p;
  const dv = 11 - soma % 11 >= 10 ? 1 : 11 - soma % 11;
  const campo = (c, n) => c.slice(0, 5) + '.' + c.slice(5) + mod10(c);
  return `${campo('2379' + livre.slice(0, 5))} ${campo(livre.slice(5, 15))} ${campo(livre.slice(15))} ${dv} ${fator}${valor}`;
}

const receipt = (loja, valor, data) => `<div style="width:520px;padding:40px 30px;font:bold 26px monospace;color:#111;background:#fff;line-height:1.6;">
  ${loja}<br>CNPJ 12.345.678/0001-90<br>COMPROVANTE DE PAGAMENTO<br>VIA CLIENTE<br>
  DATA ${data} 14:22<br>CREDITO A VISTA<br>TERMINAL POS1234<br>VALOR TOTAL R$ ${valor}<br>AUTORIZACAO 123456</div>`;
const slip = (bandeira, final, valor) => `<div style="width:520px;padding:40px 30px;font:bold 26px monospace;color:#111;background:#fff;line-height:1.6;">
  VIA CLIENTE - COMPRA<br>RESTAURANTE EXEMPLO LTDA<br>10/10/2026 14:07<br>CREDITO A VISTA<br>${bandeira}<br>CARTAO FINAL ${final}<br>VALOR R$ ${valor}<br>AUT 654321</div>`;
const bill = `<div style="width:520px;padding:40px 30px;font:bold 26px monospace;color:#111;background:#fff;line-height:1.6;">
  RESTAURANTE EXEMPLO<br>CONFERENCIA DE CONTA<br>MESA 03 - 2 PESSOAS<br>SUBTOTAL R$ 90,91<br>GORJETA 10% R$ 9,09<br>TOTAL R$ 100,00<br>10/10/2026 14:05</div>`;

// CNPJ com os dígitos verificadores certos a partir dos 12 primeiros números
function cnpjCom(doze) {
  const dv = d => { let t = 0, p = d.length - 7; for (const c of d) { t += +c * p--; if (p < 2) p = 9; } return t % 11 < 2 ? 0 : 11 - t % 11; };
  const d13 = doze + dv(doze), d = d13 + dv(d13);
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}
// Cupom de mentira: um produto numa linha só; outro com o peso na linha de
// baixo; outro com a quantidade e o "desconto sobre item" nas de baixo
const cupom = (cnpj, aPagar) => ['MERCADO FICTICIO', 'EMPRESA FICTICIA COMERCIO LTDA', 'CNPJ: ' + cnpj, 'RUA DAS FLORES, 100 - CENTRO',
  'DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRONICA', 'COD DESCRICAO QTD UN VL UNIT VL TOTAL',
  '001 7890000000017 ARROZ BRANCO EXEMPLO 5KG 1 UN X 21,90 21,90', '002 7890000000024 FEIJAO PRETO EXEMPLO 2 UN X 8,50 17,00',
  '003 2000000000015 QUEIJO EXEMPLO FATIADO', '0,500 kg X 19,90 9,95', '004 7890000000031 SABAO EM PO EXEMPLO', '1 UN X 12,90 12,90', 'desconto sobre item -1,50',
  'QTD. TOTAL DE ITENS 4', 'VALOR TOTAL R$ 61,75', 'DESCONTO R$ 1,50', 'VALOR A PAGAR R$ ' + aPagar, 'FORMA DE PAGAMENTO', 'CARTAO DE CREDITO ' + aPagar, 'EMISSAO: 10/10/2026 14:05', ''].join('\n');
// Canhoto com o valor em letra grande (o dobro da altura), como as maquininhas imprimem
const slipGrande = (valor, loja = 'BAR EXEMPLO ME', hora = '14:07') => `<div style="width:520px;padding:40px 30px;font:bold 26px monospace;color:#111;background:#fff;line-height:1.6;">
  VIA CLIENTE (1)<br>${loja}<br>10/10/2026 ${hora}<br>CREDITO A VISTA<br>MASTERCARD ****1234<br>
  <span style="font-size:54px;font-weight:900;letter-spacing:2px">R$${valor}</span><br>AUT 654321 NSU 000123</div>`;
// Via da cozinha de um pedido de aplicativo de entrega, de mentira: o aplicativo e a loja em letra miúda no alto, a tarja
// preta com o número do pedido de lado a lado do papel, os dados do cliente, os itens e a conta do pedido no fim
const pedidoEntrega = `<div style="width:520px;padding:30px 30px 40px;font:bold 24px monospace;color:#111;background:#fff;line-height:1.5;">
  <div style="text-align:center;font-size:22px">iFood<br>CANTINA EXEMPLO - CENTRO<br>COZINHA</div>
  <div style="margin:10px -30px;padding:6px 0;background:#111;color:#fff;font-size:60px;text-align:center">1234</div>
  CODIGO DE COLETA: 5678<br>Data: 10/10/2026 - 13:24:31<br>Cliente Exemplo da Silva<br>0800 000 0000 ID: 12345678<br>Endereco: Rua Exemplo, 100<br>Comp: Ap 1<br>Bairro: Centro<br>
  ITENS DO PEDIDO (2)<br>1x Frango Assado R$ 60,00<br>2x Arroz R$ 40,00<br>* Pagamento realizado *<br>Online - CREDITO - MASTERCARD<br>
  Valor total do pedido: R$ 100,00<br>Taxa de servico: R$ 1,50<br>Taxa de entrega: R$ 8,00<br>Descontos: -R$ 5,00<br>Pagamento via iFood: -R$ 104,50<br>Cobrar do cliente: R$ 0,00<br>CPF na nota: 00000000000</div>`;
const girado = (inner, graus, lado = 760) => `<div style="width:${lado}px;height:${lado}px;display:flex;align-items:center;justify-content:center"><div style="transform:rotate(${graus}deg)">${inner}</div></div>`;
// Avisos de banco como os de verdade, numa tela clara
const aviso = (titulo, corpo) => `<div style="margin:0 0 18px;padding:22px;border-radius:18px;border:1px solid #ddd;background:#fff;font:22px Arial;color:#111;line-height:1.4"><b>Banco Exemplo</b> · agora<br><b>${titulo}</b><br>${corpo}</div>`;
const compra = (v, loja, h) => aviso('Compra aprovada', `Compra aprovada no seu EXEMPLO GOLD final 1234 - ${loja} valor R$ ${v} em 10/10/2026, às ${h}.`);
const telaAvisos = avisos => `<div style="width:560px;font:22px Arial;color:#111;background:#fff">Notificações<br><br>${avisos}Limpar tudo</div>`;

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'OK   ' : 'FALHA') + ' ' + msg); if (!ok) failed++; };

(async () => {
  const existe = f => fs.existsSync(path.join(REPO, f));
  const html = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(REPO, 'sw.js'), 'utf8');
  const telaJs = existe('app.js') ? fs.readFileSync(path.join(REPO, 'app.js'), 'utf8') : '';
  const vApp = (telaJs.match(/APP_VERSION = '([^']+)'/) || [])[1], vSw = (sw.match(/VERSAO = '([^']+)'/) || [])[1];
  check(vApp === vSw, `versão do app.js (${vApp}) e do sw.js (${vSw}) iguais`);

  const server = await serveRepo();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const context = await browser.newContext();
  // Wake Lock de mentira (15): conta pedidos e liberações no localStorage, que sobrevive ao recarregar
  await context.addInitScript(() => {
    const conta = k => { try { localStorage.setItem('wl:' + k, String(+(localStorage.getItem('wl:' + k) || 0) + 1)); } catch (e) {} };
    Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { conta('pedido'); const alvo = new EventTarget(); alvo.release = async () => { conta('solto'); alvo.dispatchEvent(new Event('release')); }; return alvo; } } });
  });
  const external = new Set();
  await context.route(() => true, route => {
    const url = route.request().url();
    if (url.startsWith(base)) return route.continue();
    external.add(url.split('?')[0]); return route.abort();
  });
  // Cabeçalho de segurança (22): toda recusa do navegador por causa dele fica anotada aqui
  const violacoes = [];
  await context.exposeBinding('__violou', (fonte, v) => { violacoes.push(v); });
  await context.addInitScript(() => document.addEventListener('securitypolicyviolation', e => { try { window.__violou(`${e.violatedDirective} ${e.blockedURI || ''}`.trim()); } catch (err) { /* segue */ } }));
  // O serviço público de CNPJ (nível B), simulado: responde só os CNPJs de
  // mentira de lojasReceita; os outros, "não encontrado". receitaFora derruba o
  // primeiro serviço, para o app tentar o segundo.
  const consultas = [], lojasReceita = {};
  let receitaFora = false;
  const servicoCnpj = route => {
    const url = route.request().url(), d = lojasReceita[(url.match(/(\d{14})$/) || [])[1]];
    consultas.push(url);
    if (receitaFora && url.includes('minhareceita')) return route.fulfill({ status: 503, body: 'fora do ar' });
    return route.fulfill({ status: d ? 200 : 404, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d || { message: 'não encontrado' }) });
  };
  await context.route('https://minhareceita.org/**', servicoCnpj);
  await context.route('https://brasilapi.com.br/api/cnpj/v1/**', servicoCnpj);
  // As IAs (nível C), simuladas: a lista de modelos e a leitura de uma foto; iaFora = 429 derruba a cota
  const pedidosIA = [];
  let iaFora = 0;
  const leituraIA = { tipo: 'cartao', estabelecimento: 'BAR EXEMPLO ME', cnpj: null, valor: 36, data: '10/10/2026', hora: '14:07', bandeira: 'MASTERCARD', cartao_final: '1234', modalidade: 'crédito à vista', autorizacao: '654321', nsu: '000123', produtos: [], observacao: null };
  const corsIA = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  await context.route('https://generativelanguage.googleapis.com/**', route => {
    const req = route.request(), u = req.url();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsIA });
    if (/\/models(\?|$)/.test(u)) { pedidosIA.push({ quem: 'gemini', o: 'lista', chave: req.headers()['x-goog-api-key'] || '' }); return route.fulfill({ status: 200, contentType: 'application/json', headers: corsIA,
      body: JSON.stringify({ models: [{ name: 'models/gemini-2.5-flash-lite', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-3.1-flash', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-2.5-pro', supportedGenerationMethods: ['generateContent'] }, { name: 'models/text-embedding-004', supportedGenerationMethods: ['embedContent'] }] }) }); }
    const corpo = JSON.parse(req.postData() || '{}'), parts = (corpo.contents && corpo.contents[0] && corpo.contents[0].parts) || [];
    pedidosIA.push({ quem: 'gemini', o: 'leitura', chave: req.headers()['x-goog-api-key'] || '', modelo: (u.match(/models\/([^:]+)/) || [])[1], partes: parts.map(p => p.text ? 'texto' : p.inline_data ? p.inline_data.mime_type : '?'), corpo: req.postData() || '' });
    if (iaFora) return route.fulfill({ status: iaFora, contentType: 'application/json', headers: corsIA, body: JSON.stringify({ error: { message: 'quota' } }) });
    return route.fulfill({ status: 200, contentType: 'application/json', headers: corsIA, body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(leituraIA) }] } }] }) });
  });
  await context.route('https://api.anthropic.com/**', route => {
    const req = route.request(), u = req.url(), h = req.headers();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsIA });
    const cab = { chave: h['x-api-key'] || '', versao: h['anthropic-version'] || '', navegador: h['anthropic-dangerous-direct-browser-access'] || '' };
    if (/\/v1\/models/.test(u)) { pedidosIA.push(Object.assign({ quem: 'anthropic', o: 'lista' }, cab)); return route.fulfill({ status: 200, contentType: 'application/json', headers: corsIA, body: JSON.stringify({ data: [{ id: 'claude-opus-5' }, { id: 'claude-sonnet-5' }, { id: 'claude-haiku-4-5' }] }) }); }
    const corpo = JSON.parse(req.postData() || '{}'), partes = (corpo.messages && corpo.messages[0] && corpo.messages[0].content) || [];
    pedidosIA.push(Object.assign({ quem: 'anthropic', o: 'leitura', modelo: corpo.model, partes: partes.map(p => p.type === 'image' ? p.source.media_type : p.type), corpo: req.postData() || '' }, cab));
    return route.fulfill({ status: 200, contentType: 'application/json', headers: corsIA, body: JSON.stringify({ content: [{ type: 'text', text: '```json\n' + JSON.stringify(Object.assign({}, leituraIA, { valor: 36.0 })) + '\n```' }] }) });
  });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'leitor-ocr-'));
  const file = (name, content) => { const f = path.join(tmp, name); fs.writeFileSync(f, content); return f; };

  // ---------- material de teste ----------
  const gen = await context.newPage();
  const shot = async (inner, name) => {
    await gen.setContent(`<body style="margin:0;background:#444;padding:40px">${inner}</body>`);
    const f = path.join(tmp, name); await gen.screenshot({ path: f, fullPage: true }); return f;
  };
  await gen.setContent(`<body style="margin:0">${receipt('PADARIA EXEMPLO LTDA', '85,00', '08/10/2026')}<div style="page-break-after:always"></div>${receipt('POSTO MODELO LTDA', '150,00', '09/10/2026')}</body>`);
  const pdf = path.join(tmp, 'dois.pdf');
  await gen.pdf({ path: pdf, width: '600px', height: '560px' });
  const fotos = [await shot(receipt('MERCADO UM LTDA', '23,50', '09/10/2026'), 'foto1.png'), await shot(receipt('LOJA DOIS LTDA', '47,90', '09/10/2026'), 'foto2.png')];
  await gen.setContent(`<body style="margin:0"><img src="data:image/png;base64,${fs.readFileSync(fotos[0]).toString('base64')}" style="width:600px"></body>`);
  const scanned = path.join(tmp, 'escaneado.pdf');
  await gen.pdf({ path: scanned, width: '640px', height: '700px' });
  const split = [await shot(bill, 'conta.png'), await shot(slip('MASTERCARD', '1234', '60,00'), 'via1.png'), await shot(slip('VISA', '5678', '40,00'), 'via2.png')];
  // extratos e fatura de mentira, cada um com uma forma
  const folha = async (nome, inner) => {
    await gen.setContent(`<body style="margin:0"><div style="font:14px Arial;padding:30px;line-height:1.5">${inner}</div></body>`);
    const f = path.join(tmp, nome); await gen.pdf({ path: f, width: '700px', height: '600px' }); return f;
  };
  const linhas = ls => ls.map(l => `<div>${l}</div>`).join('');
  const abaixo = await folha('abaixo.pdf', linhas(['BANCO EXEMPLO S.A.', 'EXTRATO DE CONTA CORRENTE', 'Período: 01/10/2026 a 31/10/2026', 'Data Histórico Valor',
    '01/10/2026 SALDO ANTERIOR 1.000,00', '05/10/2026 PADARIA PAO DOURADO', '-25,90', '06/10/2026 SALARIO EMPRESA FICTICIA', '3.500,00',
    '07/10/2026 PAGAMENTO CONTA DE LUZ', '-150,00', '07/10/2026 ESTORNO PAGAMENTO CONTA DE LUZ', '150,00', '10/10/2026 POSTO MODELO', '-200,00',
    '31/10/2026 SALDO FINAL 4.274,10']));
  const td = (t, d) => `<td style="text-align:${d ? 'right' : 'left'}">${t}</td>`;
  const colunas = await folha('colunas.pdf', linhas(['BANCO EXEMPLO S.A.', 'EXTRATO DE CONTA CORRENTE'])
    + `<table style="font:14px Arial;width:640px"><tr>${td('Data')}${td('Histórico')}${td('Débito', 1)}${td('Crédito', 1)}</tr>`
    + `<tr>${td('02/10/2026')}${td('LOJA EXEMPLO')}${td('89,90', 1)}${td('')}</tr><tr>${td('03/10/2026')}${td('TED FULANO FICTICIO')}${td('')}${td('500,00', 1)}</tr>`
    + `<tr>${td('04/10/2026')}${td('FARMACIA MODELO')}${td('45,00', 1)}${td('')}</tr></table>`);
  const fatura = await folha('fatura.pdf', linhas(['CARTAO EXEMPLO', 'FATURA DO CARTAO DE CREDITO', 'Vencimento: 15/11/2026', 'Saldo fatura anterior R$ 500,00',
    'Total desta fatura R$ 370,00', 'Lançamentos: compras e saques', 'FULANO FICTICIO (final 0001)', '10/08 LOJA DE MOVEIS EXEMPLO 3/10 250,00',
    '12/10 RESTAURANTE MODELO 120,00', '20/10 PAGAMENTO EFETUADO -500,00']));
  const naoFecha = await folha('nao-fecha.pdf', linhas(['BANCO EXEMPLO S.A.', 'EXTRATO', '01 OUT SALDO ANTERIOR 100,00', '02 OUT LOJA UM 30,00 D',
    '03 OUT LOJA DOIS (20,00)', '05 OUT SALDO FINAL 40,00']));
  const vazio = await folha('vazio.pdf', linhas(['BANCO EXEMPLO S.A.', 'EXTRATO DE CONTA CORRENTE', 'Período: 01/10/2026 a 31/10/2026', 'Não há movimentações no período.']));
  const lojas = JSON.parse(fs.readFileSync(path.join(REPO, 'dados/estabelecimentos.json'), 'utf8')).estabelecimentos;
  const rede = lojas.find(e => !e.marcas), comNome = lojas.find(e => (e.nomes || []).some(n => new RegExp(n).test(e.fantasia.toUpperCase())));
  const cnpjRede = cnpjCom(rede.cnpjRaiz + '0001'), cnpjFicticio = cnpjCom('123456780001');
  const lojaBase = comNome.fantasia.toUpperCase() + ' EXEMPLO';
  const printA = await shot(telaAvisos(compra('37,50', 'PADARIA EXEMPLO', '09h10') + compra('22,90', lojaBase, '11h30')), 'printA.png');
  const printB = await shot(telaAvisos(compra('22,90', lojaBase, '11h30') + compra('60,00', 'RESTAURANTE EXEMPLO', '14h07')
    + aviso('Pix enviado', 'Você enviou R$ 15,00 para FULANO FICTICIO.')), 'printB.png');
  const viaAviso = await shot(slip('MASTERCARD', '1234', '60,00'), 'via-aviso.png');
  const pedidoFoto = await shot(pedidoEntrega, 'pedido.png');
  const grandeInclinado = await shot(girado(slipGrande('36,00'), 8), 'grande-inclinado.png');
  const cabecaParaBaixo = await shot(girado(slipGrande('16,00'), 180), 'cabeca-para-baixo.png');
  // canhoto de lado, junto de uma área clara sem texto maior que ele (teste 21): a primeira leitura pega a área clara e
  // não lê nada, e a posição certa do canhoto é a última das quatro que a procura tenta
  const canhotoEClarao = await shot(`<div style="width:1800px;height:1250px;background:#3a2a1c;position:relative"><div style="position:absolute;left:50px;top:50px;width:950px;height:1100px;background:#f6f3ea"></div><div style="position:absolute;left:1050px;top:250px">${girado(slipGrande('16,00'), 90, 700)}</div></div>`, 'canhoto-e-clarao.png');
  const canhotoDiagonal = await shot(girado(slipGrande('72,40', 'PADARIA EXEMPLO LTDA', '09:12'), 35, 900), 'canhoto-diagonal.png');
  // o mesmo canhoto com um valor que começa com 5 e o "R$" colado nele (teste 12)
  const diagonalCinquenta = await shot(girado(slipGrande('58,40', 'PADARIA EXEMPLO LTDA', '09:12'), 25, 900), 'diagonal-cinquenta.png');
  const deLado = await shot(girado(slipGrande('23.00'), 90), 'de-lado.png');
  // canhoto com o mês da data em letras e sem hora na linha (teste 20); a data é de doze dias atrás
  const dozeDias = new Date(Date.now() - 12 * 86400000), dd = String(dozeDias.getDate()).padStart(2, '0');
  const mesLetras = { impresso: `${dd}/${['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'][dozeDias.getMonth()]}/${dozeDias.getFullYear()}`,
    certa: `${dd}/${String(dozeDias.getMonth() + 1).padStart(2, '0')}/${dozeDias.getFullYear()}` };
  const canhotoMesLetras = await shot(`<div style="width:520px;padding:40px 30px;font:bold 26px monospace;color:#111;background:#fff;line-height:1.6;">
    VIA CLIENTE (1)<br>PADARIA EXEMPLO LTDA<br>DATA ${mesLetras.impresso}<br>CREDITO A VISTA<br>MASTERCARD ****1234<br>VALOR R$ 23,45<br>AUT 654321 NSU 000123</div>`, 'mes-letras.png');
  // cartões de crédito de mentira (números de teste públicos das bandeiras), para o teste 16
  const cartaoHtml = (num, nome, val, banco, marca, fundo, cor) => `<div style="width:856px;height:540px;border-radius:36px;background:${fundo};position:relative;font-family:'DejaVu Sans Mono',monospace">
    <div style="position:absolute;left:50px;top:40px;font:bold 40px sans-serif;color:${cor}">${banco}</div>
    <div style="position:absolute;left:70px;top:170px;width:110px;height:85px;border-radius:12px;background:#d4af37"></div>
    <div style="position:absolute;left:60px;top:300px;font:bold 56px 'DejaVu Sans Mono',monospace;letter-spacing:4px;color:${cor}">${num}</div>
    <div style="position:absolute;left:330px;top:390px;font:bold 18px sans-serif;color:${cor}">VALIDO ATÉ</div>
    <div style="position:absolute;left:470px;top:382px;font:bold 36px 'DejaVu Sans Mono',monospace;color:${cor}">${val}</div>
    <div style="position:absolute;left:60px;top:450px;font:bold 36px 'DejaVu Sans Mono',monospace;color:${cor}">${nome}</div>
    <div style="position:absolute;right:50px;bottom:40px;font:bold italic 44px sans-serif;color:${cor}">${marca}</div></div>`;
  const cartaoVisa = await shot(cartaoHtml('4111 1111 1111 1111', 'FULANO DE TAL', '08/29', 'Banco Exemplo', 'VISA', '#2a5298', '#fff'), 'cartao-visa.png');
  const cartaoMaster = await shot(girado(cartaoHtml('5555 5555 5555 4444', 'MARIA EXEMPLO SILVA', '11/30', 'Itaú', 'mastercard', '#111', '#ddd'), 180, 1000), 'cartao-master.png');
  // vários canhotos de mentira numa mesa bege (teste 17, Leitura.lerVarios): um reto, um torto e um de cabeça para baixo
  const canhotoF = (loja, cnpj, data, hora, modo, final, valor, aut) => `<div style="width:460px;padding:30px 26px;font:bold 24px monospace;color:#111;background:#fff;line-height:1.55">
    VIA CLIENTE<br>${loja}<br>CNPJ: ${cnpj}<br>${data} ${hora}<br>${modo}<br>MASTERCARD ****${final}<br>VALOR R$ ${valor}<br>AUT: ${aut} NSU: 004213</div>`;
  const cnpjMesa = [cnpjCom('112223330001'), cnpjCom('445556660001'), cnpjCom('778889990001')];
  const mesaCanhotos = await shot(`<div style="width:1500px;height:1050px;background:#d9cfbf;position:relative">
    <div style="position:absolute;left:40px;top:60px">${canhotoF('PADARIA EXEMPLO', cnpjMesa[0], '10/11/2026', '08:15', 'CREDITO A VISTA', '1234', '37,50', 'A1B2C3')}</div>
    <div style="position:absolute;left:540px;top:120px;transform:rotate(7deg)">${canhotoF('LOJA MODELO LTDA', cnpjMesa[1], '11/11/2026', '19:42', 'CREDITO PARCELADO<br>PARCELAS: 3', '1234', '1.234,56', 'Z9Y8X7')}</div>
    <div style="position:absolute;left:1040px;top:80px;transform:rotate(180deg)">${canhotoF('FARMACIA FICTICIA', cnpjMesa[2], '12/11/2026', '11:05', 'DEBITO A VISTA', '5678', '89,90', 'Q1W2E3')}</div></div>`, 'mesa-canhotos.png');
  // print da tela do app do banco com o cartão virtual: o número escondido pelo app (só o final) e a lista com o número inteiro e o CVV
  const telaApp = (fundo, cor, corpo) => `<div style="width:400px;height:860px;background:${fundo};color:${cor};font-family:Inter,sans-serif;zoom:2"><div style="padding:10px 20px;font-size:13px">14:32</div><div style="padding:14px 20px;font-size:17px;font-weight:600">‹ Cartões</div>${corpo}</div>`;
  const printEscondido = await shot(telaApp('#f4f4f6', '#111', `<div style="margin:24px 20px;border-radius:18px;background:linear-gradient(135deg,#ff7a00,#ff9f43);height:205px;position:relative;color:#fff">
    <div style="position:absolute;left:20px;top:16px;font-weight:700;font-size:18px">Banco Exemplo</div><div style="position:absolute;right:20px;top:18px;font-size:12px">Cartão virtual temporário</div>
    <div style="position:absolute;left:20px;top:92px;font-size:23px;letter-spacing:2px;font-weight:600">•••• •••• •••• 4444</div>
    <div style="position:absolute;left:20px;top:140px;font-size:11px">Validade</div><div style="position:absolute;left:20px;top:156px;font-size:16px;font-weight:600">11/30</div>
    <div style="position:absolute;left:20px;bottom:10px;font-size:13px;font-weight:600">MARIA EXEMPLO SILVA</div></div>`), 'print-escondido.png');
  const printLista = await shot(telaApp('#121212', '#eee', `<div style="margin:24px 20px"><div style="font-size:20px;font-weight:700;margin-bottom:18px">Cartão virtual</div>
    ${[['Nome no cartão', 'JOSE MODELO'], ['Número do cartão', '6362 9700 0045 7013'], ['Validade', '03/28'], ['Código de segurança (CVV)', '456']].map(([k, v]) => `<div style="padding:12px 0"><div style="font-size:13px;color:#999">${k}</div><div style="font-size:18px;font-weight:600">${v}</div></div>`).join('')}</div>`), 'print-lista.png');
  const doisGirados = await shot(`<div style="display:flex;gap:120px">${girado(slipGrande('40,00', 'BAR EXEMPLO LTDA', '12:30'), 180, 700)}${girado(slipGrande('25,50', 'PADARIA EXEMPLO', '12:41'), -90, 700)}</div>`, 'dois-girados.png');
  const printNota = await shot(telaAvisos(compra('60,25', 'MERCADO EXEMPLO', '14h07')), 'print-nota.png');
  // mesas de mentira para o teste 19: sem a moldura do shot(), a mesa vai até a borda como numa foto de verdade
  const mesa = async (inner, name) => {
    await gen.setContent(`<body style="margin:0">${inner}</body>`);
    const f = path.join(tmp, name); await (await gen.$('body > div')).screenshot({ path: f }); return f;
  };
  const papelMesa = (linhas, larg = 460, fonte = 24, cor = '#111', extra = '') => `<div style="width:${larg}px;padding:26px 24px;font:bold ${fonte}px monospace;color:${cor};background:#fff;line-height:1.5;${extra}">${linhas.join('<br>')}</div>`;
  const em = (x, y, graus, inner) => `<div style="position:absolute;left:${x}px;top:${y}px;transform:rotate(${graus}deg)">${inner}</div>`;
  const pintas = (w, h, n) => {   // as pintas claras de um granito, sempre nos mesmos lugares
    let sem = 7, out = ''; const r = () => (sem = (sem * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let i = 0; i < n; i++) { const c = 70 + Math.floor(r() * 110); out += `<circle cx="${Math.floor(r() * w)}" cy="${Math.floor(r() * h)}" r="${(1.5 + r() * 4).toFixed(1)}" fill="rgb(${c},${c},${c})"/>`; }
    return `<svg width="${w}" height="${h}" style="position:absolute;left:0;top:0">${out}</svg>`;
  };
  const mesaGranito = await mesa(`<div style="width:1500px;height:2000px;background:#19191b;position:relative;overflow:hidden">${pintas(1500, 2000, 7000)}
    <div style="position:absolute;left:600px;top:1330px;width:300px;height:420px;background:radial-gradient(closest-side,rgba(255,255,255,.55),rgba(255,255,255,0))"></div>
    ${em(150, 330, -86, papelMesa(['MERCADO PAGAMENTO', 'VIA CLIENTE', 'CREDITO MASTER 1234', 'LOJA EXEMPLO LTDA', '05/10/2026 09:15', 'TOTAL R$ 412,75', 'APROVADO AUT 123456'], 520))}
    ${em(870, 480, 5, papelMesa(['VIA CLIENTE (1)', 'CREDITO A VISTA', 'VALOR R$ 57,34', 'MASTERCARD ****1234', 'AUT: K7M2PX', 'POSTO EXEMPLO LTDA', '06/10/2026 18:45'], 500, 24, '#111', 'height:1150px'))}
    ${em(110, 1290, 180, papelMesa(['REDE EXEMPLO', 'VIA CLIENTE', '07/10/2026 11:25', 'MASTERCARD ****1234', 'CONVENIENCIA EXEMPLO', 'CREDITO', 'VALOR R$ 31,45', 'AUT 654321'], 520))}</div>`, 'mesa-granito.png');
  const mesaBorda = await mesa(`<div style="width:1200px;height:1600px;background:#cfc4b0;position:relative;overflow:hidden">
    ${em(250, 120, 2, papelMesa(['MERCADO EXEMPLO LTDA', 'CNPJ 12.345.678/0001-95', 'CUPOM FISCAL ELETRONICO'].concat(Array.from({ length: 22 }, (_, i) => `00${i + 1} PRODUTO EXEMPLO ${i + 1} 1 UN ${3 + i},00`))
      .concat(['VALOR A PAGAR R$ 74,25', 'CARTAO DE CREDITO 74,25', '10/11/2026 12:30:15']), 640, 22))}
    ${em(-250, 260, 0, papelMesa(['OUTRA LOJA EXEMPLO', 'VIA CLIENTE', 'CREDITO A VISTA', 'VALOR R$ 55,00', 'MASTERCARD ****1234', '09/11/2026 18:02', 'AUT 111222', 'NSU 000456'], 380, 20, '#111', 'text-align:right'))}
    ${em(720, 1370, 0, papelMesa(['PADARIA EXEMPLO', 'VIA CLIENTE', 'DEBITO A VISTA', 'VALOR R$ 12,00', 'ELO ****5678', '08/11/2026 07:45'], 380, 20))}</div>`, 'mesa-borda.png');
  const mesaClara = await mesa(`<div style="width:3000px;height:4000px;background:#b89b74;position:relative;overflow:hidden">
    ${em(300, 380, 3, `<div style="zoom:2">${papelMesa(['PADARIA EXEMPLO', 'VIA CLIENTE', 'CREDITO A VISTA', 'VALOR R$ 37,50', 'MASTERCARD ****1234', '10/11/2026 08:15', 'AUT A1B2C3'], 560, 30)}</div>`)}
    ${em(1650, 520, -4, `<div style="zoom:2">${papelMesa(['FARMACIA FICTICIA', 'VIA CLIENTE', 'DEBITO A VISTA', 'VALOR R$ 89,90', 'ELO ****5678', '12/11/2026 11:05', 'AUT Q1W2E3'], 560, 30)}</div>`)}
    ${em(1250, 2600, 9, papelMesa(['VIA CLIENTE (1)', 'laranjinha 14/10/2026 13H25', 'CREDITO A VISTA R$142,35', 'MASTERCARD ****1234 AUTO:AB12CD', 'LOJA EXEMPLO LTDA SAO PAULO/SP', 'AID: A0000000041010', 'N.ESTAB. 000000001234567', 'OBRIGADO E VOLTE SEMPRE'],
      400, 15, '#999', 'padding:40px 16px;line-height:1.5'))}</div>`, 'mesa-clara.png');
  // folhas de mentira que ocupam a imagem inteira (teste 24): o papel vai até a borda, com um sombreado leve de escâner
  const linhaFolha = (t, extra = '') => `<div style="${extra}">${t}</div>`;
  const parFolha = n => Array.from({ length: n }, (_, i) => linhaFolha(`Linha ${i + 1} do texto de exemplo da folha, com palavras comuns e numeros 0${i + 1}.`)).join('');
  const tarjaFolha = t => `<div style="margin:30px -80px;padding:26px 80px;background:#2b2b2b;color:#fff;font:bold 28px Arial">${t}</div>`;
  const folhaCheia = (fundo, inner) => `<div style="width:1240px;height:1754px;box-sizing:border-box;padding:70px 80px;font:22px Arial;color:#111;line-height:1.6;background:${fundo}">${inner}</div>`;
  const folhaFaixas = await mesa(folhaCheia('linear-gradient(170deg,#ecebe6,#d6d5cf)', linhaFolha('PREFEITURA EXEMPLO', 'font:bold 30px Arial') + linhaFolha('NOTA FISCAL DE SERVICOS ELETRONICA - NFS-e')
    + linhaFolha('Numero 000123 - Emissao 10/11/2026') + tarjaFolha('PRESTADOR DE SERVICOS') + linhaFolha('OFICINA EXEMPLO LTDA') + linhaFolha('CNPJ 12.345.678/0001-95') + parFolha(6)
    + '<div style="margin:40px 0;padding:30px;background:#8f8f8f;color:#111;font:bold 24px Arial">DISCRIMINACAO DOS SERVICOS<br>Revisao geral e troca de oleo</div>' + parFolha(8)
    + tarjaFolha('VALOR TOTAL DA NOTA') + linhaFolha('VALOR TOTAL DA NOTA R$ 1.234,56', 'font:bold 30px Arial') + parFolha(4) + linhaFolha('RODAPE DA FOLHA EXEMPLO')), 'folha-faixas.png');
  const folhaBlocos = await mesa(folhaCheia('linear-gradient(190deg,#efeee9,#d2d1cb)', linhaFolha('LABORATORIO EXEMPLO', 'font:bold 30px Arial') + linhaFolha('Resultado de exame - emitido em 12/11/2026') + parFolha(5)
    + '<div style="height:230px"></div>' + parFolha(7) + '<div style="height:260px"></div><div style="width:520px">' + parFolha(6) + '</div><div style="height:120px"></div>' + linhaFolha('Documento de exemplo, sem valor.')), 'folha-blocos.png');
  // folha inteira com uma tabela de colunas estreitas e linhas coladas (teste 24): a medida da inclinação acha a folha deitada
  // (com cinco linhas de texto corrido: sem elas a folha tem tão poucas palavras que o app procura a posição de qualquer jeito,
  // e o teste não separa a folha lida em pé da lida de lado)
  const tabelaFolha = Array.from({ length: 44 }, (_, r) => `<div style="white-space:nowrap;font:bold 22px monospace;line-height:1;height:22px">`
    + Array.from({ length: 12 }, (_, c) => `<span style="display:inline-block;width:70px">${(r * 7 + c * 3) % 10}${(r + c) % 10}</span>`).join('') + '</div>').join('');
  const folhaTabela = await mesa(folhaCheia('linear-gradient(170deg,#ecebe6,#d6d5cf);overflow:hidden', linhaFolha('CLINICA EXEMPLO', 'font:bold 30px Arial') + linhaFolha('Avaliacao de exemplo - emitida em 14/11/2026')
    + parFolha(5) + tarjaFolha('MEDIDAS POR SEGMENTO') + tabelaFolha + tarjaFolha('RESUMO') + linhaFolha('Documento de exemplo, sem valor.') + linhaFolha('RODAPE DA FOLHA EXEMPLO')), 'folha-tabela.png');
  // três canhotos brancos numa mesa quase branca (teste 24): continuam três papéis
  const mesaBranca = await mesa(`<div style="width:1500px;height:2000px;background:#f2f2f2;position:relative;overflow:hidden">
    ${em(120, 150, 3, papelMesa(['PADARIA EXEMPLO', 'VIA CLIENTE', 'CREDITO A VISTA', 'VALOR R$ 37,50', 'MASTERCARD ****1234', '10/11/2026 08:15', 'AUT A1B2C3']))}
    ${em(850, 260, -5, papelMesa(['FARMACIA FICTICIA', 'VIA CLIENTE', 'DEBITO A VISTA', 'VALOR R$ 89,90', 'ELO ****5678', '12/11/2026 11:05', 'AUT Q1W2E3']))}
    ${em(420, 1100, 25, papelMesa(['POSTO EXEMPLO LTDA', 'VIA CLIENTE (1)', 'CREDITO A VISTA', 'VALOR R$ 57,34', 'VISA ****4321', '06/10/2026 18:45', 'AUT: K7M2PX'], 500))}</div>`, 'mesa-branca.png');
  // vários canhotos que, juntos, ocupam a foto (teste 24; achado da revisão independente da 0.9.20): são papéis separados.
  // De perto numa mesa escura (cortados em cima e embaixo pelo enquadramento); numa mesa clara, encostados um no outro
  // (longe da borda), um cortado pela borda, e os dois cortados pela borda
  const rodapeCanhoto = ['', 'CNPJ 00.000.000/0001-00', 'TERMINAL 00012345', 'DOC 000123 NSU 004213', '', 'OBRIGADO PELA PREFERENCIA', 'VOLTE SEMPRE', 'GUARDE ESTE COMPROVANTE'];
  const canhotoAlto = (x, y, larg, alt, linhas, fonte, folga) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${larg}px;height:${alt}px;background:#fff;overflow:hidden;box-sizing:border-box;`
    + `padding:${folga};font:bold ${fonte}px monospace;color:#111;line-height:1.6">${linhas.join('<br>')}</div>`;
  const canhotoPertoA = ['PADARIA EXEMPLO LTDA', 'RUA EXEMPLO 100', 'VIA CLIENTE', 'DEBITO A VISTA', 'MASTERCARD ****1234', 'VALOR R$ 35,00', '10/12/2026 12:30', 'AUT A1B2C3'];
  const canhotoPertoB = ['FARMACIA FICTICIA ME', 'AV EXEMPLO 200', 'VIA CLIENTE', 'CREDITO A VISTA', 'ELO ****5678', 'VALOR R$ 89,90', '11/12/2026 09:05', 'AUT Q1W2E3'];
  const doisDePerto = await mesa(`<div style="width:1000px;height:1000px;background:#4a3a2c;position:relative;overflow:hidden">${canhotoAlto(8, -20, 470, 1040, canhotoPertoA.concat(rodapeCanhoto), 20, '70px 36px')}`
    + `${canhotoAlto(522, -20, 470, 1040, canhotoPertoB.concat(rodapeCanhoto), 20, '70px 36px')}</div>`, 'dois-de-perto.png');
  const fundoClaro = inner => `<div style="width:1400px;height:1400px;background:linear-gradient(160deg,#e6e3dc,#dedad2);position:relative;overflow:hidden">${inner}</div>`;
  const claraEncostados = await mesa(fundoClaro(canhotoAlto(230, 250, 470, 900, canhotoPertoA, 26, '120px 60px') + canhotoAlto(700, 250, 470, 620, canhotoPertoB, 26, '120px 60px')), 'clara-encostados.png');
  const claraNaBorda = await mesa(fundoClaro(canhotoAlto(120, -60, 470, 900, canhotoPertoA, 26, '120px 60px') + canhotoAlto(800, 330, 470, 900, canhotoPertoB, 26, '120px 60px')), 'clara-na-borda.png');
  const claraDuasNaBorda = await mesa(fundoClaro(canhotoAlto(120, -60, 470, 900, canhotoPertoA, 26, '120px 60px') + canhotoAlto(800, 560, 470, 900, canhotoPertoB, 26, '120px 60px')), 'clara-duas-na-borda.png');
  const printUm = await shot(`<div style="width:520px;padding:24px;border-radius:18px;background:#fff;font:22px Arial;color:#111;line-height:1.4"><b>Banco Exemplo</b> · agora<br>`
    + '<b>Compra aprovada</b><br>Compra de R$ 37,50 aprovada em PADARIA EXEMPLO em 12/10, às 13h25. Cartão final 0001.</div>', 'print.png');
  // lojas de mentira "na Receita": com nome fantasia, sem nome fantasia, com atividade fora da tabela de categorias, e uma para a chave desligada
  const soNumeros = c => c.replace(/\D/g, '');
  const cnpjLanche = cnpjCom('987654320001'), cnpjPadaria = cnpjCom('112233440001'), cnpjAgencia = cnpjCom('556677880001'), cnpjMercearia = cnpjCom('998877660001'), cnpjBoteco = cnpjCom('443322110001');
  lojasReceita[soNumeros(cnpjLanche)] = { razao_social: 'LANCHONETE EXEMPLO LTDA', nome_fantasia: 'LANCHE DO ZE', cnae_fiscal: 5611203, cnae_fiscal_descricao: 'Lanchonetes, casas de chá, de sucos e similares' };
  lojasReceita[soNumeros(cnpjPadaria)] = { razao_social: 'PANIFICADORA EXEMPLO LTDA', nome_fantasia: '', cnae_fiscal: 4721102, cnae_fiscal_descricao: 'Padaria e confeitaria com predominância de revenda' };
  lojasReceita[soNumeros(cnpjAgencia)] = { razao_social: 'FULANO EXEMPLO ***12345***', nome_fantasia: 'EXEMPLO AGENCIA', cnae_fiscal: 7490104, cnae_fiscal_descricao: 'Atividades de intermediação e agenciamento de serviços e negócios em geral, exceto imobiliários' };
  lojasReceita[soNumeros(cnpjBoteco)] = { razao_social: 'FULANO COMERCIO DE BEBIDAS LTDA', nome_fantasia: '', cnae_fiscal: 5611204, cnae_fiscal_descricao: 'Bares e outros estabelecimentos especializados em servir bebidas, com entretenimento' };
  lojasReceita[soNumeros(cnpjMercearia)] = { razao_social: 'MERCEARIA EXEMPLO LTDA', nome_fantasia: 'MERCEARIA DA ESQUINA', cnae_fiscal: 4712100, cnae_fiscal_descricao: 'Comércio varejista de mercadorias em geral, com predominância de produtos alimentícios - minimercados, mercearias e armazéns' };
  const cupomDe = (nome, cnpj) => file(`cupom-${soNumeros(cnpj).slice(0, 8)}.txt`, [nome, 'CNPJ: ' + cnpj, 'DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRONICA', '001 7890000000017 COXINHA EXEMPLO 2 UN X 8,00 16,00',
    'VALOR TOTAL R$ 16,00', 'VALOR A PAGAR R$ 16,00', 'FORMA DE PAGAMENTO', 'CARTAO DE CREDITO 16,00', 'EMISSAO: 10/10/2026 12:00', ''].join('\n'));
  const cupomLanche = cupomDe('LANCHONETE DO ZE', cnpjLanche), cupomPadaria = cupomDe('PADARIA EXEMPLO', cnpjPadaria), cupomAgencia = cupomDe('EXEMPLO AGENCIA', cnpjAgencia), cupomMercearia = cupomDe('MERCEARIA EXEMPLO ME', cnpjMercearia), cupomBoteco = cupomDe('BOTECO DO ZE', cnpjBoteco);
  // canhoto sem o valor impresso (14): a leitura normal fica sem valor, e a IA de mentira lê 36,00
  const semValor = await shot(`<div style="width:520px;padding:40px 30px;font:bold 26px monospace;color:#111;background:#fff;line-height:1.6;">VIA CLIENTE (1)<br>BAR EXEMPLO ME<br>10/10/2026 14:07<br>CREDITO A VISTA<br><br>AUT 654321 NSU 000123</div>`, 'sem-valor.png');
  const semValor2 = await shot(`<div style="width:520px;padding:40px 30px;font:bold 26px monospace;color:#111;background:#fff;line-height:1.6;">VIA CLIENTE (1)<br>BAR EXEMPLO ME<br>10/10/2026 14:09<br>CREDITO A VISTA<br><br>AUT 654322 NSU 000124</div>`, 'sem-valor-2.png');
  // a nota fotografada da 13 (o QR code vem de um leitor de códigos trocado no teste)
  const cupomFoto = await shot(`<div style="width:560px;padding:30px;font:bold 22px monospace;color:#111;background:#fff;line-height:1.5;white-space:pre-line">${cupom(cnpjLanche, '61,75').replace(/DESCONTO R\$ 1,50\n/, '')}</div>`, 'cupom-foto.png');
  // (18) ordem de serviço de oficina de mentira, em foto: cabeçalho com o cliente (que nunca vira campo),
  // veículo com placa (idem), serviços com R$ 0,00 e o erro de digitação do papel, peças ligadas ao serviço,
  // totais, prazo, garantia e o rodapé "valor fechado"
  const cnpjOficina = cnpjCom('556677880001');
  const osLinha = (esq, dir) => `<div style="display:flex;justify-content:space-between"><span>${esq}</span><span>${dir}</span></div>`;
  const osHtml = (opts = {}) => `<div style="width:1100px;padding:34px 40px;font:bold 23px monospace;color:#111;background:#fff;line-height:1.5">
    ${osLinha('OFICINA EXEMPLO LTDA', 'onmotor')}MECANICA - FUNILARIA - PINTURA - MARTELINHO DE OURO<br>RUA EXEMPLO 100 - SAO PAULO &nbsp; CNPJ: ${cnpjOficina}<br>
    OS: 1234 &nbsp; VIA CLIENTE &nbsp; Emissao: 10/11/2026 as 12:30<br>
    Nome do cliente: CLIENTE TESTE &nbsp; Telefones: (11)90000-0000 &nbsp; CPF:<br>
    Placa Fabricante Modelo Ano Motor Portas Combustivel<br>ABC1D23 FIAT ARGO 2021/2022 1.3 4 Flex<br>
    Tanque KM Direcao Ar Cambio Cor Data de entrada Data de retirada<br>50% 45.210 PRATA 09/11/2026 as 09:14<br>
    INFORMACOES DE DIAGNOSTICOS<br>Diagnostico<br>INFORMACOES DE SERVICOS<br>${osLinha('Servico(s)', 'Total')}
    ${osLinha('A1 - RECUPERAR/PINTAR PORTA DIANTEIRA ESQUERDA', 'R$ 900,00')}${osLinha('A2 - TROCAR FRISO DA PORTA DIANTEIRA ESQUERDA', 'R$ 0,00')}
    ${osLinha('A3 - SERVICO DE MARTELINHO NO CAPO', 'R$ 400,00')}${osLinha('A4 - RECUEPRAR/PINTAR PARALAMA TRASEIRO DIREITO', 'R$ 600,00')}
    ${osLinha('A5 - PINTAR PARACHOQUE TRASEIRO', 'R$ 300,00')}${osLinha('A6 - ALINHAMENTO E BALANCEAMENTO', 'R$ 150,00')}
    INFORMACOES DE PECAS<br>${osLinha('Peca(s)', 'Qtd &nbsp; Valor unit. &nbsp; Valor total')}
    ${osLinha('A2.1 - FRISO DA PORTA DIANTEIRA ESQUERDA', '1,00 UN &nbsp; R$ 120,00 &nbsp; R$ 120,00')}${osLinha('A2.2 - KIT PRESILHA', '2,00 UN &nbsp; R$ 15,00 &nbsp; R$ 30,00')}
    Total Servico(s): R$ ${opts.totalServicos || '2.350,00'} &nbsp; Total Peca(s): R$ 150,00 &nbsp; Valor total: R$ 2.500,00<br>
    PRAZO PARA REPAROS:<br>- 05 DIAS UTEIS<br>FORMA DE PAGAMENTO:<br>- ATE 03X NO CARTAO<br>
    ${opts.semRodape ? '' : 'GARANTIA DE 90 DIAS NOS SERVICOS<br>VALOR FECHADO PARA ESTE ORCAMENTO EM 2.200 EM 4X SEM JUROS'}</div>`;
  const osFoto = await shot(osHtml(), 'os-oficina.png');
  const osOrcamentoErrado = await shot(osHtml({ semRodape: true, totalServicos: '2.550,00' }), 'os-orcamento.png');
  const canhotoOs = await shot(slip('MASTERCARD', '9999', '2.200,00'), 'canhoto-os.png');

  // (16) documentos de mentira para os modelos
  const pre = ls => `<div style="font:13px monospace;line-height:1.5;white-space:pre">${ls.join('\n')}</div>`;
  const cnpjEscola = cnpjCom('112233440001');
  const boletoEscola = await folha('boleto-escola.pdf', pre(['COLÉGIO ESCOLA EXEMPLO', 'Rua Escola Exemplo, 36', 'Cnpj: ' + cnpjEscola, 'Aluno ALUNO EXEMPLO Matricula 12345678',
    'Tipo Parcela Parcela Valor Bruto Descontos Valor a Pagar', '1ª Parcela da Anuidade -', '1 1.534,00 121,00 1.413,00', 'EFAI', 'Valor do Documento', 'Observações:',
    '1) APÓS O VENCIMENTO COBRAR MULTA DE 2,00% ao mês', '1.413,00', '033-7 Recibo do Pagador', 'Beneficiário CNPJ', 'ASSOC EXEMPLO "COLEGIO ESCOLA EXEMPLO" ' + cnpjEscola,
    'Rua Escola Exemplo, 36 - BAIRRO - Cep: 00000-000', 'Vencimento Carteira Especie', 'Agencia/Código do Beneficiário Quantidade Valor do Documento', '30/10/2026 R$ 1.534,00', '0000/0000000 5']));
  const boletoMudado = await folha('boleto-mudado.pdf', pre(['COLÉGIO ESCOLA EXEMPLO', 'Aluno ALUNO EXEMPLO Matricula 12345678', 'Tipo Parcela Parcela Valor Bruto Descontos Valor a Pagar',
    '1ª Parcela da Anuidade -', '1 1.534,00 121,00 1.400,00', 'Beneficiário CNPJ', 'ASSOC EXEMPLO ' + cnpjEscola, 'Vencimento Carteira Especie', '30/10/2026 R$ 1.534,00']));
  const fgtsPdf = await folha('fgts.pdf', pre(['EXTRATO DO FGTS', 'Empregador: EMPRESA EXEMPLO TECNOLOGIA LTDA CNPJ: ' + cnpjEscola, 'Data de admissao: 01/03/2018',
    'Data e codigo de afastamento: 30/06/2024 - I1', 'DATA LANCAMENTOS VALOR TOTAL', '10/04/2026 115-DEPOSITO MARCO/2026 R$ 0,00 R$ 100.000,00',
    '21/04/2026 CREDITO DE JAM 0,002470 R$ 247,00 R$ 100.247,00', '21/06/2026 SAQUE DEP JAM R$ 247,00 R$ 100.000,00', 'Saldo disponivel: R$ 100.000,00', 'Atualizado em 01/07/2026']));
  const contratoPdf = await folha('contrato.pdf', pre(['ASSOCIAÇÃO EDUCACIONAL EXEMPLO', 'CONTRATO DE SERVIÇOS DE EDUCAÇÃO ESCOLAR - 2027', 'Informações do(a) educando(a)', 'RA: 99999',
    'Nome Completo:    ANA TESTE EXEMPLO', 'Informações do Pai', 'Nome Completo:    PEDRO TESTE EXEMPLO',
    'CLÁUSULA 7ª: O valor da anuidade para o ano letivo de janeiro a dezembro de 2027 poderá ser parcelado em até 13 parcelas,',
    'sendo a primeira parcela devida no ato da contratação, como antecipação da própria anuidade e 12 mensais iguais, de janeiro',
    'a dezembro, vencíveis no dia 10. Havendo feriado, o primeiro ocorrerá em 11/01/2027.',
    'Curso / Etapa         Valor da Anuidade    1ª Parcela Antecipada    Valor Restante    Número de Parcela    Valor de Cada Parcela',
    '  Educação Infantil                R$ 36.788,00   R$ 1.472,00   R$ 35.316,00   12    R$ 2.943,00', '  Ens. Fundamental',
    '                                   R$ 38.338,00   R$ 1.534,00   R$ 36.804,00   12    R$ 3.067,00', '  (1º ao 5º ano)', 'CLÁUSULA 8ª: outras coisas']));
  const portoFatura = await folha('porto-fatura.pdf', pre(['XXXXX XXXXX', 'Cartão 0000 00** **** *123', 'Esta fatura vence em', '15/01/2027', 'O valor total é', 'R$ 5.240,00',
    'Este demonstrativo é para simples conferência. Pagamento', 'programado para débito automático em sua conta corrente.',
    'Pagamento mínimo de restante será lançado na próxima fatura, acrescido de', 'R$ 1.000,00 Lembre-se, ao pagar um valor inferior ao mínimo, você',
    'Limite total de crédito R$ 10.000,00', 'Limite de saque R$ 2.000,00', 'Resumo', 'da fatura', 'Despesas no Brasil', 'Saldo fatura anterior R$ 5.100,00',
    'Pagamento/créditos (-) R$ 5.100,00', 'Saldo financiado (+) R$ 0,00', 'Despesas/débitos (+) R$ 5.240,00', 'Saldo R$ 5.240,00',
    'Encargos No Período Próx. Período', '(16/12 a 15/01) (16/01 a 15/02)', 'Previsão de fechamento da próxima fatura 27/01/2027', 'Detalhamento', 'da fatura',
    'Lançamentos: compras e saques', 'XXXXX XXXXX (final *123)', 'Data Estabelecimento Valor em R$', '30/11 ANUIDADE DIFERENCIADA 04/12 90,00',
    '10/12 PORTO SEGURO CONSORCIO 400,00', '10/12 PORTO SEGURO CONSORCIO 500,00', '10/12 PORTO SEGURO CONSORCIO 600,00', '10/12 PORTO SEGURO CONSORCIO 700,00',
    '10/12 PORTO SEGURO CONSORCIO 800,00', '10/12 PORTO SEGURO CONSORCIO 900,00', '10/12 PORTO SEGURO CONSORCIO 1.000,00', '12/12 PORTO SEGURO AUTO 250,00',
    '15/12 PAGAMENTO -5.100,00', 'Lançamentos no cartão (final *123) 5.240,00', 'Detalhamento geral conforme resolução Banco Central nº 365/2023',
    'Pagamento mínimo R$ 1.000,00 Encargos cobrados nesta fatura:', 'Confira nossos', 'Canais de Comunicação', 'www.portoseguro.com.br > Links Rápidos > Chat Online']));
  // laudos de exame de mentira, em PDF com texto (25): o de imagem em três páginas (o texto do laudo e duas páginas só
  // com o cabeçalho, as das figuras), o de laboratório em duas, e um laudo com a nota da clínica no mesmo arquivo
  const quebra = '<div style="page-break-after:always"></div>';
  const cabLaudo = ['CLINICA EXEMPLO DE IMAGEM', 'Paciente: BELTRANO EXEMPLO', 'Data do exame: 10/03/2026', 'Data da impressao: 11/03/2026'];
  const textoLaudo = [...cabLaudo, 'ULTRASSONOGRAFIA DO ABDOME TOTAL', 'Analise:', 'Figado de dimensoes normais, contornos regulares e ecotextura homogenea.',
    'Rins de dimensoes preservadas. Ausencia de liquido livre.', 'Impressao:', 'Exame dentro dos limites da normalidade.', 'Dr. Sicrano Exemplo CRM 00000'];
  const laudoPdf = await folha('laudo.pdf', linhas(textoLaudo) + quebra + linhas([...cabLaudo, 'Imagens do exame', 'Pagina 2 de 3'])
    + quebra + linhas([...cabLaudo, 'Imagens do exame', 'Pagina 3 de 3']));
  const examePdf = await folha('exame.pdf', linhas(['LABORATORIO EXEMPLO', 'Paciente: BELTRANO EXEMPLO', 'HEMOGRAMA', 'Material: sangue', 'Metodo: automatizado',
    'Hemoglobina 14,0 g/dL Valores de referencia: 13,0 a 17,0 g/dL', 'Glicemia 90 mg/dL Valores de referencia: 70 a 99 mg/dL', 'Coletado em 09/03/2026'])
    + quebra + linhas(['LABORATORIO EXEMPLO', 'Paciente: BELTRANO EXEMPLO', 'Observacoes gerais sobre os exames deste arquivo.', 'Pagina 2 de 2']));
  const laudoNotaPdf = await folha('laudo-nota.pdf', linhas(textoLaudo) + quebra + linhas(['PREFEITURA DO MUNICIPIO DE EXEMPLO', 'NOTA FISCAL DE SERVICOS ELETRONICA - NFS-e',
    'PRESTADOR DE SERVICOS', 'Clinica Exemplo de Imagem Ltda', 'TOMADOR DE SERVICOS', 'Beltrano Exemplo', 'DISCRIMINACAO DOS SERVICOS', 'Ultrassonografia de abdome total',
    'VALOR TOTAL DO SERVICO R$ 300,00']));
  await gen.close();

  const txt = file('recibo.txt', 'LOJA EXEMPLO LTDA\nCNPJ 12.345.678/0001-90\nVIA CLIENTE\nCREDITO A VISTA\nMASTERCARD ************4321\nDATA 09/10/2026 14:22\nVALOR TOTAL R$ 42,50\n');
  const csv = file('extrato.csv', Buffer.from('Data;Lançamento;Valor\r\n01/10/2026;PIX RECEBIDO EXEMPLO;1.250,00\r\n02/10/2026;PADARIA EXEMPLO;-23,50\r\n03/10/2026;POSTO EXEMPLO;-150,00\r\n', 'latin1'));
  const ofx = file('fatura.ofx', ['OFXHEADER:100', 'DATA:OFXSGML', 'VERSION:102', 'ENCODING:USASCII', 'CHARSET:1252', '',
    '<OFX><SIGNONMSGSRSV1><SONRS><FI><ORG>BANCO EXEMPLO</ORG></FI></SONRS></SIGNONMSGSRSV1>',
    '<CREDITCARDMSGSRSV1><CCSTMTTRNRS><CCSTMTRS><CURDEF>BRL<CCACCTFROM><ACCTID>0000111122223333</CCACCTFROM>',
    '<BANKTRANLIST><DTSTART>20260901<DTEND>20260930',
    '<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20260905120000[-3:BRT]<TRNAMT>-45.90<FITID>1<MEMO>RESTAURANTE EXEMPLO',
    '<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20260912<TRNAMT>-120.00<FITID>2<MEMO>LOJA EXEMPLO',
    '<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20260920<TRNAMT>30.00<FITID>3<MEMO>ESTORNO EXEMPLO',
    '</BANKTRANLIST><LEDGERBAL><BALAMT>-135.90<DTASOF>20260930</LEDGERBAL></CCSTMTRS></CCSTMTTRNRS></CREDITCARDMSGSRSV1></OFX>'].join('\r\n'));
  const S = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const serial = (y, m, d) => (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000;
  const strs = ['Data', 'Descrição', 'Valor', 'SALARIO EMPRESA EXEMPLO', 'MERCADO EXEMPLO', 'FARMACIA EXEMPLO'];
  const row = (r, d, s, v) => `<row r="${r}"><c r="A${r}" s="1"><v>${d}</v></c><c r="B${r}" t="s"><v>${s}</v></c><c r="C${r}"><v>${v}</v></c></row>`;
  const xlsx = file('extrato.xlsx', zip({
    'xl/workbook.xml': `<workbook xmlns="${S}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Extrato" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/styles.xml': `<styleSheet xmlns="${S}"><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>`,
    'xl/sharedStrings.xml': `<sst xmlns="${S}">${strs.map(t => `<si><t>${t}</t></si>`).join('')}</sst>`,
    'xl/worksheets/sheet1.xml': `<worksheet xmlns="${S}"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c></row>`
      + row(2, serial(2026, 10, 5), 3, 3500) + row(3, serial(2026, 10, 6), 4, -150.4) + row(4, serial(2026, 10, 7), 5, -89.9) + '</sheetData></worksheet>'
  }));
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const p = t => `<w:p><w:r><w:t>${t}</w:t></w:r></w:p>`;
  const docx = file('recibo.docx', zip({ 'word/document.xml': `<w:document xmlns:w="${W}"><w:body>${p('RECIBO DE PAGAMENTO')}${p('LOJA EXEMPLO LTDA')}`
    + `<w:tbl><w:tr><w:tc>${p('VIA CLIENTE')}</w:tc><w:tc>${p('CREDITO A VISTA')}</w:tc></w:tr><w:tr><w:tc>${p('MASTERCARD')}</w:tc><w:tc>${p('NSU 123456')}</w:tc></w:tr></w:tbl>`
    + `${p('DATA 11/10/2026')}${p('VALOR TOTAL R$ 99,90')}</w:body></w:document>` }));
  const xls = file('velho.xls', 'nao e uma planilha de verdade');
  const linha = linhaBoleto('10/11/2026', 45678);
  const boleto = file('boleto.txt', `BANCO EXEMPLO S.A.  237-2  ${linha}\nBeneficiário\nESCOLA EXEMPLO LTDA CNPJ: 12.345.678/0001-90\nVencimento 10/11/2026\nValor do Documento R$ 456,78\n(+) Mora / Multa R$ 9,13\nDiscriminação das Verbas\nMENSALIDADE OUTUBRO 400,00\nMATERIAL ESCOLAR 56,78\n`);
  const trocado = linha.slice(0, 2) + (linha[2] === '1' ? '2' : '1') + linha.slice(3);
  const boletoErrado = file('boleto-errado.txt', `BANCO EXEMPLO S.A.\nBeneficiário\nESCOLA EXEMPLO LTDA\nNosso Número 123\nPagável em qualquer banco\nVencimento 10/11/2026\n${trocado}\n`);
  const SENHA = '73915';
  const trancado = file('trancado.pdf', pdfComSenha(['LOJA FICTICIA LTDA', 'COMPROVANTE DE PAGAMENTO', 'VIA CLIENTE', 'DATA 12/10/2026 10:30', 'CREDITO A VISTA', 'VALOR TOTAL R$ 64,90'], SENHA));
  const cupomRede = file('cupom.txt', cupom(cnpjRede, '60,25')), cupomNaoFecha = file('cupom-nao-fecha.txt', cupom(cnpjFicticio, '63,25'));
  // (15) cupom em que os totais saíram ilegíveis e só a linha dos impostos tem um "R$" limpo; canhoto com o ano lido errado
  const cupomImpostos = file('cupom-impostos.txt', ['MERCADO FICTICIO', 'EMPRESA FICTICIA COMERCIO LTDA', 'CNPJ: ' + cnpjFicticio, 'DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRONICA',
    '001 7890000000017 ARROZ BRANCO EXEMPLO 5KG 1 UN X 21,90 2I,90', '002 7890000000024 FEIJAO PRETO EXEMPLO 2 UN X 8,50 I7,00', 'QTD. TOTAL DE ITENS 2',
    'VALOR TOTAL R$ 3B,9O', 'VALOR A PAGAR R$ 3B,9O', 'FORMA DE PAGAMENTO', 'CARTAO DE CREDITO 3B,9O', "'b Totais Incid (Lei Fed 12.741/2012): R$ 9,06", 'EMISSAO: 10/10/2026 14:05', ''].join('\n'));
  // o dia e o mês de daqui a 40 dias: com o ano impossível, a data não cai nos últimos seis meses e fica vazia (o ano
  // impossível com dia e mês recentes é o teste 20)
  const longeDeHoje = new Date(Date.now() + 40 * 86400000);
  const canhotoVelho = file('canhoto-velho.txt', ['VIA CLIENTE', 'BAR EXEMPLO ME', 'CNPJ: ' + cnpjFicticio, `${String(longeDeHoje.getDate()).padStart(2, '0')}/${String(longeDeHoje.getMonth() + 1).padStart(2, '0')}/2006 14:07`, 'CREDITO A VISTA', 'MASTERCARD ****1234', 'VALOR R$ 36,00', 'AUT 654321 NSU 000123', ''].join('\n'));
  // canhoto com o valor ilegível e a linha dos tributos com "Trib" lido como "Trip" (foto de 02/11): o 6,53 não pode virar valor nem opção
  const canhotoImpostos = file('canhoto-impostos.txt', ['VIA CLIENTE', 'LOJA EXEMPLO ME', 'CREDITO A VISTA', 'MASTERCARD ****1234', 'VALOR R$ 4B,OO', 'Conf. Lei 12.741/2012 Triputacao aprox. R$6.53 (13.45%) Federal', 'AUT 654321 NSU 000123', ''].join('\n'));
  const receita = file('receita.txt', 'CONSULTORIO EXEMPLO\nRECEITUARIO\nUSO ORAL\nREMEDIO EXEMPLO 500 MG\nTOMAR 1 COMPRIMIDO DE 8 EM 8 HORAS POR 5 DIAS\nDRA. EXEMPLO - CRM 000000\n');

  // ---------- ajudantes ----------
  const logs = [];
  const open = async () => {
    const pg = await context.newPage();
    // cada página começa sem trabalho guardado (15), a não ser quando o teste quer justamente retomá-lo
    await pg.addInitScript(() => { try { if (sessionStorage.getItem('teste:manterTrabalho') !== '1') indexedDB.deleteDatabase('leitor-ocr'); } catch (e) { /* segue */ } });
    pg.on('pageerror', e => logs.push('pageerror: ' + e.message));
    pg.on('console', m => { if (m.text().includes('OCR falhou')) logs.push('OCR falhou: ' + m.text().slice(0, 200)); });
    await pg.goto(base + 'index.html');
    return pg;
  };
  const fieldsOf = pg => pg.$$eval('#fieldsListContainer .field-row', rows => Object.fromEntries(rows.map(r => [r.querySelector('.fld-key').value, r.querySelector('.fld-val').value])));
  const readTabs = async pg => {
    await pg.waitForFunction(() => document.getElementById('fieldsEditorCard').style.display === 'flex', null, { timeout: 300000 });
    const tabs = await pg.$$eval('#paperTabs .paper-tab', els => els.filter(e => e.offsetParent !== null).map(e => e.textContent));
    const fields = [];
    for (let i = 0; i < Math.max(1, tabs.length); i++) {
      if (tabs.length > 1) await pg.click(`#paperTabs .paper-tab:nth-child(${i + 1})`);
      fields.push(await fieldsOf(pg));
    }
    return { tabs, fields, values: fields.map(f => f.Valor || ''), status: await pg.$eval('#confidenceVal', e => e.textContent) };
  };
  const send = async (pg, files, tipo, separar = false) => {
    await pg.setInputFiles('#fileInputGallery', files);
    if (tipo) {
      await pg.waitForSelector('#docTypeDialog[open]', { timeout: 60000 });
      await pg.click(`#docTypeDialog button[data-tipo="${tipo}"]`);
    }
    // "ler separados?" só aparece de propósito na foto com dois papéis; nas outras, é um papel só
    pg.waitForSelector('#papersDialog[open]', { timeout: 300000 }).then(() => pg.click(separar ? '#btnPapersMany' : '#btnPapersOne')).catch(() => {});
    return readTabs(pg);
  };
  // Cofre das chaves (cofre.js): a janela do PIN (criar: dois campos; abrir: um). Devolve o título e o motivo
  // mostrados. agoraNao = a pessoa toca em "Agora não" e segue com o cofre trancado
  const PIN = 'pin-de-teste-1';
  const janelaCofre = async (pg, agoraNao = false) => {
    await pg.waitForSelector('#solver-cofre input[type=password]', { timeout: 30000 });
    const texto = await pg.$eval('#solver-cofre', e => e.textContent);
    if (agoraNao) await pg.click('#solver-cofre button:has-text("Agora não")');
    else {
      for (const c of await pg.$$('#solver-cofre input[type=password]')) await c.fill(PIN);
      await pg.click('#solver-cofre button[type=submit]');
      // se o aparelho de teste oferecer a digital, a resposta é "Agora não"
      await pg.waitForFunction(() => !document.getElementById('solver-cofre') || document.querySelector('#solver-cofre [data-sc="oferta-nao"]'), null, { timeout: 30000 });
      const oferta = await pg.$('#solver-cofre [data-sc="oferta-nao"]');
      if (oferta) await oferta.click();
    }
    await pg.waitForSelector('#solver-cofre', { state: 'detached', timeout: 30000 });
    return texto;
  };
  // tudo o que o navegador guarda em texto que qualquer um lê (localStorage e sessionStorage), num texto só
  const guardadoAberto = pg => pg.evaluate(() => [localStorage, sessionStorage].map(s => Array.from({ length: s.length }, (x, i) => s.key(i) + '=' + s.getItem(s.key(i))).join('\n')).join('\n'));
  const estadoCofre = pg => pg.evaluate(() => ({ aberta: localStorage.getItem('dgo:global:chaves-ia'), cofre: localStorage.getItem('dgo:global:cofre') !== null, nomes: SolverCofre.nomes().join(), modelos: localStorage.getItem('dgo:global:ia-modelos'),
    status: [...document.querySelectorAll('#iaProvedores .ia-prov')].map(e => e.dataset.prov + ':' + (e.querySelector('.ia-prov-status').textContent.includes('guardada') ? 'guardada' : 'sem chave')).join() }));
  const saved = (pg, files) => pg.evaluate(async fs => { const out = {}; for (const f of fs) out[f] = !!(await caches.match(Leitura.url(f))); return out; }, files);

  // 0. a cópia de outro app e a antiga do próprio leitor existem antes
  let page = await context.newPage();
  await page.goto(base + 'icons/icon-192.png');
  await page.evaluate(async () => {
    await (await caches.open('outro-app-v1')).put('/outro-app/', new Response('outro'));
    await (await caches.open('leitor-ocr-0.6.0')).put('/velho', new Response('velho'));
  });
  await page.close();

  // 1. básico na primeira visita; leitor de fotos guardado no primeiro uso; OCR sem internet
  page = await open();
  await page.waitForFunction(() => document.getElementById('offlineStatus').textContent.includes('guardada'), null, { timeout: 120000 });
  // a limpeza das cópias velhas termina logo depois de o app ficar pronto
  await page.waitForFunction(async () => !(await caches.keys()).includes('leitor-ocr-0.6.0'), null, { timeout: 15000, polling: 250 }).catch(() => {});
  const keys = await page.evaluate(() => caches.keys());
  check(keys.includes('outro-app-v1'), 'a cópia sem internet de outro app continua lá depois de o leitor se instalar');
  check(!keys.includes('leitor-ocr-0.6.0'), 'a cópia antiga do próprio leitor foi apagada');
  const cached = await page.evaluate(async v => (await (await caches.open('dgo-leitor-ocr-' + v)).keys()).length, vSw);
  const listed = (sw.match(/^\s*'\.\//gm) || []).length;
  check(cached === listed, `básico guardado na primeira visita: ${cached} de ${listed} arquivos`);
  const motor = ['tesseract/tesseract.min.js', 'tesseract/worker.min.js', 'tesseract/por.traineddata.gz'];
  check(Object.values(await saved(page, motor)).every(v => !v), 'o leitor de fotos (9 MB) não baixou sozinho');
  await page.click('#samplePosto');
  const r0 = await readTabs(page);
  check(r0.values[0] === 'R$ 150,00', `comprovante de exemplo lido com internet (Valor=${r0.values[0]})`);
  const depois = await saved(page, motor);
  check(Object.values(depois).every(Boolean), 'depois do primeiro uso, o leitor de fotos ficou guardado ' + JSON.stringify(depois));
  await page.close();
  await context.setOffline(true);
  page = await open();
  check(await page.$('#samplePosto') !== null, 'app abre sem internet');
  const antes = logs.length;
  const t0 = Date.now();
  await page.click('#samplePosto');
  const r1 = await readTabs(page);
  check(r1.values[0] === 'R$ 150,00' && logs.length === antes, `exemplo lido sem internet pelo OCR em ${((Date.now() - t0) / 1000).toFixed(1)}s (Valor=${r1.values[0]})`);
  await context.setOffline(false);
  await page.close();

  // 2. Ajustes → Guardar tudo
  page = await open();
  await page.click('.nav-tab-btn[data-tab="tab-settings"]');
  await page.waitForSelector('#btnSaveAllOffline', { state: 'visible', timeout: 60000 });
  await page.click('#btnSaveAllOffline');
  await page.waitForFunction(() => document.querySelectorAll('#offlineParts li').length === 4 && [...document.querySelectorAll('#offlineParts li')].every(l => l.textContent.includes('✅')), null, { timeout: 120000 }).catch(() => {});
  const parts = await page.$$eval('#offlineParts li', ls => ls.map(l => l.textContent.trim()));
  check(parts.length === 4 && parts.every(t => t.includes('✅')), 'Guardar tudo: ' + parts.join(' | '));
  await page.close();

  // 2b. O leitor neural (leitura/neural.js, PaddleOCR) guardado lê sem internet: um canhoto de mentira
  // desenhado aqui, com o valor numa linha
  page = await open();
  await context.setOffline(true);
  const neural = await page.evaluate(async () => {
    await Leitura.precisa('foto');
    const c = document.createElement('canvas'); c.width = 640; c.height = 260;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 640, 260); x.fillStyle = '#111'; x.font = '30px monospace';
    ['VIA CLIENTE', 'CREDITO A VISTA', 'VALOR: R$ 37,50'].forEach((t, i) => x.fillText(t, 40, 60 + i * 70));
    const t0 = performance.now(), r = await Leitura.neural.ler(c);
    return { texto: r ? r.text : null, ms: Math.round(performance.now() - t0) };
  });
  await context.setOffline(false);
  check(neural.texto && /R\$ ?37,50/.test(neural.texto) && /CREDITO A VISTA/.test(neural.texto), `leitor neural sem internet: "${(neural.texto || '').replace(/\n/g, ' / ')}" em ${neural.ms} ms`);
  await page.close();

  // 3. PDF com texto e PDF escaneado
  page = await open();
  const r2 = await send(page, [pdf], 'cartao');
  check(r2.tabs.length === 2 && r2.values[0] === 'R$ 85,00' && r2.values[1] === 'R$ 150,00' && r2.status === 'Valor lido do arquivo',
    `PDF com texto, 2 páginas, sem OCR: abas=${JSON.stringify(r2.tabs)} valores=${JSON.stringify(r2.values)} (${r2.status})`);
  await page.close();
  page = await open();
  const r3 = await send(page, [scanned], 'cartao');
  check(r3.values[0] === 'R$ 23,50' && r3.status !== 'Valor lido do arquivo', `PDF escaneado, lido com OCR: Valor=${r3.values[0]} (${r3.status})`);
  await page.close();
  page = await open();
  await page.setInputFiles('#fileInputGallery', trancado);
  await page.waitForSelector('#passwordDialog[open]', { timeout: 60000 });
  await page.fill('#passwordInput', '00000');
  await page.click('#btnPasswordOk');
  const errada = await page.waitForSelector('#passwordDialog[open] #passwordError', { state: 'visible', timeout: 15000 }).then(() => true).catch(() => false);
  await page.fill('#passwordInput', SENHA);
  await page.click('#btnPasswordOk');
  await page.waitForSelector('#docTypeDialog[open]', { timeout: 60000 });
  await page.click('#docTypeDialog button[data-tipo="cartao"]');
  const r3b = await readTabs(page);
  const guardada = await page.evaluate(s => JSON.stringify(localStorage).includes(s) || JSON.stringify(sessionStorage).includes(s), SENHA);
  check(errada && r3b.values[0] === 'R$ 64,90' && r3b.status === 'Valor lido do arquivo' && !guardada,
    `PDF com senha: avisou a senha errada=${errada}, abriu com a certa (Valor=${r3b.values[0]}, ${r3b.status}), senha guardada=${guardada}`);
  await page.close();

  // 4. duas fotos de uma vez
  page = await open();
  const r4 = await send(page, fotos, 'cartao');
  check(r4.tabs.length === 2 && r4.values[0] === 'R$ 23,50' && r4.values[1] === 'R$ 47,90', `2 fotos de uma vez: abas=${JSON.stringify(r4.tabs)} valores=${JSON.stringify(r4.values)}`);
  const espiada = await page.evaluate(async data => {
    const img = new Image(); await new Promise(ok => { img.onload = ok; img.src = data; });
    const tipo = await Leitura.espiar({ img });
    return { tipo, onde: (Leitura.ondeLer(tipo, 'hypernutry') || {}).texto, rotulo: Leitura.ondeLer('nutricional', 'hypernutry') };
  }, 'data:image/png;base64,' + fs.readFileSync(fotos[0]).toString('base64'));
  check(espiada.tipo === 'cartao' && /MoneyTRIO/.test(espiada.onde || '') && espiada.rotulo === null,
    `espiada rápida no HyperNutry: ${espiada.tipo}, "${espiada.onde}"; rótulo no HyperNutry: sem aviso`);
  await page.close();

  // 5. TXT, CSV, OFX, XLSX, DOCX
  page = await open();
  const r5 = await send(page, [txt], 'auto');
  check(r5.values[0] === 'R$ 42,50' && r5.fields[0]['Cartão'] === 'final 4321', `TXT: Valor=${r5.values[0]} Cartão=${r5.fields[0]['Cartão']}`);
  await page.close();
  page = await open();
  const r6 = await send(page, [csv], 'auto');
  const f6 = r6.fields[0], rows6 = await page.$$eval('.items-table tbody tr', t => t.length);
  check(f6['Lançamentos'] === '3' && f6['Entradas'] === 'R$ 1.250,00' && f6['Saídas'] === 'R$ 173,50' && rows6 === 3,
    `CSV do banco (Windows-1252): ${f6['Lançamentos']} lançamentos, entradas ${f6['Entradas']}, saídas ${f6['Saídas']}, tabela com ${rows6} linhas`);
  await page.close();
  page = await open();
  const r7 = await send(page, [ofx], null);
  const f7 = r7.fields[0];
  check(f7['Banco'] === 'BANCO EXEMPLO' && f7['Cartão'] === 'final 3333' && f7['Lançamentos'] === '3' && f7['Saídas'] === 'R$ 165,90' && f7['Saldo'] === '-R$ 135,90'
    && (await page.$eval('#docTypeLabel', e => e.textContent)).includes('Fatura'),
    `OFX de fatura, sem perguntar o tipo: ${JSON.stringify(f7)}`);
  await page.close();
  page = await open();
  const r8 = await send(page, [xlsx], 'auto');
  const f8 = r8.fields[0], first8 = await page.$eval('.items-table tbody tr td', t => t.textContent);
  check(f8['Lançamentos'] === '3' && f8['Entradas'] === 'R$ 3.500,00' && f8['Saídas'] === 'R$ 240,30' && first8 === '05/10/2026',
    `XLSX: ${f8['Lançamentos']} lançamentos, entradas ${f8['Entradas']}, saídas ${f8['Saídas']}, primeira data ${first8}`);
  await page.close();
  page = await open();
  const r9 = await send(page, [docx], 'auto');
  check(r9.values[0] === 'R$ 99,90', `DOCX: Valor=${r9.values[0]}`);
  await page.close();
  page = await open();
  const r9b = await send(page, [boleto], 'auto');
  const f9b = r9b.fields[0], tipo9b = await page.$eval('#docTypeLabel', e => e.textContent);
  const partes9b = await page.$$eval('.items-table tbody tr', t => t.map(r => r.children[2].textContent));
  check(tipo9b.includes('Boleto') && f9b.Valor === 'R$ 456,78' && f9b.Vencimento === '10/11/2026' && f9b.Estabelecimento === 'ESCOLA EXEMPLO LTDA' && r9b.status === 'Valor conferido pelo código do boleto'
    && partes9b.join('|') === '-R$ 400,00|-R$ 56,78',
    `boleto: "${tipo9b}", Valor=${f9b.Valor}, Vencimento=${f9b.Vencimento}, Beneficiário=${f9b.Estabelecimento}, partes=${partes9b.join(' + ')} (${r9b.status})`);
  await page.close();
  page = await open();
  const r9c = await send(page, [boletoErrado], 'auto');
  check(!r9c.values[0] && !r9c.fields[0].Vencimento && (await page.$eval('#docTypeLabel', e => e.textContent)).includes('Boleto'),
    `boleto com um número trocado na linha: Valor=${r9c.values[0] || 'vazio'} (${r9c.status})`);
  await page.close();
  page = await open();
  await send(page, [receita], 'auto');
  const tipoReceita = await page.$eval('#docTypeLabel', e => e.textContent);
  check(tipoReceita.includes('Saúde') && tipoReceita.includes('Receita médica'), `detecção automática: "${tipoReceita}"`);
  await page.close();

  // 6. formato antigo
  page = await open();
  await page.setInputFiles('#fileInputGallery', xls);
  const toast = await page.waitForSelector('.toast-msg', { timeout: 15000 }).then(t => t.textContent()).catch(() => '');
  check(/formato antigo/.test(toast) && !(await page.$('#docTypeDialog[open]')), `.xls recusado com o motivo: "${toast.trim()}"`);
  await page.close();

  // 7. pagamento dividido e "é meu"
  page = await open();
  const r10 = await send(page, split, 'auto');
  const pago = r10.fields[0]['Pago em partes'] || '';
  check(r10.values.join('|') === 'R$ 100,00|R$ 60,00|R$ 40,00' && pago.includes('R$ 60,00') && pago.includes('R$ 40,00') && (r10.fields[1]['Parte da conta'] || '').includes('R$ 100,00'),
    `conta paga em 2 partes: valores=${JSON.stringify(r10.values)} pago em partes="${pago}"`);
  await page.click('#paperTabs .paper-tab:nth-child(2)');
  await page.click('.card-mine-btn');
  const via = await fieldsOf(page);
  await page.click('#paperTabs .paper-tab:nth-child(1)');
  const conta = await fieldsOf(page);
  check(via['Quem pagou'] === 'Você' && conta['Minha parte'] === 'R$ 60,00', `"O cartão final 1234 é meu": quem pagou=${via['Quem pagou']}, minha parte=${conta['Minha parte']}`);
  await page.close();

  // 8. lançamentos: um leitor só, documentos de mentira com formas diferentes
  const lancados = async (arquivo, tipo) => {
    page = await open();
    const r = await send(page, [arquivo], tipo);
    const res = await page.evaluate(() => papers[0].result);
    const riscados = await page.$$eval('.items-table tbody tr.anulado', t => t.length);
    const tipoLido = await page.$eval('#docTypeLabel', e => e.textContent);
    await page.close();
    return Object.assign(r, { res, itens: res.itens || [], riscados, tipoLido });
  };
  const vals = x => x.itens.map(i => i.valor).join('|');
  const l1 = await lancados(abaixo, 'auto');
  check(l1.tipoLido.includes('Extrato') && vals(l1) === '-25.9|3500|-150|150|-200' && l1.itens.every(i => i.conferido) && /confere com o saldo/.test(l1.status)
    && l1.itens.filter(i => i.anulado).map(i => i.valor).join('|') === '-150|150' && l1.riscados === 2,
    `valor na linha de baixo, saldo no fim: ${vals(l1)} (${l1.status}); pagamento e estorno do mesmo dia anulados e riscados: ${l1.riscados}`);
  const l2 = await lancados(colunas, 'extrato');
  check(vals(l2) === '-89.9|500|-45' && l2.itens.every(i => i.conferido === false) && /não há saldo/.test(l2.status),
    `débito e crédito em colunas, sem saldo: ${vals(l2)} (${l2.status})`);
  const l3 = await lancados(fatura, 'fatura'), p3 = l3.itens[0] || {};
  check(vals(l3) === '-250|-120|500' && JSON.stringify(p3.parcela) === '{"n":3,"de":10}' && p3.data === '10/08/2026'
    && l3.itens.every(i => i.cartaoFinal === '0001' && i.conferido) && /confere com o total da fatura/.test(l3.status),
    `fatura com parcela 3/10: ${vals(l3)}, parcela ${JSON.stringify(p3.parcela)} comprada em ${p3.data} (${l3.status})`);
  const l4 = await lancados(naoFecha, 'extrato');
  check(vals(l4) === '-30|-20' && l4.itens.every(i => i.conferido === false) && l4.res.conferido === false && (l4.itens[0] || {}).data.startsWith('02/10/')
    && l4.status.includes('a soma não fecha com o saldo (diferença de R$ 10,00)'),
    `a soma não fecha: os lançamentos aparecem assim mesmo, para conferir: ${vals(l4)} (${l4.status})`);
  const l5 = await lancados(vazio, 'extrato');
  check(!l5.itens.length && /^Não achei lançamentos: .+\. O texto lido está abaixo\.$/.test(l5.status) && (l5.fields[0].Texto || '').includes('Não há movimentações'),
    `extrato sem lançamento: mostra o texto e diz por quê ("${l5.status}")`);
  const l6 = await lancados(printUm, 'notificacao'), p6 = l6.itens[0] || {};
  check(l6.itens.length === 1 && p6.valor === -37.5 && p6.data.startsWith('12/10/') && p6.hora === '13:25' && p6.cartaoFinal === '0001' && p6.tipo === 'compra',
    `print com uma compra: ${l6.itens.length} lançamento de ${p6.valor} em ${p6.data} às ${p6.hora}`);
  const TIPOS = ['compra', 'pagamento', 'estorno', 'encargo', 'anuidade', 'transferencia', 'outro'];
  const todos = [l1, l2, l3, l4, l6].flatMap(x => x.itens);
  check(todos.length === 14 && todos.every(i => ['data', 'descricao', 'valor', 'moeda', 'entrada', 'tipo', 'conferido', 'origem'].every(k => k in i)
    && i.entrada === i.valor > 0 && i.moeda === 'BRL' && TIPOS.includes(i.tipo) && typeof i.origem.papel === 'string'),
    `os ${todos.length} lançamentos saem no formato combinado (data, descrição, valor, moeda, entrada, tipo, conferido, origem)`);

  // 9. câmera ao vivo (computador)
  page = await open();
  await page.click('#btnCamera');
  const live = await page.waitForFunction(() => document.getElementById('cameraDialog').open && document.getElementById('cameraVideo').videoWidth > 0, null, { timeout: 15000 }).then(() => true).catch(() => false);
  check(live, 'botão Fotografar abre a câmera ao vivo no computador');
  await page.click('#btnCameraShot');
  const asked = await page.waitForSelector('#docTypeDialog[open]', { timeout: 15000 }).then(() => true).catch(() => false);
  check(asked, '"Tirar foto" manda a foto para leitura (pergunta o tipo)');
  await page.close();

  // 10. versão nova: a faixa de atualização (celular: toque)
  const tela = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 760 } });
  await tela.route(() => true, route => {
    const url = route.request().url();
    if (url.startsWith(base)) return route.continue();
    external.add(url.split('?')[0]); return route.abort();
  });
  page = await tela.newPage();
  page.on('pageerror', e => logs.push('pageerror: ' + e.message));
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 60000 });
  await page.waitForTimeout(800);
  const faixa = page.locator('.toast-msg', { hasText: 'Nova versão' });
  const naPrimeira = await faixa.count();
  // A página conta as vezes em que uma versão nova assume (controllerchange)
  await page.evaluate(() => { window.__trocas = 0; navigator.serviceWorker.addEventListener('controllerchange', () => { window.__trocas++; }); });
  const novaVersao = async () => {
    swNovo++;
    const antes = await page.evaluate(() => window.__trocas);
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    return page.waitForFunction(n => window.__trocas > n, antes, { timeout: 60000 }).then(() => true).catch(() => false);
  };
  // A versão nova chega no meio da leitura do exemplo: a faixa só depois que a leitura termina. A leitura fica
  // parada num portão até a versão nova assumir. Sem o portão, a versão nova tinha de assumir enquanto o app
  // baixava as partes pesadas pela primeira vez, e nessa hora o navegador às vezes adia a troca por mais de um
  // minuto (medido: 3 falhas em 11 voltas com a máquina ocupada; o app se recupera sozinho na troca seguinte)
  await page.evaluate(() => {
    const ler = Leitura.ler, portao = new Promise(ok => { window.__soltar = ok; });
    Leitura.ler = async (...a) => { await portao; return ler.apply(Leitura, a); };
  });
  await page.click('#samplePosto');
  const lendoTela = () => page.evaluate(() => document.getElementById('ocrProgressWrap').style.display === 'flex' && document.getElementById('fieldsEditorCard').style.display !== 'flex');
  await page.waitForFunction(() => document.getElementById('ocrProgressWrap').style.display === 'flex', null, { timeout: 15000 }).catch(() => {});
  const chegou = await lendoTela() && await novaVersao();
  await page.waitForTimeout(500);
  const semFaixaLendo = chegou && await lendoTela() && await faixa.count() === 0;
  await page.evaluate(() => window.__soltar());
  const apareceu = chegou && await faixa.first().waitFor({ timeout: 120000 }).then(() => true).catch(() => false);
  const esperou = semFaixaLendo && apareceu && await page.evaluate(() => document.getElementById('fieldsEditorCard').style.display === 'flex');
  const fechou = apareceu && await faixa.getByRole('button', { name: 'Depois' }).tap({ timeout: 5000 })
    .then(() => faixa.first().waitFor({ state: 'detached', timeout: 5000 })).then(() => true).catch(() => false);
  // sem leitura em andamento, a faixa aparece na hora
  const apareceu2 = await novaVersao() && await faixa.first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
  await page.evaluate(() => { window.__antes = 1; });
  const recarregou = apareceu2 && await faixa.getByRole('button', { name: 'Atualizar' }).tap({ timeout: 5000 })
    .then(() => page.waitForFunction(() => !window.__antes, null, { timeout: 15000 })).then(() => true).catch(() => false);
  check(naPrimeira === 0 && chegou && esperou && fechou && recarregou,
    `versão nova: sem faixa na primeira visita=${naPrimeira === 0}, a versão nova assumiu no meio da leitura=${chegou}, sem faixa enquanto lia=${semFaixaLendo}, faixa quando a leitura terminou=${esperou}, "Depois" fechou=${fechou}, "Atualizar" recarregou=${recarregou}`);
  await tela.close();

  // 10b. aparelho sem espaço: guardar as partes pesadas é um extra. Com internet, a foto é lida mesmo assim
  // (a cópia que não cabia derrubava o próprio arquivo, e a leitura dava "Não consegui ler"); e "Guardar tudo"
  // diz que faltou espaço, em vez de dizer que guardou ou de culpar a internet
  const cheio = await browser.newContext();
  await cheio.route(() => true, route => {
    const url = route.request().url();
    if (url.startsWith(base)) return route.continue();
    external.add(url.split('?')[0]); return route.abort();
  });
  page = await cheio.newPage();
  page.on('pageerror', e => logs.push('pageerror: ' + e.message));
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 60000 });
  await page.waitForTimeout(800);
  // o básico já está guardado; daqui em diante não cabe mais nada (o limite passa a ser o que já está em uso)
  const emUso = await page.evaluate(async () => (await navigator.storage.estimate()).usage);
  await (await cheio.newCDPSession(page)).send('Storage.overrideQuotaForOrigin', { origin: new URL(base).origin, quotaSize: emUso });
  await page.setInputFiles('#fileInputGallery', [viaAviso]);
  await page.waitForSelector('#docTypeDialog[open]', { timeout: 60000 });
  await page.click('#docTypeDialog button[data-tipo="cartao"]');
  const semEspaco = await Promise.race([
    page.waitForFunction(() => document.getElementById('fieldsEditorCard').style.display === 'flex', null, { timeout: 240000 }).then(() => fieldsOf(page)).then(f => f.Valor || '-'),
    page.waitForSelector('.toast-msg.err', { timeout: 240000 }).then(e => e.textContent()).then(t => 'aviso de erro: ' + t.trim()),
  ]).catch(() => 'nada em 4 minutos');
  check(semEspaco === 'R$ 60,00', `aparelho sem espaço para guardar as partes pesadas: com internet, a foto é lida mesmo assim: ${semEspaco}`);
  await page.click('.nav-tab-btn[data-tab="tab-settings"]');
  await page.waitForSelector('#btnSaveAllOffline', { state: 'visible', timeout: 60000 });
  await page.click('#btnSaveAllOffline');
  const avisoGuardar = await page.locator('.toast-msg', { hasText: /guard|espaço/i }).first().textContent({ timeout: 180000 }).then(t => t.trim()).catch(() => 'nenhum aviso');
  const guardadas = await page.$$eval('#offlineParts li', ls => ls.filter(l => l.textContent.includes('✅')).length);
  check(/espaço/i.test(avisoGuardar) && !/Tudo guardado/i.test(avisoGuardar) && guardadas < 4,
    `aparelho sem espaço: "Guardar tudo" diz que faltou espaço (${guardadas} de 4 partes guardadas): ${avisoGuardar}`);
  await cheio.close();

  // 11. loja e produtos; prints com aviso repetido e o canhoto da mesma compra
  page = await open();
  const c1 = await send(page, [cupomRede], 'auto');
  const res1 = await page.evaluate(() => papers[0].result);
  const caixa = await page.$eval('#productsBox summary', e => e.textContent).catch(() => '');
  const linhasProd = await page.$$eval('#productsBox tbody tr', t => t.length).catch(() => 0);
  const f1 = c1.fields[0];
  check(f1.Estabelecimento === rede.fantasia && f1['Razão social'] === rede.razao && f1.Categoria === rede.categoria && f1.CNPJ === cnpjRede
    && JSON.stringify(res1.estabelecimento) === JSON.stringify({ razao: rede.razao, cnpj: cnpjRede, cnpjRaiz: rede.cnpjRaiz, filial: '0001', fantasia: rede.fantasia, categoria: rede.categoria }),
    `loja pela raiz do CNPJ: Estabelecimento=${f1.Estabelecimento}, Razão social=${f1['Razão social']}, Categoria=${f1.Categoria}`);
  const prods = JSON.stringify((res1.produtos || []).map(p => [p.codigo, p.descricao, p.qtd, p.unidade, p.precoUnit, p.desconto || 0, p.valor, p.conferido]));
  check(prods === JSON.stringify([['7890000000017', 'ARROZ BRANCO EXEMPLO 5KG', 1, 'UN', 21.9, 0, 21.9, true], ['7890000000024', 'FEIJAO PRETO EXEMPLO', 2, 'UN', 8.5, 0, 17, true],
    ['2000000000015', 'QUEIJO EXEMPLO FATIADO', 0.5, 'kg', 19.9, 0, 9.95, true], ['7890000000031', 'SABAO EM PO EXEMPLO', 1, 'UN', 12.9, 1.5, 12.9, true]])
    && res1.produtosConferido === true && c1.values[0] === 'R$ 60,25' && c1.status === 'Valor conferido pela soma dos produtos'
    && caixa.startsWith('4 produtos · a soma confere com o valor a pagar') && linhasProd === 4,
    `produtos nos dois jeitos de linha: ${(res1.produtos || []).length} produtos, soma menos o desconto = ${c1.values[0]} (${c1.status}); tabela "${caixa}"`);
  await page.close();
  page = await open();
  const c2 = await send(page, [cupomNaoFecha], 'auto');
  const res2 = await page.evaluate(() => papers[0].result);
  const caixa2 = await page.$eval('#productsBox summary', e => e.textContent).catch(() => '');
  check(res2.produtosConferido === false && (res2.produtos || []).length === 4 && res2.produtos.every(p => p.conferido === false)
    && /confira: a soma não fecha com o valor a pagar \(diferença de R\$ 3,00\)/.test(caixa2)
    && c2.fields[0].Estabelecimento === 'EMPRESA FICTICIA COMERCIO LTDA' && !c2.fields[0].Categoria,
    `cupom que não fecha: os produtos aparecem para conferir ("${caixa2}"); loja fora da base: ${c2.fields[0].Estabelecimento}, sem categoria`);
  await page.fill('#fieldsListContainer .field-row:has(.fld-key[value="Estabelecimento"]) .fld-val', 'MEU MERCADO');
  await page.click('#btnSaveReceipt');
  await page.close();
  page = await open();
  const c3 = await send(page, [cupomNaoFecha], 'auto');
  check(c3.fields[0].Estabelecimento === 'MEU MERCADO' && c3.fields[0]['Razão social'] === 'EMPRESA FICTICIA COMERCIO LTDA',
    `o nome corrigido da loja vale na próxima leitura deste CNPJ: ${c3.fields[0].Estabelecimento}`);
  await page.close();
  page = await open();
  const pr = await send(page, [printA, printB, viaAviso], 'auto');
  const listas = await page.evaluate(() => papers.map(p => p.result.itens || []));
  const unicos = listas.flat().filter(i => !i.repetido);
  const pix = unicos.find(i => i.tipo === 'transferencia') || {};
  const daBase = unicos.find(i => i.valor === -22.9) || {};
  await page.click('#paperTabs .paper-tab:nth-child(2)');
  const marcas = await page.$$eval('.items-table tbody tr', t => t.map(r => (r.className === 'repetido' ? 'R ' : '') + [...r.querySelectorAll('.tag')].map(x => x.textContent).join(' ')));
  check(pr.tabs.length === 3 && listas[0].length === 2 && listas[1].length === 3 && unicos.length === 4 && unicos.filter(i => i.tipo === 'compra').length === 3
    && marcas.includes('R já em Foto 1') && marcas.includes('mesma compra: Foto 3'),
    `2 prints com um aviso repetido: ${unicos.length} lançamentos diferentes (3 compras e 1 Pix), linhas da 2ª aba: ${JSON.stringify(marcas)}`);
  check(pix.valor === -15 && pix.data === '' && daBase.categoria === comNome.categoria && unicos.filter(i => i.categoria).length === 1,
    `Pix só com a hora fica sem data (data="${pix.data}"); categoria pela base só na loja conhecida (${daBase.categoria})`);
  check((pr.fields[2]['Mesma compra'] || '') === 'Foto 2: aviso de 10/10/2026 às 14:07',
    `canhoto e aviso da mesma compra ligados: "${pr.fields[2]['Mesma compra'] || ''}"`);
  await page.close();

  // 12. canhotos com o valor em letra grande, girados; a nota ligada ao aviso
  const canhoto = async (arquivo, separar) => {
    page = await open();
    const r = await send(page, [arquivo], 'auto', separar);
    const grandes = await page.evaluate(() => papers.map(p => (p.grandes || []).map(g => g.valor)));
    const caixas = await page.evaluate(() => papers.map(p => !!p.box));
    await page.close();
    return Object.assign(r, { grandes, caixas });
  };
  const g1 = await canhoto(grandeInclinado), g2 = await canhoto(cabecaParaBaixo), g3 = await canhoto(deLado);
  check(g1.values[0] === 'R$ 36,00' && g1.grandes[0][0] === 36 && g1.fields[0].Estabelecimento === 'BAR EXEMPLO ME',
    `canhoto inclinado com o valor em letra grande: Valor=${g1.values[0]} (faixa grande leu ${JSON.stringify(g1.grandes[0])}; ${g1.status})`);
  check(g2.values[0] === 'R$ 16,00' && g2.fields[0].Hora === '14:07', `canhoto de cabeça para baixo: Valor=${g2.values[0]}, Hora=${g2.fields[0].Hora}`);
  check(g3.values[0] === 'R$ 23,00', `canhoto de lado, valor com ponto ("23.00"): Valor=${g3.values[0]}`);
  // "R$58,40": o "5" é do valor, não um "$" mal lido. Saía "R$ 8,40", e preenchido, quando o valor grande não era relido
  const g5 = await canhoto(diagonalCinquenta);
  check(g5.values[0] === 'R$ 58,40', `canhoto na diagonal com o "R$" colado num valor que começa com 5: Valor=${g5.values[0] || '-'} (é R$ 58,40)`);
  const g4 = await canhoto(doisGirados, true);
  check(g4.tabs.length === 2 && g4.values.join('|') === 'R$ 40,00|R$ 25,50' && g4.fields[0].Estabelecimento === 'BAR EXEMPLO LTDA' && g4.fields[1].Estabelecimento === 'PADARIA EXEMPLO' && g4.caixas.every(Boolean),
    `dois canhotos girados numa foto, lidos separados: valores=${JSON.stringify(g4.values)} lojas=${JSON.stringify(g4.fields.map(f => f.Estabelecimento))}; cada papel guarda a própria caixa (para a IA ler só ele)`);
  page = await open();
  const nota = await send(page, [cupomRede, printNota], 'auto');
  check(nota.values[0] === 'R$ 60,25' && /aviso de 10\/10\/2026 às 14:07$/.test(nota.fields[0]['Mesma compra'] || ''),
    `nota fiscal e aviso do banco da mesma compra ligados: "${nota.fields[0]['Mesma compra'] || ''}"`);
  await page.close();

  // 13. loja pelo CNPJ na Receita (serviço simulado); sem internet; serviço reserva; atividade sem categoria; a chave em Ajustes; o botão da Sefaz
  const chamadas = cnpj => consultas.filter(u => u.endsWith('/' + soNumeros(cnpj))).length;
  page = await open();
  const q1 = await send(page, [cupomLanche], 'auto');
  check(q1.fields[0].Estabelecimento === 'LANCHE DO ZE' && q1.fields[0]['Razão social'] === 'LANCHONETE EXEMPLO LTDA' && q1.fields[0].Categoria === 'Restaurante e lanchonete'
    && q1.fields[0].CNPJ === cnpjLanche && q1.values[0] === 'R$ 16,00' && chamadas(cnpjLanche) === 1 && consultas[consultas.length - 1].startsWith('https://minhareceita.org/'),
    `loja fora da base, pelo CNPJ na Receita: Estabelecimento=${q1.fields[0].Estabelecimento}, Razão social=${q1.fields[0]['Razão social']}, Categoria=${q1.fields[0].Categoria} (${chamadas(cnpjLanche)} consulta)`);
  await page.close();
  await context.setOffline(true);
  page = await open();
  const q2 = await send(page, [cupomLanche], 'auto');
  check(q2.fields[0].Estabelecimento === 'LANCHE DO ZE' && q2.fields[0].Categoria === 'Restaurante e lanchonete' && chamadas(cnpjLanche) === 1,
    `sem internet, a resposta guardada vale: Estabelecimento=${q2.fields[0].Estabelecimento}, Categoria=${q2.fields[0].Categoria}, sem consulta nova`);
  await page.close();
  await context.setOffline(false);
  receitaFora = true;
  page = await open();
  const q3 = await send(page, [cupomPadaria], 'auto');
  receitaFora = false;
  check(q3.fields[0].Estabelecimento === 'PANIFICADORA EXEMPLO LTDA' && !q3.fields[0]['Razão social'] && q3.fields[0].Categoria === 'Padaria' && chamadas(cnpjPadaria) === 2
    && consultas[consultas.length - 1].startsWith('https://brasilapi.com.br/'),
    `primeiro serviço fora do ar, o segundo responde; loja sem nome fantasia mostra a razão social: Estabelecimento=${q3.fields[0].Estabelecimento}, Categoria=${q3.fields[0].Categoria}`);
  await page.close();
  page = await open();
  const q3b = await send(page, [cupomBoteco], 'auto');
  check(q3b.fields[0].Estabelecimento === 'BOTECO DO ZE' && q3b.fields[0]['Razão social'] === 'FULANO COMERCIO DE BEBIDAS LTDA' && q3b.fields[0].Categoria === 'Restaurante e lanchonete',
    `sem nome fantasia registrado e com outro nome no papel, o nome do papel fica: Estabelecimento=${q3b.fields[0].Estabelecimento}, Razão social=${q3b.fields[0]['Razão social']}`);
  await page.close();
  page = await open();
  const q4 = await send(page, [cupomAgencia], 'auto');
  check(q4.fields[0].Estabelecimento === 'EXEMPLO AGENCIA' && q4.fields[0]['Razão social'] === 'FULANO EXEMPLO' && !q4.fields[0].Categoria && (q4.fields[0].Atividade || '').startsWith('Atividades de intermediação'),
    `atividade fora da tabela: sem categoria, com a descrição da Receita (Atividade="${(q4.fields[0].Atividade || '').slice(0, 40)}..."); MEI: o CPF mascarado sai da razão social ("${q4.fields[0]['Razão social']}")`);
  await page.click('.nav-tab-btn[data-tab="tab-settings"]');
  check(await page.isChecked('#chkConsultaCnpj'), 'em Ajustes, a consulta do CNPJ vem ligada');
  await page.uncheck('#chkConsultaCnpj');
  await page.close();
  page = await open();
  const q5 = await send(page, [cupomMercearia], 'auto');
  check(q5.fields[0].Estabelecimento === 'MERCEARIA EXEMPLO ME' && !q5.fields[0].Categoria && chamadas(cnpjMercearia) === 0,
    `com a consulta desligada, nada sai do aparelho: Estabelecimento=${q5.fields[0].Estabelecimento} (lido do papel), ${chamadas(cnpjMercearia)} consultas`);
  await page.click('.nav-tab-btn[data-tab="tab-settings"]');
  await page.check('#chkConsultaCnpj');
  await page.close();
  page = await open();
  const q6 = await send(page, [cupomMercearia], 'auto');
  check(q6.fields[0].Estabelecimento === 'MERCEARIA DA ESQUINA' && q6.fields[0].Categoria === 'Mercado' && chamadas(cnpjMercearia) === 1,
    `religada, a mesma loja é consultada: Estabelecimento=${q6.fields[0].Estabelecimento}, Categoria=${q6.fields[0].Categoria}`);
  await page.close();
  // o QR code de uma nota: o leitor de códigos é trocado por um que "lê" o endereço da Sefaz
  const qrSefaz = 'https://www.nfce.fazenda.sp.gov.br/qrcode?p=35261012345678000195650010000012341000012345|2|1|1|ABCDEF0123456789';
  page = await open();
  await page.evaluate(async url => { await Leitura.precisa('codigos'); Leitura.codigos.readCodes = async () => [{ format: 'QR_CODE', text: url }]; window.open = u => { window._aberto = u; }; }, qrSefaz);
  const q7 = await send(page, [cupomFoto], 'nfce');
  const sefaz = await page.evaluate(() => papers[0].result.sefaz);
  const botao = await page.$('#btnVerSefaz');
  if (botao) await botao.click();
  const aberto = await page.evaluate(() => window._aberto);
  check(sefaz === qrSefaz && botao !== null && aberto === qrSefaz && (q7.fields[0]['QR code'] || '') === qrSefaz,
    `nota com QR code da Sefaz: botão "Ver a nota no site da Sefaz" abre ${aberto ? aberto.split('?')[0] : 'nada'}`);
  const links = await page.evaluate(() => [Leitura.texto.linkSefaz('http://www.sefaz.rs.gov.br/NFCE/x?p=1'), Leitura.texto.linkSefaz('https://exemplo.com.br/gov.br/x'), Leitura.texto.linkSefaz('CFe35|1|2|3'),
    Leitura.texto.buildResult([{ text: 'LOJA\nVALOR TOTAL R$ 10,00', conf: 90, words: [], lines: [] }], 'nfce', [{ format: 'QR_CODE', text: 'https://golpe.exemplo.com/nota' }]).sefaz || null]);
  check(links[0] === 'http://www.sefaz.rs.gov.br/NFCE/x?p=1' && links[1] === null && links[2] === null && links[3] === null,
    'só endereço .gov.br vira botão: outro endereço impresso num papel não abre nada');
  await page.close();
  check(consultas.every(u => /^https:\/\/(minhareceita\.org|brasilapi\.com\.br\/api\/cnpj\/v1)\/\d{14}$/.test(u)), `nas consultas de CNPJ só o número da loja sai do aparelho (${consultas.length} consultas)`);

  // 16. modelos: documentos lidos por modelo, sem IA
  const infoModelo = pg => pg.evaluate(() => ({ tipo: papers[0].tipo, rotulo: document.getElementById('docTypeLabel').textContent, modelo: papers[0].result.modelo && { id: papers[0].result.modelo.modelo.id, conferido: papers[0].result.modelo.conferido, falhas: papers[0].result.modelo.falhas, divisao: papers[0].result.modelo.divisao }, itens: (papers[0].result.itens || []).length, classes: (papers[0].result.itens || []).map(i => i.classe || null), datas: (papers[0].result.itens || []).map(i => i.data), tabela: papers[0].result.tabela || null, falhas: Leitura.modelos.falhas() }));
  page = await open();
  const m1 = await send(page, [boletoEscola], 'auto');
  const i1 = await infoModelo(page), f16 = m1.fields[0];
  const recursos = await page.evaluate(() => performance.getEntriesByType('resource').map(e => ({ nome: e.name.replace(location.origin + '/', ''), kb: Math.round((e.transferSize || e.encodedBodySize || e.decodedBodySize || 0) / 1024) })));
  check(i1.tipo === 'boleto' && i1.modelo && i1.modelo.id === 'escola-boleto-matricula' && i1.modelo.conferido && m1.status === 'Lido pelo modelo "Boleto da matrícula (escola)": conferido'
    && f16.Valor === 'R$ 1.413,00' && f16['Valor bruto'] === 'R$ 1.534,00' && f16.Desconto === 'R$ 121,00' && f16.Vencimento === '30/10/2026' && f16.Aluno === 'ALUNO EXEMPLO' && f16.CNPJ === cnpjEscola
    && /^ASSOC EXEMPLO/.test(f16['Beneficiário'] || '') && /modelo "Boleto da matrícula \(escola\)" v1/.test(i1.rotulo),
    `boleto da matrícula lido pelo modelo: Valor=${f16.Valor} (bruto ${f16['Valor bruto']} − desconto ${f16.Desconto}, conferido), Vencimento=${f16.Vencimento} (coluna), Aluno=${f16.Aluno}; ${m1.status}`);
  const pesados = recursos.filter(r => /tesseract|traineddata/.test(r.nome));
  check(pesados.length === 0 && recursos.length > 0, `ler só arquivo não carrega o leitor de fotos: ${recursos.length} arquivos (${recursos.reduce((t, r) => t + r.kb, 0)} KB), nenhum do Tesseract${recursos.some(r => /pdfjs/.test(r.nome)) ? '; o pdf.js sim' : ''}`);
  await page.close();
  page = await open();
  const m2 = await send(page, [fgtsPdf], 'auto');
  const i2 = await infoModelo(page), f2 = m2.fields[0];
  check(i2.tipo === 'extrato' && i2.modelo && i2.modelo.id === 'fgts-extrato' && i2.modelo.conferido && f2.Empregador === 'EMPRESA EXEMPLO TECNOLOGIA LTDA' && f2.CNPJ === cnpjEscola && f2['Admissão'] === '01/03/2018'
    && f2.Afastamento === '30/06/2024' && f2.Valor === 'R$ 100.000,00' && f2['Atualizado em'] === '01/07/2026' && i2.itens === 3 && f2['Lançamentos'] === '3',
    `extrato do FGTS lido pelo modelo: empregador, CNPJ, admissão, afastamento, saldo=${f2.Valor}, ${i2.itens} lançamentos da tabela (o último bate com o saldo)`);
  await page.close();
  page = await open();
  const m3 = await send(page, [contratoPdf], 'auto');
  const i3 = await infoModelo(page), f3 = m3.fields[0];
  check(i3.tipo === 'contrato' && i3.modelo && i3.modelo.conferido && f3.Escola === 'ASSOCIAÇÃO EDUCACIONAL EXEMPLO' && f3['Ano letivo'] === '2027' && f3.Aluno === 'ANA TESTE EXEMPLO' && f3['Dia do vencimento'] === '10' && f3.Parcelas === '12'
    && i3.tabela && i3.tabela.length === 2 && i3.tabela[0].etapa === 'Educação Infantil' && i3.tabela[0].parcela === 2943 && i3.tabela[1].parcela === 3067 && i3.tabela[1].parcelas === '12',
    `contrato da escola lido pelo modelo: escola, ano ${f3['Ano letivo']}, aluno (o 1º "Nome Completo", nunca o pai), dia ${f3['Dia do vencimento']}, ${f3.Parcelas} parcelas, tabela de etapas com ${i3.tabela && i3.tabela.length} linhas`);
  await page.close();
  page = await open();
  const m4 = await send(page, [boletoMudado], 'auto');
  const i4 = await infoModelo(page), chips16 = await page.$$eval('.valor-chip', e => e.map(x => x.textContent));
  const toasts16 = pg => pg.$$eval('#toastContainer > *', t => t.map(x => x.textContent));
  const toast16 = (await toasts16(page)).find(t => /mudado de formato/.test(t)) || '';
  check(i4.modelo && !i4.modelo.conferido && /não dá o valor a pagar/.test(i4.modelo.falhas[0]) && m4.values[0] === '' && chips16.includes('R$ 1.400,00') && /mudado de formato/.test(toast16) && i4.falhas['escola-boleto-matricula'] === 1,
    `boleto com a conta que não fecha: aviso "${toast16.slice(0, 60)}...", valor vazio com a opção R$ 1.400,00 para conferir, falha contada no aparelho`);
  await page.close();
  page = await open();
  await page.evaluate(() => Leitura.modelos.adicionar({ id: 'meu-boleto', versao: 1, tipo: 'boleto', nome: { pt: 'Meu boleto (ensinado)' }, sinais: ['PARCELA DA ANUIDADE', 'VALOR A PAGAR', 'VENCIMENTO'],
    campos: { Apelido: { ancora: '^ALUNO', onde: 'mesma-linha', pega: 'regex:^\\s*(\\S+)' }, Valor: { ancora: 'PARCELA DA ANUIDADE', onde: 'linha-abaixo', pega: 'dinheiro', indice: 2 } }, vitais: ['Valor'] }));
  const m5 = await send(page, [boletoEscola], 'auto');
  const i5 = await infoModelo(page);
  const esq = await page.evaluate(() => Leitura.esqueleto('Aluno JOAO DA SILVA Matricula 12345678\nCPF: 123.456.789-00 email: fulano@exemplo.com\nValor a Pagar R$ 1.413,00'));
  await page.evaluate(() => Leitura.modelos.remover('meu-boleto'));
  const depoisRemover = await page.evaluate(() => Leitura.modelos.lista().some(m => m.id === 'meu-boleto'));
  check(i5.modelo && i5.modelo.id === 'meu-boleto' && m5.fields[0].Apelido === 'ALUNO' && m5.values[0] === 'R$ 1.413,00' && !depoisRemover,
    `modelo ensinado no aparelho tem preferência sobre o do catálogo (${i5.modelo && i5.modelo.id}) e some ao ser removido`);
  check(esq === 'Aluno XXXX XX XXXXX Matricula 00000000\nCPF: 000.000.000-00 email: XXX@XXX.XXX\nValor a Pagar R$ 0.000,00',
    `esqueleto: dígitos viram 0, nomes e e-mails viram X, os rótulos ficam ("${esq.split('\n')[0]}")`);
  await page.close();
  page = await open();
  const mPorto = await send(page, [portoFatura], 'auto');
  const iPorto = await infoModelo(page), fPorto = mPorto.fields[0], divPorto = (iPorto.modelo && iPorto.modelo.divisao) || {};
  check(iPorto.tipo === 'fatura' && iPorto.modelo && iPorto.modelo.id === 'porto-fatura-cartao' && iPorto.modelo.conferido && mPorto.values[0] === 'R$ 5.240,00' && fPorto.Vencimento === '15/01/2027'
    && fPorto['Saldo anterior'] === 'R$ 5.100,00' && fPorto['Pagamento mínimo'] === 'R$ 1.000,00' && fPorto['Cartão (final)'] === '123' && fPorto['Fechamento da próxima fatura'] === '27/01/2027'
    && iPorto.itens === 10 && iPorto.datas[0] === '30/11/2026' && iPorto.datas[9] === '15/12/2026' && iPorto.classes.filter(c => c === 'consorcio').length === 7
    && iPorto.classes[0] === 'anuidade' && iPorto.classes[8] === 'seguro' && iPorto.classes[9] === 'pagamento' && divPorto.consorcio && divPorto.consorcio.total === 4900 && divPorto.consorcio.quantos === 7 && divPorto.pagamento.total === -5100
    && /modelo "Fatura do cartão Porto" v1/.test(iPorto.rotulo),
    `fatura do cartão Porto lida pelo modelo: total ${mPorto.values[0]} (saldo anterior − pagamentos + despesas; as compras somam as despesas), vencimento ${fPorto.Vencimento}, ${iPorto.itens} lançamentos com o ano completado (${iPorto.datas[0]}), divisão: ${divPorto.consorcio && divPorto.consorcio.quantos} cartas de consórcio (R$ ${divPorto.consorcio && divPorto.consorcio.total}), anuidade, seguro, pagamento`);
  await page.close();

  // 15. cupom: a linha dos impostos nunca vira o valor; ano velho demais; leitura que não cancela
  page = await open();
  const imp = await send(page, [cupomImpostos], 'auto');
  const chipsImp = await page.$$eval('.valor-chip', e => e.map(x => x.textContent));
  check(imp.values[0] === '' && !chipsImp.some(c => /9,06/.test(c)) && imp.status === 'Valor não lido',
    `cupom com os totais ilegíveis: o "R$ 9,06" da linha dos impostos não vira o valor nem opção (Valor="${imp.values[0]}", ${imp.status})`);
  await page.close();
  page = await open();
  const velho = await send(page, [canhotoVelho], 'auto');
  check(velho.values[0] === 'R$ 36,00' && !velho.fields[0].Data && velho.fields[0].Hora === '14:07', `comprovante com ano 2006 (lido errado): a data fica vazia, o resto segue (Valor=${velho.values[0]}, Data="${velho.fields[0].Data || ''}")`);
  await page.close();
  page = await open();
  const impC = await send(page, [canhotoImpostos], 'auto');
  const chipsImpC = await page.$$eval('.valor-chip', e => e.map(x => x.textContent));
  check(impC.values[0] === '' && !chipsImpC.some(c => /6,53/.test(c)),
    `canhoto com o total ilegível: a linha dos tributos ("Triputacao aprox. R$6.53", Lei 12.741) não vira valor nem opção (Valor="${impC.values[0]}", opções=${chipsImpC.join('|') || 'nenhuma'})`);
  await page.close();
  const trabalhoGuardado = pg => pg.evaluate(() => new Promise(ok => { const r = indexedDB.open('leitor-ocr', 1); r.onupgradeneeded = () => r.result.createObjectStore('trabalho'); r.onsuccess = () => { const q = r.result.transaction('trabalho').objectStore('trabalho').get('atual'); q.onsuccess = () => ok(q.result ? { estado: q.result.estado, papeis: (q.result.papeis || []).length } : null); q.onerror = () => ok(null); }; r.onerror = () => ok(null); }));
  page = await open();
  await page.evaluate(() => { localStorage.removeItem('wl:pedido'); localStorage.removeItem('wl:solto'); });
  await page.setInputFiles('#fileInputGallery', [grandeInclinado]);
  await page.waitForSelector('#docTypeDialog[open]', { timeout: 60000 });
  await page.click('#docTypeDialog button[data-tipo="cartao"]');
  await page.waitForFunction(() => document.getElementById('ocrProgressWrap').style.display === 'flex' && document.getElementById('ocrPercentText').textContent !== '10%', null, { timeout: 120000 });
  await page.click('.nav-tab-btn[data-tab="tab-history"]');
  // a pílula aparece logo depois do toque na aba (setTimeout 0 no app): esperar por ela, não olhar no mesmo instante
  await page.waitForSelector('#pilulaLeitura:not([hidden])', { timeout: 500 }).catch(() => {});
  const pilula = await page.$eval('#pilulaLeitura', e => ({ visivel: !e.hidden, texto: e.textContent }));
  const guardadoNoMeio = await trabalhoGuardado(page);
  await page.evaluate(() => sessionStorage.setItem('teste:manterTrabalho', '1'));
  await page.reload();
  const r15 = await readTabs(page);
  check(pilula.visivel && /Lendo|papel|%/.test(pilula.texto) && guardadoNoMeio && guardadoNoMeio.estado === 'lendo' && r15.values[0] === 'R$ 36,00',
    `página recarregada no meio da leitura: o trabalho estava guardado (${guardadoNoMeio && guardadoNoMeio.estado}), a pílula aparecia em outra aba ("${pilula.texto}") e a leitura continuou sozinha até o fim (Valor=${r15.values[0]})`);
  const prontoGuardado = await trabalhoGuardado(page);
  await page.fill('#fieldsListContainer .field-row:has(.fld-key[value="Estabelecimento"]) .fld-val', 'MEU BAR');
  await page.evaluate(() => stashEdits());
  await page.waitForTimeout(300);
  const t15 = Date.now();
  await page.reload();
  const r15b = await readTabs(page);
  const wl = await page.evaluate(() => [+(localStorage.getItem('wl:pedido') || 0), +(localStorage.getItem('wl:solto') || 0)]);
  check(prontoGuardado && prontoGuardado.estado === 'pronto' && prontoGuardado.papeis === 1 && r15b.values[0] === 'R$ 36,00' && r15b.fields[0].Estabelecimento === 'MEU BAR' && Date.now() - t15 < 15000,
    `página recarregada depois de pronta: o resultado e o que a pessoa digitou voltam na hora, sem ler de novo (${((Date.now() - t15) / 1000).toFixed(1)}s; Estabelecimento=${r15b.fields[0].Estabelecimento})`);
  check(wl[0] >= 1 && wl[1] >= 1 && wl[0] >= wl[1], `a tela é segurada acesa enquanto lê e solta no fim (${wl[0]} pedidos, ${wl[1]} liberações)`);
  await page.click('#btnDiscardReceipt');
  await page.waitForTimeout(300);
  check((await trabalhoGuardado(page)) === null, 'descartar apaga o trabalho guardado');
  await page.close();

  // 14. ler com IA (nível C), com as IAs simuladas
  const camposIA = pg => pg.$$eval('#fieldsListContainer .field-row', rows => rows.map(r => ({ key: r.querySelector('.fld-key').value, val: r.querySelector('.fld-val').value, ia: r.classList.contains('field-ia') })));
  const toasts = pg => pg.$$eval('#toastContainer > *', t => t.map(x => x.textContent));
  page = await open();
  const i0IA14 = await send(page, [semValor], 'cartao');
  check(i0IA14.values[0] === '' && await page.$('#btnLerIA') === null && await page.$$eval('#iaProvedores .ia-prov', e => e.length) === 2,
    `canhoto sem o valor impresso fica com o valor vazio (${i0IA14.status}); sem chave, o botão "Ler com IA" não aparece; Ajustes mostra os 2 provedores`);
  await page.click('.nav-tab-btn[data-tab="tab-settings"]');
  await page.fill('.ia-prov[data-prov="gemini"] .ia-chave', 'chave-errada');
  await page.click('.ia-prov[data-prov="gemini"] button[data-acao="salvar"]');
  await page.waitForFunction(() => /não parece uma chave/.test(document.querySelector('.ia-prov[data-prov="gemini"] .ia-prov-msg').textContent));
  await page.fill('.ia-prov[data-prov="gemini"] .ia-chave', 'AIzaTESTE1234567890abcdefghij');
  await page.click('.ia-prov[data-prov="gemini"] button[data-acao="salvar"]');
  // a primeira chave: o cofre pede para a pessoa criar o PIN que tranca as chaves
  const criarIA14 = await janelaCofre(page);
  await page.waitForFunction(() => document.querySelector('.ia-prov[data-prov="gemini"] .ia-prov-status').textContent.includes('guardada'));
  const cofreIA14 = await estadoCofre(page), abertoIA14 = await guardadoAberto(page);
  check(pedidosIA.filter(p => p.o === 'lista').length === 1 && /Proteger as chaves de IA/.test(criarIA14) && /guardar a chave/i.test(criarIA14) && cofreIA14.cofre && cofreIA14.nomes === 'ia:gemini' && cofreIA14.modelos === JSON.stringify({ gemini: 'gemini-3.1-flash' }),
    `chave com formato errado é recusada sem sair do aparelho; a certa é testada na lista de modelos e guardada no cofre comum dos apps SolverONE, com um PIN criado na hora (modelo ${JSON.parse(cofreIA14.modelos || '{}').gemini}; no cofre: ${cofreIA14.nomes})`);
  check(cofreIA14.aberta === null && !abertoIA14.includes('AIzaTESTE1234567890abcdefghij') && !abertoIA14.includes(PIN), 'a chave e o PIN não ficam em texto aberto em lugar nenhum do navegador');
  await page.close();
  // com chave guardada, o app pede o PIN ao abrir; "Agora não" deixa usar o app com o cofre trancado
  page = await open();
  const abrirIA14 = await janelaCofre(page, true);
  await send(page, [semValor], 'cartao');
  await page.click('#btnLerIA');
  await page.waitForSelector('#iaDialog[open]');
  const avisoIA14 = await page.$eval('#iaDialogText', e => e.textContent);
  await page.check('#chkIaNaoPerguntar');
  await page.click('#btnIaSim');
  // a IA precisa da chave: o cofre pede o PIN de novo; "Agora não" = nada sai, e o app explica
  const usarIA14 = await janelaCofre(page, true);
  await page.waitForFunction(() => [...document.querySelectorAll('#toastContainer > *')].some(t => /cofre/i.test(t.textContent)), null, { timeout: 30000 });
  const trancadoIA14 = (await toasts(page)).find(t => /cofre/i.test(t)) || '';
  check(/Abrir o cofre de chaves/.test(abrirIA14) && /Leitor/.test(abrirIA14) && /Abrir o cofre de chaves/.test(usarIA14) && /trancad/i.test(trancadoIA14) && pedidosIA.filter(p => p.o === 'leitura').length === 0 && await page.$('#btnLerIA') !== null,
    `com chave guardada, o app pede o PIN ao abrir; com "Agora não" o app funciona trancado, e a IA sem o PIN não manda nada: "${trancadoIA14.slice(0, 80)}"`);
  // de novo, agora com o PIN: a leitura sai com a chave guardada
  await page.click('#btnLerIA');
  await janelaCofre(page);
  await page.waitForSelector('#btnUsarValorIA', { timeout: 30000 });
  const depIA14 = await camposIA(page);
  const leitura1IA14 = pedidosIA.filter(p => p.o === 'leitura');
  const soFotoIA14 = leitura1IA14.length === 1 && leitura1IA14[0].chave === 'AIzaTESTE1234567890abcdefghij' && leitura1IA14[0].partes.join(',') === 'texto,image/jpeg' && !/leitor_|dgo:|BAR EXEMPLO|654321/.test(leitura1IA14[0].corpo.replace(/"data":"[^"]*"/, ''));
  check(/vai para Google/.test(avisoIA14) && soFotoIA14 && depIA14.find(f => f.key === 'Valor').val === '' && depIA14.find(f => f.key === 'Bandeira' && f.ia && f.val === 'MASTERCARD') && depIA14.find(f => f.key === 'Cartão' && f.ia && f.val === 'final 1234'),
    `o botão pede confirmação ("${avisoIA14.slice(0, 60)}..."); só a foto e o pedido saem; a IA preenche o que faltava, marcado; o valor NÃO entra sozinho`);
  await page.click('#btnUsarValorIA');
  const dep2IA14 = await camposIA(page);
  check(dep2IA14.find(f => f.key === 'Valor').val === 'R$ 36,00' && dep2IA14.find(f => f.key === 'Valor').ia && await page.$('#btnUsarValorIA') === null && await page.evaluate(() => localStorage.getItem('leitor_ia_avisado')) === '"sim"',
    `um toque em "Usar R$ 36,00" preenche o valor, marcado como lido pela IA; "não perguntar de novo" fica guardado`);
  await page.close();
  // saúde sempre pergunta, mesmo depois de "não perguntar de novo"; "Agora não" não manda nada
  page = await open();
  await janelaCofre(page);
  // o tipo de saúde fica em "Outros tipos de documento", recolhido
  await page.setInputFiles('#fileInputGallery', [semValor]);
  await page.waitForSelector('#docTypeDialog[open]', { timeout: 60000 });
  await page.click('#docTypeDialog .doc-type-more summary');
  await page.click('#docTypeDialog button[data-tipo="receita-medica"]');
  await readTabs(page);
  const antesSaudeIA14 = pedidosIA.length;
  await page.click('#btnLerIA');
  await page.waitForSelector('#iaDialog[open]');
  const avisoSaudeIA14 = await page.$eval('#iaDialogText', e => e.textContent), lembrarIA14 = await page.$eval('#iaDialogLembrar', e => e.style.display);
  await page.click('#btnIaNao');
  await page.waitForFunction(() => !document.getElementById('iaDialog').open);
  check(/de saúde/.test(avisoSaudeIA14) && lembrarIA14 === 'none' && pedidosIA.length === antesSaudeIA14, `documento de saúde sempre pergunta (sem "não perguntar de novo"); "Agora não" não manda nada`);
  await page.close();
  // a cota acabou: avisoIA14 em linguagem simples, nada quebra
  iaFora = 429;
  page = await open();
  await janelaCofre(page);
  await send(page, [semValor], 'cartao');
  await page.click('#btnLerIA');
  await page.waitForFunction(() => [...document.querySelectorAll('#toastContainer > *')].some(t => /cota/.test(t.textContent)), null, { timeout: 30000 });
  check((await toasts(page)).some(t => /cota|crédito/.test(t)) && await page.$('#btnLerIA') !== null, `cota esgotada: aviso "${(await toasts(page)).find(t => /cota/.test(t)).slice(0, 70)}" e o botão continua para tentar depois`);
  iaFora = 0;
  await page.close();
  // "usar a IA sozinho": o canhoto sem valor vai para a IA sem perguntar
  page = await open();
  await janelaCofre(page);
  await page.click('.nav-tab-btn[data-tab="tab-settings"]');
  await page.check('#chkIaSozinha');
  await page.click('.nav-tab-btn[data-tab="tab-capture"]');
  await send(page, [semValor], 'cartao');
  await page.waitForSelector('#btnUsarValorIA', { timeout: 30000 });
  check(!(await page.$eval('#iaDialog', d => d.open)) && (await camposIA(page)).find(f => f.key === 'Bandeira' && f.ia), `com "usar a IA sozinho" ligado, o canhoto sem valor vai para a IA sem perguntar e volta com a sugestão`);
  await page.close();
  // "usar a IA sozinho" com o cofre trancado e dois canhotos sem valor: o PIN é pedido uma vez só; com "Agora não",
  // nada sai e os canhotos ficam como o aparelho leu
  page = await open();
  await janelaCofre(page, true);
  const antesTrancadoIA14 = pedidosIA.length;
  // (a janela do PIN aparece assim que os dois são lidos: as abas só são conferidas depois dela)
  await page.setInputFiles('#fileInputGallery', [semValor, semValor2]);
  await page.waitForSelector('#docTypeDialog[open]', { timeout: 60000 });
  await page.click('#docTypeDialog button[data-tipo="cartao"]');
  await janelaCofre(page, true);
  const doisIA14 = await readTabs(page);
  await page.waitForFunction(() => [...document.querySelectorAll('#toastContainer > *')].some(t => /cofre/i.test(t.textContent)), null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  check(doisIA14.tabs.length === 2 && await page.$('#solver-cofre') === null && pedidosIA.length === antesTrancadoIA14 && await page.$('#btnUsarValorIA') === null,
    `"usar a IA sozinho" com o cofre trancado: o PIN é pedido uma vez só para os ${doisIA14.tabs.length} canhotos; com "Agora não", nada sai do aparelho`);
  await page.click('.nav-tab-btn[data-tab="tab-settings"]');
  await page.uncheck('#chkIaSozinha');
  // a chave do Claude: cabeçalhos certos, resposta com cerca de código, "usar esta" e apagar. Guardar uma chave
  // com o cofre trancado pede o PIN
  await page.fill('.ia-prov[data-prov="anthropic"] .ia-chave', 'sk-ant-teste-1234567890abcdef');
  await page.click('.ia-prov[data-prov="anthropic"] button[data-acao="salvar"]');
  await janelaCofre(page);
  await page.waitForFunction(() => document.querySelector('.ia-prov[data-prov="anthropic"] .ia-prov-status').textContent.includes('guardada'));
  await page.check('input[name="iaUsar"][value="anthropic"]');
  await page.close();
  page = await open();
  await janelaCofre(page);
  await send(page, [semValor], 'cartao');
  await page.click('#btnLerIA');
  await page.waitForSelector('#btnUsarValorIA', { timeout: 30000 });
  const claudeIA14 = pedidosIA.filter(p => p.quem === 'anthropic');
  check(claudeIA14.length === 2 && claudeIA14[1].modelo === 'claude-sonnet-5' && claudeIA14[1].chave === 'sk-ant-teste-1234567890abcdef' && claudeIA14[1].versao === '2023-06-01' && claudeIA14[1].navegador === 'true'
    && claudeIA14[1].partes.join(',') === 'image/jpeg,text' && /Claude/.test(await page.$eval('.ia-resumo', e => e.textContent)),
    `Claude: chave testada, modelo ${claudeIA14[1] && claudeIA14[1].modelo}, cabeçalhos do navegador, só foto e pedido; a resposta com cerca de código é entendida (${JSON.stringify(claudeIA14.map(c => Object.assign({}, c, { corpo: undefined })))})`);
  await page.click('.nav-tab-btn[data-tab="tab-settings"]');
  const semChaveIA14 = prov => page.waitForFunction(p => document.querySelector(`.ia-prov[data-prov="${p}"] .ia-prov-status`).textContent === 'sem chave', prov, { timeout: 30000 });
  await page.click('.ia-prov[data-prov="anthropic"] button[data-acao="apagar"]');
  await semChaveIA14('anthropic');
  await page.click('.ia-prov[data-prov="gemini"] button[data-acao="apagar"]');
  await semChaveIA14('gemini');
  const cofreFimIA14 = await estadoCofre(page);
  check(cofreFimIA14.nomes === '' && cofreFimIA14.aberta === null && cofreFimIA14.modelos === '{}' && cofreFimIA14.status === 'gemini:sem chave,anthropic:sem chave', `apagar as chaves limpa o cofre e os modelos (${JSON.stringify(cofreFimIA14)})`);
  // quem já tinha chave guardada por uma versão antiga (em texto aberto) e nunca criou o cofre: a chave continua
  // valendo; ao abrir, o cofre se oferece para protegê-la; no primeiro uso a pessoa cria o PIN e a chave entra no cofre
  await page.evaluate(async () => {
    await SolverCofre.apagarCofre();
    localStorage.setItem('dgo:global:chaves-ia', JSON.stringify({ gemini: 'AIzaANTIGA1234567890abcdefghij', anthropic: 'sk-ant-antiga-1234567890abcdef' }));
  });
  await page.close();
  page = await open();
  const ofertaAntigaIA14 = await janelaCofre(page, true);
  const antesAntigaIA14 = await estadoCofre(page), leiturasAntesIA14 = pedidosIA.filter(p => p.o === 'leitura').length;
  await send(page, [semValor], 'cartao');
  await page.click('#btnLerIA');
  const criarAntigaIA14 = await janelaCofre(page);
  await page.waitForSelector('#btnUsarValorIA', { timeout: 30000 });
  const leituraAntigaIA14 = pedidosIA.filter(p => p.o === 'leitura').slice(leiturasAntesIA14), depoisAntigaIA14 = await estadoCofre(page);
  check(/Proteger as chaves de IA/.test(ofertaAntigaIA14) && antesAntigaIA14.status === 'gemini:guardada,anthropic:guardada' && !antesAntigaIA14.cofre && /Proteger as chaves de IA/.test(criarAntigaIA14)
    && leituraAntigaIA14.length === 1 && leituraAntigaIA14[0].quem === 'anthropic' && leituraAntigaIA14[0].chave === 'sk-ant-antiga-1234567890abcdef' && depoisAntigaIA14.nomes === 'ia:anthropic,ia:gemini',
    `chave guardada por uma versão antiga continua valendo: o app mostra "chave guardada", pede para criar o PIN no primeiro uso, lê com ela (${leituraAntigaIA14.map(l => l.quem).join()}) e põe as duas no cofre (${depoisAntigaIA14.nomes})`);
  // apagar tira do cofre e da cópia antiga: a chave apagada não volta, nem com o cofre trancado; a outra fica
  await page.click('.nav-tab-btn[data-tab="tab-settings"]');
  await page.click('.ia-prov[data-prov="gemini"] button[data-acao="apagar"]');
  await semChaveIA14('gemini');
  const umaIA14 = await estadoCofre(page), abertoUmaIA14 = await guardadoAberto(page);
  await page.close();
  page = await open();
  await janelaCofre(page, true);
  const trancadaUmaIA14 = await estadoCofre(page);
  await page.click('.nav-tab-btn[data-tab="tab-settings"]');
  await page.click('.ia-prov[data-prov="anthropic"] button[data-acao="apagar"]');
  await janelaCofre(page);
  await semChaveIA14('anthropic');
  const nenhumaIA14 = await estadoCofre(page), abertoNenhumaIA14 = await guardadoAberto(page);
  check(umaIA14.nomes === 'ia:anthropic' && umaIA14.status === 'gemini:sem chave,anthropic:guardada' && !abertoUmaIA14.includes('AIzaANTIGA') && trancadaUmaIA14.status === 'gemini:sem chave,anthropic:guardada'
    && nenhumaIA14.nomes === '' && nenhumaIA14.aberta === null && nenhumaIA14.status === 'gemini:sem chave,anthropic:sem chave' && !abertoNenhumaIA14.includes('sk-ant-antiga'),
    'apagar uma chave tira do cofre e da cópia antiga em texto aberto: ela não volta ao reabrir o app, e a outra chave continua guardada; apagar com o cofre trancado pede o PIN');
  await page.close();
  // chave deixada por OUTRO app antigo, no outro lugar em texto aberto que o cofre conhece ('dgo:global:ia'): apagar
  // tira a chave de lá também (o resto do que o outro app guardou fica) e ela não volta ao reabrir
  const abertaEm = (pg, k) => pg.evaluate(k => localStorage.getItem(k), k);
  const janelaSeVier = async pg => { if (await pg.waitForSelector('#solver-cofre input[type=password]', { timeout: 4000 }).then(() => true, () => false)) { await janelaCofre(pg, true); return true; } return false; };
  page = await open();
  await page.evaluate(async () => {
    await SolverCofre.apagarCofre();
    localStorage.setItem('dgo:global:ia', JSON.stringify({ provedor: 'gemini', chaves: { gemini: 'AIzaOUTROAPP234567890abcdefghij' } }));
  });
  await page.close();
  page = await open();
  await janelaCofre(page, true);
  const antesOutroIA14 = await estadoCofre(page);
  await page.click('.nav-tab-btn[data-tab="tab-settings"]');
  await page.click('.ia-prov[data-prov="gemini"] button[data-acao="apagar"]');
  await semChaveIA14('gemini').catch(() => {});
  const depoisOutroIA14 = await estadoCofre(page), restoOutroIA14 = await abertaEm(page, 'dgo:global:ia');
  await page.close();
  page = await open();
  const voltouOutroIA14 = await janelaSeVier(page), reabertoOutroIA14 = await estadoCofre(page);
  check(antesOutroIA14.status === 'gemini:guardada,anthropic:sem chave' && depoisOutroIA14.status === 'gemini:sem chave,anthropic:sem chave' && restoOutroIA14 === JSON.stringify({ provedor: 'gemini', chaves: {} })
    && !voltouOutroIA14 && reabertoOutroIA14.status === 'gemini:sem chave,anthropic:sem chave',
    `chave deixada por outro app antigo em texto aberto: apagar tira a chave de lá também (fica só o resto: ${restoOutroIA14}) e ela não volta ao reabrir (${reabertoOutroIA14.status})`);
  // quem veio de uma versão antiga e criou o PIN: a chave está no cofre, mas a cópia antiga em texto aberto fica
  // (outros apps antigos ainda a usam). O quadro avisa e oferece tirar a cópia; a chave continua no cofre
  await page.evaluate(() => { localStorage.removeItem('dgo:global:ia'); localStorage.setItem('dgo:global:chaves-ia', JSON.stringify({ gemini: 'AIzaANTIGA1234567890abcdefghij', anthropic: 'sk-ant-antiga-1234567890abcdef' })); });
  await page.close();
  page = await open();
  await janelaCofre(page);
  await page.waitForFunction(() => SolverCofre.nomes().length === 2, null, { timeout: 30000 });
  await page.click('.nav-tab-btn[data-tab="tab-settings"]');
  const avisosIA14 = () => page.$$eval('#iaProvedores .ia-prov', els => els.map(e => e.dataset.prov + ':' + (e.querySelector('.ia-prov-copia') ? 'avisa' : 'não avisa')).join());
  await page.waitForFunction(() => document.querySelectorAll('#iaProvedores .ia-prov-copia').length === 2, null, { timeout: 5000 }).catch(() => {});
  const avisoAntesIA14 = await avisosIA14(), textoAvisoIA14 = await page.$eval('#iaProvedores', e => (e.querySelector('.ia-prov-copia') || { textContent: '' }).textContent);
  const tirarIA14 = await page.$('.ia-prov[data-prov="gemini"] button[data-acao="tirar-copia"]');
  if (tirarIA14) { await tirarIA14.click(); await page.waitForFunction(() => !document.querySelector('.ia-prov[data-prov="gemini"] .ia-prov-copia'), null, { timeout: 5000 }).catch(() => {}); }
  const avisoDepoisIA14 = await avisosIA14(), cofreTirouIA14 = await estadoCofre(page);
  check(avisoAntesIA14 === 'gemini:avisa,anthropic:avisa' && /fora do cofre/.test(textoAvisoIA14) && /pedir a chave de novo/.test(textoAvisoIA14) && avisoDepoisIA14 === 'gemini:não avisa,anthropic:avisa'
    && cofreTirouIA14.aberta === JSON.stringify({ anthropic: 'sk-ant-antiga-1234567890abcdef' }) && cofreTirouIA14.nomes === 'ia:anthropic,ia:gemini' && cofreTirouIA14.status === 'gemini:guardada,anthropic:guardada',
    `cópia antiga da chave fora do cofre: o quadro avisa (${avisoAntesIA14}) e oferece tirar; tirada a do Gemini, a chave continua no cofre e a do outro provedor fica como estava (${avisoDepoisIA14}; no cofre: ${cofreTirouIA14.nomes})`);
  // guardar uma chave nova (por quem usa o motor: Leitura.ia.guardarChave) não deixa a chave velha em texto aberto
  await page.evaluate(() => Leitura.ia.guardarChave('anthropic', 'sk-ant-nova-1234567890abcdefgh'));
  const cofreNovaIA14 = await estadoCofre(page), abertoNovaIA14 = await guardadoAberto(page);
  check(cofreNovaIA14.aberta === null && cofreNovaIA14.nomes === 'ia:anthropic,ia:gemini' && !abertoNovaIA14.includes('sk-ant-antiga') && !abertoNovaIA14.includes('sk-ant-nova'),
    'guardar uma chave nova tira a cópia velha em texto aberto daquele provedor: a nova fica só no cofre');
  // o cofre mudou por fora (outro app SolverONE, outra aba): o quadro de Ajustes acompanha, sem apagar o que a
  // pessoa está digitando no campo da chave
  await page.evaluate(() => SolverCofre.apagar('ia:gemini'));
  const acompanhouIA14 = await semChaveIA14('gemini').then(() => true, () => false);
  if (acompanhouIA14) await page.fill('.ia-prov[data-prov="gemini"] .ia-chave', 'AIzaDIGITANDO');
  await page.evaluate(() => SolverCofre.gravar('ia:groq', 'chave-de-outro-app-1234567890'));
  await page.waitForTimeout(300);
  const digitadoIA14 = acompanhouIA14 ? await page.inputValue('.ia-prov[data-prov="gemini"] .ia-chave') : '';
  check(acompanhouIA14 && digitadoIA14 === 'AIzaDIGITANDO', `o quadro de Ajustes acompanha o cofre mudado por fora (${acompanhouIA14 ? 'acompanhou' : 'ficou parado'}) e não apaga o que a pessoa está digitando ("${digitadoIA14}")`);
  // falha do cofre que não é PIN (navegador sem espaço): a mensagem não manda digitar o PIN
  const falhaCofreIA14 = await page.evaluate(async () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === 'dgo:global:cofre') throw new DOMException('sem espaço', 'QuotaExceededError'); return original.call(this, k, v); };
    try { await Leitura.ia.guardarChave('gemini', 'AIzaNOVA1234567890abcdefghijkl'); return 'guardou'; }
    catch (e) { return Leitura.ia.explicar(e); }
    finally { Storage.prototype.setItem = original; }
  });
  check(/Não deu para/.test(falhaCofreIA14) && !/trancado|PIN/.test(falhaCofreIA14), `quando o cofre falha por outro motivo (navegador sem espaço), o aviso não manda digitar o PIN: "${falhaCofreIA14.slice(0, 90)}"`);
  // deixa o navegador sem cofre e sem chave para os testes seguintes
  await page.evaluate(async () => { await SolverCofre.apagarCofre(); localStorage.removeItem('dgo:global:chaves-ia'); localStorage.removeItem('dgo:global:ia-modelos'); });
  await page.close();

  // 16. Cartão de crédito pela câmera (leitores/cartao-plastico.js), com números de teste públicos das
  // bandeiras: só o final, a bandeira, o nome e a validade saem; o número inteiro não aparece na tela, no
  // aparelho (localStorage, trabalho guardado) nem no console; o caminho comum também esconde o número
  const numerosCartao = ['4111111111111111', '5555555555554444', '6362970000457013'];
  const temNumero = txt => numerosCartao.some(n => String(txt || '').replace(/[^0-9]/g, '').includes(n));
  page = await open();
  const logsCartao = [];
  page.on('console', m => logsCartao.push(m.text()));
  const lidoVisa = await page.evaluate(async b64 => Leitura.lerCartao(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/png' })), fs.readFileSync(cartaoVisa).toString('base64'));
  check(lidoVisa && lidoVisa.final === '1111' && lidoVisa.bandeira === 'Visa' && lidoVisa.nome === 'FULANO DE TAL' && lidoVisa.validade === '08/29' && lidoVisa.conferido === true
    && Object.keys(lidoVisa).sort().join(',') === 'bandeira,conferido,emissor,final,nome,validade,virtual' && lidoVisa.virtual === null && !temNumero(JSON.stringify(lidoVisa)),
    `cartão Visa de teste: só final, bandeira, nome, validade, emissor, conferido e virtual (${JSON.stringify(lidoVisa)})`);
  // pela tela: botão "Ler cartão", cartão escuro de cabeça para baixo
  await page.setInputFiles('#fileInputCartao', [cartaoMaster]);
  await page.waitForFunction(() => /Número/.test(document.getElementById('cartaoResultado').textContent), null, { timeout: 120000 });
  const telaCartao = await page.$eval('#cartaoResultado', e => e.textContent);
  const guardadoCartao = await page.evaluate(() => new Promise(ok => {
    const tudo = Object.keys(localStorage).map(k => k + '=' + localStorage.getItem(k)).join('\n');
    const r = indexedDB.open('leitor-ocr', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('trabalho');
    r.onsuccess = () => { const q = r.result.transaction('trabalho').objectStore('trabalho').get('atual'); q.onsuccess = () => ok({ tudo, trabalho: q.result || null }); q.onerror = () => ok({ tudo, trabalho: null }); };
    r.onerror = () => ok({ tudo, trabalho: null });
  }));
  check(/•••• 4444 ✓/.test(telaCartao) && /Mastercard/.test(telaCartao) && /MARIA EXEMPLO SILVA/.test(telaCartao) && /11\/30/.test(telaCartao) && !temNumero(telaCartao)
    && !temNumero(guardadoCartao.tudo) && guardadoCartao.trabalho === null && !logsCartao.some(temNumero),
    `cartão escuro de cabeça para baixo pela tela: "${telaCartao}"; nada guardado no aparelho (trabalho: ${guardadoCartao.trabalho ? 'sim' : 'não'}) e nada no console`);
  const lerArquivoCartao = f => page.evaluate(async b64 => Leitura.lerCartao(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/png' })), fs.readFileSync(f).toString('base64'));
  const lidoEsc = await lerArquivoCartao(printEscondido), lidoLista = await lerArquivoCartao(printLista);
  check(lidoEsc && lidoEsc.final === null && lidoEsc.conferido === false && lidoEsc.virtual === 'temporario' && lidoEsc.validade === '11/30' && lidoEsc.nome === 'MARIA EXEMPLO SILVA'
    && lidoLista && lidoLista.final === '7013' && lidoLista.conferido === true && lidoLista.bandeira === 'Elo' && lidoLista.virtual === 'virtual' && lidoLista.validade === '03/28'
    && !temNumero(JSON.stringify(lidoLista)) && !/456/.test(JSON.stringify(lidoLista)),
    `print do cartão virtual: com o número escondido pelo app, validade, nome e tipo sem o final (não há como conferir); com o número inteiro, o final conferido, sem o número nem o CVV no resultado (${JSON.stringify([lidoEsc, lidoLista])})`);
  const masc = await page.evaluate(() => [Leitura.mascararCartoes('NUMERO 4111 1111 1111 1111 FIM'), Leitura.mascararCartoes('NSU 000123 AUT 654321 CNPJ 12.345.678/0001-95 TOTAL 1.234,56'),
    Leitura.cartaoPlastico.bandeiraDe('6362970000457013'), Leitura.cartaoPlastico.bandeiraDe('378282246310005'), Leitura.cartaoPlastico.luhn('4111111111111112')]);
  check(masc[0] === 'NUMERO •••• •••• •••• 1111 FIM' && masc[1] === 'NSU 000123 AUT 654321 CNPJ 12.345.678/0001-95 TOTAL 1.234,56' && masc[2] === 'Elo' && masc[3] === 'American Express' && masc[4] === false,
    `número de cartão escondido em texto, comprovante intacto, Elo e Amex pelos primeiros dígitos, Luhn recusa um dígito trocado (${JSON.stringify(masc)})`);
  await page.close();
  // o mesmo cartão pelo caminho comum ("Fotos ou arquivos"): o texto lido e guardado não tem o número
  page = await open();
  await send(page, [cartaoVisa], 'auto');
  const comum = await page.evaluate(() => JSON.stringify((window.ocrDebug && window.ocrDebug.readings) || []) + JSON.stringify([...document.querySelectorAll('#fieldsEditorCard input, #fieldsEditorCard textarea')].map(e => e.value)));
  const trabalhoComum = await trabalhoGuardado(page);
  const textoGuardado = await page.evaluate(() => new Promise(ok => { const r = indexedDB.open('leitor-ocr', 1); r.onsuccess = () => { const q = r.result.transaction('trabalho').objectStore('trabalho').get('atual'); q.onsuccess = () => ok(JSON.stringify((q.result && q.result.papeis) || [])); q.onerror = () => ok(''); }; r.onerror = () => ok(''); }));
  check(/••••/.test(comum) && !temNumero(comum) && !temNumero(textoGuardado),
    `cartão pelo caminho comum: o número sai escondido no texto lido (trabalho ${trabalhoComum ? trabalhoComum.estado : 'nenhum'}; ${textoGuardado.length} caracteres guardados, sem o número)`);
  await page.close();

  // 17. Vários canhotos numa foto (leitura/varios.js): um item por canhoto, no contrato do ARQUITETURA.md
  page = await open();
  const varios = await page.evaluate(async b64 => {
    const blob = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/png' });
    return Leitura.lerVarios(new File([blob], 'mesa.png', { type: 'image/png' }));
  }, fs.readFileSync(mesaCanhotos).toString('base64'));
  const chavesContrato = 'arquivo,aut,bandeira,cnpj,confianca,data,doc,documento,final,hora,loja,mesmaCompra,nsu,opcoes,papel,parcelas,tipo,valor';
  const valoresVarios = varios.map(v => v.valor);
  const certosVarios = [37.5, 1234.56, 89.9].filter(n => valoresVarios.includes(n)).length;
  const erradosVarios = valoresVarios.filter(n => n !== null && ![37.5, 1234.56, 89.9].includes(n)).length;
  const parcelado = varios.find(v => v.valor === 1234.56), debito = varios.find(v => v.valor === 89.9);
  check(varios.length === 3 && varios.every(v => Object.keys(v).sort().join(',') === chavesContrato) && certosVarios >= 2 && erradosVarios === 0
    && varios.every(v => v.valor === null || v.confianca.valor === 'alta')
    && (!parcelado || (parcelado.parcelas === 3 && parcelado.tipo === 'credito' && parcelado.final === '1234'))
    && (!debito || (debito.tipo === 'debito' && (debito.final === '5678' || debito.final === null)))
    && varios.filter(v => v.final === '1234' || v.final === '5678').length >= 2 && !varios.some(v => v.final && !['1234', '5678'].includes(v.final))
    && varios.some(v => v.aut && /^[A-Z0-9]{6}$/.test(v.aut)),
    `três canhotos numa foto (um torto, um de cabeça para baixo): ${varios.length} itens, ${certosVarios} valores certos, ${erradosVarios} errados (${JSON.stringify(varios.map(v => [v.valor, v.data, v.tipo, v.parcelas, v.final, v.aut, v.confianca.valor]))})`);
  await page.close();

  // 18. Ordem de serviço de oficina (leitores/os-oficina.js): tipo descoberto, duas partes (operacional e financeira),
  // nada do cliente nem a placa nos campos, valor fechado do rodapé, produtos, foto melhor, mesma compra, sem IA
  page = await open();
  const os1 = await send(page, [osFoto], 'auto');
  const fOs = os1.fields[0];
  const iOs = await page.evaluate(() => { const r = papers[0].result; return { tipo: papers[0].tipo, semIA: Leitura.tipo(papers[0].tipo).semIA, rotulo: document.getElementById('docTypeLabel').textContent, resumo: (document.getElementById('productsBox').querySelector('summary') || {}).textContent,
    produtos: (r.produtos || []).length, op: r.operacional, fin: r.financeiro, pedirFoto: r.pedirFoto || null, status: r.status.text, botaoIA: !!document.getElementById('btnLerIA') }; });
  const tudoOs = JSON.stringify(fOs) + JSON.stringify(iOs.op) + JSON.stringify(iOs.fin);
  const sv = (iOs.op && iOs.op.servicos) || [], pc = (iOs.op && iOs.op.pecas) || [];
  check(iOs.tipo === 'os_oficina' && /Casa, carro e academia › Ordem de serviço de oficina \(carro\) · OmniLifeONE, MoneyTRIO/.test(iOs.rotulo) && os1.values[0] === 'R$ 2.200,00' && /Valor fechado no rodapé/.test(iOs.status)
    && fOs.Estabelecimento === 'OFICINA EXEMPLO' && fOs.CNPJ === cnpjOficina && fOs.Categoria === 'Veículo › Funilaria e pintura' && fOs.OS === '1234' && fOs.Data === '10/11/2026' && fOs.Hora === '12:30'
    && fOs.Entrada === '09/11/2026 09:14' && fOs.Retirada === undefined && fOs.KM === '45210' && fOs.Prazo === '5 dias úteis' && fOs['Veículo'] === 'FIAT ARGO 2021/2022 1.3 Flex prata'
    && fOs['Serviços'] === '6 (R$ 2.350,00)' && fOs['Peças'] === '2 (R$ 150,00)' && fOs['Total da tabela'] === 'R$ 2.500,00 (conferido)' && fOs.Pagamento === 'cartão, 4x de R$ 550,00' && fOs['Situação'] === 'serviço feito'
    && fOs.Garantia === '90 dias' && fOs.Sistema === 'onmotor',
    `OS da oficina lida: Valor=${os1.values[0]} (${iOs.status}); ${Object.keys(fOs).length} campos: oficina, CNPJ, categoria, OS, emissão, entrada, km, prazo, veículo "${fOs['Veículo']}", serviços, peças, total da tabela, pagamento "${fOs.Pagamento}", situação, garantia, sistema`);
  check(!/CLIENTE TESTE|90000|ABC1D23|ABC-?1D23/.test(tudoOs) && fOs['Nome do cliente'] === undefined && fOs.Telefones === undefined && fOs.Placa === undefined && iOs.semIA === true && iOs.botaoIA === false,
    'nada do cliente (nome, telefone, CPF) nem a placa vira campo ou parte do resultado; tipo sem IA (botão "Ler com IA" não aparece)');
  check(sv.length === 6 && pc.length === 2 && iOs.produtos === 8 && sv[0].codigo === 'A1' && sv[0].valor === 900 && sv[0].peca === 'porta' && sv[0].tipo === 'pintura' && sv[0].posicao === 'dianteira esquerda'
    && sv[1].valor === 0 && sv[1].tipo === 'troca' && sv[1].peca === 'friso' && sv[2].peca === 'capô' && sv[2].tipo === 'martelinho' && sv[3].descricao === 'RECUEPRAR/PINTAR PARALAMA TRASEIRO DIREITO' && sv[3].peca === 'para-lama'
    && sv[5].tipo === 'alinhamento' && sv[5].peca === null && pc[0].codigo === 'A2.1' && pc[0].servico === 'A2' && pc[0].qtd === 1 && pc[0].unitario === 120 && pc[1].qtd === 2 && pc[1].total === 30
    && iOs.op.totais.servicos === 2350 && iOs.op.totais.pecas === 150 && iOs.op.totais.tabela === 2500 && iOs.op.totais.conferido === true && iOs.op.situacao === 'feito' && iOs.op.garantia === '90 dias' && iOs.op.categoria === 'Funilaria e pintura'
    && iOs.op.veiculo.fabricante === 'FIAT' && iOs.op.veiculo.modelo === 'ARGO' && iOs.op.km === 45210 && iOs.op.oficina.cnpj === cnpjOficina && iOs.pedirFoto === null && /6 serviços \(R\$ 2\.350,00\) e 2 peças \(R\$ 150,00\): a tabela soma R\$ 2\.500,00, conferido; valor fechado R\$ 2\.200,00/.test(iOs.resumo),
    `parte operacional: ${sv.length} serviços (${sv.map(s => s.peca + '/' + s.tipo).join(', ')}), ${pc.length} peças ligadas ao serviço (${pc.map(p => p.codigo + '→' + p.servico).join(', ')}), totais conferidos, situação "${iOs.op.situacao}"`);
  check(iOs.fin.valor === 2200 && iOs.fin.fonte === 'fechado' && iOs.fin.parcelas === 4 && iOs.fin.parcela === 550 && iOs.fin.forma === 'cartão de crédito' && iOs.fin.data === '10/11/2026' && iOs.fin.categoria === 'Veículo › Funilaria e pintura'
    && iOs.fin.veiculo === 'FIAT ARGO 2021/2022 1.3 Flex prata' && iOs.fin.situacao === 'pago' && iOs.fin.lancamento && iOs.fin.lancamento.valor === -2200 && iOs.fin.lancamento.parcela && iOs.fin.lancamento.parcela.de === 4 && iOs.fin.lancamento.data === '10/11/2026' && /OFICINA EXEMPLO \(OS 1234\)/.test(iOs.fin.lancamento.descricao),
    `parte financeira: R$ ${iOs.fin.valor} em ${iOs.fin.parcelas}x de R$ ${iOs.fin.parcela} (${iOs.fin.forma}), categoria "${iOs.fin.categoria}", lançamento no formato dos apps`);
  await page.close();
  page = await open();
  const os2 = await send(page, [osOrcamentoErrado], 'auto');
  const iOs2 = await page.evaluate(() => ({ tipo: papers[0].tipo, status: papers[0].result.status.text, pedirFoto: papers[0].result.pedirFoto || null, situacao: papers[0].result.operacional && papers[0].result.operacional.situacao, chips: [...document.querySelectorAll('.valor-chip')].map(x => x.textContent), toasts: [...document.querySelectorAll('#toastContainer > *')].map(x => x.textContent) }));
  const toastFoto = iOs2.toasts.find(t => /Não li tudo/.test(t)) || '';
  check(iOs2.tipo === 'os_oficina' && os2.values[0] === '' && iOs2.chips.includes('R$ 2.500,00') && /Orçamento de R\$ 2\.500,00 na tabela; sem valor fechado nem pagamento/.test(iOs2.status) && iOs2.situacao === 'orcamento'
    && iOs2.pedirFoto && /os serviços somam R\$ 2\.350,00 e o papel diz R\$ 2\.550,00/.test(iOs2.pedirFoto.motivo)
    && /chegue mais perto, mais luz, estique o papel, sem sombra/.test(toastFoto) && os2.fields[0]['Situação'] === 'orçamento',
    `OS sem valor fechado e com a conta errada: valor vazio com a tabela como opção, situação "${iOs2.situacao}", e o aviso "${toastFoto.slice(0, 70)}..."`);
  await page.close();
  page = await open();
  const os3 = await send(page, [osFoto, canhotoOs], 'auto');
  check(os3.tabs.length === 2 && os3.values[0] === 'R$ 2.200,00' && os3.values[1] === 'R$ 2.200,00' && os3.fields[0]['Mesma compra'] === 'papel 2' && os3.fields[1]['Mesma compra'] === 'papel 1',
    `OS e o canhoto do cartão em fotos separadas, com datas diferentes (a OS é paga depois): ligados como a mesma compra (${os3.fields[0]['Mesma compra']}, ${os3.fields[1]['Mesma compra']})`);
  await page.close();

  // 19. Mesas com vários papéis: granito com pintas, pedaços de papel na borda, canhoto pequeno de impressão clara; regras de texto
  const caixasDe = (pg, arquivo) => pg.evaluate(async b64 => {
    const img = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + b64; });
    return (await Leitura.acharPapeis(img)).map(b => ({ cw: b.cw, ch: b.ch, sozinho: !!b.sozinho }));
  }, fs.readFileSync(arquivo).toString('base64'));
  page = await open();
  const cxGranito = await caixasDe(page, mesaGranito);
  const gr = await send(page, [mesaGranito], 'auto', true);
  check(cxGranito.length === 3 && cxGranito[1].ch < 600 && gr.tabs.length === 3 && gr.values.join('|') === 'R$ 412,75|R$ 57,34|R$ 31,45',
    `granito com pintas e reflexo: ${cxGranito.length} papéis (a caixa do canhoto comprido tem ${cxGranito[1] && cxGranito[1].ch} de altura, só a parte escrita de um papel de 1150); valores=${JSON.stringify(gr.values)}`);
  await page.close();
  page = await open();
  await page.evaluate(() => {
    window.__perguntou = 0; const d = document.getElementById('papersDialog');
    new MutationObserver(() => { if (d.open) window.__perguntou++; }).observe(d, { attributes: true, attributeFilter: ['open'] });
  });
  const cxBorda = await caixasDe(page, mesaBorda);
  const bd = await send(page, [mesaBorda], 'auto');
  const iBorda = await page.evaluate(() => ({ perguntou: window.__perguntou, papeis: papers.length, recorte: !!papers[0].box }));
  check(cxBorda.length === 1 && cxBorda[0].sozinho && iBorda.perguntou === 0 && iBorda.papeis === 1 && iBorda.recorte && bd.tabs.length <= 1 && bd.values[0] === 'R$ 74,25',
    `um cupom e pedaços de outros papéis na borda da foto: ${cxBorda.length} papel, sem perguntar "ler separados?" (${iBorda.perguntou} perguntas), lido pelo recorte dele; Valor=${bd.values[0]}`);
  await page.close();
  page = await open();
  const cxClara = await caixasDe(page, mesaClara);
  const cl = await send(page, [mesaClara], 'auto', true);
  const chipsClaro = cl.tabs.length === 3 ? (await page.click('#paperTabs .paper-tab:nth-child(3)'), await page.$$eval('.valor-chip', b => b.map(x => x.textContent.trim()))) : [];
  check(cxClara.length === 3 && cl.tabs.length === 3 && cl.values[0] === 'R$ 37,50' && cl.values[1] === 'R$ 89,90'
    && (cl.values[2] === 'R$ 142,35' || (cl.values[2] === '' && chipsClaro.some(c => c.includes('142,35')))),
    `canhoto pequeno de impressão clara ao lado de dois normais, foto de 3000 x 4000: ${cxClara.length} papéis achados; valores=${JSON.stringify(cl.values)}${cl.values[2] ? '' : ' (em dúvida, opções ' + JSON.stringify(chipsClaro) + ')'}`);
  const regras = await page.evaluate(() => {
    const T = Leitura.texto, lida = text => ({ text, words: [], conf: 80, lines: text.split('\n').map(t => ({ text: t, conf: 90 })) });
    const claro = 'VITA CLIENTE (1)\nlaraninha XY012345 14/10/2026 13H25\nCREDITO A VISTA R$23,45\nMASTERCARÇ ****1234 AUTO X7K2QP\nPOSTO EXEMPLO LTDA\nN.ESTAB.\n000000001234567 SAO PAULO/SP';
    const bandeira = 'XX MASTERCARÇ ****1234 YY\nLOJA EXEMPLO';
    const cupom = 'MERCADO EXEMPLO LTDA\nCUPOM FISCAL ELETRONICO\nVALOR A PAGAR R$ 57,20\nTOTAL PROMOCAO 4,15\nTotal de descon o no cartao R$ 4,15\nFed 12 141/2012): R$ 7,03';
    const nums = (texto, tipo) => T.parseDocument(texto, tipo).candidatos.map(c => c.num);
    return { tipoClaro: T.detectDocType([lida(claro)]), tipoBandeira: T.detectDocType([lida(bandeira), lida(bandeira), lida(bandeira)]), valoresClaro: nums(claro, 'cartao'),
      loja: T.pickEstablishment([lida(claro)]), semLoja: T.pickEstablishment([lida('VITA CLIENTE (1)\nN.ESTAB.\nCREDITO A VISTA R$23,45')]),
      cupom: nums(cupom, 'nfce'), cupomComoCartao: nums(cupom, 'cartao') };
  });
  check(regras.tipoClaro === 'cartao' && regras.valoresClaro.join() === '23.45' && regras.tipoBandeira === 'cartao' && regras.loja === 'POSTO EXEMPLO LTDA' && regras.semLoja === ''
    && regras.cupom.join() === '57.2' && regras.cupomComoCartao.join() === '57.2',
    `regras de texto: canhoto de palavras lidas pela metade é "${regras.tipoClaro}" com o valor ${JSON.stringify(regras.valoresClaro)} e a loja "${regras.loja}" ("VITA CLIENTE" e "N.ESTAB." não viram loja: "${regras.semLoja}"); só "MASTERCARÇ" em três leituras é "${regras.tipoBandeira}" (não grade de horários); promoção, desconto e lei dos impostos fora do valor: ${JSON.stringify(regras.cupom)}`);
  await page.close();

  // 20. Opções de valor que enganam e a data da compra (regras de texto; as datas são contadas a partir de hoje)
  page = await open();
  const r20 = await page.evaluate(() => {
    const T = Leitura.texto;
    const lida = (text, bin = false) => ({ text, words: [], conf: 80, rot: 0, bin, size: 1000, lines: text.split('\n').map(t => ({ text: t, conf: 90 })) });
    const nums = (texto, tipo) => T.parseDocument(texto, tipo).candidatos.map(c => c.num);
    const tres = textos => T.buildResult(textos.map((t, i) => lida(t, [false, true, 'faixa'][i])), 'cartao', [], 0);
    const dois = n => String(n).padStart(2, '0');
    const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
    const dia = n => { const d = new Date(Date.now() - n * 86400000); return { dm: dois(d.getDate()) + '/' + dois(d.getMonth() + 1), ano: d.getFullYear(), d: dois(d.getDate()), mes: MESES[d.getMonth()] }; };
    const canhoto = d => `VIA CLIENTE\nPADARIA EXEMPLO LTDA\n${d} 10:42:07 AUT 123456\nVALOR R$ 23,45`;
    const data = (texto, tipo = 'cartao') => { const f = T.parseDocument(texto, tipo).fields.find(x => x.key === 'Data'); return f ? f.val : ''; };
    const rasgado = (palavra, valor = '7,45') => `SUPER EXEMPLO\nCARTAO ****1234\nTotal de ${palavra} no cartao R$ ${valor}\nVIA CLIENTE`;
    const h = dia(12), o = dia(15), depois = dia(-20), longe = dia(-40), velha = dia(400);
    const semData = 'VIA CLIENTE\nPADARIA EXEMPLO LTDA\nVALOR R$ 23,45';
    // o nome da loja: leituras com a confiança de cada linha (linha e confiança, nessa ordem)
    const loja = (...leituras) => T.pickEstablishment(leituras.map(linhas => ({ lines: linhas.map(([text, conf]) => ({ text, conf })) })));
    const dataDe = r => (r.fields.find(x => x.key === 'Data') || { val: '' }).val;
    return {
      certa: `${h.dm}/${h.ano}`,
      milharSolto: nums('PADARIA EXEMPLO LTDA\nVIA CLIENTE\nCREDITO A VISTA 6 482,30\nMASTERCARD', 'cartao'),
      milharComCifrao: nums('LOJA EXEMPLO\nVALOR R$ 1 234,56', 'cartao'),
      desconto: tres([rasgado('desconto'), rasgado('descer'), rasgado('descer', '7,48')]).candidates,
      // a palavra e dois dígitos do número saíram ilegíveis na mesma leitura: "des... no cartão" já diz que a linha é de desconto
      descontoDoisDigitos: tres([rasgado('desconto'), rasgado('desoa e', '4,27'), 'SUPER EXEMPLO\nVIA CLIENTE']).candidates,
      // "R$" colado no valor: o 5 depois de um "$" (ou "S") é do valor; "R5" sozinho continua sendo "R$" mal lido
      colado5: ['R$58,40', 'RS58,40', 'VALOR R$55,00', 'R$5,00', 'VALOR R$5 123,45'].map(t => nums('VIA CLIENTE\nLOJA EXEMPLO\n' + t, 'cartao').join()),
      // nome da loja. "SA" e "ME" soltos numa linha que o motor leu sem confiança são ruído, não o tipo da empresa; o
      // rótulo "OPERAÇÃO" e a linha do vendedor (nome de pessoa) nunca são a loja; a razão social que quebra de linha
      // ("... SERVICOS DE" / "ALIMENTACAO LTDA") sai inteira. E o que já valia continua: "SA" e "ME" de linha bem lida
      lojas: {
        ruido: loja([['SA OB U)', 25]].concat(Array(8).fill(['R$ 1,00', 90]), [['EXEMPLO MODAS', 66]]), [['NEO SA II', 13], ['VÔ ME GUTEX Ê', 31]].concat(Array(8).fill(['R$ 1,00', 90]), [['EXEMPLO MODAS', 60]])),
        rotulo: loja([['VIA CLIENTE', 80], ['OPERAÇÃO', 92], ['R$ 23,45', 90], ['CREDITO A VISTA', 90], ['CASA MODELO', 67]], [['OPERAÇÃO', 74], ['CASA MODELO', 60]]),
        vendedor: loja([['CUPOM FISCAL', 90], ['VENDEDOR: 123 FULANO DE TAL EXEMPLO', 87], ['VALOR TOTAL R$ 10,00', 90]]),
        duasLinhas: loja([['EXEMPLO COMERCIO E SERVICOS DE', 68], ['ALIMENTACAO LTDA', 94], ['RUA DAS FLORES, 100', 90]]),
        semJuntar: loja([['XYZAL Ó DOS', 62], ['SA : KOPE', 22]]),
        // a borda do papel lida como letra solta: com acento, no começo ou no fim, sai sempre; sem acento no fim, só
        // quando outra leitura viu o nome sem ela ("CASA VITAMINA C" continua inteiro)
        borda: [loja([['Õ CASA MODELO', 66]]), loja([['CASA MODELO À', 74]]), loja([['CASA MODELO A', 68]], [['CASA MODELO', 60]]), loja([['CASA VITAMINA C', 80]]),
          loja([['Í CASA Ô MODELO É', 70]])],   // linha recusada por ter letras soltas demais continua recusada
        saBemLido: loja([['RUA DAS FLORES, 100', 90], ['MAGAZINE EXEMPLO SA', 80], ['OUTRA LINHA QUALQUER', 85]]),
        meBemLido: loja([['MARIA EXEMPLO ME', 75], ['RUA DAS FLORES, 100', 90]])
      },
      malLido: ['VALOR R5 1 234,56', 'VALOR RS 1 234,56', 'VALOR R$S 1 234,56', 'VALOR H$ 1 234,56'].map(t => nums('VIA CLIENTE\nLOJA EXEMPLO\n' + t, 'cartao').join()),
      nasDuasLinhas: tres(['LOJA EXEMPLO\nSUBTOTAL 50,00\nTOTAL R$ 50,00', 'LOJA EXEMPLO\nVALOR R$ 50,80', 'LOJA EXEMPLO']).candidates,
      anoFuturo: data(canhoto(`${h.dm}/${dois((h.ano + 2) % 100)}`)),
      anoVelho: data(canhoto(`${h.dm}/1076`)),
      votada: dataDe(tres([canhoto(`${h.dm}/${dois((h.ano + 2) % 100)}`), canhoto(`${h.dm}/1076`), canhoto(`${h.dm}/2076`)])),
      futura: data(canhoto(`${depois.dm}/${depois.ano}`)),
      anoImpossivelLonge: data(canhoto(`${longe.dm}/2076`)),
      velha: data(canhoto(`${velha.dm}/${velha.ano}`)), velhaCerta: `${velha.dm}/${velha.ano}`,
      livre: data(`AVISO EXEMPLO\nReuniao marcada para ${depois.dm}/${depois.ano}`, 'livre'), livreCerta: `${depois.dm}/${depois.ano}`,
      // a linha da data relida de perto: duas leituras do papel com o ano trocado por um ano possível (o do ano
      // passado) e três releituras com o ano certo; e a releitura preenche a data que nenhuma leitura leu
      dePerto: dataDe(T.buildResult([lida(canhoto(`${h.dm}/${h.ano - 1}`)), lida(canhoto(`${h.dm}/${h.ano - 1}`), true), lida('VIA CLIENTE\nVALOR R$ 23,45', 'faixa')], 'cartao', [], 0, [],
        [`${h.dm}/${dois(h.ano % 100)} 10:42:07 AUT 123456`, `${h.dm}/${dois(h.ano % 100)} 10:42:07`, `${h.dm}/${dois(h.ano % 100)} 10:42:01 AUT`])),
      soDePerto: dataDe(T.buildResult([lida('VIA CLIENTE\nPADARIA EXEMPLO LTDA\nVALOR R$ 23,45'), lida('VIA CLIENTE\nVALOR R$ 23,45', true)], 'cartao', [], 0, [], [`${h.dm}/${dois(h.ano % 100)} 10:42:07`, `${h.dm}/${dois(h.ano % 100)} 10:42`])),
      semReler: dataDe(T.buildResult([lida(canhoto(`${h.dm}/${h.ano - 1}`)), lida(canhoto(`${h.dm}/${h.ano - 1}`), true)], 'cartao', [], 0)), anoPassado: `${h.dm}/${h.ano - 1}`,
      // relida de perto, a mesma letra confunde os mesmos dígitos ("8" lido "6" nas três releituras): a releitura não
      // troca o dia que uma leitura do papel leu, só desempata; e sozinha só preenche com duas releituras iguais
      pertoNaoTroca: dataDe(T.buildResult([lida(canhoto(`${h.dm}/${h.ano}`)), lida(semData, true), lida(semData, 'faixa')], 'cartao', [], 0, [], [1, 2, 3].map(() => `${o.dm}/${dois(o.ano % 100)} 10:42:07`))),
      desempata: [h, o].map(d => dataDe(T.buildResult([lida(canhoto(`${h.dm}/${h.ano}`)), lida(canhoto(`${o.dm}/${o.ano}`), true), lida(semData, 'faixa')], 'cartao', [], 0, [], [1, 2].map(() => `${d.dm}/${dois(d.ano % 100)} 10:42:07`)))),
      outra: `${o.dm}/${o.ano}`,
      // o papel com duas datas (entrada e saída): a leitura ficou com a primeira, mas viu a outra; três releituras confirmam a outra
      outraLinha: dataDe(T.buildResult([lida(`VIA CLIENTE\nESTACIONAMENTO EXEMPLO LTDA\nENTRADA ${o.dm}/${o.ano} 10:42:07\nSAIDA ATE ${h.dm}/${h.ano} 12:00\nVALOR R$ 23,45`), lida(semData, true)], 'cartao', [], 0, [], [1, 2, 3].map(() => `SAIDA ATE ${h.dm}/${dois(h.ano % 100)} 12:00`))),
      umaSoDePerto: dataDe(T.buildResult([lida(semData), lida(semData, true)], 'cartao', [], 0, [], [`${h.dm}/${dois(h.ano % 100)} 10:42:07`, `${o.dm}/${dois(o.ano % 100)} 10:42:07`])),
      // o mês em letras ("15/JAN/2026", canhoto de algumas maquininhas): vale inteiro e com a primeira letra trocada pela
      // leitura; com duas letras trocadas, ou quando dois meses servem ("J9N": janeiro ou junho), fica sem data. E a
      // hora continua sendo a da linha da data
      mesLetras: [`${h.d}/${h.mes}/${h.ano}`, `${h.d}/2${h.mes.slice(1)}/${h.ano}`, `${h.d}-${h.mes}-${dois(h.ano % 100)}`].map(d => data(canhoto(d))),
      mesIncerto: [`${h.d}/2${h.mes[1]}1/${h.ano}`, `${h.d}/J9N/${h.ano}`, `${h.d}/MA1/${h.ano}`, `${h.d}.${h.mes}.${h.ano}`].map(d => data(canhoto(d))),
      horaDoMes: (T.parseDocument(`VIA CLIENTE\nPEDIDO 12:00\nPADARIA EXEMPLO LTDA\n${h.d}/${h.mes}/${h.ano} 10:42:07\nVALOR R$ 23,45`, 'cartao').fields.find(x => x.key === 'Hora') || { val: '' }).val,
      // o ano em que as leituras discordam é o mais recente: duas leram o ano passado, uma leu este
      anoMaisRecente: dataDe(tres([canhoto(`${h.dm}/${h.ano - 1}`), canhoto(`${h.dm}/${h.ano - 1}`), canhoto(`${h.dm}/${h.ano}`)]))
    };
  });
  check(r20.milharSolto.length === 0 && r20.milharComCifrao.join() === '1234.56' && r20.desconto.length === 0 && r20.nasDuasLinhas.includes(50),
    `opções de valor: "6 482,30" sem "R$" não vira opção (${JSON.stringify(r20.milharSolto)}) e "R$ 1 234,56" continua (${JSON.stringify(r20.milharComCifrao)}); o total de desconto que duas leituras leram sem a palavra não é oferecido (${JSON.stringify(r20.desconto)}); o número que a mesma leitura viu no subtotal e no total continua (${JSON.stringify(r20.nasDuasLinhas)})`);
  check(r20.descontoDoisDigitos.length === 0,
    `opções de valor: o total de desconto lido com a palavra e dois dígitos trocados ("des... no cartão") não é oferecido (${JSON.stringify(r20.descontoDoisDigitos)})`);
  check(r20.colado5.join('|') === '58.4|58.4|55|5|5123.45' && r20.malLido.join('|') === '1234.56|1234.56|1234.56|1234.56',
    `"R$" colado num valor que começa com 5 não come o 5: ${JSON.stringify(r20.colado5)} (é 58.4, 58.4, 55, 5 e 5123.45); "R5", "RS", "R$S" e "H$" continuam sendo "R$" mal lido: ${JSON.stringify(r20.malLido)}`);
  check(r20.anoFuturo === r20.certa && r20.anoVelho === r20.certa && r20.votada === r20.certa && r20.futura === '' && r20.anoImpossivelLonge === ''
    && r20.velha === r20.velhaCerta && r20.livre === r20.livreCerta,
    `data da compra: ano futuro "${r20.anoFuturo}", ano de mil anos atrás "${r20.anoVelho}" e três leituras com anos impossíveis "${r20.votada}" dão ${r20.certa}; data futura "${r20.futura}" e dia e mês de mais de seis meses com ano impossível "${r20.anoImpossivelLonge}" ficam vazios; data antiga possível continua (${r20.velha}); texto livre guarda a data futura (${r20.livre})`);
  check(r20.dePerto === r20.certa && r20.soDePerto === r20.certa && r20.semReler === r20.anoPassado && r20.anoMaisRecente === r20.certa,
    `linha da data relida de perto: o ano que três releituras leram (${r20.certa}) vale mais que o ano passado de duas leituras do papel: "${r20.dePerto}"; duas releituras iguais preenchem a data que nenhuma leitura leu: "${r20.soDePerto}"; sem releitura, vale o que as leituras leram (${r20.semReler}); entre leituras do papel, o ano em que discordam é o mais recente: "${r20.anoMaisRecente}"`);
  check(r20.pertoNaoTroca === r20.certa && r20.desempata.join() === [r20.certa, r20.outra].join() && r20.umaSoDePerto === '' && r20.outraLinha === r20.certa,
    `a releitura de perto não troca o dia que uma leitura do papel leu: "${r20.pertoNaoTroca}" (é ${r20.certa}, três releituras leram ${r20.outra}); desempata duas leituras que discordam: ${JSON.stringify(r20.desempata)}; duas releituras diferentes, sozinhas, não preenchem a data: "${r20.umaSoDePerto}"; e a releitura confirma a data que a leitura viu em outra linha do papel: "${r20.outraLinha}"`);
  check(r20.lojas.ruido === 'EXEMPLO MODAS' && r20.lojas.rotulo === 'CASA MODELO' && r20.lojas.vendedor === '' && r20.lojas.duasLinhas === 'EXEMPLO COMERCIO E SERVICOS DE ALIMENTACAO LTDA' && r20.lojas.semJuntar !== 'XYZAL Ó DOS SA : KOPE'
    && r20.lojas.saBemLido === 'MAGAZINE EXEMPLO SA' && r20.lojas.meBemLido === 'MARIA EXEMPLO ME',
    `nome da loja: "SA" e "ME" de linha mal lida não ganham ("${r20.lojas.ruido}"), o rótulo "OPERAÇÃO" não é a loja ("${r20.lojas.rotulo}"), a linha do vendedor nunca é ("${r20.lojas.vendedor}"), a razão social em duas linhas sai inteira ("${r20.lojas.duasLinhas}"), mas duas linhas não se juntam por um "SA" mal lido ("${r20.lojas.semJuntar}"); e de linha bem lida "SA" e "ME" continuam valendo ("${r20.lojas.saBemLido}", "${r20.lojas.meBemLido}")`);
  check(r20.lojas.borda.join('|') === 'CASA MODELO|CASA MODELO|CASA MODELO|CASA VITAMINA C|',
    `nome da loja com a borda do papel lida como letra solta ("Õ CASA MODELO", "CASA MODELO À", "CASA MODELO A" com outra leitura sem o "A"): ${JSON.stringify(r20.lojas.borda.slice(0, 3))}; "CASA VITAMINA C" continua inteiro: "${r20.lojas.borda[3]}"; a linha com letras soltas demais continua recusada: "${r20.lojas.borda[4]}"`);
  check(r20.mesLetras.every(d => d === r20.certa) && r20.mesIncerto.every(d => d === '') && r20.horaDoMes === '10:42',
    `data com o mês em letras: inteiro, com a primeira letra trocada e com traços dão ${r20.certa}: ${JSON.stringify(r20.mesLetras)}; duas letras trocadas, mês que serve para dois ("J9N", "MA1") e separado por pontos (jeito de CNPJ) ficam sem data: ${JSON.stringify(r20.mesIncerto)}; a hora é a da linha da data: "${r20.horaDoMes}"`);
  await page.close();
  // a foto: nos três canhotos da mesa de mentira do teste 17, a linha da data é achada e relida (o texto relido traz a data pintada)
  page = await open();
  await send(page, [mesaCanhotos], 'auto', true);
  const relidas = await page.evaluate(() => papers.map(p => p.datas || []));
  check(relidas.length === 3 && ['10/11/2026', '11/11/2026', '12/11/2026'].every((d, i) => relidas[i].filter(t => t.includes(d)).length >= 2) && relidas.every(l => l.length === 3),
    `foto de três canhotos: a linha da data de cada um é relida de perto, e só ela (a do CNPJ não: três releituras por canhoto) (${JSON.stringify(relidas.map(l => l.length))} releituras; com a data pintada: ${JSON.stringify(['10/11/2026', '11/11/2026', '12/11/2026'].map((d, i) => (relidas[i] || []).filter(t => t.includes(d)).length))})`);
  await page.close();
  page = await open();
  const ml = await send(page, [canhotoMesLetras], 'auto');
  const relidaMes = await page.evaluate(() => (papers[0].datas || []).length);
  check(ml.fields[0].Data === mesLetras.certa && relidaMes >= 1,
    `foto de um canhoto com o mês em letras ("${mesLetras.impresso}", sem hora na linha): Data=${ml.fields[0].Data || '-'} (é ${mesLetras.certa}); a linha da data foi relida de perto (${relidaMes} releituras)`);
  await page.close();

  // 21. Aparelho lento: o relógio do app anda 13 segundos a cada leitura do OCR (mais que os limites de tempo que a
  // leitura tinha: 12 segundos na procura da posição e 20 nas leituras de conferência); com 0, só conta as leituras.
  // A mesma foto é lida antes na velocidade normal: se ela deixar de ser lida, o defeito é da foto de mentira, não do limite
  const relogio = (pg, ms) => pg.evaluate(async ms => {
    await Leitura.carregarScript('tesseract/tesseract.min.js');
    let feitas = 0;
    const agora = Date.now.bind(Date), cria = Tesseract.createWorker;
    Date.now = () => agora() + feitas * ms;
    Tesseract.createWorker = async (...a) => {
      const w = await cria(...a), le = w.recognize.bind(w);
      w.recognize = async (...b) => { const r = await le(...b); feitas++; return r; };
      return w;
    };
    window.__ocr = () => feitas;
  }, ms);
  const posicoes = pg => pg.evaluate(() => papers[0].readings.map(r => ((Math.round(r.rot) % 360) + 360) % 360));
  const feitas = pg => pg.evaluate(() => papers[0].readings.map(r => [((Math.round(r.rot) % 360) + 360) % 360, r.bin, r.size].join('/')));
  page = await open();
  const normal = await send(page, [canhotoEClarao], 'auto'), posNormal = await posicoes(page), feitasNormal = await feitas(page);
  await page.close();
  page = await open();
  await relogio(page, 13000);
  const lento = await send(page, [canhotoEClarao], 'auto'), posLento = await posicoes(page), feitasLento = await feitas(page);
  await page.close();
  check(normal.values[0] === 'R$ 16,00' && normal.fields[0].Hora === '14:07' && posNormal[0] === 270,
    `canhoto de lado junto de uma área clara, velocidade normal: Valor=${normal.values[0] || '-'}, Hora=${normal.fields[0].Hora || '-'}, posições das leituras ${JSON.stringify(posNormal)} (a certa, 270, é a quarta que a procura tenta)`);
  check(lento.fields[0].Hora === '14:07' && posLento[0] === 270 && ['R$ 16,00', ''].includes(lento.values[0]),
    `o mesmo canhoto num aparelho lento: a procura chega à quarta posição (posições das leituras ${JSON.stringify(posLento)}, Hora=${lento.fields[0].Hora || '-'}); Valor=${lento.values[0] || '-'} (certo ou vazio, nunca outro)`);
  // As leituras de conferência não olham o relógio: o aparelho lento faz as mesmas do rápido (posição, tipo e tamanho),
  // a em preto e branco entre elas, e chega ao mesmo valor. O limite de 20 segundos cortava essas leituras
  check(JSON.stringify(feitasLento) === JSON.stringify(feitasNormal) && feitasLento.some(l => l.split('/')[1] === 'true') && lento.values[0] === normal.values[0],
    `aparelho lento faz as mesmas leituras do rápido, com a em preto e branco: ${JSON.stringify(feitasLento)} e ${JSON.stringify(feitasNormal)}; Valor=${lento.values[0] || '-'} e ${normal.values[0] || '-'}`);

  // A procura da posição também não olha o relógio. Um canhoto fotografado na diagonal (35 graus) só é lido na
  // quinta posição que a procura tenta (a inclinação medida; antes vêm as quatro retas): o aparelho lento parava na
  // quarta. Aqui o OCR é contado nas duas páginas (na primeira, com o relógio parado): tem de dar a mesma conta
  page = await open();
  await relogio(page, 0);
  const diag = await send(page, [canhotoDiagonal], 'auto'), posDiag = await posicoes(page), feitasDiag = await feitas(page), ocrDiag = await page.evaluate(() => window.__ocr());
  await page.close();
  page = await open();
  await relogio(page, 13000);
  const diagLento = await send(page, [canhotoDiagonal], 'auto'), feitasDiagLento = await feitas(page), ocrDiagLento = await page.evaluate(() => window.__ocr());
  await page.close();
  check(diag.values[0] === 'R$ 72,40' && diag.fields[0].Hora === '09:12' && Math.abs(posDiag[0] - 325) <= 3,
    `canhoto fotografado na diagonal, velocidade normal: Valor=${diag.values[0] || '-'}, Hora=${diag.fields[0].Hora || '-'}, leituras ${JSON.stringify(feitasDiag)}, ${ocrDiag} passadas do OCR`);
  check(diagLento.values[0] === diag.values[0] && diagLento.fields[0].Hora === diag.fields[0].Hora && JSON.stringify(feitasDiagLento) === JSON.stringify(feitasDiag) && ocrDiagLento === ocrDiag,
    `o mesmo canhoto num aparelho lento: mesmo valor, mesmas leituras e a mesma conta de passadas do OCR (Valor=${diagLento.values[0] || '-'}, Hora=${diagLento.fields[0].Hora || '-'}, leituras ${JSON.stringify(feitasDiagLento)}, ${ocrDiagLento} passadas)`);

  // As tentativas de ler QR code e código de barras também não olham o relógio. Aparelho lento de mentira: cada
  // tentativa leva 3 segundos no relógio do app, e o código só sai na quarta (os leitores de código são trocados
  // por dublês, para a quarta tentativa ser sempre a que lê)
  page = await open();
  const codigos = await page.evaluate(async () => {
    await Leitura.precisa('codigos');
    await Leitura.carregarScript('libs/zxing.min.js');
    await Leitura.carregarScript('libs/jsQR.js');
    let tentativas = 0;
    const agora = Date.now.bind(Date);
    Date.now = () => agora() + tentativas * 3000;
    ZXing.MultiFormatReader.prototype.decode = function () {
      if (++tentativas < 4) throw new Error('nada nesta tentativa');
      return { getBarcodeFormat: () => ZXing.BarcodeFormat.ITF, getText: () => '00000000000000000000000000000000000000000000' };
    };
    window.jsQR = () => { tentativas++; return null; };
    const foto = document.createElement('canvas');
    foto.width = 400; foto.height = 300;
    const lidos = await Leitura.codigos.readCodes(foto);
    return { tentativas, lidos: lidos.map(c => c.format) };
  });
  await page.close();
  check(codigos.tentativas === 4 && codigos.lidos.join() === 'ITF',
    `código que só sai na quarta tentativa, num aparelho lento: ${codigos.tentativas} tentativas feitas, lido ${JSON.stringify(codigos.lidos)} (são 4 tentativas e o código ITF)`);

  // O segundo leitor (neural) e a última leitura de conferência, a de contraste forte ('faixa'). Com o valor fechado
  // ela é pulada; mas duas leituras do Tesseract da mesma imagem erram juntas, a em preto e branco pode não ler
  // valor nenhum, e era a de contraste forte que deixava o valor em dúvida (medido nas fotos reais: 2 valores
  // errados preenchidos na 0.9.13, nos dois únicos papéis em que o neural não tinha lido o valor). Ela só pode ser
  // pulada quando o neural, que é outro leitor, leu o mesmo valor. O neural é trocado por um dublê.
  const comNeural = async texto => {
    const pg = await open();
    await pg.evaluate(async texto => {
      await Leitura.precisa('foto');
      Leitura.neural.ler = async () => texto === null ? null
        : { text: texto, lines: texto.split('\n').map(t => ({ text: t, conf: 95 })), words: texto.split(/\s+/).map(t => ({ text: t, confidence: 95 })), conf: 95 };
    }, texto);
    const r = await send(pg, [viaAviso], 'cartao'), lidas = await feitas(pg);
    await pg.close();
    return { valor: r.values[0] || '-', faixa: lidas.filter(l => l.split('/')[1] === 'faixa').length, neural: lidas.filter(l => l.split('/')[1] === 'neural').length };
  };
  const nSemValor = await comNeural('VIA CLIENTE\nLOJA EXEMPLO LTDA\nMASTERCARD CREDITO');
  const nOutroValor = await comNeural('VIA CLIENTE\nLOJA EXEMPLO LTDA\nVALOR R$ 12,34');
  const nConfirma = await comNeural('VIA CLIENTE\nLOJA EXEMPLO LTDA\nVALOR R$ 60,00');
  const nAusente = await comNeural(null);
  check(nSemValor.neural === 1 && nSemValor.faixa === 1 && nSemValor.valor === 'R$ 60,00',
    `valor fechado pelo primeiro leitor, mas o neural não leu valor nenhum: a leitura de contraste forte não é pulada (${nSemValor.faixa} feita; Valor=${nSemValor.valor})`);
  check(nOutroValor.neural === 1 && nOutroValor.faixa === 1 && nOutroValor.valor === 'R$ 60,00',
    `valor fechado pelo primeiro leitor, mas o neural leu outro valor: a leitura de contraste forte não é pulada (${nOutroValor.faixa} feita; Valor=${nOutroValor.valor})`);
  check(nConfirma.neural === 1 && nConfirma.faixa === 0 && nConfirma.valor === 'R$ 60,00',
    `o neural leu o mesmo valor: a leitura de contraste forte continua dispensada (${nConfirma.faixa} feita; Valor=${nConfirma.valor})`);
  check(nAusente.neural === 0 && nAusente.faixa === 0 && nAusente.valor === 'R$ 60,00',
    `sem leitor neural (navegador antigo), fica como antes: valor fechado, sem a leitura de contraste forte (${nAusente.faixa} feita; Valor=${nAusente.valor})`);

  // 22. diretriz da plataforma: arquivos mestres, tela sem script dentro, cabeçalho de segurança e manifesto
  const soma = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(REPO, f))).digest('hex');
  // cópias dos mestres do rootify-one: quem atualizar a cópia troca aqui a versão e a soma (nunca editar a cópia)
  const MESTRES = {
    'janela.js': ['1.0.2', '7f38e4d94b24c4e771a0bf52add9fa1767ba0329ab0259c5155b5bf096627ef5'],
    'cofre.js': ['1.6.1', '97ec41aee7e0bdb18bd122e4f5621a836d519979f295bceac2ddff85a5a96a2c'],
    'testes/arquitetura.js': ['1.8.0', '7d73b063b9336b99a3f2990c7e290c7cd61190f797532d9e12db407e27a4a912']
  };
  for (const [f, [versao, igual]] of Object.entries(MESTRES)) check(existe(f) && soma(f) === igual, `${f} é a cópia sem mexer do mestre da plataforma (versão ${versao})`);
  const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map(m => (m[1].match(/\bsrc="([^"]+)"/) || [])[1] || null);
  check(scripts.length > 0 && scripts.every(Boolean) && !/<[^>]+\son[a-z]+\s*=\s*["'][^>]*>/i.test(html.replace(/<style[\s\S]*?<\/style>/g, '')),
    `a tela não tem script escrito dentro dela nem ação escrita em botão: tudo em arquivo próprio (${scripts.filter(x => !x).length} script(s) dentro da tela)`);
  check(scripts.filter(Boolean).every(f => sw.includes(`'./${f}'`)) && scripts.indexOf('janela.js') !== -1 && scripts.indexOf('janela.js') < scripts.indexOf('cofre.js') && scripts.indexOf('cofre.js') < scripts.indexOf('leitura.js'),
    'janela.js e cofre.js carregam antes do motor, e todo arquivo que a tela carrega está na lista do sw.js');
  const csp = (html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
  const regra = n => ((csp.split(';').map(x => x.trim()).find(x => x.startsWith(n + ' ')) || '').slice(n.length).trim().split(/\s+/).filter(Boolean));
  check(regra('default-src').join() === "'self'" && regra('script-src').includes("'self'") && !regra('script-src').some(x => x === "'unsafe-inline'" || x === "'unsafe-eval'" || /^https?:|^\*$|^data:|^blob:/.test(x)) && regra('object-src').join() === "'none'" && regra('base-uri').join() === "'self'",
    `cabeçalho de segurança: só roda script do próprio app (script-src: ${regra('script-src').join(' ') || 'não há'})`);
  const servicos = regra('connect-src').filter(x => x !== "'self'").sort().join(' ');
  check(servicos === 'https://api.anthropic.com https://brasilapi.com.br https://generativelanguage.googleapis.com https://minhareceita.org', `o app só pode falar com os quatro serviços de fora declarados (${servicos || 'sem lista'})`);
  page = await open();
  const antesInvasao = violacoes.length;
  const invasao = await page.evaluate(async () => {
    const s = document.createElement('script'); s.textContent = 'window.__invadiu1 = 1'; document.body.appendChild(s);
    const d = document.createElement('div'); d.innerHTML = '<img src="nao-existe.png" onerror="window.__invadiu2 = 1">'; document.body.appendChild(d);
    let saiu = 'saiu';
    try { await fetch('https://endereco-de-fora.example/levar?x=1', { mode: 'no-cors' }); } catch (e) { saiu = 'barrado'; }
    await new Promise(ok => setTimeout(ok, 1000));
    d.remove();
    return { script: window.__invadiu1 || 0, botao: window.__invadiu2 || 0, saiu, cofre: !!(window.SolverCofre && window.SolverCofre.__carregado), janela: !!(window.SolverJanela && window.SolverJanela.__carregado) };
  });
  await page.close();
  const propositais = violacoes.splice(antesInvasao);
  check(invasao.script === 0 && invasao.botao === 0 && invasao.saiu === 'barrado' && propositais.length >= 3 && !external.has('https://endereco-de-fora.example/levar'),
    `script injetado na página não roda e pedido para outro endereço não sai (${JSON.stringify(invasao)}; recusas: ${propositais.join(' | ') || 'nenhuma'})`);
  external.delete('https://endereco-de-fora.example/levar');
  check(invasao.cofre && invasao.janela, 'a tela carrega a janela comum e o cofre comum da plataforma');
  check(violacoes.length === 0, 'nenhuma recusa do cabeçalho de segurança no uso normal do app' + (violacoes.length ? ': ' + [...new Set(violacoes)].join(' | ') : ''));
  // navegador mais antigo, que não conhece a permissão de WebAssembly do cabeçalho ('wasm-unsafe-eval') e por isso
  // a ignora: o leitor de fotos tem de funcionar assim mesmo (ele roda num arquivo próprio do app, fora da regra da
  // página), em vez de ficar parado sem aviso. O teste serve a mesma tela sem essa permissão.
  const antigo = await browser.newContext({ serviceWorkers: 'block' });
  await antigo.route(() => true, async route => {
    const url = route.request().url();
    if (!url.startsWith(base)) { external.add(url.split('?')[0]); return route.abort(); }
    if (!/\/index\.html$/.test(url.split('?')[0])) return route.continue();
    const resposta = await route.fetch();
    return route.fulfill({ response: resposta, body: (await resposta.text()).replace("script-src 'self' 'wasm-unsafe-eval'", "script-src 'self'") });
  });
  const recusasAntigo = [];
  await antigo.exposeBinding('__violou', (fonte, v) => { recusasAntigo.push(v); });
  await antigo.addInitScript(() => document.addEventListener('securitypolicyviolation', e => { try { window.__violou(`${e.violatedDirective} ${e.blockedURI || ''}`.trim()); } catch (err) { /* segue */ } }));
  const pgAntigo = await antigo.newPage();
  pgAntigo.on('pageerror', e => logs.push('pageerror: ' + e.message));
  await pgAntigo.goto(base + 'index.html');
  const semPermissao = await pgAntigo.$eval('meta[http-equiv="Content-Security-Policy"]', m => !m.content.includes('wasm-unsafe-eval'));
  await pgAntigo.setInputFiles('#fileInputGallery', [viaAviso]);
  await pgAntigo.waitForSelector('#docTypeDialog[open]', { timeout: 60000 });
  await pgAntigo.click('#docTypeDialog button[data-tipo="cartao"]');
  pgAntigo.waitForSelector('#papersDialog[open]', { timeout: 120000 }).then(() => pgAntigo.click('#btnPapersOne')).catch(() => {});
  const leuAntigo = await pgAntigo.waitForFunction(() => document.getElementById('fieldsEditorCard').style.display === 'flex', null, { timeout: 120000 }).then(() => true, () => false);
  const valorAntigo = leuAntigo ? (await fieldsOf(pgAntigo)).Valor : '(a leitura não terminou em 2 minutos)';
  // O segundo leitor (neural, 0.9.13) monta o WebAssembly na própria página: nesse navegador ele é recusado (a recusa
  // "wasm-eval"), fica de fora e a leitura segue só com o primeiro leitor. Qualquer outra recusa é defeito.
  // e ele desiste de vez nesta página: mais dois papéis não tentam montar o leitor de novo (pendência 22)
  const neuralDeNovo = leuAntigo ? await pgAntigo.evaluate(async () => {
    let tentativas = 0;
    const criar = window.ort.InferenceSession.create;
    window.ort.InferenceSession.create = (...a) => { tentativas++; return criar.apply(window.ort.InferenceSession, a); };
    const c = document.createElement('canvas'); c.width = 200; c.height = 60;
    const lidas = [await Leitura.neural.ler(c), await Leitura.neural.ler(c)];
    return { nulas: lidas.every(r => r === null), tentativas };
  }) : null;
  check(neuralDeNovo && neuralDeNovo.nulas && neuralDeNovo.tentativas === 0,
    `o segundo leitor, recusado pelo navegador, desiste de vez: mais duas leituras sem tentar montá-lo de novo (${neuralDeNovo ? neuralDeNovo.tentativas : '?'} tentativas)`);
  const outrasRecusas = recusasAntigo.filter(v => !/^script-src(-elem)? wasm-eval$/.test(v));
  check(semPermissao && valorAntigo === 'R$ 60,00' && outrasRecusas.length === 0, `em navegador que não aceita a permissão de WebAssembly do cabeçalho, a foto é lida assim mesmo, só com o primeiro leitor: Valor=${valorAntigo}${semPermissao ? '' : ' (o teste não tirou a permissão)'}`
    + (outrasRecusas.length ? '; recusas: ' + [...new Set(outrasRecusas)].join(' | ') : ''));
  await antigo.close();
  const conferir = (...a) => existe('testes/arquitetura.js') ? require('child_process').spawnSync(process.execPath, [path.join(REPO, 'testes/arquitetura.js'), ...a], { encoding: 'utf8' }) : { status: -1, stdout: '', stderr: '' };
  const conf1 = conferir(), conf2 = conferir('--codigo-estrito');
  let manifesto = {};
  try { manifesto = JSON.parse(fs.readFileSync(path.join(REPO, 'arquitetura.json'), 'utf8')); } catch (e) { /* ainda não há */ }
  check(conf1.status === 0 && conf2.status === 0, `arquitetura.json passa no conferidor da plataforma e o código bate com ele (saídas ${conf1.status} e ${conf2.status})`
    + (conf1.status || conf2.status ? ': ' + ((conf2.stdout || '') + (conf2.stderr || '')).split('\n').filter(l => l.trim()).slice(-6).join(' | ').slice(0, 600) : ''));
  check(manifesto.versao === vApp && Object.entries(MESTRES).every(([f, [versao]]) => ((manifesto.arquivos_mestre || []).find(m => m.arquivo === f) || {}).versao === versao),
    `o manifesto diz a versão do app (${manifesto.versao}) e as versões das cópias dos mestres`);

  // 23. Pedido de entrega (a via da cozinha, impressa pelo sistema do aplicativo): "valor total do pedido" é só a soma
  // dos itens; o que a pessoa pagou é isso mais as taxas menos o desconto, conferido com o que o papel diz que foi pago.
  // A loja é a do cabeçalho, acima da tarja preta do número do pedido; nada do cliente vai para os campos
  page = await open();
  const ped = await send(page, [pedidoFoto], 'auto');
  const fPed = ped.fields[0];
  const iPed = await page.evaluate(() => ({ tipo: papers[0].tipo, status: papers[0].result.status.text, neurais: papers[0].readings.filter(r => r.bin === 'neural').map(r => r.text.trim()) }));
  const cabLido = iPed.neurais.length === 2 ? iPed.neurais[1] : '';
  check(iPed.tipo === 'conta' && ped.values[0] === 'R$ 104,50' && /soma do pedido/.test(iPed.status) && fPed.Data === '10/10/2026',
    `pedido de entrega: o valor é o que foi pago (itens + taxas - desconto), não o "total do pedido": tipo=${iPed.tipo}, Valor=${ped.values[0] || '-'} (${iPed.status}), Data=${fPed.Data || '-'}`);
  check(/^CANTINA EXEMPLO/.test(fPed.Estabelecimento || '') && /^\W*iFood/i.test(cabLido) && cabLido.split('\n').length <= 5,
    `pedido de entrega: a loja é a do cabeçalho, acima da tarja preta do número do pedido: ${fPed.Estabelecimento || '-'}; o cabeçalho foi lido de perto pelo leitor neural (${iPed.neurais.length} leituras dele) e dessa leitura só ficam as linhas do cabeçalho (${cabLido.split('\n').length})`);
  const doCliente = /CLIENTE EXEMPLO|RUA EXEMPLO|0800|12345678|0{11}|\bAP 1\b/i;
  check(!Object.values(fPed).some(v => doCliente.test(v)), `pedido de entrega: nome, telefone, endereço e CPF do cliente ficam fora dos campos (${Object.keys(fPed).join(', ')})`);
  const r23 = await page.evaluate(cnpjCliente => {
    const T = Leitura.texto;
    const lida = (text, bin = false) => ({ text, words: [], conf: 80, rot: 0, bin, size: 1000, lines: text.split('\n').map(t => ({ text: t, conf: 90 })) });
    const cab = 'iFood\nCANTINA EXEMPLO - CENTRO\nCOZINHA\n1234\n', cli = 'CODIGO DE COLETA: 5678\nData: 10/10/2026 - 13:24:31\nCliente Exemplo da Silva\n0800 000 0000 ID: 12345678\nEndereco: Rua Exemplo, 100\n';
    const conta = (o = {}) => 'ITENS DO PEDIDO (2)\n1x Frango Assado R$ 60,00\n2x Arroz R$ 40,00\nOnline - CREDITO - MASTERCARD\nValor total do pedido: R$ ' + (o.itens || '100,00') + '\n'
      + `Taxa de servico: R$ ${o.servico || '1,50'}\nTaxa de entrega: R$ 8,00\nDescontos: -R$ 5,00\n` + (o.pago === null ? '' : `Pagamento via ${o.app || 'iFood'}: -R$ ${o.pago || '104,50'}\n`) + (o.cobrar === null ? '' : `Cobrar do cliente: R$ ${o.cobrar || '0,00'}`) + (o.fim || '');
    const res = leituras => { const r = T.buildResult(leituras, 'conta', [], 0); return { valor: r.valor, opcoes: r.candidates, status: r.status.text, loja: (r.fields.find(f => f.key === 'Estabelecimento') || {}).val || '', campos: r.fields.map(f => f.key + '=' + f.val).join('; ') }; };
    const le = (...textos) => res(textos.map((t, i) => lida(t, [false, 'neural', true, 'faixa'][i])));
    return {
      umaFecha: le(cab + cli + conta({ servico: '7,50' }), cab + cli + conta(), cab + cli + conta({ servico: '1,80' })),
      duasPago: le(cab + cli + conta({ servico: '7,50' }), cab + cli + conta({ servico: '1,80' })),
      nenhuma: le(cab + cli + conta({ servico: '7,50', pago: '104,50' }), cab + cli + conta({ servico: '1,80', pago: '184,50' })),
      naEntrega: le(cab + cli + conta({ pago: null, cobrar: '104,50' }), cab + cli + conta({ pago: null, cobrar: '104,50' })),
      semCabecalho: le(cli + conta(), cli + conta()),
      // a leitura de perto do cabeçalho (o recorte do papel começa em 400 de altura; a foto está a 0,5 de escala)
      faixas: (() => {
        const F = (...a) => { const p = Leitura.tipo('conta').faixa ? Leitura.tipo('conta').faixa(...a) : undefined; return p && JSON.parse(JSON.stringify(p)); };
        const noPapel = (texto, conf, y) => Object.assign(lida(texto), { frame: { cx: 100, cy: 400, cw: 1000, ch: 2000, scale: 0.5 }, lines: texto.split('\n').map(t => ({ text: t, conf })),
          words: [{ text: 'iFood', bbox: { x0: 200, y0: y, x1: 260, y1: y + 20 } }] });
        return { semCabecalho: F([noPapel(cli + conta(), 90, 900)]), malLido: F([noPapel(cab + cli + conta(), 60, 40)]), bemLido: F([noPapel(cab + cli + conta(), 95, 40)]),
          segunda: F([noPapel(cab + cli + conta(), 60, 40)], 1), mesa: F([noPapel('RESTAURANTE EXEMPLO\nCONFERENCIA DE CONTA\nMESA 03\nTOTAL R$ 100,00', 60, 40)]) };
      })(),
      // achados da revisão independente. O valor só vale com a soma fechando e duas leituras diferentes de acordo:
      // uma leitura fecha num valor e as outras em outro; dois valores pagos lidos duas vezes cada; a mesma leitura duas vezes
      fechaErrada: le(cab + cli + conta({ itens: '100,08', pago: '104,58' }), cab + cli + conta(), cab + cli + conta()),
      empate: le(cab + cli + conta({ servico: '7,50', pago: '184,50' }), cab + cli + conta({ servico: '7,50', pago: '184,50' }), cab + cli + conta({ servico: '7,50' }), cab + cli + conta({ servico: '7,50' })),
      mesmaLeitura: res([lida(cab + cli + conta()), lida(cab + cli + conta())]),
      // a linha do que foi pago pelo aplicativo está lá, mas ilegível: não vale só o que se cobra na entrega
      ilegivel: le(cab + cli + conta({ pago: '54 S0', cobrar: '50,00' }), cab + cli + conta({ pago: '54 S0', cobrar: '50,00' })),
      // o ponto do milhar lido como vírgula; o troco na mesma linha do que se cobra; o nome do aplicativo lido com zeros
      milhar: le(cab + cli + conta({ itens: '1,100,00', pago: '1,104,50' }), cab + cli + conta({ itens: '1,100,00', pago: '1,104,50' })),
      troco: le(cab + cli + conta({ pago: null, cobrar: '104,50 (troco para R$ 200,00)' }), cab + cli + conta({ pago: null, cobrar: '104,50 (troco para R$ 200,00)' })),
      zeros: le(cab + cli + conta({ app: 'IF00D', cobrar: null }), cab + cli + conta({ app: 'IF00D', cobrar: null })),
      // nada do cliente: a leitura perdeu as linhas entre o nome do aplicativo e o cliente; o CNPJ na nota é do cliente
      clienteLoja: le('iFood\nCliente Exemplo da Silva\n0800 000 0000 ID: 12345678\nEndereco: Rua Exemplo, 100\n' + conta(), 'iFood\nCliente Exemplo da Silva\n0800 000 0000 ID: 12345678\nEndereco: Rua Exemplo, 100\n' + conta()),
      telefoneLoja: le('iFood\n0800 000 0000 ID: 12345678\nEndereco: Rua Exemplo, 100\n' + conta(), 'iFood\n0800 000 0000 ID: 12345678\nEndereco: Rua Exemplo, 100\n' + conta()),
      cobrarLoja: le('Valor total do pedido: R$ 100,00\nTaxa de servico: R$ 1,50\nTaxa de entrega: R$ 8,00\nDescontos: -R$ 5,00\nPagamento via\niFood\nCobrar do cliente: R$ 0,00', cli + conta()),
      cnpj: le(cab + cli + conta({ fim: '\nCNPJ na nota: ' + cnpjCliente }), cab + cli + conta({ fim: '\nCNPJ na nota: ' + cnpjCliente })),
      // um cupom fiscal que fala em "total do pedido" e "pagamento via iFood" continua cupom fiscal
      nfce: T.detectDocType([lida('LANCHONETE EXEMPLO LTDA\nDANFE NFC-e - Documento Auxiliar da Nota Fiscal de Consumidor Eletronica\nQTDE UN VL ITEM\n1 Suco 1 UN X 10,00\nQTDE TOTAL DE ITENS 1\n'
        + 'Total do pedido: R$ 50,00\nPagamento via iFood: R$ 50,00\nConsulte pela Chave de Acesso\nProtocolo de Autorizacao 123\nEmissao 10/10/2026\nTributos Totais Incidentes R$ 5,00')]),
      // a faixa é pedida na rotação da leitura que reconheceu o pedido, e dela só ficam as linhas do cabeçalho
      // (a faixa acima do recorte pode pegar outro papel da mesa)
      faixaRot: (() => {
        const q = cy => ({ cx: 100, cy, cw: 1000, ch: 2000, scale: 0.5 });
        const p = Leitura.tipo('conta').faixa ? Leitura.tipo('conta').faixa([Object.assign(lida('xx yy zz'), { rot: 90, frame: q(900) }), Object.assign(lida(cli + conta()), { frame: q(400) })]) : null;
        const so = p && p.so ? p.so : () => undefined, outro = 'SUPER EXEMPLO LTDA\nCNPJ ' + cnpjCliente + '\n09/09/2026 08:00\nTOTAL R$ 77,00';
        const com = so(lida(outro + '\n' + cab.trim())), sem = so(lida(outro));
        return { rot: p ? p.rot : null, cy: p ? p.region.cy : null, com: com ? com.text : com, sem };
      })(),
      // a leitura só do cabeçalho, mesmo sendo a de mais certeza, não é a que dá os outros campos (a data)
      parte: (() => {
        const r = T.buildResult([lida(cab + cli + conta({ servico: '7,50' })), Object.assign(lida(cab.trim()), { conf: 99 })], 'conta', [], 0);
        const campo = k => (r.fields.find(f => f.key === k) || {}).val || '';
        return { valor: r.valor, data: campo('Data'), loja: campo('Estabelecimento'), campos: r.fields.map(f => f.key + '=' + f.val).join('; ') };
      })(),
      // recibo de balcão com palavras parecidas ("total do pedido", "pagamento via PIX") não é pedido de entrega
      balcao: le('LANCHONETE EXEMPLO LTDA\nPEDIDO 15\n1x Suco R$ 10,00\nTotal do pedido: R$ 50,00\nPagamento via PIX: R$ 50,00', 'LANCHONETE EXEMPLO LTDA\nPEDIDO 15\n1x Suco R$ 10,00\nTotal do pedido: R$ 50,00\nPagamento via PIX: R$ 50,00'),
      // um papel cheio de palavras de canhoto de cartão continua sendo pedido de entrega
      tipo: T.detectDocType([lida(cab + cli + conta() + '\nVIA CLIENTE\nCARTAO FINAL 1234\nCREDITO A VISTA\nAUT 123456 NSU 000123\nTERMINAL POS1234\nAPROVADO')]),
      // e a conta de mesa de sempre não muda
      mesa: le('RESTAURANTE EXEMPLO\nCONFERENCIA DE CONTA\nMESA 03 - 2 PESSOAS\nSUBTOTAL R$ 90,91\nGORJETA 10% R$ 9,09\nTOTAL R$ 100,00', 'RESTAURANTE EXEMPLO\nCONFERENCIA DE CONTA\nMESA 03 - 2 PESSOAS\nSUBTOTAL R$ 90,91\nGORJETA 10% R$ 9,09\nTOTAL R$ 100,00')
    };
  }, cnpjOficina);
  check(r23.umaFecha.valor === 104.5 && /soma do pedido/.test(r23.umaFecha.status) && r23.duasPago.valor === null && r23.duasPago.opcoes.join() === '104.5'
    && r23.naEntrega.valor === 104.5 && r23.tipo === 'conta' && r23.mesa.valor === 100,
    `pedido de entrega, regras de texto: a soma fecha numa leitura e outras leem o mesmo valor pago=${r23.umaFecha.valor} (${r23.umaFecha.status}); em nenhuma a soma fecha, mesmo com duas leituras iguais do valor pago: `
    + `vazio com ele como opção (Valor=${r23.duasPago.valor}, opções=${JSON.stringify(r23.duasPago.opcoes)}); pago na entrega ("cobrar do cliente")=${r23.naEntrega.valor}; com palavras de canhoto continua tipo=${r23.tipo}; a conta de mesa não muda=${r23.mesa.valor}`);
  check(r23.nenhuma.valor === null && r23.nenhuma.opcoes.includes(104.5) && !r23.nenhuma.opcoes.includes(100),
    `pedido de entrega em que a soma não fecha e o valor pago foi lido de dois jeitos: campo vazio com os valores pagos como opção, nunca o "total do pedido": Valor=${r23.nenhuma.valor}, opções=${JSON.stringify(r23.nenhuma.opcoes)}`);
  check(/^CANTINA EXEMPLO/.test(r23.umaFecha.loja) && r23.semCabecalho.loja === '',
    `pedido de entrega: a loja é a linha abaixo do nome do aplicativo ("${r23.umaFecha.loja}"); sem o cabeçalho lido, o campo fica vazio, nunca com o nome do cliente ("${r23.semCabecalho.loja}")`);
  const pedidoSemValor = (x, ...ops) => x.valor === null && ops.every(o => x.opcoes.includes(o));
  check(pedidoSemValor(r23.fechaErrada, 104.5, 104.58) && pedidoSemValor(r23.empate, 104.5, 184.5) && pedidoSemValor(r23.mesmaLeitura, 104.5) && pedidoSemValor(r23.ilegivel) && !r23.ilegivel.opcoes.includes(50)
    && r23.milhar.valor === 1104.5 && r23.troco.valor === 104.5 && r23.zeros.valor === 104.5,
    `pedido de entrega, valor errado nunca sai como certo: uma leitura fecha num valor e as outras em outro=${r23.fechaErrada.valor} (opções ${JSON.stringify(r23.fechaErrada.opcoes)}); dois valores pagos lidos duas vezes cada=${r23.empate.valor}; `
    + `a mesma leitura duas vezes=${r23.mesmaLeitura.valor}; linha do pagamento ilegível=${r23.ilegivel.valor} (opções ${JSON.stringify(r23.ilegivel.opcoes)}); milhar com vírgula=${r23.milhar.valor}; troco na mesma linha=${r23.troco.valor}; aplicativo lido com zeros=${r23.zeros.valor}`);
  const semCnpj = !/CNPJ|Raz[aã]o social/.test(r23.cnpj.campos) && !r23.cnpj.campos.includes(cnpjOficina) && /^CANTINA EXEMPLO/.test(r23.cnpj.loja);
  check(r23.clienteLoja.loja === '' && r23.telefoneLoja.loja === '' && r23.cobrarLoja.loja === '' && semCnpj,
    `pedido de entrega, nada do cliente vira campo: leitura que perdeu as linhas entre o aplicativo e o cliente, loja="${r23.clienteLoja.loja}"; telefone logo abaixo do aplicativo, loja="${r23.telefoneLoja.loja}"; `
    + `"pagamento via / iFood / cobrar do cliente", loja="${r23.cobrarLoja.loja}"; o "CNPJ na nota" do cliente não vira CNPJ da loja (${r23.cnpj.campos.replace(cnpjOficina, '<o CNPJ do cliente>')})`);
  check(r23.nfce === 'nfce' && r23.faixaRot.rot === 0 && r23.faixaRot.cy === 0 && r23.faixaRot.com === 'iFood\nCANTINA EXEMPLO - CENTRO\nCOZINHA\n1234' && r23.faixaRot.sem === null,
    `pedido de entrega e os outros papéis: cupom fiscal com "total do pedido" e "pagamento via iFood" continua tipo=${r23.nfce}; a faixa do cabeçalho é pedida na rotação da leitura que reconheceu o pedido (${r23.faixaRot.rot}); `
    + `dela só ficam as linhas do cabeçalho (${JSON.stringify(r23.faixaRot.com)}), e nada quando ela não traz o cabeçalho (${r23.faixaRot.sem})`);
  const fx = r23.faixas, reg = f => (f && f.region) || {};
  check(reg(fx.semCabecalho).cy === 0 && reg(fx.semCabecalho).ch >= 400 && reg(fx.semCabecalho).ch < 500 && fx.semCabecalho.neural === true
    && reg(fx.malLido).cy === 400 && reg(fx.malLido).ch === 360 && fx.malLido.neural === true && fx.bemLido === null && fx.segunda === null && fx.mesa === null,
    `pedido de entrega: sem o cabeçalho em nenhuma leitura, o leitor pede a faixa logo acima do recorte (de ${reg(fx.semCabecalho).cy} a ${reg(fx.semCabecalho).cy + reg(fx.semCabecalho).ch}); `
    + `com a loja lida sem certeza, pede a faixa em volta do nome do aplicativo (de ${reg(fx.malLido).cy} a ${reg(fx.malLido).cy + reg(fx.malLido).ch}), pelo leitor neural; `
    + `com a loja bem lida, uma vez já pedida ou em conta de mesa, não pede nada (${fx.bemLido}, ${fx.segunda}, ${fx.mesa})`);
  check(r23.parte.valor === null && r23.parte.data === '10/10/2026' && /^CANTINA EXEMPLO/.test(r23.parte.loja) && r23.balcao.valor === 50 && /^LANCHONETE EXEMPLO/.test(r23.balcao.loja),
    `pedido de entrega: a leitura só do cabeçalho dá a loja ("${r23.parte.loja}") e não tira a data dos campos (${r23.parte.campos}); `
    + `recibo de balcão com "total do pedido" e "pagamento via PIX" continua lido como sempre (Valor=${r23.balcao.valor}, loja "${r23.balcao.loja}")`);
  await page.close();

  // 24. Folha que ocupa a imagem inteira: o achador não junta pedaços sozinho (vários canhotos que ocupam a foto continuam
  // separados); entrega os pedaços e, junto, a caixa da imagem inteira; com "É um papel só", a folha é lida inteira
  page = await open();
  const papeisDe = async arquivo => page.evaluate(async b64 => {
    const img = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + b64; });
    const c = await Leitura.acharPapeis(img), f = c.folha;
    return { n: c.length, sozinho: c.some(b => b.sozinho), inteira: c.some(b => b.inteira),
      folha: !!(f && f.inteira && f.sozinho && f.cx === 0 && f.cy === 0 && f.cw === img.naturalWidth && f.ch === img.naturalHeight) };
  }, fs.readFileSync(arquivo).toString('base64'));
  const cxPerto = await papeisDe(doisDePerto), cxEncostados = await papeisDe(claraEncostados), cxNaBorda = await papeisDe(claraNaBorda), cxDuasNaBorda = await papeisDe(claraDuasNaBorda);
  const separados = c => c.n === 2 && !c.sozinho && !c.inteira;
  check(separados(cxPerto) && separados(cxEncostados) && separados(cxNaBorda) && separados(cxDuasNaBorda),
    `vários canhotos que juntos ocupam a foto continuam papéis separados: dois de perto numa mesa escura, ${cxPerto.n}; numa mesa clara, dois encostados, ${cxEncostados.n}; `
    + `um cortado pela borda e um solto, ${cxNaBorda.n}; os dois cortados pela borda, ${cxDuasNaBorda.n}`);
  const variosPerto = await page.evaluate(async b64 => {
    const blob = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/png' });
    return (await Leitura.lerVarios(new File([blob], 'perto.png', { type: 'image/png' }))).map(v => [v.papel, v.valor, v.opcoes]);
  }, fs.readFileSync(doisDePerto).toString('base64'));
  // cada canhoto é um item; o valor de um nunca aparece no outro (na dúvida, vazio com a opção)
  const doPapel = (n, valor) => variosPerto.filter(v => v[0] === n).every(v => v[1] === valor || (v[1] === null && v[2].every(o => o === valor)));
  check(variosPerto.length === 2 && doPapel(1, 35) && doPapel(2, 89.9) && variosPerto.some(v => v[1] !== null),
    `dois canhotos de perto em Leitura.lerVarios: ${variosPerto.length} itens, cada um com o valor dele (35 e 89,90) ou vazio, nunca o do outro (${JSON.stringify(variosPerto)})`);
  const cxFaixas = await papeisDe(folhaFaixas), cxBlocos = await papeisDe(folhaBlocos), cxBranca = await papeisDe(mesaBranca);
  const pedacosEFolha = c => c.n >= 2 && !c.sozinho && !c.inteira && c.folha;
  check(pedacosEFolha(cxFaixas) && pedacosEFolha(cxBlocos),
    `folha que ocupa a imagem inteira: o achador devolve os pedaços e, junto, a caixa da imagem inteira; com faixas escuras de lado a lado, ${cxFaixas.n} pedaços${cxFaixas.folha ? ' e a folha' : ''}; `
    + `com blocos de texto separados por espaços em branco, ${cxBlocos.n} pedaços${cxBlocos.folha ? ' e a folha' : ''}`);
  check(cxBranca.n === 3 && !cxBranca.sozinho && !cxBranca.folha, `três canhotos brancos numa mesa quase branca são três papéis, sem a caixa da folha: ${cxBranca.n}${cxBranca.folha ? ' (com a folha)' : ''}`);
  await page.evaluate(() => {
    window.__perguntou = 0; const d = document.getElementById('papersDialog');
    new MutationObserver(() => { if (d.open) window.__perguntou++; }).observe(d, { attributes: true, attributeFilter: ['open'] });
  });
  const fo = await send(page, [folhaFaixas], 'auto');   // a folha que ocupa a imagem é lida inteira, sem a pergunta
  const iFolha = await page.evaluate(() => ({ perguntou: window.__perguntou, papeis: papers.length, inteira: !!(papers[0].box && papers[0].box.inteira),
    texto: papers.map(p => p.readings.map(r => r.text).join('\n')).join('\n').toUpperCase() }));
  check(iFolha.perguntou === 0 && iFolha.papeis === 1 && iFolha.inteira && fo.tabs.length <= 1 && iFolha.texto.includes('PREFEITURA EXEMPLO') && iFolha.texto.includes('RODAPE DA FOLHA'),
    `folha inteira no app: não pergunta "ler separados?" (${iFolha.perguntou} vez) e lê ${iFolha.papeis} papel pela imagem inteira (${iFolha.inteira}), `
    + `do cabeçalho (${iFolha.texto.includes('PREFEITURA EXEMPLO')}) ao rodapé (${iFolha.texto.includes('RODAPE DA FOLHA')}); Valor=${fo.values[0] || '-'}`);
  // o mesmo para quem usa o motor sem tela (Leitura.lerVarios): a folha é um item só, não um item por pedaço
  const variosFolha = await page.evaluate(async b64 => {
    const blob = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/png' });
    const fontes = (await Leitura.abrir([new File([blob], 'folha.png', { type: 'image/png' })], () => {})).fontes;
    const caixas = await Leitura.acharPapeis(fontes[0].img);
    return { pedacos: caixas.length, itens: (await Leitura.lerVarios(new File([blob], 'folha.png', { type: 'image/png' }))).map(v => v.papel) };
  }, fs.readFileSync(folhaFaixas).toString('base64'));
  check(variosFolha.pedacos >= 2 && variosFolha.itens.length === 1 && variosFolha.itens[0] === 1,
    `folha inteira em Leitura.lerVarios: ${variosFolha.itens.length} item (a folha inteira), e não um por pedaço (${variosFolha.pedacos} pedaços achados)`);
  await page.close();
  page = await open();
  await page.evaluate(() => {
    window.__procurou = 0; const s = document.getElementById('ocrStatusText');
    new MutationObserver(() => { if (/Procurando a posição/.test(s.textContent)) window.__procurou++; }).observe(s, { childList: true, characterData: true, subtree: true });
  });
  const cxTabela = await papeisDe(folhaTabela);
  const medidaTabela = await page.evaluate(async b64 => {
    const img = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + b64; });
    return Leitura.foto.anguloLinhas(Leitura.foto.cropPaper(img)).a;
  }, fs.readFileSync(folhaTabela).toString('base64'));
  await send(page, [folhaTabela], 'auto');   // o teste responde "É um papel só"
  const iTabela = await page.evaluate(() => ({ procurou: window.__procurou, papeis: papers.length, inteira: !!(papers[0].box && papers[0].box.inteira), posicoes: papers[0].readings.map(r => Math.round(r.rot)),
    texto: papers.map(p => p.readings.map(r => r.text).join('\n')).join('\n').toUpperCase() }));
  check(pedacosEFolha(cxTabela) && Math.abs(medidaTabela) > 45 && iTabela.papeis === 1 && iTabela.inteira && iTabela.procurou === 0 && iTabela.posicoes.every(r => Math.abs(r) < 6)
    && iTabela.texto.includes('CLINICA EXEMPLO') && iTabela.texto.includes('RODAPE DA FOLHA'),
    `folha inteira com tabela de colunas estreitas (a medida da inclinação dá ${medidaTabela} graus, enganada), com "É um papel só": lida pela imagem inteira (${iTabela.inteira}), em pé desde a primeira leitura `
    + `(posições ${JSON.stringify(iTabela.posicoes)}), sem procurar a posição (${iTabela.procurou} vezes), do cabeçalho (${iTabela.texto.includes('CLINICA EXEMPLO')}) ao rodapé (${iTabela.texto.includes('RODAPE DA FOLHA')})`);
  const ladoRecorte = await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 5000; c.height = 7000;
    const r = Leitura.foto.cropBox(c, { cx: 0, cy: 0, cw: 5000, ch: 7000 }), p = Leitura.foto.cropBox(c, { cx: 100, cy: 100, cw: 2000, ch: 3000 });
    return { grande: [r.width, r.height], pequeno: [p.width, p.height] };
  });
  check(Math.max(...ladoRecorte.grande) === 4096 && Math.abs(ladoRecorte.grande[0] / ladoRecorte.grande[1] - 5 / 7) < 0.01 && ladoRecorte.pequeno.join() === '2000,3000',
    `recorte de um papel: de uma imagem de 5000 x 7000 sai com ${ladoRecorte.grande.join(' x ')} (no máximo 4096 de lado, mesma proporção); o de 2000 x 3000 sai inteiro (${ladoRecorte.pequeno.join(' x ')})`);
  await page.close();

  // 25. Laudo de exame em PDF com texto: o tipo é descoberto pelo texto do arquivo (sem foto, sem o leitor de fotos e
  // sem IA); o laudo de várias páginas é um papel só (a página só com o cabeçalho é do laudo); a página de outro papel
  // no mesmo arquivo (a nota da clínica) continua a ser o que é, com o seu valor
  const infoLaudo = pg => pg.evaluate(() => ({ tipos: papers.map(p => p.tipo), rotulo: document.getElementById('docTypeLabel').textContent,
    paginas: papers.map(p => (p.fonte.paginas || []).length), texto: papers.map(p => p.readings.map(r => r.text).join('\n')).join('\n'),
    pesados: performance.getEntriesByType('resource').map(e => e.name).filter(n => /tesseract|traineddata/.test(n)).length }));
  page = await open();
  await send(page, [laudoPdf], 'auto');
  const iLaudo = await infoLaudo(page);
  check(iLaudo.tipos.join() === 'exame-imagem' && /Exame de imagem/.test(iLaudo.rotulo) && iLaudo.paginas[0] === 3 && /Pagina 3 de 3/.test(iLaudo.texto) && iLaudo.pesados === 0,
    `laudo de ultrassom em PDF de 3 páginas: um papel só (${iLaudo.tipos.length}), reconhecido como exame de imagem (${iLaudo.tipos.join()}; "${iLaudo.rotulo}"), com as ${iLaudo.paginas[0]} páginas `
    + `(texto até a última: ${/Pagina 3 de 3/.test(iLaudo.texto)}), sem carregar o leitor de fotos (${iLaudo.pesados} arquivos do Tesseract)`);
  await page.close();
  page = await open();
  await send(page, [examePdf], 'auto');
  const iExame = await infoLaudo(page);
  check(iExame.tipos.join() === 'resultado-exame' && iExame.paginas[0] === 2 && /Pagina 2 de 2/.test(iExame.texto),
    `exame de laboratório em PDF de 2 páginas: um papel só (${iExame.tipos.length}), resultado de exame (${iExame.tipos.join()}), com as ${iExame.paginas[0]} páginas`);
  await page.close();
  page = await open();
  const ln = await send(page, [laudoNotaPdf], 'auto');
  const iNota = await infoLaudo(page);
  check(iNota.tipos.join() === 'exame-imagem,nfce' && ln.values[1] === 'R$ 300,00',
    `laudo e nota da clínica no mesmo PDF: dois papéis, cada um com o seu tipo (${iNota.tipos.join()}); o valor da nota continua lido (${ln.values[1]})`);
  await page.close();

  check(external.size === 0, 'nenhum pedido para fora do app' + (external.size ? ': ' + [...external].join(', ') : ''));
  check(logs.length === 0, 'nenhum erro de página' + (logs.length ? ': ' + logs.join(' | ') : ''));
  await browser.close();
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(failed ? `\n${failed} verificação(ões) falharam` : '\nTudo certo');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
