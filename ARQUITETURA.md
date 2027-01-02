# Leitor OCR — arquitetura (leia antes de mexer)

Briefing para qualquer pessoa ou IA. O Leitor OCR é duas coisas:

1. **O motor de leitura SolverONE** (`leitura.js` + pastas `leitura/`, `leitores/`, `formatos/`): lê fotos e arquivos no próprio aparelho e devolve os campos de cada documento. É feito para ser **copiado** pelos outros apps (MoneyTRIO, HyperNutry, OmniLife...). A cópia mestre mora aqui; nos outros apps, essas pastas são idênticas e não se editam (pedido de mudança vem para cá).
2. **O app de referência** (`index.html`, a página, e `app.js`, o código dela): as telas do leitor de comprovantes. Ele usa o motor exatamente como um app filho usaria, só pelas funções `Leitura.*`.

JavaScript, HTML e CSS puros, sem framework e sem build. Nada é buscado na internet: o motor de OCR, os leitores de código e o leitor de PDF estão no repositório. Dados só no aparelho (`localStorage`).

## Ideia central: capacidades por demanda

O motor não é um pacote único. Cada capacidade mora em arquivos próprios e só carrega quando um documento precisa dela; as partes pesadas só **baixam** na primeira vez em que são usadas (ou quando a pessoa toca em "Guardar tudo", em Ajustes) e ficam guardadas no aparelho.

**Regra do dono (01/01/2027):** o leitor tem de estar treinado para ler qualquer tipo de documento, mas a primeira camada só descobre **que arquivo é** (foto, PDF com texto, PDF sem texto, planilha, OFX...) e **que papel é**, por regras, sem IA; só depois chama o recurso adequado. Nada pesado carrega à toa: um PDF com texto é lido direto do arquivo, sem o leitor de fotos (os testes 16 e 25 do `testes/offline.js` conferem), e a IA só entra quando a pessoa pede.

| Capacidade | Arquivos | Carrega quando | Pesado (baixa no 1º uso) |
|---|---|---|---|
| Entender texto (valor, data, CNPJ, chave, estabelecimento, tipo) | `leitura/texto.js` | sempre (página) | — |
| Relações entre papéis (mesma compra, pagamento dividido, minha parte) | `leitura/relacoes.js` | sempre | — |
| Ler texto em foto (OCR) | `leitura/foto.js` | primeira foto | `tesseract/` (9,4 MB) |
| Leitor neural das fotos (PaddleOCR PP-OCRv5 mobile, segundo leitor que confere o valor) | `leitura/neural.js` | primeira foto | `libs/onnx/` (onnxruntime-web, 15 MB) e `libs/ppocr/` (modelos, 12,9 MB) |
| QR code e código de barras | `leitura/codigos.js` | primeira foto | `libs/zxing.min.js`, `libs/jsQR.js` (0,6 MB) |
| PDF (texto direto ou página como foto) | `formatos/pdf.js` | primeiro PDF | `libs/pdfjs/` (1,8 MB + fontes) |
| TXT | `formatos/texto.js` | primeiro .txt | — |
| CSV | `formatos/csv.js` | primeiro .csv | — |
| OFX (extrato/fatura do banco) | `formatos/ofx.js` | primeiro .ofx | — |
| Planilha Excel (XLSX) | `formatos/zip.js` + `formatos/xlsx.js` | primeiro .xlsx | — (usa o descompactador do navegador) |
| Word (DOCX) | `formatos/zip.js` + `formatos/docx.js` | primeiro .docx | — |
| Ler com IA online, pela chave da pessoa (Gemini, Claude) | `leitura/ia.js` | sempre (página) | — |
| Visor de 7 segmentos, tabela por posição, rosto | — | ainda não existem | listadas no catálogo como `futuro` |

A lista oficial está em `leitura/catalogo.js` (`capacidades`). O `sw.js` guarda o básico na primeira visita e as pastas `tesseract/` e `libs/` só ao passar por elas, numa cópia (`dgo-leitor-ocr-pesado-1`) que atravessa as atualizações sem baixar tudo de novo.

## Mapa dos arquivos

| Arquivo | O que faz |
|---|---|
| `leitura.js` | Porta de entrada (global `Leitura`): carregar capacidades sob demanda, registro de leitores, `abrir`, `acharPapeis`, `ler`, `lerArquivo`, `resultado`, e o app certo de cada documento (`espiar`, `ondeLer`, `appsDoTipo`). |
| `leitura/catalogo.js` | Capacidades, formatos de arquivo aceitos (e os recusados com o motivo), **todas as famílias e tipos de documento** com o leitor de cada um, o que vão precisar e a classe de privacidade. |
| `leitura/texto.js` | Campos a partir do texto (`parseDocument`, `findMoney`, `parseChave`, `pickEstablishment`), tipo pelo texto (`detectDocType`), valor confirmado (`agreedValue`) e o resultado de um papel (`buildResult`). |
| `leitura/foto.js` | Inclinação pelos centros das letras (`anguloLinhas`), papéis na foto (`findPapers`), recorte, limpeza do fundo, as várias leituras com o Tesseract em cada posição (`readPaper`, `lerFotos`) e o valor em letra grande lido à parte (`lerValorGrande`). |
| `leitura/neural.js` | O segundo leitor das fotos: PaddleOCR PP-OCRv5 mobile (detecção de linhas + leitura latina, ONNX) no onnxruntime-web, um fio só, sem internet. `Leitura.neural.ler(canvas)` → `{ text, lines, words, conf }` (o mesmo formato de uma leitura do Tesseract) ou `null` se não puder rodar; `iniciar()` carrega os arquivos uma vez. Usado por `readPaper` como mais uma leitura (`bin: 'neural'`), sobre o recorte em cores (`buildOcrCanvas(..., 'cru', ...)`). Ver NOTAS, item 41. |
| `leitura/codigos.js` | `readCodes`: QR e códigos de barras (ZXing + jsQR). |
| `leitura/relacoes.js` | `Leitura.relacionar(papeis)`: mesma compra (a nota e a via do cartão; o canhoto e o aviso do banco), aviso repetido em dois prints, pagamento dividido, quem pagou e "minha parte" (cartões da pessoa pelos 4 últimos dígitos, em `localStorage` `leitor_meus_cartoes`). |
| `leitura/estabelecimentos.js` | Quem é a loja: `Leitura.estabelecimento({ razao, cnpj, cabecalho })` pela raiz do CNPJ na base, `Leitura.categoriaDe(descricao)` e o nome corrigido pela pessoa (`localStorage` `leitor_nomes_estabelecimentos`). Com internet, `Leitura.consultarCnpj(cnpj)` pergunta à consulta pública de CNPJ quem é a loja fora da base (resposta em `localStorage` `leitor_cnpj_consultados`; `Leitura.consultaCnpjLigada()` / `ligarConsultaCnpj(sim)` é a chave de Ajustes; `Leitura.categoriaDoCnae(cnae)` é a tabela atividade → categoria). Ver "Lojas". |
| `dados/estabelecimentos.json` | A base de lojas: raiz do CNPJ, razão social, nome fantasia e categoria das redes comuns (dado público). |
| `leitura/modelos.js` | Leitura por modelo (MODELOS.md): `Leitura.modelos.reconhecer(texto, tipo)`, `aplicarEm(reading, tipo)` → `{ modelo: { id, versao, nome, tipo }, fields, campos, itens ou tabela, conferido, falhas, impressao }`, `lista()`, `adicionar(modelo)` / `remover(id)` (modelos da pessoa, `localStorage` `leitor_modelos_pessoais`), `falhas()` (`leitor_modelos_falhas`), `Leitura.esqueleto(texto)`. |
| `dados/modelos.json`, `dados/amostras/*.txt` | O catálogo de modelos (só regras) e a amostra-esqueleto de cada um (texto do pdf.js, dígitos → 0, nomes → X). |
| `leitura/varios.js` | Vários canhotos numa foto, um item por canhoto, no contrato estável para outros apps: `Leitura.lerVarios(arquivos)` (ver "Vários canhotos numa foto"). |
| `leitura/ia.js` | Ler a foto com uma IA online (nível C): `Leitura.ia.provedores()`, `guardarChave(prov, chave)` (testa na lista de modelos e guarda no cofre comum `cofre.js`, trancada por PIN; devolve uma promessa), `apagarChave(prov)` (também uma promessa: com o cofre trancado, pede o PIN), `provedorAtual()`, `lerFoto(img)` (Gemini ou Claude, pedido em JSON), `aplicar(papel, lido, atuais)` (campos só onde estava vazio; valor vira sugestão), `explicar(erro)`, `precisaPerguntar(tipo)`, `sozinha()`. Ver "Ler com IA". |
| `leitores/*.js` | Um arquivo por tipo de documento que já tem leitor próprio: `os-oficina` (ordem de serviço de oficina de carro, duas partes; ver "Ordem de serviço de oficina"), `cartao-plastico` (a frente do cartão de crédito ou débito, `Leitura.lerCartao`; ver "Cartão de crédito ou débito pela câmera"), `cartao`, `nfce` (também o total do DANFE, conferido pela soma da nota, e os produtos do cupom; ver "Produtos da nota"), `conta`, `transferencia` (Pix, TED), `boleto` (valor e vencimento da linha digitável, conferidos pelos dígitos verificadores; as partes do valor; o valor pago no comprovante), `arrecadacao` (conta de luz, água, gás, telefone, imposto e multa pelo código de 48 números), `recibo` e `orcamento` (papéis de texto que também têm o campo Valor, com um valor só; ver "Na 0.9.23"), `extrato` (o **leitor de lançamentos**: um só para extrato, fatura e print de notificação, de qualquer banco; ver "Lançamentos"). |
| `formatos/*.js` | Um arquivo por tipo de arquivo. |
| `index.html`, `app.js` | A página (`index.html`: estrutura, estilos e o cabeçalho de segurança, sem nenhum script escrito dentro) e o código da tela (`app.js`, onde ficam `APP_VERSION` e `APP_UPDATED`). Telas: capturar, abas dos papéis, campos para conferir, histórico, exportar, ajustes. Janelas: `detailDialog`, `confirmDialog`, `docTypeDialog`, `cameraDialog`, `papersDialog`, `passwordDialog` (todas `<dialog>` nativo). |
| `sw.js` | Uso sem internet. `VERSAO` acompanha `APP_VERSION` do `app.js`. Arquivo novo do app entra em `ARQUIVOS`. A versão nova assume na hora (skipWaiting + clients.claim); a tela mostra a faixa "Nova versão pronta" (Atualizar / Depois) quando ela assume (`controllerchange`), nunca na primeira visita, e espera a leitura em andamento terminar. |
| `janela.js`, `cofre.js` | **Cópias sem mexer dos mestres da plataforma** (moram no `rootify-one`; nunca editar aqui, só trocar a cópia inteira): a janela comum (`SolverJanela` 1.0.2) e o cofre das chaves de IA (`SolverCofre` 1.6.1), trancado por PIN ou pela digital. Carregam antes do motor. Ver "Segurança da página, cofre e manifesto". |
| `arquitetura.json` | O manifesto do app para o ArchONE (contrato 1): módulos, dados, serviços de fora, fluxos, cópias dos mestres, bibliotecas e testes. Muda junto com a arquitetura; `versao` acompanha `APP_VERSION`. |
| `testes/arquitetura.js` | Cópia sem mexer do conferidor da plataforma (1.8.0): `node testes/arquitetura.js --codigo-estrito` confere o manifesto e se o código bate com ele (endereço de fora não declarado, chave guardada fora do cofre, biblioteca vinda de outro site). O `testes/offline.js` roda isso no teste 22. |
| `testes/medir.js` | Mede a leitura em fotos reais (fora do repositório) contra um gabarito. |
| `testes/offline.js` | Testa sem dados pessoais: uso sem internet, partes pesadas por demanda, PDF (com senha também), TXT, CSV, OFX, XLSX, DOCX, várias fotos, pagamento dividido, lançamentos de extratos, fatura e print de mentira, loja pela base e produtos de um cupom de mentira, prints com aviso repetido e o canhoto da mesma compra, câmera, faixa de versão nova. |
| `testes/tipo-do-papel.js`, `testes/campos-do-papel.js` | Testes rápidos das regras de texto, sem navegador e com papéis inventados (`testes/motor-sem-navegador.js` carrega o motor no Node): o tipo dado a cada papel, e o valor, a data e o nome da loja que saem dele. Rodam em segundos: `node testes/tipo-do-papel.js` e `node testes/campos-do-papel.js`. |
| `NOTAS-leitor-ocr.md` | Como a leitura funciona, por que cada decisão foi tomada, os números de cada etapa e as pendências. |
| `ESTRATEGIA-leitura.md`, `PEDIDOS.md` | O plano do motor único para todos os apps e os pedidos que chegam dos outros apps. |

## O caminho de um documento

1. `Leitura.abrir(arquivos, aviso, pedirSenha)` → **fontes**. Cada foto, página de PDF, aba de planilha ou texto vira uma fonte: `{ nome, img }` (ler como foto), `{ nome, texto }` (texto pronto), `{ nome, linhas }` (tabela) ou `{ nome, itens, info }` (lançamentos de OFX). Arquivo que não abre volta em `recusados`, com o motivo, sem atrapalhar os outros. PDF com senha (fatura e extrato de banco costumam ter): o motor chama `pedirSenha(nome, errou)`, que o app responde com a senha digitada (ou nada, para pular o arquivo); a senha só abre o arquivo naquele momento e não é guardada. Sem `pedirSenha`, o PDF com senha volta em `recusados`.
2. A tela pergunta o tipo (o OFX já diz que é extrato ou fatura) e, em foto, se há vários papéis (`Leitura.acharPapeis`).
3. `Leitura.ler(fontes, { tipo, aviso, progresso })` → **papéis**, um por documento, cada um com `result` (`fields`, `valor`, `candidates`, `status`, `itens`...). Foto passa pelo OCR (cada papel endireitado sozinho; várias leituras; o valor só vale quando duas leituras diferentes concordam, ou quando a faixa do valor em letra grande, lida à parte, foi lida igual em dois tamanhos sem dúvida; quando as duas discordam, as opções vão para a pessoa). Texto de arquivo é exato: uma leitura basta. Lançamentos (`result.itens`, no formato da seção "Lançamentos") vêm do arquivo (OFX, CSV, planilha) ou do texto lido (extrato, fatura e print), pelo leitor de lançamentos.
4. `Leitura.relacionar(papeis)` acrescenta os campos de relação.

## Detecção automática da categoria e do tipo

- **Tipo de arquivo**: pela extensão e pelo tipo que o navegador informa (`L.formatoDe`); formato antigo é recusado com o motivo.
- **Tipo de documento** ("Não sei, descobrir", `detectDocType` em `leitura/texto.js`): primeiro os leitores de dinheiro (cartão, nota, conta), pelos `sinais` de cada um, porque são eles que leem o valor; se nenhum reconhece o papel, os outros tipos do catálogo, pelas palavras de `SINAIS` em `leitura/catalogo.js` (3 ou mais no texto; ganha o que tiver mais). O tipo descoberto vem com a categoria ("Saúde › Pedido de exame") e já fica no registro, mesmo antes de o tipo ter leitor próprio (aí ele é lido como texto livre).
- **Boleto e conta com código**: uma linha digitável (47 números) ou um código de barras (44) cujos dígitos verificadores conferem é boleto, antes de tudo; o código de arrecadação (48 números, começa com 8) diz pelo 2º número se é conta de consumo, imposto ou multa. O valor (e, no boleto, o vencimento e o banco) sai do código, não do texto em volta. Comprovante de pagamento de boleto mostra o valor pago; o do boleto fica em outro campo.
- **Documento de contas** (`forte` no catálogo: fatura, extrato, prestação de contas do condomínio, Imposto de Renda, investimento, seguro): fala de crédito e débito como um comprovante; com 6 ou mais sinais dele, ganha dos leitores de dinheiro (o de mais sinais). Num PDF de várias páginas, o tipo vem do texto de todas as páginas juntas, e as páginas com texto de um documento de contas viram um papel só (o total fica numa página e as compras em outras).
- **Laudo de exame** (0.9.21): exame de imagem é o papel que traz duas marcas, as duas (`PROPRIOS`): o nome de um exame de imagem ou de procedimento (ou um termo que só laudo de imagem usa) e uma seção de laudo no começo de uma linha (análise, conclusão, impressão, técnica, achados...). Só o nome do exame não basta: a nota e a conta da clínica, o pedido, o agendamento, o atestado e o relatório do médico também o trazem, e continuam como eram (a nota e a conta com o leitor de dinheiro, que lê o valor). Laudo de biópsia é resultado de exame, pelas seções dele. Num PDF de várias páginas, a página entra no papel do laudo de cima só quando continua o mesmo laudo: sem outro paciente, sem outra data e, se sozinha não é nada, sem dinheiro e repetindo o cabeçalho ou seguindo com palavras de laudo. Dois exames diferentes, a nota, o recibo ou a receita no mesmo arquivo continuam papéis separados.
- **Arquivo que já diz o que é**: OFX (e OFC 1.06) é extrato ou fatura, uma aba por conta ou moeda, com o símbolo da moeda (US$, €...), nunca "R$" para outra moeda; CSV, planilha e TXT com ";" e colunas de data e valor viram lançamentos.
- A pessoa sempre confere e pode trocar o tipo; quando o texto parece outro tipo, aparece "Parece ser: ...".

## Documento no app certo

Cada família do catálogo (ou tipo) diz qual app da SolverONE cuida dela (`apps` em `leitura/catalogo.js`): dinheiro → MoneyTRIO; saúde e esteira → RiseONE; alimentos → HyperNutry; bioimpedância e dieta → RiseONE e HyperNutry; documentos pessoais, escola, casa e carro, prints e recados → OmniLifeONE. O Leitor OCR aceita todos.

No app filho, antes da leitura completa:

```js
Leitura.app = 'hypernutry';                      // quem é este app
const tipo = await Leitura.espiar(fonte);        // uma leitura só, ~2 s (arquivo: na hora)
const outro = Leitura.ondeLer(tipo);             // null = é deste app, ou não dá para saber
if (outro) avisar(outro.texto + ' Ler aqui mesmo?', outro.apps[0].url);
```

`ondeLer` só avisa quando o tipo foi reconhecido: na dúvida (texto livre), não atrapalha. Medido nas 52 fotos de 17/10 como se fosse o HyperNutry: avisou em 15 dos 37 documentos de outros apps, sempre com o app certo, e em nenhum dos 14 documentos do próprio HyperNutry.

## Ensinar um tipo novo de documento

1. Ver se ele já está em `leitura/catalogo.js` (quase todos estão, ainda sem leitor, mas já com as palavras que o denunciam em `SINAIS`). Sem leitor, ele é lido como texto livre e o registro já guarda o tipo.
2. Criar `leitores/<id>.js` chamando `Leitura.registrarLeitor({...})` com:
   - `id`, `vitais` (campos que ficam em vermelho quando faltam, ex. `['Valor']`);
   - `sinais` (regex com `/g`: palavras que denunciam o tipo; 3 ou mais = é esse tipo), `palavras` (o que acompanha o valor), `ignorar` (linhas que nunca têm o valor);
   - `dataDaCompra: true` quando a data do papel é a de uma compra (canhoto, cupom, conta): nunca futura, quase sempre recente; liga a regra do ano e a releitura da linha da data (ver "Na 0.9.9", em "Como acha os papéis");
   - `campos(textUpper, fieldsMap)` para campos só dele (ex.: o cartão tem bandeira, NSU, final do cartão);
   - `exato(readings, codes)` → `{ valor, campos, itens?, status }` quando o valor pode ser conferido (código com dígito verificador no `boleto` e na `arrecadacao`; soma da nota no `nfce`): esse valor ganha do texto; `soCodigo: true` no leitor impede de tirar o valor do texto quando o código não vem;
   - ou `daTabela(linhas)` e `resultado(papel)` quando o documento é uma lista (ex.: `extrato`);
   - documento que é uma lista de lançamentos (extrato, fatura, carteira digital, print) não ganha leitor próprio: usa `leitor: 'extrato'`, o leitor de lançamentos (ver "Lançamentos").
3. No catálogo: `leitor: '<id>'` no tipo e o id em `leitores` (a ordem é a da detecção).
4. Pôr o `<script src="leitores/<id>.js">` no `index.html` e o arquivo na lista do `sw.js`.
5. Medir com fotos reais e gabarito (`testes/medir.js`) antes e depois, e contar o resultado numa tabela.

## Lançamentos: um leitor só e um formato só

**Um leitor para todo extrato e fatura** (`leitores/extrato.js`): conta corrente, poupança, cartão de crédito e carteira digital, de qualquer banco, em PDF com texto, PDF escaneado, foto ou print de notificação. Não existe código nem arquivo por banco.

- **Pelo jeito das linhas.** Um lançamento é data + descrição + valor + sinal. Datas "dd/mm", "dd/mm/aaaa", "12 out"; valores com ou sem R$, com ou sem ponto de milhar (e "1,234.56" em conta em dólar). O sinal vem de D/C, de + e −, de parênteses, das colunas de débito e crédito ou, sem nada escrito, do costume do papel (quando só a saída tem sinal, sem sinal é entrada) e das palavras (pagamento, estorno, compra, crédito). O valor pode estar na linha da data, na de cima ou na de baixo; a descrição, na mesma linha ou nas vizinhas (o histórico em cima e o detalhe embaixo). Em PDF com texto, o `formatos/pdf.js` entrega também onde fica cada pedaço da linha (`posicoes`): por ela o leitor acha a coluna de débito e a de crédito, e lê a fatura impressa em duas colunas uma coluna de cada vez (o que também dá o cartão de cada compra). Na foto, as duas leituras são alinhadas: o lançamento lido igual nas duas fica confirmado, o lido com valor diferente fica de fora, e linha com duas colunas misturadas não entra.
- **Dica de banco é só dado.** A tabela `DICAS` diz, para um banco, as palavras do cabeçalho, onde fica o histórico e como ele marca o sinal. Sem dica que bata, o leitor faz igual: a dica só desempata o que o papel não deixa claro.
- **A soma confere, não esconde.** Extrato: o saldo de antes mais os lançamentos tem que dar o saldo depois do último. Fatura: os lançamentos dão um total impresso (as compras, os lançamentos de um cartão) ou o saldo da fatura anterior mais os lançamentos dá o total. Sinal em dúvida ("LOJA - 75,00") e encargo sem data (IOF) entram do jeito que fecha a soma. Quando nada fecha, os lançamentos aparecem assim mesmo, com `conferido: false` e o aviso "a soma não fecha com o saldo (diferença de R$ X)", para a pessoa corrigir na tela. O valor principal do papel segue a regra do projeto: vazio em vermelho antes de errado.
- **Nada inventado.** Sem nenhum lançamento confiável, a tela mostra o texto lido e diz numa frase por quê ("Não achei lançamentos: nenhuma linha começa com uma data").
- **Pagamento e estorno do mesmo valor no mesmo dia** não somem nem se juntam: os dois ficam, com `anulado: true` (a tela mostra riscado). O app que importa (MoneyTRIO) decide se esconde.

**O lançamento**: o mesmo formato para todo tipo de documento e todo app. Os campos de antes (`data`, `descricao`, `valor`) não mudaram; os outros são acréscimos.

| Campo | O que é |
|---|---|
| `data` | "dd/mm/aaaa". Na compra parcelada, o dia da compra |
| `hora` | "hh:mm", quando o papel diz (print de notificação) |
| `descricao` | como está no papel |
| `valor` | número com sinal: negativo é saída, positivo é entrada |
| `moeda` | "BRL", "USD", "EUR"... |
| `entrada` | `true` quando o dinheiro entra (`valor > 0`) |
| `tipo` | "compra", "pagamento", "estorno", "encargo", "anuidade", "transferencia" ou "outro" (pelas palavras) |
| `parcela` | `{ n, de }` na compra parcelada ("3/10" → `{ n: 3, de: 10 }`) |
| `cartaoFinal` | os últimos números do cartão (fatura e print), nunca o número inteiro |
| `categoria` | a categoria da loja pela base ("Mercado", "Transporte"...), só quando a descrição tem o nome de uma rede conhecida; senão o campo não vem (nada chutado) |
| `repetido` | o papel onde o mesmo aviso já está (dois prints que se cobrem): este não conta de novo |
| `mesmaCompra` | o papel do canhoto do cartão da mesma compra (mesmo valor e dia, hora perto ou o mesmo cartão): a compra conta uma vez |
| `conferido` | `true` quando a soma fechou com o saldo ou o total impresso, ou quando veio de arquivo de dados do banco (OFX, CSV, planilha); `false` = a pessoa confere |
| `anulado` | `true` no pagamento e no estorno do mesmo valor no mesmo dia |
| `origem` | `{ papel, pagina?, linha? }`: o papel (nome do arquivo ou da aba), a página do PDF e a linha |

```js
{ data: '10/08/2026', descricao: 'LOJA DE MOVEIS EXEMPLO 3/10', valor: -250, moeda: 'BRL', entrada: false, tipo: 'compra',
  parcela: { n: 3, de: 10 }, cartaoFinal: '0001', conferido: true, origem: { papel: 'fatura.pdf', pagina: 1, linha: 8 } }
```

No papel: `result.itens` (a lista), `result.conferido` e, quando a soma não fecha, `result.diferenca` (em reais).

## Produtos da nota

O cupom fiscal (NFC-e, SAT) traz os produtos, um por linha ou com a quantidade e o peso na linha de baixo ("0,500 kg X 19,90"), e às vezes o "desconto sobre item" na linha seguinte. **Produto não é lançamento**: o papel continua com um valor só (o valor a pagar); a lista é detalhe da compra.

| Campo | O que é |
|---|---|
| `codigo` | o código do produto (barras ou interno), quando lido |
| `descricao` | como está no cupom |
| `qtd` | quantidade (peso em kg no produto pesado) |
| `unidade` | "UN", "kg", "LT"... |
| `precoUnit` | preço da unidade (ou do kg) |
| `desconto` | o desconto do item, em reais, quando há |
| `valor` | o valor do item, antes do desconto |
| `conferido` | `true` só quando a soma dos itens menos os descontos dá o "valor a pagar" impresso; `false` = a tela mostra a lista para conferir |

```js
{ codigo: '2000000000015', descricao: 'QUEIJO EXEMPLO FATIADO', qtd: 0.5, unidade: 'kg', precoUnit: 19.9, valor: 9.95, conferido: true }
```

No papel: `result.produtos` (a lista), `result.produtosConferido` e, quando não fecha, `result.produtosDiferenca` (em reais: o valor a pagar menos a soma). Quando a soma fecha, ela também confirma o valor do papel ("Valor conferido pela soma dos produtos"). Na foto, cada produto vale pela conta do próprio cupom (quantidade × preço = valor) ou pelo que duas leituras leram igual; o que fica em dúvida não entra. A tela mostra "12 produtos" fechado embaixo dos campos, e o registro salvo guarda a lista.

## Lojas: a base de estabelecimentos

- **Razão social pelo papel.** É a primeira linha de texto do alto que não é endereço, bairro, cidade, CEP, telefone nem CNPJ; linha com SA, LTDA, CIA, EIRELI ou ME ganha.
- **Rede pela raiz do CNPJ.** Os 8 primeiros números do CNPJ são iguais em todas as lojas da mesma empresa. `dados/estabelecimentos.json` liga a raiz ao nome fantasia e à categoria (`{ cnpjRaiz, razao, fantasia, categoria, nomes?, marcas? }`; `nomes` acha a rede pela descrição de um lançamento, "IFD*LOJA"; `marcas` separa as marcas da mesma empresa pelo cabeçalho). Cada raiz foi conferida nos dados abertos de CNPJ da Receita Federal. O CNPJ só vale com os dois dígitos verificadores certos.
- **Na tela**: Estabelecimento mostra o nome fantasia quando a raiz é conhecida; a razão social fica em "Razão social" e a categoria em "Categoria". Loja fora da base fica com a razão lida, sem categoria: nada é chutado.
- **No papel**: `result.estabelecimento = { razao, fantasia?, categoria?, cnpj, cnpjRaiz, filial }`.
- **Com internet, loja fora da base (nível B, 0.7.8).** Depois de ler, `Leitura.ler` chama `Leitura.consultarCnpj` para cada papel com CNPJ válido que a base não conhece: pergunta a `minhareceita.org/<cnpj>` (dados abertos da Receita Federal; se não responder em 8 s, `brasilapi.com.br/api/cnpj/v1/<cnpj>`), guarda `{ razao, fantasia, cnae, atividade, quando }` em `localStorage` `leitor_cnpj_consultados` (ou `{ semDados: true }` quando não existe) e refaz o resultado do papel. `Leitura.estabelecimento` lê essa resposta guardada como lê a base: razão social exata; em `fantasia`, o nome fantasia registrado ou, sem ele, o nome impresso no papel quando não é a própria razão social (`mesmoNome`: a primeira palavra que identifica a loja aparece na razão oficial); categoria pela atividade (`Leitura.categoriaDoCnae`: tabela curta em `estabelecimentos.js`, por grupo do CNAE); atividade fora da tabela fica sem categoria e mostra a descrição oficial em "Atividade". Só o número do CNPJ sai do aparelho; sem internet, com a consulta desligada em Ajustes (`leitor_consulta_cnpj` = `nao`) ou sem resposta, nada muda. Falha de rede não é guardada (tenta na próxima leitura).
- **Nome corrigido.** Quando a pessoa corrige o nome da loja de um CNPJ e salva, o aparelho lembra (`localStorage` `leitor_nomes_estabelecimentos`, como `leitor_meus_cartoes`) e da próxima vez o nome dela aparece.
- **A nota no site da Sefaz.** O QR code de uma NFC-e é o endereço da página oficial da nota. `buildResult` põe esse endereço em `result.sefaz` (`Leitura.texto.linkSefaz`: só `http(s)` em domínio `.gov.br`; qualquer outro endereço impresso num papel é ignorado) e a tela mostra o botão "Ver a nota no site da Sefaz", que abre a página em outra aba (com internet). O app não lê os dados da página: a Sefaz bloqueia pedidos automáticos e o navegador não deixa um site ler a página de outro; isso exigiria um servidor.
- **Um dia no RootifyONE.** A base vai morar no RootifyONE ("Conteúdo dos apps"), editada lá e servida a todos os apps. Os outros apps leem pelo mesmo caminho: `Leitura.estabelecimento(...)` e `Leitura.categoriaDe(...)`; só muda de onde `Leitura.carregarEstabelecimentos` busca o arquivo.

**Copiar o motor para os outros apps fica para depois**: MoneyTRIO, HyperNutry e OmniLife recebem esta versão do motor cada um no seu próprio PR.

## Ler com IA (nível C, 0.8.0)

- **A leitura no aparelho vem sempre primeiro.** A IA é um extra: só em foto, só com internet e só com uma chave da pessoa. Sem chave, o botão não existe e nada sai do aparelho.
- **Cofre comum (0.9.14).** A chave mora **só** no cofre comum da plataforma (`cofre.js`, `SolverCofre`), com o nome `ia:<provedor>` (`ia:gemini`, `ia:anthropic`), embaralhada (AES-GCM) e trancada por um PIN que a pessoa cria ao guardar a primeira chave (ou pela digital do aparelho, que o próprio cofre oferece depois do PIN). Como os apps moram na mesma origem, a chave colada em qualquer app vale em todos. `leitura/ia.js` pede a chave ao módulo comum quando o app que carregou o motor tem um (`DGO.ia.lerChave`, que usa o mesmo cofre) e, sem módulo, direto ao cofre (`SolverCofre.ler`); **nunca lê nem grava chave em texto aberto**, e sem cofre nem módulo na página não há chave (`temChave()` responde `false`). Saber se há chave não abre o cofre (`SolverCofre.tem`); usar a chave abre: trancado, o cofre mostra a janela do PIN, e "Agora não" vira o erro `cofre-trancado` (nada sai do aparelho; `explicar` conta o motivo). A tela liga as regras do PIN (`SolverCofre.proteger`, o padrão da plataforma para app com dado pessoal): com chave guardada, o PIN é pedido ao abrir e ao recarregar; o cofre tranca ao sair do app, com 1 minuto escondido e com 5 minutos sem uso (uma leitura em andamento só adia); "Agora não" deixa usar o app trancado; sem chave guardada, nunca pede nada. Com "usar a IA sozinho" e o cofre trancado, o PIN é pedido uma vez só por leva de papéis. **Chave de versão antiga**: a que ficou em texto aberto num dos lugares antigos que o cofre conhece (`SolverCofre.fontes()`: `dgo:global:chaves-ia`, do módulo comum antigo, e `dgo:global:ia`, de outro app) continua valendo (o cofre a encontra, a tela mostra "chave guardada") e é copiada para o cofre quando a pessoa cria o PIN. O cofre **deixa a cópia aberta** de propósito (outros apps antigos ainda leem dali), então o motor conta isso em `provedores()[i].copiaAberta` e o quadro de Ajustes avisa, com o botão "Tirar a cópia antiga" (`Leitura.ia.tirarCopiaAberta(prov)`: tira só a cópia aberta daquele provedor, e só se a chave já está no cofre). Sem a pessoa pedir, a cópia aberta de um provedor sai em dois casos: ao **apagar** a chave (senão ela "voltaria") e ao **guardar uma chave nova** (senão a velha ficaria legível sem PIN); nos dois, o resto do que o outro app guardou e as chaves dos outros provedores ficam como estavam. Falha do cofre que não é PIN (navegador sem espaço) vira o erro `cofre-falhou`, com aviso próprio. O quadro de Ajustes se redesenha quando o cofre muda por fora (`cofre:mudou`, de outro app ou outra aba), menos com uma chave sendo digitada. `dgo:global:ia-por-uso` (`{ visao }`) diz qual provedor lê fotos quando há mais de uma chave; `dgo:global:ia-modelos` guarda o modelo escolhido por provedor (nenhum dos dois é segredo). Nada disso entra no repositório.
- **Provedores.** `gemini` (Google, grátis, `x-goog-api-key`, `generateContent` com `responseMimeType: application/json`) e `anthropic` (Claude, pago, `/v1/messages` com `anthropic-dangerous-direct-browser-access: true`). Ao guardar a chave, o app lista os modelos que ela aceita e escolhe um (o Flash mais novo sem variante; no Claude, Sonnet, senão Haiku); modelo aposentado (404) é trocado sozinho.
- **O que sai.** A foto do papel reduzida a 1600 px em JPEG e o pedido em texto (os campos do app em JSON, com a ordem de usar `null` no ilegível e nunca inventar). Nunca o histórico, outros papéis ou a chave de outro provedor.
- **O que entra.** `Leitura.ia.aplicar`: cada campo da IA entra só onde estava vazio, com `ia: true` (a tela mostra a borda tracejada); o valor nunca entra sozinho: fica em `result.ia.sugestao` e a tela mostra o botão "Usar R$ X" (um toque), também quando a leitura do aparelho e a IA discordam; quando concordam, `result.ia.concorda`. Produtos só quando o papel não tinha nenhum (`result.produtosIA`); o tipo da IA vira dica (`result.hint`) quando o papel ficou sem tipo.
- **Consentimento.** `index.html` pergunta antes de mandar (diálogo `#iaDialog`, com "não perguntar de novo" para comprovantes e notas, guardado em `leitor_ia_avisado`); saúde, documento pessoal e rosto (classes do catálogo) perguntam sempre. A opção de Ajustes "usar a IA sozinho" (`leitor_ia_sozinha`) manda, sem perguntar, só os papéis de dinheiro que ficaram sem valor.
- **Erros** em linguagem de gente (`Leitura.ia.explicar`): chave recusada, cota ou crédito no fim, fora do ar, demorou (45 s), resposta ilegível, sem internet.
- **Vários papéis numa foto**: a IA recebe só o recorte do papel (`papel.box`, guardado por `lerFotos` em `leitura/foto.js`), não a foto inteira.
- **Ainda não**: a chamada da IA não entra no trabalho guardado (ver "Leitura que não cancela"); a resposta chega ao papel mesmo trocando de aba, mas uma página recarregada no meio perde a chamada.

## Abrir um formato novo de arquivo

Criar `formatos/<id>.js` com `Leitura.formatos.<id> = async arquivo => [partes]`, declarar a capacidade e o formato (extensões) no catálogo, pôr o arquivo no `sw.js` e um caso no `testes/offline.js`. Se precisar de biblioteca, ela vai para `libs/` (pesada: só baixa no uso).

## Usar o motor em outro app

1. Copiar sem alterar: `leitura.js`, `leitura/`, `leitores/` (só os leitores que o app usa), `formatos/`, `dados/` e as pastas pesadas que ele vai usar (`tesseract/` para foto, `libs/` para códigos e PDF).
2. Na página, antes do script do app:
   ```html
   <script src="leitura.js"></script>
   <script src="leitura/catalogo.js"></script>
   <script src="leitura/texto.js"></script>
   <script src="leitura/relacoes.js"></script>
   <script src="leitura/estabelecimentos.js"></script>
   <script src="leitura/ia.js"></script>
   <script src="leitura/modelos.js"></script>
   <script src="leitores/cartao.js"></script>   <!-- um por leitor -->
   <script src="leitores/cartao-plastico.js"></script>   <!-- cartão de crédito pela câmera (Leitura.lerCartao) -->
   ```
   Para a leitura com IA (`Leitura.ia`), a página precisa ter o cofre das chaves **antes** do `leitura.js`: ou o módulo comum da plataforma (≥ 1.10, que já fala com o cofre), ou `janela.js` e `cofre.js` nesta ordem. Sem um dos dois, o motor não acha chave nenhuma (ele não lê mais a chave em texto aberto). Se a página tem cabeçalho de segurança, ele precisa deixar o motor rodar e falar com os serviços de fora: ver o do `index.html` daqui.
3. No código do app:
   ```js
   const { fontes, recusados } = await Leitura.abrir(input.files, aviso, (nome, errou) => perguntarSenha(nome, errou));
   const papeis = await Leitura.ler(fontes, { tipo: 'auto', aviso: t => status.textContent = t });
   Leitura.relacionar(papeis);
   papeis.forEach(p => console.log(p.label, p.result.fields, p.result.valor));
   ```
4. No `sw.js` do app: os arquivos do motor na lista do básico; `tesseract/` e `libs/` guardados no primeiro uso (ver o `sw.js` daqui).
5. Atualizar: copiar de novo as pastas a partir daqui. `Leitura.versao` diz qual versão do motor o app tem.

## Modelos de documento (0.9.0 e 0.9.1, pedido 31; especificação em MODELOS.md)

- `Leitura.ler` carrega `dados/modelos.json` e, para cada arquivo com texto (as páginas de um PDF juntas: um PDF = um documento), pergunta a `Leitura.modelos.reconhecer`. Com modelo, o arquivo vira um papel só, lido por `Leitura.lerArquivo` e com `papel.modelo = Leitura.modelos.aplicarEm(...)`; em "Não sei, descobrir", o tipo do modelo vence.
- `Leitura.resultado` → `comModelo`: os campos do modelo primeiro (da leitura comum só fica o resumo dos lançamentos), o Valor é o do modelo (vazio, com o valor lido como opção, quando a conta não fechou), a tabela vira `itens` (formato combinado, quando tem data/descrição/valor) ou `result.tabela`, e `result.modelo` leva tudo; a situação diz o modelo e a primeira falha.
- Um modelo pode dar `classes` aos itens (a primeira regex que bate na descrição): cada lançamento sai com `classe`, e `result.modelo.divisao` traz total e quantidade por classe (a fatura Porto: `consorcio`, `anuidade`, `seguro`, `pontos`, `pagamento`, `outros`). Data sem ano na tabela ("30/09") ganha o ano do campo `anoDe`.
- A tela mostra o modelo no rótulo do tipo e avisa "parece ter mudado de formato" quando o modelo falhou.
- Fotos não passam por modelo (texto com erros de OCR): a leitura de foto é a de sempre.

## Leitura que não cancela (0.8.1, pedido 29)

A leitura de fotos leva minutos no celular, e o Android apaga a tela, congela ou descarta a página em segundo plano. A tela (`index.html`) não impede isso; ela faz o trabalho sobreviver:

- **Tela acesa**: `segurarTela()` pede `navigator.wakeLock.request('screen')` ao começar a ler e `soltarTela()` solta no fim; quando a aba volta a aparecer com a leitura em andamento, pede de novo (o navegador solta a trava ao esconder a aba). Sem suporte, segue sem.
- **Trabalho guardado**: `Trabalho` é uma chave só (`atual`) no IndexedDB `leitor-ocr`, loja `trabalho`: `{ estado: 'lendo' | 'pronto', arquivos: [File], tipo, rotacao, boxes, quando, papeis? }`. `startReading` grava `lendo` com os arquivos escolhidos (a foto da câmera do computador vira um arquivo antes); `lerAgora` grava `pronto` com os papéis (`papelGuardavel`: tudo menos a imagem, que volta do arquivo, e as palavras do OCR); `stashEdits` regrava o que a pessoa digitou; Salvar e Descartar apagam. Os comprovantes de exemplo não são guardados.
- **Retomar**: `retomarTrabalho()` ao abrir o app: um trabalho de hoje em `lendo` reabre os arquivos (`Leitura.abrir`), devolve as caixas dos papéis e chama `executeOCR()` ("Continuando a leitura que foi interrompida"); um `pronto` monta `papers` com os resultados guardados e mostra na hora, sem OCR ("A leitura terminou enquanto você estava fora"). Trabalho de mais de um dia é apagado.
- **Aviso antes de sair**: `beforeunload` só enquanto `lendo`.
- **Pílula de andamento** (`#pilulaLeitura`): aparece quando a leitura corre e a pessoa está em outra aba do app, com o texto do andamento; um toque volta para Capturar.

É a parte da leitura do módulo `Fundo` da diretriz SolverONE, sem a lista de trabalhos nem a notificação do sistema (regra zero: entram quando o dono pedir).

## Cartão de crédito ou débito pela câmera (0.9.2, pedido 32)

Para o MoneyTRIO cadastrar um cartão com uma foto da frente. Arquivo `leitores/cartao-plastico.js` (pequeno; usa o OCR da capacidade `foto`).

```js
const c = await Leitura.lerCartao(foto, { aviso: t => status.textContent = t, progresso: p => barra.value = p });
// foto: File, Blob, <img>, <canvas> ou ImageBitmap: a foto da câmera (celular ou computador), uma imagem da galeria
// ou o print da tela do app do banco com o cartão virtual (0.9.4)
// c = { final: '4444', bandeira: 'Mastercard', nome: 'MARIA EXEMPLO SILVA', validade: '11/30', emissor: 'Itaú', conferido: true, virtual: null }
// ou null: não achei um cartão na foto
```

| Campo | O que é |
|---|---|
| `final` | os 4 últimos dígitos. Só vem do número inteiro conferido pelo dígito verificador (Luhn) e pela bandeira; senão `null` (antes vazio do que errado). No print de cartão virtual com o número escondido pelo app ("•••• 4444"), o final à mostra não é lido: sem o número não há conferência, e nos prints de teste o OCR leu "1177" no lugar de "1111" igual em duas leituras. A pessoa digita o final |
| `bandeira` | pelos primeiros dígitos do número (Visa, Mastercard, Elo, American Express, Hipercard, Diners Club, Discover, JCB); sem número conferido, pela palavra escrita no cartão |
| `nome` | como está impresso, ou `null` |
| `validade` | "mm/aa" (a de "válido até"; a de "membro desde" não conta), ou `null` |
| `emissor` | o banco, quando o nome dele aparece no cartão (lista em `EMISSORES`), ou `null` |
| `conferido` | `true` quando o número passou no Luhn e tem bandeira (e então `final` vem junto) |
| `virtual` | `'temporario'` (cartão virtual temporário, descartável, de uso único), `'virtual'` (cartão virtual de sempre) ou `null` (cartão físico ou não dá para saber), pelas palavras da tela |

Como lê: endireita a foto pela inclinação das letras (`Leitura.foto.anguloLinhas`) e tenta as posições deitada e de cabeça para baixo; cada posição em tons de cinza, em preto e branco por pedaço da foto (cartão amarelo em mesa branca), com as cores invertidas (letra clara em cartão escuro) e pelo "quão branco" é cada ponto, sem esticar o contraste (letra branca em cartão colorido no print do modo escuro); a foto em pé tenta primeiro o texto em pé (print da tela); para quando achou o número duas vezes, a validade e o nome. O número só vale com o formato de um cartão: blocos inteiros (4 4 4 4, 4 6 5, 4 6 4, 4 4 4 4 3), sem outro número colado na mesma linha, no máximo 2 letras trocadas por dígitos (O→0, S→5...), até três linhas seguidas (o OCR parte o número), Luhn e bandeira.

Segurança (PCI/LGPD): o número inteiro só existe na memória durante a leitura; nunca é devolvido, guardado, mandado para fora nem posto no console. O código de segurança não é procurado e o verso não é lido; no print do cartão virtual, onde o CVV aparece, ele não entra no resultado. A foto e o texto lido não são guardados: este caminho não passa pelo histórico nem pelo trabalho guardado. Sem IA e sem internet. No `Leitura.ler` (caminho comum), `Leitura.mascararLeitura` esconde um número de cartão que confere no texto, nas linhas e nas palavras de cada leitura de foto, antes de qualquer coisa ser guardada (`Leitura.mascararCartoes(texto)` faz o mesmo num texto qualquer).

No app de referência: botões "💳 Fotografar cartão" (câmera do computador ou do celular) e "🖼️ Imagem ou print do cartão" (galeria, print do cartão virtual) em Capturar; resultado na janela `cartaoDialog`, nada salvo. Não se tenta corrigir um dígito pelo Luhn: simulado, com um dígito errado a correção única acerta sempre, mas com dois errados ela dá um final errado em 18,5% das vezes, e não dá para saber quantos o OCR errou.

## Vários canhotos numa foto: `Leitura.lerVarios` (contrato 1, 0.9.5, pedido 35)

Para o MoneyTRIO (e qualquer app) conferir canhotos com o banco. Arquivo `leitura/varios.js`. Uma foto com vários canhotos de maquininha (tortos, de cabeça para baixo, de tamanhos diferentes, encostados), ou vários arquivos de uma vez: cada papel achado vira um item. Tudo no aparelho, sem internet e sem IA (a IA continua só como opção da tela, pela chave da pessoa).

```js
const itens = await Leitura.lerVarios(arquivoOuArquivos, { aviso: t => status.textContent = t, progresso: p => barra.value = p });
Leitura.lerVarios.contrato   // 1: a versão deste formato
```

Cada item:

```json
{ "arquivo": "IMG_0001.jpg", "papel": 3, "documento": "cartao",
  "valor": 120.51, "opcoes": [],
  "data": "14/11/2026", "hora": "14:41",
  "loja": "AUTO POSTO EXEMPLO", "cnpj": "11.222.333/0001-81",
  "bandeira": "MASTERCARD", "tipo": "credito", "parcelas": 1, "final": "1234",
  "nsu": null, "aut": "A1B2C3", "doc": null, "mesmaCompra": null,
  "confianca": { "valor": "alta", "data": "alta", "hora": "alta", "loja": "media", "cnpj": "alta",
                 "bandeira": "alta", "tipo": "alta", "parcelas": "media", "final": "alta", "nsu": "media" } }
```

| Campo | O que é |
|---|---|
| `arquivo`, `papel` | de qual arquivo veio e qual papel é na foto (1, 2, 3..., de cima para baixo e da esquerda para a direita) |
| `documento` | o tipo do catálogo (`cartao` = canhoto de maquininha, `nfce` = cupom fiscal, `livre` = não reconhecido...). Cupom e recibo entram também: são compras |
| `valor` | número (`120.51`) ou `null`. **Na dúvida fica `null`, nunca errado**: só vem quando duas leituras diferentes concordam, ou quando o valor foi conferido por código ou soma |
| `opcoes` | quando `valor` é `null`: os valores lidos, para a pessoa escolher (pode vir vazio) |
| `data`, `hora` | "dd/mm/aaaa" e "hh:mm", ou `null` |
| `loja`, `cnpj` | nome fantasia (pela base de lojas ou pela consulta de CNPJ) ou o nome lido; CNPJ só quando os dígitos verificadores conferem |
| `bandeira` | "MASTERCARD", "VISA", "ELO", "AMEX", "HIPERCARD", "DINERS" ou `null` |
| `tipo` | `'credito'`, `'debito'`, `'pix'` ou `null` |
| `parcelas` | `1` (à vista), `2` a `24`, ou `null` |
| `final` | os 4 últimos do cartão, nunca o número inteiro |
| `nsu`, `aut`, `doc` | os códigos da transação, cada um ou `null` (`aut` aceita letras e números, ex. "A1B2C3") |
| `mesmaCompra` | o `papel` de outro item que é a mesma compra (o recibo e o canhoto, a nota e a via do cartão), ou `null` |
| `confianca` | para cada campo: `'alta'` (valor confirmado; os outros lidos igual em duas leituras ou conferidos pelos dígitos), `'media'` (lido numa leitura só), `'baixa'` (valor em dúvida, com `opcoes`) ou `null` (campo vazio) |

Regras do contrato: campos só são acrescentados; nunca renomeados nem removidos sem subir `Leitura.lerVarios.contrato` e avisar aqui. Quem chama confere `Leitura.lerVarios.contrato === 1`.

Desde a 0.9.6: um "papel" do qual nada foi lido (sem valor, opções, data, hora, loja, CNPJ nem final; ex.: reflexo de luz numa mesa de madeira) não entra na lista. Os números de `papel` continuam os da foto, então pode faltar um número. O formato não mudou (contrato 1).

Como acha os papéis (0.9.5, `findPapers` em `leitura/foto.js`): a foto reduzida a 700 pontos (antes 400); o papel pelo "quão branco" é cada ponto (o menor dos três canais), não pelo claro e escuro (papel branco em mesa bege clara virava uma mancha só com a mesa); um papel só é descartado como "mancha dentro de outro" quando está cercado por ele, não só dentro do retângulo dele; um bloco que não é retângulo (dois papéis tortos encostados) é afinado aos poucos até se partir; caixa quase toda dentro de outra é o mesmo papel; pedaços do mesmo bloco, alinhados um embaixo do outro, voltam a ser um papel.

Na 0.9.8 (pedido 38): no corte de um bloco em dois papéis só contam as letras em cima do papel (as pintas de um granito em volta não); um bloco com um trecho só de texto, três vezes menor que ele, vira a caixa do trecho; um bloco claro e compacto sem texto na cópia pequena é olhado de novo sozinho, no tamanho dele (canhoto de impressão clara); um papel grande com pedaços de outros só na borda da foto volta como uma caixa só, marcada `sozinho`: quem chama (`index.html`, `Leitura.lerVarios`) não pergunta "ler separados?" e lê o papel pelo recorte. Na leitura (`readPaper`), a última tentativa é em contraste forte (`buildOcrCanvas(..., 'faixa', ...)`), só quando as outras não fecharam o valor.

Na 0.9.9 (pedido 39), para os papéis de compra (leitores com `dataDaCompra`): `readPaper` relê de perto a linha da data (`lerDataDePerto`: até duas linhas com cara de data ou hora, cada uma em três tamanhos) e devolve os textos em `papel.datas`, que seguem até `buildResult(readings, tipo, codes, tilt, grandes, datas)` e ficam guardados com o papel (`papelGuardavel`, no `index.html`). No texto (`leitura/texto.js`): `parseDocument` devolve também `ignorados` (os números vistos em linhas que nunca têm o valor, como a de desconto) e `datas` (todas as datas válidas da leitura); `anoDaCompra` troca o ano impossível pelo mais recente; `buildResult` não oferece como opção o número que alguma leitura só viu numa linha ignorada, e decide a data pelo voto das leituras, com a releitura confirmando ou desempatando (nunca trazendo outro dia). Em `findMoney`, sem "R$" na frente um espaço não é ponto de milhar.

Na 0.9.10 (pedido 40): na procura da posição do papel (`readPaper`), o limite de 12 segundos só vale depois de tentadas as quatro primeiras posições (a de partida, a de cabeça para baixo e as duas de lado); num aparelho lento a procura parava antes de chegar à certa.

Na 0.9.11 (pedido 41): `readPaper` não olha mais o relógio. As leituras de conferência são as da lista (`passes`) e a procura da posição tenta as posições da lista até uma ler bem; a mesma foto dá a mesma resposta em aparelho rápido e lento (o contrato de `Leitura.*` não mudou; em aparelho lento a leitura demora mais, porque deixa de parar no meio). Em `leitura/texto.js`, o "R$" mal lido não come mais o 5 de um valor colado nele ("R$58,40"); nos leitores de canhoto e de cupom, a linha "des... no cartão" é linha de desconto. Ainda por tempo: as tentativas de QR code e código de barras (`leitura/codigos.js`, `PENDENCIAS.md` 13).

Na 0.9.12 (pedido 42): em `leitura/texto.js`, a data com o mês em três letras ("15/JAN/2026") vira número antes de ser procurada (`mesEmNumero`), e a escolha do nome da loja (`pickEstablishment`) não dá mais pontos de tipo de empresa a "SA", "ME", "CIA" e "EPP" de linha mal lida, não aceita o rótulo "OPERAÇÃO" nem a linha do vendedor, junta a razão social que quebra de linha e tira a letra solta da borda do papel. Em `leitura/codigos.js`, as tentativas de ler QR code e código de barras são quatro, contadas, sem limite de tempo: nenhum ponto da leitura de foto olha mais o relógio. O contrato de `Leitura.*` não mudou.

Na 0.9.13 (pedido 43): um segundo leitor, neural, no aparelho (`leitura/neural.js`, PaddleOCR PP-OCRv5 mobile no onnxruntime-web; 27,8 MB em `libs/onnx/` e `libs/ppocr/`, guardados no primeiro uso ou em Ajustes → Guardar tudo). `readPaper` faz com ele mais uma leitura de cada papel, em cores; `decidirValor` aceita o valor quando a leitura neural e o Tesseract viram o mesmo número (o vizinho de um dígito que só o Tesseract viu não trava mais). O contrato de `Leitura.*` e o de `Leitura.lerVarios` não mudam; se o leitor neural não carregar, tudo segue só com o Tesseract.

Na 0.9.15 (pedido 45): em `readPaper` (`leitura/foto.js`), com o valor fechado, a última leitura de conferência (a de contraste forte, 'faixa') só é dispensada quando a leitura neural leu o mesmo valor como primeiro candidato (`neuralLeu`); sem leitura neural, fica como era. Duas leituras do Tesseract da mesma imagem erram juntas, e era a de contraste forte que deixava esses valores em dúvida (medido nas fotos reais: 2 valores errados na 0.9.13, nenhum na 0.9.15).

Na 0.9.16: `leitura/neural.js` desiste de vez, na página, quando o navegador recusa o WebAssembly (antes tentava de novo a cada papel); as outras falhas continuam tentando no papel seguinte. Contrato de `Leitura.*` sem mudança.

Na 0.9.17 (pedido 46): no `sw.js`, a cópia de uma parte pesada que não cabe no aparelho é ignorada e o arquivo segue para a página (antes o erro da cópia derrubava o arquivo, e a primeira leitura de foto falhava num aparelho cheio, mesmo com internet). Em `app.js`, "Guardar tudo" confere o que ficou guardado (`partSaved`) e diz quando faltou espaço.

Na 0.9.18 (pedido 47, motor 1.17.0): `leitores/conta.js` lê também o **pedido de entrega** (a via da cozinha de um pedido do iFood), reconhecido pela conta do pedido ("total do pedido" e "pagamento via iFood" ou "cobrar do cliente"). O valor é o que foi pago, e só vale quando a soma (itens + taxas − descontos) fecha numa leitura e outra leitura diferente leu o mesmo valor pago; senão fica vazio, com opções. A loja é a linha abaixo do nome do aplicativo; nome, telefone, endereço, CPF e CNPJ do cliente nunca viram campo. Ganchos novos do motor, usados por esse leitor: `estabelecimento(readings)` (o leitor responde pela loja com `{ razao, cnpj }`; `razao` vazia = não foi lida, e o campo fica vazio; o CNPJ é só o que o leitor disser; `null` = a busca geral de sempre); `reconhece(texto)` perguntado em `detectDocType` depois dos sinais (cupom fiscal continua cupom fiscal); e o pedido de `faixa` pode trazer `neural: true` (a faixa é lida pelo leitor neural, quando ele existe), `so(leitura)` (o leitor fica só com um pedaço da leitura da faixa, ou com nada) e `aviso` (o texto mostrado enquanto lê). Contrato de `Leitura.*` sem mudança.

Na 0.9.19 (pedido 48, motor 1.18.0): o **tipo do papel** (`detectDocType`, em `leitura/texto.js`) passa a pedir, de cada tipo que a declara, uma **marca que é só dele**. Ganchos novos, todos opcionais: no leitor ou no tipo do catálogo, `proprios` (expressão com as marcas só do tipo; sem nenhuma delas no papel, os outros sinais do tipo valem zero, por mais que se repitam nas 2 a 6 leituras do mesmo papel); no catálogo (`leitura/catalogo.js`, tabelas `PROPRIOS`, `TITULOS` e `BASTA`), `titulo` (quando nenhum tipo é reconhecido, o papel com o título e três sinais é desse tipo) e `basta` (a sigla que é o nome do papel, como IPTU: vale sozinha num papel comprido, e ganha do leitor de dinheiro cuja marca não está em duas leituras); no leitor, `total(linha, linhas)` (a linha de total que o `ignorar` do leitor não pode pular) e `embaixo` (o rótulo de total que fecha uma linha e tem o número na linha de baixo: a nota em folha e o comprovante de pagamento de boleto). Regras gerais novas: num papel com mais de 25 palavras, uma palavra só, repetida, não decide o tipo; o tipo do catálogo com o dobro dos sinais, de três jeitos diferentes, ganha do leitor de dinheiro, menos os tipos de alimento e produto; a nota de serviço (NFS-e) vai para o leitor `nfce`. No valor: outra leitura com o mesmo valor e um milhar na frente põe o valor em dúvida. Na data: "05. 03. 2026" é aceita, a data de nascimento (pelo rótulo) nunca é a data do papel, e o ano lido como está no papel ganha do ano que a regra da compra trocou (`parseDocument` devolve também `anosLidos`). No nome da loja: a linha que é só o rótulo de um quadro ("prestador de serviços", "dados do pagador") nunca é o nome, e o nome depois do rótulo na mesma linha é a loja. Na ordem das leituras (`leitura/foto.js`): o papel recortado de uma foto com vários que não mostrou de que tipo é ganha também a leitura "como fotografado" antes de desistir (a regra de troca de posição virou a função `trocaDeBase`, usada nos dois lugares). Contrato de `Leitura.*` sem mudança.

Na 0.9.20 (pedido 49, motor 1.19.0): **a folha que ocupa a imagem inteira é lida inteira quando a pessoa diz que é um papel só**. `Leitura.acharPapeis` (`findPapers`, em `leitura/foto.js`) devolve as caixas de sempre e, quando a foto parece uma folha só (página escaneada, página de PDF sem texto, folha fotografada de perto), a lista ganha a propriedade `folha`: a caixa da imagem inteira, com `sozinho: true` e `inteira: true`. O achador nunca troca os pedaços por essa caixa sozinho: vários canhotos que, juntos, ocupam a foto dão as mesmas medidas, e juntá-los faria uma compra sumir. Quem tem a quem perguntar (a tela) pergunta como antes e, se a resposta for "é um papel só", lê por ela (`fonte.boxes = [caixas.folha]`); quem não tem (`Leitura.lerVarios`) lê cada pedaço, como antes. A imagem de uma caixa `inteira` é lida como foto inteira, só sem o recorte do papel (nada da folha fica fora da leitura); a marca `cutOut` continua só para o papel recortado de uma foto com vários. O recorte de um papel (`cropBox`) tem no máximo 4096 pontos de lado. No tipo do papel (`detectDocType`): num papel comprido (mais de 150 palavras numa leitura), com três leituras ou mais, a marca própria de um leitor vista numa leitura só, com menos de três sinais diferentes e nenhum sinal lido em todas as leituras, não conta. Nenhum campo novo nem renomeado nos contratos (`Leitura.lerVarios.contrato` continua 1).

Na 0.9.21 (pedido 50, motor 1.20.0): **laudo de exame de imagem reconhecido e PDF de laudo como um papel só**. Só regras de texto: as palavras de `exame-imagem` e de `resultado-exame` em `SINAIS`, as duas marcas próprias de `exame-imagem` (o nome do exame e a seção de laudo no começo da linha) e a de `receita-medica` ("manipulação" sozinha saiu) em `PROPRIOS` (`leitura/catalogo.js`); em `pontos` (`leitura/texto.js`) um tipo pode dar uma lista de marcas, e o papel precisa de todas; e em `Leitura.ler` (`leitura.js`) a lista `LAUDOS` e a função `continuaLaudo`: a página de um PDF entra no papel do laudo de cima (com `fonte.paginas`, como nas faturas) só quando continua o mesmo laudo. Nenhum campo novo, nenhum arquivo novo, nada para os outros apps mudarem: quem usa `Leitura.ler` passa a receber `tipo: "exame-imagem"` e um papel só por laudo em PDF. O motor base (`leitura.js` e `leitura/`) não usa "olhar para trás" nas expressões (o iPhone antigo não entende e o arquivo inteiro deixa de carregar); `testes/tipo-do-papel.js` confere.

Na 0.9.22 (pedido 51, motor 1.20.1): **nenhum arquivo do app usa "olhar para trás" nas expressões** (`(?<!...)` e `(?<=...)`): o Safari anterior ao 16.4 não entende e deixa de carregar o arquivo inteiro. Saiu de `leitores/cartao.js` (a autorização do canhoto: o "protocolo de" de antes é conferido no código) e de `leitores/extrato.js` (função `achados`, que recusa a data ou o valor colado no fim de outro número). A leitura não muda. **Regra para código novo:** não usar "olhar para trás"; `testes/tipo-do-papel.js` confere a raiz e as pastas `leitura/`, `leitores/` e `formatos/`. Nada para os outros apps mudarem.

Na 0.9.23 (pedido 52, motor 1.21.0): **treino das regras de texto no conjunto inteiro dos papéis do dono** (notas, item 52). Só regras de texto e dois leitores novos; nenhuma capacidade, biblioteca ou serviço novo. **Leitores novos**: `leitores/recibo.js` e `leitores/orcamento.js` (carregados pelo `index.html`, guardados pelo `sw.js`, listados no `arquitetura.json`). **Marcas novas no leitor** (`Leitura.registrarLeitor`): `unico: true` (o papel traz um valor só: com outro valor diferente em qualquer leitura, `decidirValor` devolve o campo vazio com todos como opção, e o número em letra grande sozinho não vale), `maior: true` (orçamento: o total é o maior valor do papel; com um valor maior em outra linha, campo vazio com os dois como opção) e `texto: true` (o tipo tem `palavras` para achar o valor, mas continua papel de texto: o campo `Texto` guarda tudo, nenhum `Estabelecimento` é adivinhado e a data antiga vale como escrita). **Marca `sozinho: true`** (leitores `boleto` e `transferencia`): o valor sozinho na linha, lido igual em duas leituras feitas de jeitos diferentes, vale mesmo sem "R$" numa delas, se não há outro valor sozinho na linha. **A regra da vírgula perdida** (`findMoney`) passa a valer só nos leitores com `dataDaCompra` (canhoto, cupom, conta). **Tipo do papel** (`detectDocType`, `leitura/catalogo.js`): palavras de comprovante de banco contam para transferência e boleto ("valor pago" e "data do pagamento" só para transferência); "data da transferência" sozinha na linha é marca própria de transferência; o recibo de bloco é reconhecido pelas frases do fecho. **Datas** (`leitura/texto.js`): a data antiga que duas leituras diferentes leram igual vale como escrita, se nenhuma leitura traz data de agora; a data por extenso do fecho do papel vira data (`mesEmNumero`); a data sozinha na linha, embaixo do rótulo da data do próprio acontecimento, conta como rotulada. **IA**: `Leitura.ia.vaiSozinho(tipo, resultado)` diz se o papel entra em "usar a IA sozinho"; recibo e orçamento não entram (só quando a pessoa aperta "Ler com IA"). **A tela não muda**: a pergunta "são vários papéis?" continua como na 0.9.20. **Para os outros apps** (`Leitura.*`): um papel de tipo `recibo` ou `orcamento` passa a poder vir com `valor` preenchido e com `opcoes`; os campos `Texto` e `Data` continuam.

Na 0.9.24 (pedido 52, motor 1.22.0): **segunda rodada do treino** (notas, item 53). Só regras de texto; nenhum arquivo, capacidade, biblioteca ou serviço novo. `parseDocument` ganhou o quarto parâmetro opcional `{ nascimentos, exato }` (as datas que alguma leitura chamou de nascimento, puladas em todas; o texto veio exato de um arquivo) e devolve `nascimentos`; o resultado para quem usa o motor é o mesmo de antes.

Na 0.9.25 (pedido 52, motor 1.22.1): **terceira rodada do treino** (notas, item 54). Só regras de texto: o sinal "recebemos de" do recibo e o total da conta de consumo embaixo do rótulo (`totalEmbaixo`, `leitores/arrecadacao.js`). Nenhum arquivo, capacidade, biblioteca ou serviço novo.

## Ordem de serviço de oficina (0.9.7, pedido 37)

Tipo `os_oficina` (família Casa, carro e academia; apps OmniLifeONE e MoneyTRIO), leitor `leitores/os-oficina.js`. A OS em foto ou PDF é lida uma vez e o `result` ganha duas partes, além dos campos da tela e dos `produtos` (serviços e peças, na tabela de produtos):

- `result.operacional` (OmniLifeONE, "Vida do carro"): `{ oficina: { nome, cnpj, sistema }, os, via, emissao, entrada, retirada, km, prazo, veiculo: { fabricante, modelo, ano, motor, combustivel, cor }, diagnostico, servicos: [{ codigo, descricao, valor, peca, tipo, posicao }], pecas: [{ codigo, servico, descricao, qtd, unidade, unitario, total, peca }], totais: { servicos, pecas, tabela, conferido }, situacao: 'feito' | 'orcamento', garantia, recorrencia, categoria }`. `peca` é a parte da carroceria (lateral, porta, capô, para-lama, para-choque, polaina, moldura, friso...), `tipo` o que foi feito (pintura, martelinho, troca, polimento, alinhamento, revisão...), `posicao` onde ("traseira direita"). A placa nunca vem.
- `result.financeiro` (MoneyTRIO): `{ valor, fonte: 'fechado' | 'comprovante', parcelas, parcela, forma, data, categoria: 'Veículo › Funilaria e pintura', veiculo, estabelecimento, cnpj, os, situacao: 'pago' | 'orcamento', lancamento }`; `lancamento` é o lançamento no formato combinado (ver "Lançamentos"), negativo, com `parcela: { n: 1, de }`.
- O valor que vale é o rodapé "VALOR FECHADO ..." (lido em duas leituras, ou igual ao comprovante do cartão na mesma foto) ou o comprovante; a tabela é só o orçamento e vira opção (`candidates`) quando não há nenhum dos dois. `result.pedirFoto = { motivo, dicas }` quando um item faltou, saiu repetido ou a conta não fecha; a tela avisa com as dicas.
- Ganchos do motor usados por este leitor: `reconhece(texto)` (o tipo é reconhecido antes dos leitores de dinheiro, em `detectDocType`), `exato(readings)` devolve também `ajustar(r)` (o leitor termina o resultado: as duas partes, os produtos, as opções, o pedido de foto) e `faixa(readings, k)` (o motor relê uma faixa do papel mais de perto: o rodapé marcado com marca-texto, até três cortes, em tons de cinza).
- `semIA: true` no catálogo: a foto deste tipo nunca vai para a IA (o botão some e a IA sozinha pula), porque o papel tem dados do cliente, a placa e o cartão. Esses dados não viram campo.
- `relacoes.js`: a OS é paga depois de emitida; OS e canhoto em fotos separadas ficam ligados como a mesma compra mesmo com datas diferentes.
- O arquivo original indo para a pasta do Google Drive escolhida pela pessoa é do app que recebe o resultado (ele tem `fonte.arquivo`, o `File`), não do motor.

## Segurança da página, cofre e manifesto (0.9.14, pedido 44)

Quatro itens da diretriz geral da plataforma, pedidos pelo dono em 24/12/2026 (pendências 1 a 4).

- **Cabeçalho de segurança** (`Content-Security-Policy`, numa `meta` no começo do `index.html`; o GitHub Pages não deixa mandar cabeçalho de verdade). Regras: só roda script que é **arquivo do próprio app** (`script-src 'self' 'wasm-unsafe-eval'`; o `'wasm-unsafe-eval'` deixa o WebAssembly do próprio app rodar na página, e é o que o **segundo leitor de fotos** (neural, `leitura/neural.js`, da 0.9.13) usa; num navegador antigo, que não conhece essa permissão, o neural fica de fora (`Leitura.neural.ler` devolve `null`) e a foto é lida só com o primeiro leitor. O primeiro leitor **não depende dela**: o Tesseract roda direto do arquivo do app, `workerBlobURL: false` em `leitura/foto.js` e `leitores/cartao-plastico.js`, e por isso fica fora da regra da página; com a cópia em memória que o Tesseract usa por padrão, um navegador que não conhece essa permissão travava a leitura sem aviso, e o teste 22 cobre esse caso), sem script escrito dentro da página, sem ação escrita em botão e sem script de outro site; o app só fala com **quatro serviços de fora** (`connect-src`): `generativelanguage.googleapis.com` e `api.anthropic.com` (IA, com a chave da pessoa), `minhareceita.org` e `brasilapi.com.br` (consulta pública de CNPJ); imagens só do app, `data:` e `blob:`; nada de `object`, `frame` ou `base` de fora. Por quê: o app lê texto de fotos, PDFs e planilhas que vêm de qualquer lugar e, com o cofre aberto, um script estranho na página poderia usar as chaves; com o cabeçalho, mesmo que um texto malicioso chegue à tela, ele não roda e não consegue mandar nada para outro endereço. **Por isso o código da tela mora no `app.js`** (movido como estava de dentro do `index.html`), e o `index.html` não pode ganhar `<script>` com código dentro nem `onclick=` e parecidos. **Serviço de fora novo**: entra no `connect-src` do `index.html` **e** nas `integracoes` do `arquitetura.json` (o teste 22 confere a lista dos dois lados).
- **Cofre das chaves**: ver "Ler com IA", item "Cofre comum". Em Ajustes, o quadro "Ler com IA" tem um espaço (`#iaDigital`) onde o próprio cofre desenha o liga-desliga da digital (`SolverCofre.painelDigital`); o app nunca desenha nada da digital por conta própria.
- **Cópias dos mestres**: `janela.js`, `cofre.js` e `testes/arquitetura.js` são iguais, byte a byte, aos mestres do `rootify-one`. O teste 22 guarda a versão e a soma (SHA-256) de cada cópia: quem trocar a cópia por uma versão nova do mestre atualiza a soma no teste e a versão no `arquitetura.json`; qualquer edição na cópia faz o teste falhar. O módulo comum inteiro (`diretrizes.js`) e os interruptores do RootifyONE (`recursos.js`) **não** foram instalados: são decisões do dono (pendências 15 e 16).
- **Manifesto** (`arquitetura.json`): o retrato do app para o ArchONE. Muda no mesmo pull request de qualquer mudança de arquitetura (serviço de fora, dado guardado, cópia de mestre, biblioteca). `node testes/arquitetura.js --codigo-estrito` precisa sair com 0: manifesto no contrato e nenhuma diferença entre ele e o código.

## Privacidade

- Tudo é lido no aparelho. Nada sai para a internet, com duas exceções que a pessoa controla em Ajustes: com internet, o **número do CNPJ** de uma loja fora da base vai para a consulta pública de CNPJ (dados abertos da Receita), para o app mostrar o nome e a categoria da loja (nunca a foto, o valor ou o cartão); e, só quando a pessoa manda (botão "Ler com IA" ou a opção "usar a IA sozinho"), **a foto do papel** vai para a IA da chave dela (Google ou Anthropic), com aviso antes.
- Chaves de IA: só no cofre comum (`cofre.js`), embaralhadas e trancadas por PIN; nunca em texto aberto, em link, no histórico ou no repositório. O cabeçalho de segurança da página só deixa o app falar com os quatro serviços de fora declarados.
- O catálogo marca a classe de cada tipo: `financeiro`, `saude`, `pessoal`, `biometrico`. Na leitura por IA online (capacidade `ia`), saúde, documento pessoal e rosto perguntam sempre antes de a foto sair, a cada vez; comprovantes e notas perguntam até a pessoa pedir para não perguntar mais.
- Cartão: só os 4 últimos dígitos são guardados. O leitor de cartão (`Leitura.lerCartao`) lê o número inteiro só na memória, para conferir a leitura e achar a bandeira, e devolve só o final; no caminho comum, o número de um cartão fotografado sai escondido do texto lido.
- O repositório é público: nunca colocar foto real, número de cartão, CPF ou qualquer dado pessoal, nem em teste. Os testes geram material fictício.
- Ordem de serviço de oficina (`os_oficina`): nome, telefone, CPF e endereço do cliente, a placa e o número do cartão nunca viram campo, e a foto desse tipo não vai para a IA (`semIA`).

## O que ainda não está aqui (diretriz SolverONE, regra zero: confirmar com o dono antes)

Dos níveis com internet (PEDIDOS.md, 28), o B (sem IA) está na 0.7.8: loja pelo CNPJ na Receita e o botão da nota na Sefaz (ler os dados da nota na Sefaz exigiria um servidor; o leitor de português mais preciso foi medido e descartado). O C (com IA) está na 0.8.0 (`leitura/ia.js`, seção "Ler com IA"); o app sempre funciona sem internet. o resto do módulo `Fundo` da diretriz (a leitura já segura a tela, continua e retoma: 0.8.1; faltam a lista de trabalhos, a chamada da IA guardada e o aviso do sistema com o app fechado), telas em PT e EN, `versoes.json` e novidades em Ajustes, `janela.js` nas janelas do próprio app (hoje só a janela do PIN do cofre usa a janela comum), o módulo comum e os interruptores do RootifyONE (pendências 15 e 16), arrastar e soltar ou colar arquivo, compartilhar para o app (`share_target`), fila de arquivos com progresso e aviso de duplicado, medir a nitidez antes de aceitar a foto, preferência Wi-Fi/dados para baixar o pesado, código do app com "rede primeiro".
