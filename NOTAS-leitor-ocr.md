# Leitor de Comprovantes (OCR) — notas para quem for mexer

Arquivos: desde a 0.7.0 (etapa 8), o motor de leitura está em módulos (`leitura.js`, `leitura/`, `leitores/`, `formatos/`) e o `index.html` é só a tela; o mapa e o jeito de outro app usar o motor estão em `ARQUITETURA.md`. As funções citadas abaixo (`findPapers`, `readPaper`, `buildResult`...) continuam com o mesmo nome, cada uma no módulo do assunto. Antes era tudo no `index.html` (e antes ainda, `leitor-ocr.html` no repositório FeatureTesting). Lê a foto da via do cliente de maquininha de cartão e preenche os campos (Estabelecimento, CNPJ, Valor, Data, Hora, Bandeira, Modalidade, Terminal, NSU/DOC, Autorização, AID, Via). Os comprovantes salvos ficam no `localStorage` do navegador (chave `comprovantes`).

**O valor é o campo mais importante.** Foi a razão das últimas mudanças.

**Os exemplos são inventados.** Os valores, nomes de loja, códigos e trechos de linha citados nestas notas são exemplos inventados, no mesmo formato dos papéis reais (trocados em 24/12/2026, `PENDENCIAS.md` 11). As contagens das medições e os tempos são reais.

## Como a leitura funciona

O motor é o Tesseract.js 5.1.1 em português (`por`, modelo `4.0.0_best_int`). Ele fica na pasta `tesseract/` do próprio repositório, e não mais no jsDelivr: `tesseract.min.js`, `worker.min.js`, os dois núcleos `tesseract-core-simd-lstm.wasm.js` e `tesseract-core-lstm.wasm.js` (o navegador escolhe o que suporta) e `por.traineddata.gz`. São exatamente os arquivos que o app baixava do jsDelivr antes, conferidos byte a byte. O `leitura/foto.js` aponta para eles com endereços absolutos (`OCR_BASE`), porque o motor roda num worker em blob e caminhos relativos não funcionam lá.

1. `estimateAngles(img)` mede a inclinação do comprovante. Ela marca a tinta com um limiar local, projeta a tinta em ângulos de -87° a +87° (passo de 3°) e escolhe o ângulo em que as linhas de texto ficam mais nítidas. Cada ponto é dividido entre as duas linhas vizinhas; sem isso, os ângulos diagonais (±45°) ganhavam sempre por engano.
2. `buildOcrCanvas(img, ângulo, binarizar, largura)`:
   - gira a foto no ângulo pedido (qualquer ângulo, não só 90°);
   - acha o papel como a maior área clara da foto e recorta;
   - amplia até a largura pedida (no máximo 3×);
   - opcionalmente aplica limiar adaptativo (Bradley, janela = largura/32, T = 0,15).
3. Antes de ler, o app pergunta **o que é a foto** (pop-up `askDocType`, com o último tipo usado sugerido). Os tipos estão no catálogo (`leitura/catalogo.js`) e cada tipo com leitor próprio tem um arquivo em `leitores/` (antes era a tabela `DOC_TYPES`): cada um diz quais campos são vitais (`vitais`), que palavras denunciam o tipo (`sinais`), que palavras acompanham o valor (`palavras`) e que linhas nunca têm o valor (`ignorar`: itens, tributos, gorjeta, troco, parcela...). Hoje existem: comprovante de maquininha (`cartao`), nota fiscal/cupom (`nfce`), conta de restaurante (`conta`), texto livre (`livre`) e "não sei, descobrir" (`auto`, que escolhe pelos `sinais` e cai em `livre` com menos de 3 sinais). Para ensinar um tipo novo: um arquivo em `leitores/` (passo a passo no `ARQUITETURA.md`). Os outros 50 tipos do catálogo (boleto, receita, RG, boletim, rótulo, esteira...) já aparecem no pop-up em "Outros tipos" e são lidos como texto livre, guardando o tipo escolhido.
4. `executeOCR()` faz até 4 leituras da mesma foto e **só aceita o valor quando duas leituras concordam**:
   1. endireitada (inclinação medida em `cropPaper`, que recorta o bloco de texto ou o papel antes de medir), em tons de cinza, largura 1000
   2. como foi fotografada, em tons de cinza, largura 1000
   3. endireitada, em tons de cinza, largura 1400
   4. endireitada, preto e branco, largura 1000

   Leituras repetidas são descartadas. Para na primeira concordância que já tem a leitura em preto e branco, ou quando acabam as leituras da lista. Não há limite de tempo (até a 0.9.10 parava depois de 20 segundos com pelo menos duas leituras; item 40). Tipos sem valor (texto livre) fazem uma leitura só.

   **Foto de lado, de cabeça para baixo ou papel que o app não achou:** quando a primeira leitura sai com menos de 8 palavras confiáveis (`goodWords`), entra o modo de recuperação. Ele lê, numa cópia de 900 px, o bloco de texto (`findTextBox`: marcas de tinta do tamanho de letras, agrupadas numa grade; cai no papel `findPaperBox` se não achar) em até 10 posições (as repetidas saem): a posição de partida e seus três giros de 90°, a inclinação medida e o contrário dela, mais os quatro giros "secos" para o caso de a inclinação estar errada. Fica com a posição em que o motor leu mais palavras confiáveis (para assim que uma dá 12 ou mais; sem limite de tempo desde a 0.9.11, item 40), recorta pelas caixas das palavras lidas (`textRegion`) e refaz as leituras normais nesse recorte, ampliando até 4×. Quando nenhuma posição lê e o bloco de texto é pequeno na foto, o aviso pede para fotografar mais de perto.

   **Fundo da foto:** em tons de cinza, cada pixel é comparado com a média da vizinhança (janela = largura/32): mesa escura ou fundo azul viram branco e só a tinta fica escura. Sem isso o Tesseract tomava o comprovante rosa sobre fundo azul por uma figura e devolvia nada, mesmo com o recorte perfeito.
5. `parseDocument(texto, tipo)` extrai os campos e `findMoney` lista os candidatos a valor:
   - linhas com palavras de `ignorar` são puladas inteiras;
   - antes de procurar, apaga CNPJ, datas, horas e número de cartão (`****1234`);
   - corrige leituras erradas de "R$" (RS, R5, H$, K$...) e aceita "$" (recibos americanos) e vírgula de milhar ("7,050,00");
   - dá pontos a cada número com cara de dinheiro: +4 se vem depois de "R$", +3 se a linha tem uma palavra de `palavras` (TOTAL, VALOR PAGO, CRÉDITO... "1otal" e "T0TAL" contam), +1 se o mesmo número aparece em mais de uma linha; em caso de empate ganha o maior;
   - **um número sem "R$" e sem palavra-chave nunca vira valor** (era a maior fonte de valores errados);
   - "R$42086" (vírgula perdida) só vale com palavra-chave na linha, e ainda precisa de outra leitura concordando.
   - Data: só datas reais (dia 1-31, mês 1-12; documentos de dinheiro entre 2010 e o ano que vem), a mais repetida entre todas as leituras. Hora: só com ":" ou "H", de preferência na mesma linha da data, a mais repetida entre as leituras.
6. `finishReading(leituras, tipo)` decide: valor confirmado (duas leituras iguais), **incerto** (leituras discordaram ou só uma achou: o campo fica vazio e os valores lidos viram botões para tocar) ou não lido. O selo no alto diz qual dos três aconteceu, em vez da porcentagem antiga. Também rotula a foto como texto impresso, com partes à mão/apagadas ou parecendo escrito à mão, pela proporção de palavras em que o motor confiou (`classifyTextKind`): é só um aviso, a pessoa confirma. O botão "Trocar tipo" reaproveita as leituras sem ler de novo, e quando o texto parece outro tipo aparece "Parece ser: ...".
7. **Estabelecimento** (`pickEstablishment`): olha as linhas de todas as leituras com a confiança que o motor deu a cada uma (`res.data.lines`). Ganha a linha confiável que parece nome de empresa (LTDA, RESTAURANTE, POSTO, DROGARIA...), vem depois de "COMPRA" (Stone) ou divide a linha com o CNPJ (o CNPJ é tirado e o resto fica). Descarta endereço, cidade/UF, bandeira de cartão, rótulos (VIA CLIENTE, DANFE, PROTOCOLO, ORDER, CASHIER...), linhas com preço e linhas em que a maioria das palavras não parece palavra.
8. **Chave de acesso** (`parseChave`): 44 dígitos em grupos de 4, com dígito verificador (módulo 11). Quando a leitura passa na conferência, dela saem o CNPJ, o número da nota e o mês de emissão; a data lida só fica se for desse mês, senão troca por outra data lida que seja, ou fica vazia. A chave também pode vir do QR code.
9. **QR code e código de barras** (`readCodes`): ZXing (todos os formatos) e jsQR (só QR, aguenta melhor foto), guardados em `libs/`. Roda depois do OCR, em até quatro tentativas (2000 px e 1300 px, em pé e de lado), parando na primeira que lê ou em uns 2,5 segundos. O que lê vira campo "QR code" ou "Código de barras".
10. **Vários papéis na foto** (`findPapers`): numa cópia pequena, as manchas claras grandes o bastante para ser um papel e com texto em cima (pelo menos 15 letras em 3 linhas) viram caixas. Papéis encostados saem como uma mancha só; quando as letras dela têm uma faixa em branco atravessando (as margens de dois papéis), a mancha é cortada pela faixa mais larga, de um lado e de outro, até não sobrar faixa; um pedaço que fica sem 3 linhas de texto (o "obrigado" no fim de um cupom) não vira papel. Faixas escuras impressas numa conta (cabeçalhos da conta de gás) partem o papel em tiras claras: tiras que quase se encostam e têm os dois lados alinhados são coladas de volta. Papéis um em cima do outro continuam juntos. Com duas ou mais caixas, o app mostra a foto com as caixas numeradas e pergunta "Ler os N separados?" (`askPapers`); dizendo sim, cada caixa é recortada em resolução cheia (`cropBox`) e passa pela mesma leitura de um papel só (`readPaper`), com uma diferença desde a 0.7.0: o papel recortado é lido inteiro, sem procurar o papel de novo dentro dele (`buildOcrCanvas` com a região `'all'`). Antes, essa segunda procura ficava com a maior área clara e, numa via com o quadro escuro em volta do valor, cortava a via ao meio (valor, data e final do cartão do lado de fora) e a parte de baixo da conta (a data). O resultado fica em abas ("Papel 1 · R$ 45,00"), cada uma com seus campos; o que a pessoa digita numa aba é guardado ao trocar (`stashEdits`), e Salvar grava um comprovante por aba.
11. **Mesma compra em dois papéis** (`linkSamePurchase`): dois papéis da mesma foto com o mesmo valor confirmado e sem data diferente ganham o campo "Mesma compra: papel N" e um aviso. É o caso do cartão da maquininha e da nota fiscal da mesma compra.
12. **Versão visível**: `APP_VERSION` e `APP_UPDATED` no começo do script aparecem no cabeçalho ("v0.6.0 de 09/10/2026"). A cada etapa publicada, os dois sobem, **e também `VERSAO` no `sw.js`** (é ela que faz o celular trocar a cópia guardada pela nova).
13. `renderFieldsEditor()` mostra **sempre** o campo Valor nos tipos de dinheiro. Quando não foi confirmado, ele fica vazio, em vermelho, com "Não detectado — digite aqui". O vermelho some quando a pessoa digita ou toca num dos botões de valor.

14. **Sem internet e instalável** (`sw.js`, `manifest.webmanifest`, `icons/`): a página não busca mais nada fora do repositório (o CSS do basecoat e a fonte Inter do Google saíram; a fonte do sistema fica no lugar e nada mudou de aspecto). O `sw.js` é um service worker: na primeira visita guarda no aparelho, numa cópia chamada `dgo-leitor-ocr-<versão>`, o básico listado nele (página, motor de leitura sem as partes pesadas, ícones: uns 200 KB) e dali em diante serve tudo da cópia guardada, com ou sem internet. Desde a 0.7.0, as partes pesadas (pastas `tesseract/` e `libs/`: leitor de fotos, de códigos e de PDF, uns 12 MB) não baixam sozinhas, como pede a diretriz: ficam guardadas na primeira vez que são usadas, ou de uma vez em Ajustes → Usar sem internet → "Guardar tudo", que mostra o que já está guardado. Elas moram numa cópia própria (`dgo-leitor-ocr-pesado-1`) que passa de uma versão para a outra; ao atualizar da 0.6 para a 0.7, o que já estava guardado é aproveitado. Todos os apps do solverone.com.br dividem o mesmo endereço e, com ele, as cópias guardadas: ao trocar de versão, o leitor apaga só as cópias dele (nome começando por `dgo-leitor-ocr-`, ou o nome velho `leitor-ocr-`). Até a 0.6.0 ele apagava a de todos os apps, e quem abria o leitor perdia o modo sem internet do HyperNutry, do OmniLife e dos outros até abri-los de novo com internet; corrigido na 0.6.1, com verificação no `testes/offline.js`. Quando a versão muda, o navegador baixa a cópia nova por trás e a página mostra "Nova versão pronta — Atualizar". O manifesto deixa o Chrome oferecer "Instalar" (botão em Ajustes → Usar sem internet, quando o navegador permite; senão, o texto explica o caminho pelo menu).
15. **Arquivos, várias fotos e câmera do computador** (`Leitura.abrir`, `formatos/`, `startReading`): o botão "Fotos ou arquivos" aceita várias fotos e arquivos de uma vez. Cada formato tem seu arquivo em `formatos/`, que só carrega quando chega um arquivo dele: PDF (página com texto é lida direto, sem OCR e sem erro de leitura; página escaneada é desenhada a uns 2200 px e vai para o OCR; até 10 páginas), TXT, DOCX (o texto), CSV, XLSX e OFX (tabelas). O XLSX e o DOCX são zips: abrem com o descompactador do próprio navegador (`formatos/zip.js`), sem biblioteca. Texto de arquivo é exato, então uma leitura basta para o valor ("Valor lido do arquivo"). Tabela com colunas de data e valor (extrato ou fatura exportados pelo banco; OFX sempre) vai para o leitor `extrato`: lista de lançamentos na tela e resumo (período, entradas, saídas, saldo, conta só com os 4 últimos dígitos); o OFX já diz se é extrato ou fatura e não pergunta o tipo. `.xls` e `.doc` antigos são recusados com o motivo e o jeito de resolver. Cada foto e cada página ou aba vira uma "fonte"; cada fonte passa pela mesma leitura de sempre, inclusive a pergunta de vários papéis, e vira uma aba ("Foto 2", "Página 1", "Foto 2 · papel 1"). Com mais de uma fonte, o botão de girar some (ele gira e relê uma foto só). No computador, "Fotografar" abre a câmera ao vivo (`getUserMedia`) num diálogo com "Tirar foto"; no celular continua abrindo o app de câmera.

16. **Pagamento dividido e minha parte** (`leitura/relacoes.js`): numa leitura com uma conta (ou nota) e vias de cartão, as vias que somam exatamente o total da conta, ou, sendo a única conta, as vias do mesmo dia (data lida nas duas) que somam menos que ela, viram "Pago em partes" na conta (com o que falta, pago por outra pessoa ou de outro jeito) e "Parte da conta" em cada via. O papel de cada um sai do texto (`detectDocType`), não só do botão escolhido. Só entram valores confirmados. A via do cartão ganha o campo "Cartão: final 1234" (só os 4 últimos dígitos); tocando em "O cartão final 1234 é meu", esses 4 dígitos ficam guardados no aparelho (`leitor_meus_cartoes`) e as vias passam a dizer "Quem pagou: Você / Outra pessoa", e a conta "Minha parte". A "mesma compra" (passo 11) mudou para esse arquivo também.
18. **Detecção automática da categoria e do tipo** ("Não sei, descobrir", `detectDocType`): primeiro os leitores de dinheiro, como sempre (eles leem o valor e têm a vez); se nenhum reconhece o papel, os outros 52 tipos do catálogo são procurados pelas palavras que os denunciam (`SINAIS` em `leitura/catalogo.js`, 3 ou mais no texto, ganha o que tiver mais). A tela mostra "Categoria › Tipo" (ex.: "Saúde › Receita médica") e o registro guarda o tipo, mesmo que ele ainda seja lido como texto livre. Endereço (rua, avenida) não conta para "placa", porque aparece em quase todo documento.
19. **Documento no app certo** (`Leitura.espiar`, `Leitura.ondeLer`, motor 1.1.0, app 0.7.1): o catálogo diz qual app da SolverONE cuida de cada família; a espiada faz uma leitura só (800 px, sem as conferências) para adivinhar o tipo antes da leitura completa, e `ondeLer` devolve o aviso pronto quando o documento é de outro app. Nas 52 fotos de 17/10: a espiada leva 2,3 s por foto (a leitura completa, 11,2 s), acerta o tipo em 20 (a completa, 25) e dá a mesma resposta da completa em 45. Como se fosse o HyperNutry: avisou em 15 dos 37 documentos de outros apps, sempre indicando o app certo, e em nenhum dos 14 do próprio HyperNutry. No Leitor OCR, que aceita tudo, o tipo aparece com o app de cada documento ("Dinheiro e compras › Comprovante de maquininha · MoneyTRIO"). O `testes/offline.js` confere a espiada e o aviso (27 verificações, todas certas).
20. **PDF com senha** (motor 1.2.0, app 0.7.2): fatura e extrato de banco costumam vir com senha. `Leitura.abrir(arquivos, aviso, pedirSenha)`: o pdf.js avisa que precisa de senha, o motor pergunta ao app (`pedirSenha(nome, errou)`) e tenta de novo; a janela "PDF com senha" avisa a senha errada e deixa pular o arquivo. A senha só abre o arquivo naquele momento: não vai para o `localStorage`, nem para o registro, nem para lugar nenhum. Sem `pedirSenha` (outro app que ainda não pergunta), o PDF volta em `recusados` com o motivo.
21. **Compras de um print de notificação** (`leitores/notificacao.js`; desde a 0.7.5, dentro do leitor de lançamentos, item 28): cada valor "R$" do print é um aviso; o aviso vai do começo dele ("Compra aprovada", "Debitamos", "Você usou", "Pix recebido"...) até o próximo. Dele saem a data e a hora ("em 12/10, às 13h25"; sem ano, é o ano de hoje), a loja ("final 1234 - LOJA valor R$", "R$ 41,00 em LOJA no dia", "de FULANO") e o sinal (recebido, estorno e devolução entram como entrada). Valor de limite ou saldo não é lançamento. A foto é lida duas vezes; o mesmo aviso (mesma data e hora) com valores diferentes fica com o valor lido mais vezes e, empatado, fica de fora com aviso, para nunca entrar valor errado. O resultado é o mesmo do extrato (lançamentos, entradas, saídas), e a tela diz "confirmados em 2 leituras" ou "confira os valores".
22. **Fatura reconhecida como fatura**: a fatura fala de cartão, crédito e débito o tempo todo e era tomada por comprovante de maquininha (página por página, e a página de simulação mostrava o valor simulado como valor). Agora, com 6 ou mais sinais de fatura ("pagamento mínimo", "total da fatura", "limite"...), é fatura antes dos leitores de dinheiro, e as outras páginas do mesmo PDF também. Fatura não tem um valor só: o leitor próprio (total, vencimento, lançamentos com a soma conferida) espera o PDF original do banco, com o texto dentro.
23. **Tipo Remédio** (família Saúde, RiseONE): caixa, bula e rótulo da farmácia de manipulação, pelas palavras deles (bula, indicações, solução oral, uso adulto e pediátrico, mg/mL, farmacêutico responsável, CRF, "Prod.:", "Val.:"...). A receita do médico continua com os próprios sinais (receituário, paciente, CRM).
24. **Valor conferido por conta, não por leitura** (motor 1.3.0, app 0.7.3): em documento de banco o valor pode ser conferido pela própria matemática do papel, e aí ele vale mesmo vindo de uma leitura só. Boleto: a linha digitável (47 números) e o código de barras (44) têm 4 dígitos verificadores; deles saem o valor, o vencimento (fator de vencimento, que voltou a 1000 em 22/02/2025) e o banco. Conta de consumo, imposto e multa: o código de arrecadação (48 números, começa com 8) traz o valor e, pelo 2º número, o tipo (luz e gás, água, telefone, prefeitura, multa). NF-e em PDF (DANFE): o total só vale quando produtos + frete + seguro + outras despesas + IPI + ICMS ST − desconto dá ele. Fatura de cartão: as compras só entram quando a soma bate com um total da própria fatura (as compras, ou o saldo anterior mais os lançamentos dando o total); um "- 75,00" que pode ser estorno ou o fim do nome da loja é decidido pela soma. Extrato de conta: o saldo anterior mais os lançamentos tem que dar um saldo impresso. Quando nada fecha, a lista não aparece e a tela diz por quê (até a 0.7.4; desde a 0.7.5 a lista aparece marcada para conferir, item 28).
25. **Documento de contas não é comprovante**: fatura, extrato, prestação de contas do condomínio, informe de Imposto de Renda, extrato de investimento ou previdência e apólice de seguro falam de crédito, débito e valor o tempo todo, e eram tomados por comprovante de maquininha, conta de restaurante ou nota (com valor errado: R$ 3.905,18 num boleto de R$ 1.140,72, R$ 7,40 num de R$ 2.180,60, R$ 650,00 num demonstrativo de reembolso). Agora cada um tem tipo próprio e, com 6 ou mais sinais dele, ganha dos leitores de dinheiro; num PDF de várias páginas o tipo vem do documento inteiro, e as páginas de um documento de contas viram um papel só.
26. **Comprovante de pagamento de boleto**: traz a linha digitável, mas o valor pago pode ser outro (desconto, multa): o Valor é o pago e o do boleto fica em "Valor do boleto". **Comprovante de Pix**: tipo próprio, com o valor e para quem foi.
27. **Moeda**: extrato OFX de conta internacional tem uma conta por moeda; cada uma vira uma aba com o símbolo dela (US$, €, £), e o registro guarda a moeda. Antes, os dólares apareciam como R$.
28. **Um leitor de lançamentos só** (motor 1.4.0, app 0.7.5, `leitores/extrato.js`): extrato de conta, poupança, carteira digital, fatura de cartão e print de notificação, de qualquer banco, em PDF com texto, PDF escaneado ou foto, passam pelo mesmo caminho; não há código por banco. O formato sai do jeito das linhas: a linha que começa com data é um lançamento; o valor está nela, na de cima ou na de baixo (vale o lado que mais aparece no papel); sem histórico na linha da data, a descrição vem das linhas de texto vizinhas (no extrato do Banco do Brasil, o histórico em cima e o detalhe embaixo). O sinal vem do que está escrito (D/C, + e −, parênteses, coluna de débito ou de crédito) ou, sem nada, do costume do papel (no Itaú só a saída tem sinal) e das palavras. O PDF agora entrega onde fica cada pedaço da linha: por ela o leitor separa as colunas de débito e crédito e lê a fatura impressa em duas colunas uma coluna de cada vez, o que dá o cartão certo de cada compra (conferido com os subtotais "Lançamentos no cartão (final ...)" das duas faturas Mastercard: todos batem). O que é de um banco cabe só como dica numa tabela de dados (`DICAS`: palavras do cabeçalho, onde fica o histórico, como marca o sinal); sem dica, o leitor faz igual. O "Repasse de IOF" do Itaú, que tinha regra própria, virou regra geral: linha sem data com encargo (IOF, juros, tarifa) dentro dos lançamentos da fatura entra só se fecha a soma. A soma com o saldo ou o total não decide mais se a lista aparece: quando não fecha, os lançamentos aparecem com `conferido: false` e "a soma não fecha com o saldo (diferença de R$ X)". Pagamento e estorno do mesmo valor no mesmo dia ficam os dois, com `anulado: true` (riscados na tela). Sem lançamento confiável, a tela mostra o texto lido e diz por quê. Na foto, as duas leituras são alinhadas na ordem do papel: o que as duas leram igual fica confirmado; o mesmo lançamento com valor diferente e a linha que junta duas colunas (a data de uma compra com o valor da outra) ficam de fora, contados no aviso. Todo lançamento sai no mesmo formato (ARQUITETURA.md, "Lançamentos"): data, hora, descrição, valor, moeda, entrada, tipo, parcela, final do cartão, conferido, anulado e origem (papel, página, linha). Na compra parcelada, o ano vem da parcela: "13/10 ... 12/12" numa fatura de outubro de 2026 é de 2025.
29. **Loja, produtos e a mesma compra em dois papéis** (motor 1.5.0, app 0.7.6). **Loja**: a razão social é a primeira linha do alto (lida com confiança: o alto da foto costuma ser a mesa ou a borda do papel) que não é endereço, bairro (o nome que aparece de novo dentro da linha do endereço ou da cidade), cidade, CEP, telefone nem CNPJ; linha com SA, LTDA, CIA, EIRELI ou ME ganha. A raiz do CNPJ (8 primeiros números, conferido pelos dígitos verificadores) acha a rede em `dados/estabelecimentos.json` (25 redes comuns, cada raiz conferida nos dados abertos de CNPJ da Receita): Estabelecimento mostra o nome fantasia, e a razão social e a categoria ganham campos próprios. O nome que a pessoa corrige para um CNPJ fica guardado no aparelho. Correções de leitura que vieram com isso: "CNPI"/"CNPJI" (o J lido errado) não entra no nome; a borda do papel lida como "2 " antes do nome sai; a letra perdida na borda numa leitura ("ADARIA" por "PADARIA") volta pela outra leitura; "Impressão para controle" não é nome de loja. **Produtos**: cada linha de item do cupom (código, descrição, quantidade, unidade, preço, valor), com a quantidade ou o peso na linha de baixo e o "desconto sobre item" na seguinte. Cada produto é conferido pela conta do próprio cupom (quantidade × preço = valor; valor igual ao preço é 1 unidade) e, na foto, pelas várias leituras alinhadas na ordem do cupom (a maior sequência comum); valor que nenhuma conta nem segunda leitura confirma fica de fora. Quando a soma menos os descontos dá o "valor a pagar", os produtos ficam conferidos e confirmam o valor do papel; quando não dá, a lista aparece para conferir com a diferença. **Valor a pagar**: no cupom, o "valor a pagar" (o total depois do desconto) lido igual em duas leituras feitas de jeitos diferentes vale como o valor; antes o app só olhava o "valor total" (antes do desconto), que tem mais destaque, e ficava em dúvida quando as leituras dele não batiam. **Prints**: print de tela escura (modo noturno: imagem no formato da tela do celular, alta e fina, e escura; a foto de um comprovante no escuro não conta) é invertido antes do OCR e lido inteiro (antes só o aviso mais claro era recortado, e um "3" virava "8"); a palavra partida no fim da linha volta a ser uma; ano lido no futuro ("2076" por "2026") é erro de leitura e vale como aviso sem ano; a data depois do valor só vale se é do próprio aviso ("em 12/10"), não do cabeçalho do aviso seguinte (o Pix que só mostra a hora fica sem data). Dois prints que se cobrem: o mesmo aviso (mesmo valor e cartão, mesma data e hora quando as duas têm, loja parecida) conta no primeiro e fica riscado no outro ("já em Foto 1"); o que ficou herda o que só a cópia inteira mostra (o tipo, a data). **Canhoto e aviso**: a via do cartão e o aviso do banco da mesma compra (mesmo valor e dia, hora até 20 minutos de diferença ou o mesmo final de cartão) ficam ligados: o canhoto ganha "Mesma compra: Foto 2: aviso de 10/10/2026 às 14:07" e o aviso, a marca "mesma compra"; a conta de restaurante e o canhoto de mesmo valor já ficavam ligados ("Mesma compra"). Categoria do lançamento só pela base (o nome de uma rede na descrição); loja desconhecida fica sem categoria.
30. **Papel torto, de lado ou de cabeça para baixo, e o valor em letra grande** (motor 1.6.0, app 0.7.7). **Inclinação**: a medida antiga olhava as faixas escuras da imagem inteira e, num canhoto amassado, media a dobra do papel em vez do texto (78° num papel quase reto); e o app girava a foto para o lado errado (um erro antigo: o texto inclinado 12° era girado mais 12°, e as leituras melhoravam por acaso, quando a busca de posição caía em 0°). Agora a inclinação vem só da tinta das marcas do tamanho de letra (as dobras, sombras e logos são marcas grandes e não contam), medida em células de um terço de letra, onde os vãos entre as letras somem e as linhas viram faixas contínuas (num cupom, as letras também se alinham em colunas, e em tamanho cheio as colunas podiam ganhar); e a foto é girada para o lado certo. Num papel recortado de uma foto com vários, a medida vale sempre: ele é endireitado sozinho. Numa foto inteira, que quase sempre está reta e tem a mesa em volta, só uma inclinação pequena (até 20°) é usada de cara; uma grande entra como candidata na busca de posição. Quando a primeira leitura sai ruim (ou sem tipo e com poucas palavras, como um cupom comprido fotografado de cabeça para baixo, cujas letras invertidas ainda rendem dezenas de "palavras"), as posições (a medida, de cabeça para baixo, de lado para cada lado, e as voltas de 90°) são tentadas pela leitura com confiança, e o tempo máximo de leitura passa a contar da primeira leitura boa (o tempo máximo saiu na 0.9.11: item 40). **Valor em letra grande**: as maquininhas imprimem o valor com o dobro da altura ("R$48,00"), e a leitura normal pula essa linha ou troca um dígito (47,09 por 47,00). Agora as faixas de glifos altos (altura de 1,7 a 7 vezes a letra típica, lado a lado) são recortadas da imagem já limpa, sem as linhas vizinhas, ampliadas e lidas como uma linha só em quatro tamanhos, que votam (num tamanho o "R$" vira "6", nos outros sai certo); faixa sem dígito no primeiro tamanho é logo ou rótulo e para ali. O valor da faixa vale sozinho quando foi lido igual em três dos quatro tamanhos, com confiança (em dois tamanhos a faixa leu 178,18 num canhoto de 170,10, e por isso dois não bastam); quando a faixa (em dois tamanhos ou mais) e a leitura normal discordam, nada é decidido: as duas opções aparecem para a pessoa (vazio antes de errado). Um papel com um valor grande legível e sem tipo reconhecido é um comprovante (o leitor de dinheiro com mais sinais): sem isso, um canhoto mal lido caía em "texto livre" e o valor não aparecia. **Dois desenhos iguais não são dois dígitos**: a impressão térmica enche o miolo do "0", e o leitor lê "08" com confiança total (52,08 num canhoto de 52,00). Os dígitos da faixa são comparados dois a dois pela tinta; quando dois parecem o mesmo desenho (85% ou mais) mas foram lidos como dígitos diferentes, aquela leitura é duvidosa, e um valor duvidoso nunca é aceito sozinho: vira opção para conferir. **Mesma compra**: a nota fiscal e a conta de restaurante também se ligam ao aviso do banco (mesmo valor e dia, hora até 20 minutos), como o canhoto já se ligava.
31. **Loja pelo CNPJ nos dados abertos da Receita, e a nota no site da Sefaz** (motor 1.7.0, app 0.7.8; o nível B dos pedidos, 28: com internet e sem IA; sem internet, nada muda). **Loja**: quando o CNPJ lido (conferido pelos dígitos) não é de uma das 25 redes da base, o app, com internet, pergunta ao serviço público de consulta de CNPJ (minhareceita.org, que serve os dados abertos da Receita Federal; se ele não responder em 8 s, brasilapi.com.br) e recebe a razão social exata, o nome fantasia (quando a empresa registrou um) e a atividade principal (CNAE). A atividade vira a categoria por uma tabela curta, por grupo do CNAE (super e minimercado, padaria, farmácia, restaurante e lanchonete, estacionamento, combustível, roupas, saúde, educação...); atividade fora da tabela não ganha categoria (nada é chutado) e a descrição oficial aparece no campo "Atividade". Estabelecimento mostra o nome fantasia registrado; sem ele, o nome impresso no papel quando é outro (muitos botecos, salões e estacionamentos pequenos operam com uma razão social que a pessoa não reconhece: na primeira medição o app trocou "o nome do papel" pela razão social em dois canhotos e a pessoa perdeu a referência), e a razão social exata vai para o campo dela; nome lido que é a própria razão social com ruído dá lugar à razão exata. Só o número do CNPJ sai do aparelho (nunca a foto, o valor ou o cartão); a resposta fica guardada no aparelho e vale depois sem internet; "não encontrado" também fica guardado, para não perguntar de novo; falha de rede não fica (tenta na próxima leitura). A consulta roda depois da leitura, papel por papel, e só quando há CNPJ fora da base. Em Ajustes → Privacidade, uma chave (ligada de fábrica) desliga a consulta. Por que esses serviços: respondem ao navegador direto (CORS liberado), em menos de 1 s, sem chave nem cadastro; nos CNPJs lidos nas fotos de teste, 23 de 25 são válidos e os 23 foram achados, 12 com nome fantasia e todos com a atividade. A base das 25 redes continua na frente: a atividade registrada de uma rede nem sempre diz a categoria (o Pão de Açúcar está como "outros produtos"). **Sefaz**: a página oficial da nota (o endereço do QR code) responde "Request Rejected" a pedidos automáticos e o navegador não deixa um site ler a página de outro; ler os dados da nota exigiria um servidor da SolverONE, que não existe. Então o app só abre a página para a pessoa, pelo botão "Ver a nota no site da Sefaz" (com internet), e nunca abre um endereço fora de `.gov.br` (um papel pode trazer qualquer endereço impresso). **Descartado**: o leitor de português "best" do Tesseract (8,2 MB, 7 MB comprimido, para baixar no Wi-Fi) ficou pior e mais lento (14 fotos: 18 valores certos em vez de 21; 27 s por foto em vez de 19,6 s; nas 37 fotos, um valor errado apareceu), então o leitor continua o mesmo.
32. **Ler com IA, pela chave da pessoa** (motor 1.8.0, app 0.8.0; o nível C dos pedidos, 28). A leitura no aparelho continua sempre primeiro; a IA é um extra só para foto, com internet e com uma chave da própria pessoa. **Chave**: em Ajustes → Ler com IA, com o passo a passo para leigos (abrir o site, "Create API key", "Copy", voltar, Colar, Salvar e testar); o app testa a chave de verdade (pede a lista de modelos) e guarda no cofre comum dos apps SolverONE (`dgo:global:chaves-ia`, o mesmo que o módulo comum usa; todos os apps moram na mesma origem, então a chave colada em um vale em todos). Dois provedores: Gemini (Google, grátis, lê imagens) e Claude (Anthropic, pago por uso); com as duas chaves, a pessoa escolhe qual lê. O modelo é escolhido na lista que a chave aceita (o Flash mais novo sem variante; no Claude, Sonnet) e trocado sozinho se o provedor o aposentar: nada de nome de modelo fixo. **O que sai**: a foto do papel reduzida (1600 px, JPEG) e o pedido em texto, que descreve os campos do app em JSON e manda usar `null` no ilegível e nunca inventar número. Nunca o histórico, outros papéis ou outra chave. **O que entra**: cada campo da IA entra só onde estava vazio, marcado com borda tracejada (a pessoa sabe o que conferir); o valor nunca entra sozinho: vira o botão "Usar R$ X", de um toque, também quando a leitura do aparelho e a IA discordam (regra do app: antes vazio do que errado); quando concordam, o app diz que a IA leu o mesmo valor. Produtos só quando o papel não tinha nenhum; o tipo lido pela IA vira a dica "Parece ser". **Consentimento**: o botão "Ler com IA (a foto sai do aparelho)" abre um aviso dizendo para qual empresa a foto vai, com "não perguntar de novo" para comprovantes e notas; saúde, documento pessoal e rosto perguntam sempre, a cada vez. A opção "usar a IA sozinho quando o valor ficar vazio ou em dúvida" (desligada de fábrica) manda sem perguntar só os papéis de dinheiro que ficaram sem valor. **Erros** em linguagem de gente: chave recusada, cota ou crédito no fim, fora do ar, demorou, resposta que não deu para entender, sem internet; a leitura do aparelho nunca depende da IA. Fica para depois: rodar a chamada no módulo `Fundo` da diretriz (hoje a resposta chega ao papel mesmo trocando de aba, mas a pílula de andamento não existe).
33. **Leitura que não cancela, a linha dos impostos e os anos impossíveis** (motor 1.8.1, app 0.8.1; pedidos 29 e 30). **Leitura que não cancela**: no celular, a tela apagou no meio da leitura e, ao destravar, não havia nada; trocar de app e voltar também "cancelava". O Android apaga a tela, congela e descarta a página em segundo plano (o leitor de fotos pesa mais de 100 MB), e a página recarregada perdia tudo. Um site não impede isso; o que dá para fazer é não perder o trabalho: a tela fica acesa enquanto lê (Wake Lock, pedido de novo quando a aba volta); os arquivos escolhidos, as escolhas (tipo, papéis separados, giro) e, no fim, o resultado de cada papel ficam guardados no aparelho (IndexedDB), e ao reabrir o app ele continua sozinho de onde parou ou mostra o resultado pronto na hora, sem ler de novo; o que a pessoa já digitou também volta; aviso antes de fechar com leitura em andamento; uma pílula de andamento aparece quando a pessoa está em outra aba do app. É a parte da leitura do módulo `Fundo` da diretriz. **A linha dos impostos**: na foto de 4 papéis amassados, o cupom do supermercado mostrou R$ 28,04, que é a linha "Trib Totais Incid (Lei Fed 12.741/2012)": a regra que ignora "TRIB" não pegou porque a palavra saiu ilegível, e o "R$" limpo bastou para o valor. Agora a linha é ignorada também pelo número da lei e por "Incid", e num cupom "R$" sozinho não basta: o valor só vale numa linha de total, "a pagar", "pago" ou de pagamento (crédito, débito, cartão, Pix; a primeira medição perdeu dois canhotos lidos como cupom, com o valor na linha "CRÉDITO À VISTA", e as palavras de pagamento entraram). Nos canhotos de cartão nada muda. Custo conhecido: uma conta de gás lida como cupom, com o valor numa célula de tabela sem palavra nenhuma, passa de certo para vazio. **Anos impossíveis**: "2020" e "2006" saíram de "2026" em papéis amassados; num papel de dinheiro, ano mais de cinco anos para trás é erro de leitura (papel térmico não dura isso) e a data fica vazia. **A IA e os vários papéis**: a foto que ia para a IA era a foto inteira, mesmo quando a pessoa pediu para ler os papéis separados; agora cada papel guarda a própria caixa e só o recorte dele vai.
34. **Leitura por modelo (template), sem IA** (motor 1.9.0, app 0.9.0; pedido 31, do chat do MoneyTRIO; especificação em `MODELOS.md`, desenho dos exames em `EXAMES.md`). Um modelo é só dados (`dados/modelos.json`): os sinais que reconhecem o documento (todos precisam bater), a impressão do layout (rótulos fixos; abaixo de 60% presentes, "mudou de formato"), os campos por âncora (rótulo → valor na mesma linha, na linha de baixo ou na coluna, pelas posições que o pdf.js dá), a tabela de itens (colunas da direita para a esquerda, texto no meio) e as conferências (soma que fecha, igualdade, campo vital, CNPJ, soma dos itens, último item = saldo). O motor (`leitura/modelos.js`) interpreta; documento novo é modelo novo, não código. Vale para texto exato (PDF com texto, TXT, DOCX, planilha); as páginas de um PDF são juntadas (um PDF = um documento) antes de reconhecer. Com modelo, os campos dele vêm primeiro, o Valor é o do modelo e, quando a conta não fecha, fica vazio com o valor lido como opção (antes vazio do que errado); a falha é contada no aparelho para o RootifyONE somar um dia. Modelos ensinados no aparelho (`Leitura.modelos.adicionar`) têm preferência; a tela de "ensinar" vem depois. O esqueleto (`Leitura.esqueleto`) troca dígitos por 0 e nomes de pessoas e e-mails por X e mantém os rótulos: é o que sai do aparelho quando a pessoa pede ajuda, nunca o documento. Por que assim: é o desenho do invoice2data (sinais, exclui, regex por campo, tabela entre início e fim), com a coluna por posição do Camelot (modo stream) e a âncora do Docparser; a confiança por campo das IAs pagas vira aqui conferência que fecha ou não. Três modelos de partida, feitos a partir das amostras-esqueleto que o MoneyTRIO já tinha (boleto da matrícula, contrato da escola, extrato do FGTS); a fatura Porto, o BS2 em PDF e a apólice esperam amostra. Fotos não passam por modelo: a leitura de foto não mudou (medida nas 14 fotos e nos 4 canhotos: igual).
35. **Modelo da fatura do cartão Porto** (motor 1.9.1, app 0.9.1; pedido 31, primeiro modelo da lista). Feito a partir da fatura real do dono (o PDF ficou fora do repositório; no repositório só a amostra-esqueleto, com 0 e X). O motor ganhou três coisas de que a fatura precisava, todas como dados do modelo: **data sem ano** na tabela ("30/09"; `anoDe` diz de que campo vem o ano, e uma data que ficaria depois do vencimento é do ano anterior), **classes dos itens** (`classes`: a primeira regex que bate na descrição; `divisao` com total e quantidade por classe) e `soma-itens` só dos positivos ou com campos somados junto. Conferências: saldo anterior − pagamentos + despesas = total, e as compras listadas = despesas. A fatura **não diz grupo nem cota** das cartas de consórcio: são várias linhas iguais ("PORTO SEGURO CONSORCIO") com valores diferentes; o modelo entrega todas na ordem impressa como classe `consorcio`, e ligar cada uma à cota é no MoneyTRIO. Correção de passagem: quando o rótulo tem acento no original ("Pagamento mínimo") e a âncora é escrita sem acento, o resto da linha agora vem do texto normalizado (antes ficava a linha inteira). A apólice do seguro que chegou junto **não tem camada de texto** (letras desenhadas, sem fonte): o pdf.js não tira nada, então não há modelo por texto; o app só a leria por OCR, 10 páginas, o que demora minutos (ver pendências).
36. **Ordem de serviço de oficina de carro** (motor 1.13.0, app 0.9.7; pedido 37, 23/11/2026, caso real do dono: OS de funilaria e pintura em papel, dobrada, com o canhoto do cartão grampeado no canto). Tipo novo `os_oficina` (família Casa, carro e academia; apps OmniLifeONE e MoneyTRIO) e leitor `leitores/os-oficina.js`, sem IA. Lê uma vez e devolve duas partes: `result.operacional` (oficina, CNPJ, sistema, OS, emissão, entrada, retirada, km, prazo, veículo sem a placa, serviços com código, valor, peça da carroceria, tipo e posição, peças ligadas ao serviço pelo código "A3.1" → "A3", totais conferidos, situação feito/orçamento, garantia, recorrência, categoria) e `result.financeiro` (o valor que vale, parcelas, forma, data, categoria "Veículo › Funilaria e pintura", veículo e o lançamento no formato dos apps). **O valor que vale é o rodapé** "VALOR FECHADO PARA ESTE ORÇAMENTO EM 2.200 EM 4X SEM JUROS" (ou o comprovante do cartão na mesma foto); a tabela de serviços e peças é só o orçamento e vira opção quando não há rodapé nem pagamento. O rodapé marcado com marca-texto saía em 1 de 4 leituras: o leitor pede ao motor uma releitura só da faixa do rodapé (`faixa(readings, k)`, até 3 cortes, em tons de cinza; em preto e branco a marca-texto vira borrão, e a caixa do papel medida meio torta cortava o rodapé: a faixa vai até o fim da foto), e o valor só entra quando duas leituras concordam. **Reconhecer**: a OS fala de "serviço" e "total" como a conta de restaurante (que ganhava com 33 sinais): ela é reconhecida antes, por sinais próprios contados por tipo (seções, totais de serviços e peças, data de entrada e retirada, prazo para reparos, "recuperar/pintar"): 3 ou mais, sendo um da estrutura. **Linhas**: código com as trocas da foto ("AL" = A1, "AB" = A8, "AI0" = A10, "AIZ" = A12, "AT.1" = A7.1), a descrição é a sequência de palavras em maiúsculas depois do código (o resto é ruído e o valor), o valor é o último "R$" da linha ("R$31250" sem vírgula = 312,50; "R$300.00" com ponto), R$ 0,00 fica (serviço cobrado na peça); a quantidade "100UN" lida sem a vírgula é corrigida por total ÷ unitário. **Privacidade**: nome, telefone, CPF e endereço do cliente, a placa e o número do cartão nunca viram campo; o tipo tem `semIA: true` no catálogo (o botão "Ler com IA" some e a IA sozinha pula). **Foto melhor**: item que faltou na sequência, item repetido, soma dos serviços ou das peças que não bate, serviços mais peças que não dão o total: `result.pedirFoto` com o motivo e as dicas (chegue mais perto, mais luz, estique o papel, sem sombra), e a tela avisa. **Canhoto em outra foto**: a OS é paga depois de emitida, então `relacoes.js` liga OS e canhoto como a mesma compra mesmo com datas diferentes. O arquivo original indo para a pasta do Google Drive da pessoa é dos apps que recebem o resultado (nota para os chats), não do motor.
37. **Mesas com vários papéis: granito com pintas, canhoto de impressão clara, pedaços na borda** (motor 1.13.1, app 0.9.8; pedido 38, 23/12/2026, quatro fotos reais do dono: duas mesas de madeira com 7 e 6 papéis, um cupom amassado de perto e três canhotos num granito preto). **Achar os papéis** (`findPapers`): (a) na hora de cortar um bloco claro em dois papéis, só contam as letras em cima do papel (entre o primeiro e o último ponto claro do bloco em cada linha): as pintas do granito em volta de um canhoto torto contavam como letras e três canhotos viravam cinco "papéis"; (b) um bloco com um trecho só de texto, três vezes menor que ele, vira a caixa do trecho: o canhoto comprido e quase todo em branco era lido inteiro e a letra ficava pequena demais; (c) o canhoto pequeno de impressão clara some na cópia de 700 pontos: um bloco claro e compacto que não mostrou texto é olhado de novo sozinho, no tamanho dele; (d) um papel grande e, só na borda da foto, pedaços de outros papéis cortados pelo enquadramento é a foto de um papel só: não pergunta "ler separados?" e o papel é lido pelo recorte dele (a caixa vem marcada `sozinho`). **Ler** (`readPaper`): (e) uma leitura a mais, de contraste forte (`'faixa'`: o cinza entre 55% e 88% do papel esticado de preto a branco), só quando as outras não fecharam o valor; é uma só de propósito: sozinha não fecha valor nenhum, só confirma o que outra leitura também leu; (f) o papel recortado de uma foto com vários que não mostrou de que tipo é ganha essa leitura antes de desistir; (g) quando a leitura "como fotografado" sai muito melhor que as da posição medida (30 palavras boas ou mais, e o dobro), as leituras que faltam passam a ser nessa posição: num cupom comprido a inclinação foi medida errado e ele era lido de cabeça para baixo. **Texto**: (h) sinais de canhoto: "laranjinha" mesmo com letras faltando, PagBank, SumUp, SafraPay, Vero, a bandeira cortada ("MASTER...") e "AUTO" seguido de um código de 6 com dígito; (i) os dias da semana da grade de horários só valem como palavra inteira ("MASTERCARD" tem "TERCA" dentro: três leituras de um canhoto viravam "grade de horários"); (j) nunca são o valor: o total da promoção, o desconto lido pela metade ("descon") e a lei dos impostos com um dígito trocado; (k) não são nome de loja: "VIA CLIENTE" lida torta e "N.ESTAB.". **Testado e deixado de fora** (medido sem ganho ou com perda): o contraste forte em todas as leituras (perdeu 3 valores certos e ganhou 3); duas leituras de contraste forte em vez de uma (mesmo resultado, e duas iguais poderiam fechar um valor sozinhas); olhar as quatro posições do papel antes de aceitar uma (sem ganho medido; no caso real a troca de posição do item (g) resolveu). O cupom amassado de perto não fechou o valor com nenhum tamanho (1000, 1400, 1800), curva de contraste (7) ou modo do Tesseract (4): fica em dúvida, nunca preenchido.
38. **Opções de valor que enganam e a data da compra** (motor 1.14.0, app 0.9.9; pedido 39, 24/12/2026: "pode fazer as opções de valor e a data", depois da medição da 0.9.8; `PENDENCIAS.md` 6, 7 e 8). **Opções** (`leitura/texto.js`): (a) sem "R$" na frente, um espaço não é ponto de milhar em `findMoney`: num canhoto, um dígito solto de outra parte da linha colava no valor e virava uma opção mil vezes maior; com "R$" o espaço continua valendo ("R$ 1 234,56"); (b) `parseDocument` passa a devolver `ignorados`, os números que a leitura viu em linhas que nunca têm o valor (desconto, troco, impostos); `buildResult` não oferece como opção o número (ou um a um dígito dele) que alguma leitura só viu numa linha dessas e não viu em linha de valor: quando a palavra "desconto" não saía numa leitura, o total de desconto virava opção. O campo já ficava vazio nos dois casos; o que muda é não oferecer uma opção que engana. **Data**: (c) num papel de compra (leitores com `dataDaCompra`: canhoto, cupom, conta), o ano lido que dá uma data impossível (futura, ou de mais de cinco anos) não joga mais a data fora: o dia e o mês valem com o ano mais recente, se a data cair nos últimos seis meses (`anoDaCompra`). Isto revê a decisão antiga de descartar a data inteira: nas mesas com vários papéis, o erro mais comum era só o ano (lido com um dígito trocado) e a data certa era perdida. Data futura continua não sendo data de compra, e nos outros tipos nada muda; (d) a linha da data é relida de perto (`lerDataDePerto`, em `leitura/foto.js`: até duas linhas com cara de data ou hora, em três tamanhos, só nos papéis de compra) e os textos seguem em `papel.datas`. A primeira regra, "cada releitura vota junto com as leituras", foi medida e **descartada**: relida de perto, a mesma letra confunde os mesmos dígitos, e três releituras iguais e erradas trocaram uma data certa lida uma vez. A regra que ficou: o dia e o mês vêm das leituras do papel; a releitura só confirma ou desempata uma data que alguma leitura viu (a que ela escolheu ou outra do mesmo papel, como a entrada e a saída de um tíquete), e só preenche sozinha, com duas releituras iguais, quando nenhuma leitura viu data; (e) o ano em que as leituras discordam é o mais recente (os futuros já saíram em (c)): os dois últimos dígitos do ano se confundem, e canhoto de mais de um ano quase ninguém fotografa. O que não entrou: data "em dúvida" (o dia com um dígito trocado nas leituras todas continua errado) e o mês em letras (`PENDENCIAS.md` 6 e 10).
39. **A procura da posição não desiste antes das quatro posições do papel** (motor 1.14.1, app 0.9.10; pedido 40, 24/12/2026: "Sim" a consertar a leitura que oscila em celular lento; `PENDENCIAS.md` 9). Quando a primeira leitura não acha quase nada (menos de 8 palavras boas, ou texto sem sentido num papel de tipo ainda não descoberto), `readPaper` experimenta outras posições com uma leitura rápida e fica com a melhor; para quando uma delas dá 12 palavras boas ou mais, ou quando passam 12 segundos. O limite de tempo valia desde a primeira tentativa: numa máquina ou celular lento, a procura parava depois de uma, duas ou três posições e o papel era lido na melhor das erradas. Na foto real do cupom e canhoto encostados, a ordem era: de lado, de lado para o outro lado, de cabeça para baixo e, por último, a certa; a de cabeça para baixo achava 10 palavras boas e ganhava. O motor se recuperava pela leitura "como fotografado", mas com cinco leituras em vez de três, o tipo trocado e o valor em dúvida. **Agora** o limite de 12 segundos só vale depois das quatro primeiras posições (a de partida, a de cabeça para baixo e as duas de lado), que são as quatro posições em que um papel pode estar; as posições extras (pela inclinação medida e pela rotação da foto) continuam sujeitas ao limite. **Custo**: num aparelho muito lento, a procura leva o tempo de até quatro leituras rápidas em vez de parar em 12 segundos; só acontece quando a primeira leitura falhou, e a alternativa era ler o papel na posição errada. **Por que não só aumentar o limite**: qualquer número fixo volta a falhar num aparelho mais lento. **Tentativa descartada**: o limite valendo depois de duas posições (a de partida e a de cabeça para baixo); medida nas fotos reais, não mudou nenhum dos 48 papéis, porque na foto que oscilava a certa era a quarta. **Na 0.9.11** o limite de tempo saiu de vez, também das posições extras (item 40).
40. **A leitura não olha mais o relógio** (motor 1.14.2, app 0.9.11; pedido 41, 24/12/2026: "Você, como meu arquiteto, faça as melhores escolhas possíveis", sobre as pendências 11 e 12; `PENDENCIAS.md` 12). `readPaper` tinha dois limites de tempo: as leituras de conferência paravam quando passavam 20 segundos com pelo menos duas leituras feitas, e a procura da posição, depois das quatro primeiras posições, parava aos 12 segundos. Os dois faziam a mesma foto dar respostas diferentes conforme a velocidade do aparelho, ou a carga dele na hora. **Medido** nas 13 fotos reais, com o relógio do app andando 13 segundos a cada passada do OCR (o "aparelho lento" do teste 21): o lento fazia 2,4 leituras por papel em vez de 4,2 e quase nunca a em preto e branco; o valor certo caía de 19 para 13 papéis e o vazio subia de 16 para 21; e, o mais sério, dois papéis saíam com o valor preenchido sem a leitura de conferência que, no aparelho rápido, discorda e deixa o valor em dúvida (nos dois o valor preenchido era o certo, mas a salvaguarda não tinha rodado). **Agora** nenhum dos dois laços olha o relógio. As leituras de conferência são as de `passes`, contadas (nas 13 fotos reais, de três a cinco leituras por papel, e sete na ordem de serviço, que tem as releituras do leitor dela), e param na primeira concordância que já tem a em preto e branco. A procura tenta as posições da lista (até dez) e para na primeira que dá 12 palavras boas. **Custo**: num aparelho lento a leitura demora mais, porque ele deixa de parar no meio (nas 13 fotos, 538 → 660 passadas do OCR, 23% a mais); o app já mantém a tela ligada, guarda o trabalho e mostra o andamento. Num aparelho rápido os limites quase nunca eram atingidos, e nada muda. **Por que não um limite maior, ou menos leituras**: qualquer limite por tempo volta a dar respostas diferentes em aparelhos diferentes, e as leituras cortadas eram justamente as de conferência, que seguram o valor errado. **Dois consertos que os testes novos acharam.** (a) O "R$" colado num valor que começa com 5 ("R$58,40") saía "R$ 8,40": a regra do "R$ mal lido" (RS, R5, H$) aceitava o 5 como segundo sinal. Agora o 5 só faz as vezes do "$" logo depois da letra ("R5 10,00"); depois de um "$" ele é do valor. Nenhum papel real conferido tem valor começando com 5, por isso nunca apareceu; num canhoto de mentira fotografado na diagonal o valor saía errado e preenchido. (b) Com a leitura em preto e branco feita sempre, um pedaço de cupom ganhou uma opção de valor errada: o total de desconto, lido com a palavra e dois dígitos trocados, escapava da regra das opções que enganam (item 38), que cobre um dígito de diferença. A linha "des... no cartão" (o desconto do cartão da loja, com a palavra mal lida) passou a ser linha que nunca traz o valor, nos leitores de canhoto e de cupom. **Ficou de fora**: as tentativas de QR code e código de barras ainda param por tempo (2,5 segundos, `leitura/codigos.js`; `PENDENCIAS.md` 13).
41. **Mês em letras na data, código sem relógio e nome da loja** (motor 1.14.3, app 0.9.12; pedido 42, 24/12/2026: "Pode fazer todas as melhorias possíveis aqui, eu não vou ter tempo de testar nada"; `PENDENCIAS.md` 10 e 13). (a) **Data com o mês em três letras** ("15/JAN/2026", "15-JAN-26"): `mesEmNumero` (`leitura/texto.js`) troca o mês por número antes de a data ser procurada. Vale com uma letra trocada pela leitura quando só um mês serve (duas das três letras no lugar): "0UT" é outubro; "J9N" não vale (janeiro ou junho) e "MA1" também não (março ou maio). Só com barra ou traço: com pontos é pedaço de CNPJ ou de número de lei. A hora continua sendo a da linha da data, e a linha dessa data também é relida de perto (`lerDataDePerto`, em `leitura/foto.js`; a palavra com cara de data em letras precisa ter uma letra no mês, para a linha do CNPJ não ser relida à toa: a primeira versão do conserto fazia 21 passadas do OCR a mais nas 13 fotos reais, sem ganho, e o teste 20 passou a contar as releituras). (b) **As tentativas de ler QR code e código de barras** (`leitura/codigos.js`) não param mais aos 2,5 segundos: são quatro, contadas, e param na primeira que lê. Era o último ponto da leitura de foto que olhava o relógio. (c) **Nome da loja** (`pickEstablishment`): "SA", "ME", "CIA" e "EPP" soltos numa linha que o motor leu com confiança abaixo de 40 não contam mais como tipo de empresa. A linha embaralhada com um "SA" no meio ganhava 4 pontos e passava na frente da loja lida inteira mais abaixo; nas fotos reais, todas as linhas embaralhadas com essas siglas tinham confiança de 0 a 32, e as razões sociais de verdade, de 50 para cima. O rótulo "OPERAÇÃO" e a linha do vendedor (que traz nome de pessoa) nunca são a loja. A razão social que quebra de linha (a de cima termina em "DE", "DO", "DA", "DOS", "DAS" ou "E" e a de baixo traz o tipo da empresa bem lido) sai inteira. E a borda do papel lida como letra solta sai do nome: com acento, no começo ou no fim, sempre; sem acento no fim, só quando outra leitura viu o mesmo nome sem ela. O corte é feito no nome que já passou pelos filtros: cortando antes, a linha embaralhada, recusada por ter letras soltas demais, virava candidata (visto ao repassar as linhas das fotos reais; teste 20). **Visto e não feito, de propósito**: (1) deixar a loja vazia quando a linha escolhida foi lida com pouca confiança tiraria seis nomes embaralhados das fotos medidas, mas não há como medir aqui quantos nomes certos de outras fotos cairiam junto; (2) fechar o valor quando todas as leituras concordam e só uma vê, em outra linha, um número a um dígito dele: a mesma letra confunde os mesmos dígitos em todas as leituras (visto nas datas, item 38), então a dúvida continua valendo; (3) nos dez papéis em dúvida com o valor certo entre as opções, é sempre uma das salvaguardas que segura (a leitura em preto e branco ou a da faixa discorda, ou há um número a um dígito): nenhuma regra nova fecharia esses valores sem abrir caminho para valor errado; (4) a data com um dígito trocado e a pergunta "ler separados?" na ordem de serviço: `PENDENCIAS.md` 6 e 7. Resultado medido: "Resultado da 0.9.12".
42. **Um segundo leitor, neural, no aparelho: PaddleOCR** (motor 1.15.0, app 0.9.13; pedido 43, 24/12/2026: "pesquisa extensa" de inteligência artificial de leitura para incorporar). **Pesquisa** (24/12/2026): (a) leitores neurais que rodam no navegador: PaddleOCR PP-OCRv5 mobile (um modelo acha as linhas de texto, outro lê cada linha; há um de alfabeto latino, com o português, o "R$" e os acentos; Apache-2.0), PP-OCRv6 (saiu em junho de 2026; num teste com linhas inventadas leu pior que o v5 latino e não tem medição em português), docTR (sem porta para o navegador mantida), TrOCR e EasyOCR (pesados ou mais fracos); (b) modelos de visão e linguagem no aparelho (Florence-2, SmolVLM, Moondream, Qwen-VL, Gemma 3n): todos com 160 MB a 3 GB, pesados demais para o celular, e podem inventar dígitos, o pior erro para o valor; a IA embutida do Chrome (Prompt API com imagem) ainda não roda no Android nem no iPhone; (c) detectores de papel (MobileSAM, EfficientSAM, DocAligner, YOLO): 20 a 45 MB ou licença que não serve (YOLO é AGPL); a busca dos papéis do app continua; (d) modelos próprios de recibo (Donut-CORD, LayoutLMv3): centenas de MB ou licença não comercial. **Escolha**: PP-OCRv5 mobile (detecção 4,8 MB + leitura latina 8,0 MB, arquivos oficiais da PaddlePaddle no Hugging Face) rodando com o onnxruntime-web 1.31.1 (MIT, 15 MB do motor WebAssembly), num arquivo nosso de cerca de 150 linhas (`leitura/neural.js`), sem biblioteca intermediária. Tudo em `libs/onnx/` e `libs/ppocr/`, 27,8 MB, guardados no aparelho na primeira foto (ou em Ajustes → Guardar tudo); sem internet e sem chave, nada sai do aparelho. **Como entra**: em `readPaper`, depois da primeira leitura e da procura da posição, o recorte do papel, na posição achada e **em cores** (`buildOcrCanvas` com o modo `'cru'`, sem o cinza de contraste reforçado, que é para o Tesseract), é lido pelo leitor neural e vira mais uma leitura (`bin: 'neural'`). Ela vale como qualquer leitura: o valor só fecha quando duas leituras concordam. Duas regras novas em `decidirValor`: (1) quando a leitura neural lê o mesmo valor que outra leitura, o vizinho de um dígito que só o Tesseract viu não trava mais o valor (é o engano típico dele: um dígito trocado, como um 8 no lugar de um 6); (2) quando nenhuma leitura concorda, mas o valor da leitura neural é um dos dois primeiros valores que uma leitura do Tesseract achou, ou o dos dígitos grandes, dois leitores diferentes viram o mesmo número e o valor fecha. O vizinho de um dígito que a própria leitura neural viu continua deixando o valor em dúvida (dois valores que diferem só no último dígito). **Medido antes**: o leitor neural lendo a foto inteira da mesa de 7 papéis achou o valor certo no texto de 26 dos 28 papéis com valor legível, inclusive o canhoto amassado do hotel e o Sicredi que o Tesseract nunca leu. **Tentativa corrigida no caminho**: dar ao leitor neural o recorte em cinza com contraste reforçado (o mesmo do Tesseract) fazia ele trocar um dígito do valor de um canhoto; em cores leu certo. **Custo**: cerca de 60% mais tempo por papel nas 7 fotos (a leitura neural de um recorte leva de 2 a 5 segundos num computador; num celular, várias vezes isso) e 27,8 MB a mais guardados. Se o leitor neural não carregar (aparelho antigo, falta de memória, sem internet antes de estar guardado), a leitura segue só com o Tesseract, como antes.
43. **Chaves de IA no cofre, cabeçalho de segurança, cópias dos mestres e manifesto** (motor 1.16.0, app 0.9.14; pedido 44, 24/12/2026; `PENDENCIAS.md` 1 a 4). As regras de leitura (valor, data, loja, tipo) não mudaram: mudou onde a chave mora e como a página se protege. (a) **Chave só no cofre**: `leitura/ia.js` deixou de ler e gravar a chave em texto aberto (`localStorage` `dgo:global:chaves-ia`) e passou a pedir ao cofre comum da plataforma (`cofre.js`, `SolverCofre`, nome `ia:<provedor>`) ou, dentro de um app com o módulo comum, ao `DGO.ia`. Por quê: nos apps que já tinham o cofre, a chave estava embaralhada e o motor deixava de enxergá-la; e chave em texto aberto qualquer script na página lê. Saber se há chave não abre o cofre; usar abre (PIN ou digital). "Agora não" vira o erro `cofre-trancado`, explicado em linguagem simples, e nada sai do aparelho. (b) **PIN ao abrir**: a tela liga as regras do PIN (`SolverCofre.proteger`), o padrão da diretriz para app com dado pessoal: com chave guardada, pede o PIN ao abrir; tranca ao sair, com 1 minuto escondido e com 5 minutos sem uso (uma leitura em andamento só adia); sem chave guardada, nunca pede. Com "usar a IA sozinho" e o cofre trancado, o PIN é pedido uma vez só por leva de papéis (se a pessoa recusa, os outros papéis da leva não perguntam de novo). (c) **Quem já tinha chave**: a chave antiga em texto aberto continua valendo (o cofre a acha sem abrir, a tela mostra "chave guardada"), e entra no cofre quando a pessoa cria o PIN. Decisão do mestre do cofre, respeitada aqui: a cópia aberta fica até a plataforma mandar apagar, porque apps com o módulo antigo ainda leem dali. Como isso deixa a chave legível sem PIN, o quadro de Ajustes **avisa** e oferece "Tirar a cópia antiga" (a pessoa decide, sabendo que os apps antigos vão pedir a chave de novo). Sem a pessoa pedir, o motor tira a cópia aberta de um provedor só quando ela apaga a chave (senão a chave "voltaria" com o cofre trancado) ou guarda uma chave nova (senão a velha ficaria legível), e em todos os lugares antigos que o cofre conhece, não só no do módulo comum (a revisão independente achou uma chave apagada que voltava, vinda do lugar antigo de outro app). (d) **Cabeçalho de segurança**: só roda script de arquivo do próprio app, e o app só fala com os quatro serviços de fora que usa. Por isso o código da tela saiu de dentro do `index.html` para o `app.js`, movido como estava (a alternativa de liberar script escrito na página tiraria quase toda a proteção; a de assinar o script com uma soma quebraria o app a cada versão em que alguém esquecesse de refazer a soma). O pdf.js, o ZXing e o jsQR rodaram sem nenhuma liberação a mais. **O Tesseract e o cabeçalho**: por padrão o Tesseract liga o leitor a partir de uma cópia em memória, e essa cópia obedece ao cabeçalho da página; sem a permissão de WebAssembly (`'wasm-unsafe-eval'`), a leitura da foto **travava sem aviso nenhum** (medido: 2 minutos sem terminar), e é o que aconteceria num navegador antigo, que não conhece essa permissão e a ignora. Por isso o leitor passou a rodar direto do arquivo do app (`workerBlobURL: false`), que fica fora da regra da página: com a permissão tirada de propósito, a foto é lida normalmente (teste 22). A permissão continua no cabeçalho, para o WebAssembly que roda na própria página: é o caso do **segundo leitor, neural** (item 42, publicado pela outra conversa enquanto este item era testado). Juntos, medido no teste 22: com o cabeçalho, o neural lê normalmente; no navegador antigo simulado, ele é recusado, fica de fora e a foto é lida só com o primeiro leitor, com o valor certo. Não deu para testar num iPhone antigo de verdade (`PENDENCIAS.md` 22). (e) **Cópias dos mestres**: `janela.js`, `cofre.js` e o conferidor `testes/arquitetura.js`, com a soma de cada cópia guardada no teste 22 (editar a cópia faz o teste falhar). (f) **Manifesto**: `arquitetura.json`, conferido contra o código pelo conferidor da plataforma, sem nenhuma diferença; para isso, uma variável da tela que se chamava `key` (era o tipo do documento, não um segredo) passou a se chamar `tipo`. (g) **Revisão independente** (uma, no fim, por outra conversa sem contexto): seis achados, nenhum grave. Os quatro sobre a chave viraram cinco testes vermelhos antes do conserto (chave apagada que voltava; cópia aberta sem aviso; chave trocada com a velha em texto aberto; quadro de Ajustes parado quando o cofre muda por fora; falha do cofre que mandava digitar o PIN) e os dois do manifesto foram corrigidos nele (a consulta de CNPJ vem ligada; faltavam dados guardados no aparelho). (h) **O que não entrou**, por ser decisão do dono: interruptores do RootifyONE (o padrão de fábrica desligaria a IA para quem não tem login), o módulo comum inteiro e a IA pelo porteiro da plataforma (`PENDENCIAS.md` 15, 16 e 21).
44. **Sem o leitor neural confirmar o valor, a leitura de contraste forte não é pulada** (motor 1.16.1, app 0.9.15; pedido 45, 24/12/2026). **O defeito**, achado na medição da 0.9.13 nas 13 fotos reais (48 papéis): 2 valores errados preenchidos, onde a 0.9.12 deixava em dúvida ou vazio. Nos dois, duas leituras do Tesseract da mesma imagem (tamanhos 1000 e 1400) concordam num valor errado (um dígito trocado num; uma linha que não é o total no outro) e a em preto e branco não lê valor nenhum; o laço do `readPaper` dava o valor por fechado e pulava a leitura de contraste forte ('faixa'), que é a última conferência. Na 0.9.12 a 'faixa' era feita nesses dois papéis por outro motivo (o papel recortado ainda sem tipo ganhava essa leitura cedo) e trazia o vizinho de um dígito, que deixa o valor em dúvida; com a leitura neural entrando antes do laço, o tipo sai na hora e esse ramo não roda mais. **O sinal**: dos 30 valores preenchidos pela 0.9.13, 26 certos tinham o primeiro candidato da leitura neural igual ao valor; os 2 errados eram os únicos em que a neural não tinha candidato. **A regra**: com o valor fechado, a 'faixa' só é dispensada quando a leitura neural, que é outro leitor, leu o mesmo valor como primeiro candidato (`neuralLeu` em `leitura/foto.js`); sem leitura neural (navegador que não roda o leitor neural), fica como era. Custa uma leitura a mais só nesses papéis (3 de 48 nas fotos reais). **O que não foi feito, de propósito**: exigir a confirmação da neural dentro do `decidirValor` (tiraria também um valor certo e mudaria a regra do valor, que é da outra conversa); aceitar o valor que a neural lê com ponto no lugar da vírgula ou sem o último dígito (num dos dois papéis ela leu o valor certo assim, e o `parseDocument` não aceitou): fica como ideia, `PENDENCIAS.md` 14.
45. **O leitor neural desiste de vez quando o navegador recusa o WebAssembly** (motor 1.16.2, app 0.9.16; `PENDENCIAS.md` 22, combinado entre as sessões do motor e do Opus em 24/12/2026). `iniciar()` em `leitura/neural.js` guardava a falha só até o próximo papel: num navegador que recusa montar o WebAssembly (aparelho antigo, ou o cabeçalho de segurança sem a permissão `'wasm-unsafe-eval'` num navegador que não a conhece), cada papel tentava montar o leitor de novo e era recusado de novo, gastando tempo à toa. **Agora** a recusa do WebAssembly (navegador sem WebAssembly, ou erro de compilação recusada) vale para a página inteira; as outras falhas (um arquivo que não baixou, falta de memória) continuam tentando no papel seguinte. Medido no navegador antigo simulado (o do teste 22): três papéis faziam três tentativas, agora fazem uma; a leitura com o primeiro leitor não muda. Nenhuma regra de leitura mudou.
46. **Aparelho sem espaço: guardar as partes pesadas é um extra e não pode derrubar a leitura** (app 0.9.17, motor igual, 1.16.2; pedido 46, 24/12/2026). **O defeito**, achado lendo o `sw.js` atrás de outra coisa (o teste da faixa de versão nova, abaixo): na primeira vez que uma parte pesada passa (motor de OCR, leitor neural, PDF, códigos), o `sw.js` guarda uma cópia antes de entregar o arquivo; quando a cópia não cabia no aparelho, o erro da cópia virava erro do próprio arquivo, e a primeira leitura de foto dava "Não consegui ler. Tente de novo.", mesmo com internet boa. Reproduzido no Chromium, com o limite de espaço do site igual ao que já estava em uso. **A regra**: a cópia que falha é ignorada e o arquivo segue para a página (uma linha no `sw.js`). **"Guardar tudo"** (Ajustes) confere o que ficou guardado e, se faltou, diz "Falta espaço neste aparelho para guardar tudo. Com internet, o app lê do mesmo jeito."; antes culpava a internet, e só com o conserto do `sw.js` passaria a dizer "Tudo guardado" sem ter guardado. A leitura em andamento (guardada no aparelho para não se perder ao recarregar) já não derrubava a leitura quando não cabia. **O que não foi feito** (`PENDENCIAS.md` 24): entregar o arquivo antes de terminar de guardar a cópia (o primeiro uso ficaria mais rápido, mas muda a hora em que a parte aparece como guardada); e o aparelho que já está cheio na primeira visita (o básico não é guardado, o app funciona com internet, mas Ajustes fica dizendo "Guardando os arquivos do app neste aparelho...").
47. **Pedido de entrega (a via da cozinha de um pedido do iFood): o valor é o que foi pago, e a loja é a do cabeçalho** (motor 1.17.0, app 0.9.18; pedido 47, 28/12/2026, caso real do dono: duas fotos do mesmo papel, uma com a mão esticando o papel e outra sem). **O que acontecia**: o papel é lido como conta de restaurante (tem itens com "1x", "serviço" e "total") e o valor fechava no "valor total do pedido", que nesse papel é só a soma dos itens, antes das taxas e do desconto: as linhas de taxa e de desconto são ignoradas pela regra da conta de mesa, e a linha do que foi pago ("pagamento via iFood") não tem palavra de total. As duas fotos davam o mesmo valor errado, "confirmado em 2 leituras". A loja saía de uma linha que não é a loja, diferente em cada foto: o cabeçalho (o nome do aplicativo, a loja, "COZINHA") é letra miúda e, na foto sem a mão, ficava fora do recorte, porque a tarja preta do número do pedido, impressa de lado a lado, corta a área clara do papel em duas e `findPaperBox` fica com a maior. **As regras** (`leitores/conta.js`, que deixou de ser só uma lista de palavras): (a) **reconhecer**: o papel traz "total do pedido" e "pagamento via iFood" ou "cobrar do cliente" (um recibo de balcão com "total do pedido" e "pagamento via PIX" não é pedido de entrega e continua lido como sempre); reconhecido, o tipo é conta mesmo com palavras de canhoto (crédito, bandeira), em `detectDocType`, menos quando os sinais dizem cupom fiscal, que continua cupom fiscal; (b) **valor** (`exato`): em cada leitura, itens + taxas (serviço, entrega) − descontos tem de dar o que o papel diz que foi pago (pelo aplicativo + na entrega). O valor só vale quando essa conta fecha numa leitura **e** outra leitura, diferente (outra rotação, contraste ou tamanho), leu o mesmo valor pago, **sem** nenhum outro valor fechando nem lido duas vezes ("Valor conferido pela soma do pedido"). Senão o campo fica vazio, com os valores pagos lidos como opção (o mais lido primeiro), e nunca o total dos itens. Duas leituras iguais do valor pago sem a soma fechar não bastam: nas fotos reais, duas leituras do Tesseract já concordaram num valor errado (item 44). Uma linha do que foi pago que está lá mas ilegível invalida a leitura (pela metade, a conta daria só a parte cobrada na entrega); o valor de cada linha é o primeiro depois do rótulo (o troco vem depois); o milhar vale com ponto ou com vírgula; (c) **loja** (`estabelecimento`, gancho novo em `buildResult`): a linha logo abaixo do nome do aplicativo, entre as 8 primeiras linhas de uma leitura, e só quando até três linhas depois vem "COZINHA" ou o número do pedido (sem esse fim, a linha de baixo pode ser do cliente, numa leitura que perdeu o resto do cabeçalho); a de maior certeza. Sem o cabeçalho lido, o campo fica vazio. O leitor responde pela loja com `{ razao, cnpj }`: o CNPJ que o papel traz é o "CNPJ na nota" do cliente, e não vira CNPJ da loja; (d) **cabeçalho de perto** (`faixa`): sem a loja lida com certeza (linha abaixo de 90), o leitor pede mais uma leitura, pelo leitor neural, que lê melhor a letra miúda: da faixa em volta do nome do aplicativo achado no alto do recorte ou, sem ele em nenhuma leitura, dos 30% de altura logo acima do recorte, na rotação da leitura que leu a conta. Dessa leitura só ficam as linhas do cabeçalho (`so`): a faixa acima do recorte pode pegar outro papel da mesa, e a data ou o CNPJ dele não podem entrar neste. É essa leitura que faz as duas fotos darem o mesmo nome. **Privacidade**: nome, telefone, endereço, CPF e CNPJ do cliente não viram campo (só Estabelecimento, Valor, Data e Hora); continuam no texto lido guardado no aparelho, como nos outros papéis. **Revisão independente** (uma, no fim, por outra conversa sem contexto): 15 achados; 13 viraram teste vermelho e conserto (as regras de valor e de loja acima são as que saíram dela) e 2 ficaram em `PENDENCIAS.md` 25. **O que não foi feito**: o recorte do papel (`findPaperBox`) não mudou (juntar o pedaço acima da tarja mexeria no recorte de todas as fotos; a leitura a mais resolve só neste papel); os itens do pedido não são lidos como produtos; só o papel de um aplicativo foi visto (o nome dele é a âncora do cabeçalho). `PENDENCIAS.md` 25.
48. **O tipo do papel pelas marcas que são só dele; o total da nota em folha; a data de nascimento; o rótulo que não é a loja** (motor 1.18.0, app 0.9.19; pedido 48, 01/01/2027; dois lotes de papéis que o dono guardou pelo Duet em 31/12 e 01/01, 66 fotos ao todo, e o recado de 29/12 da conversa das fotos). **O que acontecia**: o app relê o mesmo papel de 2 a 6 vezes e soma os sinais de todas as leituras; uma palavra comum repetida ("rede", "serviço", "pessoa", "mesa", "parcela", "paciente", "agência") virava três sinais ou mais. Um manual virava canhoto de cartão, um exame virava conta de restaurante, um carnê de imposto virava canhoto, um Pix virava extrato, a nota fiscal que cita a apólice virava seguro, a nota de serviço virava conta de restaurante. Nas 66 fotos o tipo saía certo em 28. **O tipo**: cada tipo pode dizer quais marcas são só dele (`proprios`); sem nenhuma delas no papel, os outros sinais do tipo valem zero. Canhoto: via do cliente ou do estabelecimento, NSU, autorização com número, "crédito à vista", a bandeira junto de crédito ou débito, o nome da maquininha. Conta: mesa com número, pessoas com número, gorjeta, couvert, subtotal, a taxa com "%". Cupom e nota: NFC-e, NFS-e, DANFE, chave de acesso, a faixa dos tributos. Extrato: a palavra extrato, saldo com valor, lançamentos. Transferência: Pix, TED, "quem recebeu", favorecido. Receita: a dose ("tomar", "comprimido", "mg", "de 8 em 8 horas"). Seguro: vigência, cobertura, prêmio, corretor ("apólice" e "segurado" estão também na nota de um conserto pago pelo seguro). Print de tela: os botões de uma tela (site e e-mail estão em qualquer papel timbrado). Além disso: num papel com mais de 25 palavras, uma palavra só, repetida, não decide o tipo ("setor" não faz de um relatório um ingresso); a sigla que é o nome do papel (IPTU, IPVA) basta, e ganha do leitor de dinheiro quando a marca dele não está em duas leituras (três letras de canhoto lidas por engano uma vez num carnê cheio de "parcela"); o tipo do catálogo com o dobro dos sinais, de três jeitos diferentes, ganha do leitor de dinheiro (o exame que fala de "mesa 2"), menos os tipos de alimento e produto (a conta do bar lista cerveja e suco e continua conta); o papel com o título "receituário" e três sinais é receita quando nada mais é reconhecido; a nota de serviço (NFS-e) vai para o leitor de nota. **O valor**: na nota em folha (DANFE) os nomes das colunas ficam numa linha e os números na de baixo; o total é o último número da linha de baixo de "valor total da nota" (mesmo com o rótulo colado e com letras trocadas), e só vai para o campo quando duas leituras diferentes leem o mesmo. O mesmo para "valor do pagamento" no comprovante de boleto do banco. Cada leitor diz qual é o rótulo dele (`embaixo`): "valor pago", "valor cobrado" e "total a pagar" ficaram de fora, porque embaixo deles vêm o dinheiro entregue, o desconto, a multa, a parcela e a parte de cada pessoa. Na nota de serviço, a linha "valor total do serviço" deixa de ser pulada (a taxa de serviço do cupom, "valor do serviço" e "serviço 10%", continua pulada), e com imposto retido vale o valor líquido. Outra leitura com o mesmo valor e um milhar na frente (234,56 em duas, 1.234,56 na terceira) põe o valor em dúvida, com as duas opções. **A data**: "05. 03. 2026" (ponto e espaço) é aceita; a data logo depois de "data de nascimento", "nasc.:" ou "DN:" nunca é a data do papel (o sobrenome e a loja "Nascimento" não contam como rótulo); quando as leituras discordam do ano, o ano que alguma leitura leu como está no papel ganha do ano que a regra da compra trocou pelo mais recente (a nota de serviço de dois anos atrás, com o ano mal lido numa leitura, mostrava o ano atual; se todas as leituras leem o ano errado, continua valendo o mais recente). **A loja**: a linha que é só o rótulo de um quadro ("prestador de serviços", "dados do pagador") e o nome do programa da maquininha no rodapé nunca são o nome; "prestador: loja" e "razão social: loja" dão a loja sem o rótulo; a linha do pagador ou do tomador é a do cliente e não vira campo; a linha que é só o nome da maquininha com sujeira em volta, ou só "CNPJ" com uma letra trocada, também não (sem o nome do programa da maquininha, que a 0.9.18 mostrava como loja em três canhotos das fotos antigas, sobrava essa sujeira). Isso não resolveu os três: na medição final, dois mostram outro pedaço de linha mal lida e um mostra outra linha do papel. Falta a regra geral, de deixar o campo vazio quando o nome só aparece numa leitura e sem apoio (pendência 26). **A ordem das leituras** (`leitura/foto.js`): o papel recortado de uma foto com vários, medido de cabeça para baixo, dá um texto sem sentido; antes esse texto passava, por acaso, por conta de restaurante, e a leitura "como fotografado", que todo papel de dinheiro tem, consertava a posição. Com o tipo novo o texto sem sentido não é de tipo nenhum, e um cupom das fotos antigas ficou em texto livre na primeira medição. O papel recortado sem tipo passa a ganhar também a leitura "como fotografado", com a mesma regra de troca de posição. **Revisão independente** (uma, no fim, em outro modelo): 15 achados, 14 reproduzidos. Todos viraram teste antes do conserto (29 testes): a primeira versão do rótulo com o número embaixo punha no campo, como certo, o dinheiro entregue ao caixa, um desconto e até uma data; a exigência de três sinais diferentes tirava a fatura e a prestação de contas do lugar; as marcas do canhoto e da conta eram estreitas demais; "Nascimento" como sobrenome apagava a data da compra. **O que não faz**: pendência 26.
49. **Folha que ocupa a imagem inteira: lida inteira quando a pessoa responde "É um papel só"; marca de canhoto lida por engano** (motor 1.19.0, app 0.9.20; pedido 49, 01/01/2027; melhoria 4 do recado de 29/12 da conversa das fotos, `PENDENCIAS.md` 26). **O que acontecia**: o achador de papéis (`findPapers`) procura manchas claras, os papéis, numa mesa mais escura. Numa página escaneada, numa página de PDF sem texto ou numa folha fotografada de perto, o papel vai até a borda da imagem: a primeira mancha clara passa de 60% da imagem, o achador sobe o corte de claridade ("até a maior mancha ser um papel, não a mesa inteira") e a folha se parte em pedaços a cada faixa escura impressa de lado a lado e a cada espaço em branco grande; os pedaços com texto viravam "papéis". Nos dois lotes de fotos do dono o app perguntava "são vários papéis?" em 42 de 66, todas de uma folha só. Respondendo "É um papel só", a foto era lida pelo recorte do papel (`findPaperBox`), que podia deixar texto de fora (7 das 66). **O que foi tentado e não ficou** (não tentar de novo sem uma medida nova): fazer o achador devolver sozinho uma caixa só, do tamanho da imagem, quando a foto parece uma folha (regra mais abaixo). A pergunta caía de 42 para 11 das 66 fotos. A revisão independente mostrou, com fotos de mentira, que vários canhotos que juntos ocupam a foto dão as mesmas medidas: dois canhotos fotografados de perto numa mesa escura, cortados em cima e embaixo pelo enquadramento; dois encostados um no outro numa mesa clara; um, ou os dois, cortados pela borda numa mesa clara. Viravam "uma folha só": uma compra sumia e a outra saía com confiança alta. Nenhuma medida da imagem separa os dois casos com segurança: a borda de uma mesa clara é quase tão clara quanto a do papel (medido: nas mesas claras de mentira, de 83% a 86% da claridade do papel; nas folhas reais, de 83% a 100%), e canhotos cortados pelo enquadramento não ficam "soltos". Apertar a regra (o texto numa mancha clara só no primeiro corte, nenhum bloco solto) tira as mesas escuras e deixa passar as claras. **A regra que ficou**: o achador nunca junta sozinho. Devolve os pedaços, como na 0.9.19 (conferido: nas 81 fotos reais de medição as caixas são iguais às da 0.9.19), e, quando a foto parece uma folha só, entrega junto, na propriedade `folha` da lista, a caixa da imagem inteira (`sozinho` e `inteira`). A tela pergunta, como antes; com "É um papel só" numa foto que tem `folha`, lê por essa caixa: a folha inteira, sem o recorte do papel (nada dela fica fora da leitura). `Leitura.lerVarios`, que não tem a quem perguntar, continua lendo cada pedaço. **Quando a foto parece uma folha só** (no fim de `findPapers`, `leitura/foto.js`): (a) a borda da imagem é do mesmo papel que fica debaixo do texto em três lados ou mais: em cada lado, a mediana de uma tira de 3% do lado maior tem pelo menos 80% da claridade do papel, e o papel é a mediana, nas células com texto, do ponto mais claro de cada célula; e (b) menos de dois dos blocos claros com texto estão soltos dentro da foto (sem encostar na borda, com 1,5% da imagem ou mais): papéis inteiros numa mesa clara ficam soltos. Vale só quando o achador achou dois papéis ou mais. Nos lotes, 31 das 42 fotos em que a pergunta aparece ganham a caixa da folha; nas 15 fotos antigas (mesas com canhotos), nenhuma. **Medido e descartado antes de escolher** (não tentar de novo): comparar a borda com os pontos mais claros da imagem (com papéis pequenos, os mais claros são a mesa); contar o texto que fica fora das caixas (mesa com veios tem "texto" fora de caixas certas); o tamanho da primeira mancha clara (foto de mesa de madeira também dá uma mancha de mais de 60% encostada em três lados); só a claridade da borda (quebraria canhotos brancos em mesa branca: em mesas de mentira do cinza médio ao quase branco o achador de hoje acha os três canhotos, e isso ficou guardado em teste); "página de PDF é uma folha" (perderia vários comprovantes escaneados juntos, e não ajuda a foto); exigir o bloco cheio (canhoto torto numa mesa branca não enche a caixa dele). **A folha inteira é a foto inteira** (achado pela medição, antes de publicar): na primeira versão a folha inteira era tratada como papel recortado (`cutOut`), em que a medida da inclinação é aceita sem limite, porque um papel recortado de uma foto com vários pode estar em qualquer posição. Numa folha cheia de tabelas a medida se engana (acha a folha deitada, com razão 1, isto é, sem preferência nenhuma): a leitura começava de lado, ia procurar a posição e, numa foto, parava de cabeça para baixo com 14 "palavras boas"; uma data e um tipo se perderam. Agora a imagem vem marcada `inteira`, não `cutOut`: é lida como qualquer foto inteira (inclinação medida acima de 20 graus não é aceita de saída) e só o recorte do papel não é feito. **Marca de canhoto lida por engano** (achado pela medição; a regra foi estreitada depois da revisão): lida inteira, uma folha difícil virou canhoto de cartão por "VERO" e "ELO" soltos numa leitura ruim e um "ELO" solto em outra, de três. Em `detectDocType`: num papel comprido (mais de 150 palavras em alguma leitura), com três leituras ou mais, o leitor cuja marca própria aparece numa leitura só, com menos de três sinais diferentes e nenhum sinal lido em todas as leituras, não conta. A primeira versão da regra (papel "comprido" com mais de 25 palavras, sem olhar as outras leituras) fazia um canhoto de verdade virar texto livre na terceira leitura, e perder o valor, quando a marca própria saía certa numa leitura só (achado da revisão: um canhoto comum passa de 25 palavras). O canhoto de verdade é curto, ou tem um sinal (débito, crédito) lido em todas as leituras. Uma tentativa no meio do caminho ("as outras leituras não têm sinal nenhum") não pegava a folha real: nela um "ELO" solto aparece numa segunda leitura. Com duas leituras o tipo fica e a leitura segue (cortar ali faria um cupom das fotos antigas parar em texto livre, sem valor). Conferido nas leituras guardadas de 232 papéis reais, em todas as etapas: contra a 0.9.19 muda um papel só, o que motivou a regra. **O recorte de um papel** (`cropBox`) passa a ter no máximo 4096 pontos de lado: nenhuma leitura usa mais que 3000, os códigos usam 2000, e uma tela maior que isso falha em celular. **O que não mudou**: a pergunta "são vários papéis?" aparece nas mesmas fotos de antes; com o tipo escolhido à mão em "texto livre" o app não procura papéis, e o recorte do papel continua; a resposta "É um papel só" numa foto sem a caixa da folha continua lendo pelo recorte; uma folha em que o achador acha um papel só ou nenhum segue o caminho de antes. Resultado medido mais abaixo ("Resultado da 0.9.20").
50. **Laudo de exame de imagem reconhecido; o PDF de um laudo é um papel só** (motor 1.20.0, app 0.9.21; pedido 50, 01/01/2027; `PENDENCIAS.md` 27 a, e, g). **O que acontecia**: nos 25 PDFs com texto do dono (medidos na 0.9.20), 12 eram laudos de exame que não são de laboratório, e 11 deles saíam como "Outro (texto livre)"; em um, uma página saía como receita médica; e cada página de um laudo virava uma aba. O tipo "Exame de imagem" já existia no catálogo, com nove palavras, quase todas de um só formato de laudo. **O que mudou** (tudo por regra de texto, sem IA e sem carregar nada novo): (1) **exame de imagem** é o papel que traz **duas marcas, as duas** (`PROPRIOS` em `leitura/catalogo.js`; a lista de marcas em que todas são obrigatórias é nova em `pontos`, `leitura/texto.js`): **o nome de um exame de imagem ou de procedimento** (ultrassom, ressonância, tomografia, raio X, endoscopia e outros, também escritos "RX", "TC", "ecografia", "ultra-sonografia"; ou um termo que só laudo de imagem usa, para a página que não repete o nome) **e uma seção de laudo no começo de uma linha** (análise, conclusão, opinião, impressão, comentários, técnica, achados; com dois-pontos, mesmo com espaço antes, ou sozinha na linha). Com as duas, valem os sinais de laudo (`SINAIS`: as seções e as palavras de quem descreve o que viu), e o papel precisa de mais de dois, de dois jeitos diferentes, como em todo tipo do catálogo. **Não contam** o nome do exame, "laudo", "data do exame", "exame realizado" e "meio de contraste": a nota fiscal e a conta da clínica, o agendamento, o protocolo de retirada, o termo de consentimento, a guia do convênio, o orçamento e o relatório do médico também os trazem, e continuam como eram (a nota e a conta continuam com o leitor de dinheiro, que é quem lê o valor). "Impressão: 10/03/2026" é a data em que o papel foi impresso, não a seção; o nome de uma seção no meio ou no fim de uma linha de texto corrido não conta. (2) **laudo de biópsia** é "Resultado de exame ou laudo médico" pelas seções dele ("macroscopia", "microscopia"); "biópsia" e "anatomopatológico" são o nome do exame e não contam: o atestado e o pedido que os citam continuam atestado e pedido. (3) **"manipulação" sozinha deixou de ser marca de receita**: a palavra também está no laudo de um exame; "manipular", "manipulado", "farmácia (ou farmácias) de manipulação", "fórmula para manipulação" e "a manipulação da fórmula" continuam marcas de receita. (4) **o PDF de um laudo de exame vira um papel só quando as páginas continuam o mesmo laudo** (`leitura.js`, `continuaLaudo`): a página de baixo entra no papel da de cima quando a de cima é exame (de imagem ou resultado), a de baixo **não traz outro paciente** (uma linha "Paciente..." ou "Nome:" que não está em cima) **nem outra data**, e: ou é do mesmo tipo; ou, sozinha, não é nada (a das figuras, a das assinaturas, a que só traz a conclusão), não traz dinheiro, e repete o cabeçalho de cima (três linhas iguais) ou segue com palavras de laudo. Dois exames de datas ou de pessoas diferentes no mesmo arquivo continuam dois papéis, cada um com a sua data; a nota, o recibo, a receita, a carta e a folha de orientações que vierem no mesmo arquivo continuam a ser o que são. Vale também com o tipo escolhido à mão. A regra antiga de fatura e extrato (o tipo vem das páginas juntas) não mudou. **Revisão independente** (uma, no fim, por conversa nova sem contexto, em outro modelo): a primeira versão desta fatia **foi segurada antes de publicar**. Ela contava "laudo", "data do exame" e "meio de contraste" como sinais, exigia só o nome do exame, e dava o tipo do laudo a toda página sem tipo do PDF. 9 defeitos reproduzidos (3 altos): a nota fiscal e a conta de uma clínica que citam dois exames viravam "exame" e ficavam sem o valor; páginas de papéis diferentes (dois exames de datas diferentes, um recibo, uma carta) viravam um papel só, e a data do segundo sumia; e uma construção de expressão que o iPhone antigo não entende derrubava o catálogo inteiro. Cada defeito virou teste vermelho antes do conserto (`testes/tipo-do-papel.js`, que passou a testar também o PDF de várias páginas, sem navegador). Um defeito do próprio conserto (a conferência "segue com palavras de laudo" dava sempre sim) apareceu ao repetir os experimentos da revisão, e também virou teste antes de ser consertado. **Limites conhecidos, que ficam**: o laudo de perícia que cita um exame e traz "Conclusão:", lido três vezes, sai como exame de imagem (saía como pedido de exame: errado dos dois jeitos); o laudo de inspeção industrial por ultrassom sai como exame de imagem; a página de laudo sem o nome do exame e sem nenhum termo de imagem (só "técnica", "achados" e "conclusão", que são de qualquer laudo técnico) deixou de ser reconhecida; o laudo curtíssimo de endoscopia que cita biópsia fica como na 0.9.20 (texto livre numa leitura, resultado de exame em três); dois laudos do mesmo tipo, da mesma pessoa e do mesmo dia no mesmo PDF viram um papel só; e, quando o nome do paciente vem numa linha separada do rótulo "Paciente", a troca de paciente não é vista (vale a data). A revisão também achou um defeito que **já existia antes desta fatia**: `leitores/cartao.js` e `leitores/extrato.js` usam a mesma construção que o iPhone antigo não entende (`PENDENCIAS.md` 28). **O que não mudou**: os campos (o laudo continua lido como texto, com a data; o modelo "laudo de imagem" do `EXAMES.md`, com exame, clínica, médico e conclusão, não foi feito); a figura do exame não é lida; a regra de privacidade (papel de saúde: o app pergunta antes de mandar à IA). **Regra do dono registrada** (01/01/2027, dita no meio desta fatia): o leitor tem de estar treinado para ler qualquer tipo de documento, mas a primeira camada descobre que arquivo é (foto, PDF com texto, planilha...) e só então chama o recurso adequado, sem gastar nada pesado à toa e sem IA. É como o motor já funciona ("capacidades por demanda", `ARQUITETURA.md`); o teste 25 passou a conferir que um laudo em PDF com texto é lido sem carregar o leitor de fotos.
51. **Leitor de canhoto e de extrato sem "olhar para trás" nas expressões: voltam a carregar no iPhone antigo** (motor 1.20.1, app 0.9.22; pedido 51, 02/01/2027; `PENDENCIAS.md` 28). **O que acontecia**: `leitores/cartao.js` (1 lugar) e `leitores/extrato.js` (2 lugares) usavam `(?<!...)` numa expressão. O Safari anterior ao 16.4 (março de 2023) não entende essa construção e, por causa de uma só, deixa de carregar o arquivo inteiro: no iPhone antigo o canhoto de cartão e o extrato ou a fatura ficavam sem leitor e caíam em texto livre, sem valor. Foi visto pela revisão independente da 0.9.21; já era assim antes dela. **O que mudou** (o resultado da leitura não muda em nada): (1) no canhoto, a autorização é o primeiro achado de "AUT/AUTH/AUTORIZAÇÃO + número" cujo texto de antes não termina em "PROTOCOLO DE " (o "protocolo de autorização" do cupom que está embaixo do canhoto continua de fora); a conferência do texto de antes saiu da expressão e foi para o código. (2) no extrato, a função `achados(s, re, antes)` faz o papel do "olhar para trás" do começo das expressões `DATA` e `NUMERO`: recusa a data que vem logo depois de um dígito ou de uma barra, e o valor que vem logo depois de um dígito, ponto ou vírgula (o fim de outro número), e recomeça a busca no caractere seguinte, que é exatamente o que o navegador fazia. (3) `testes/tipo-do-papel.js` passou a conferir que **nenhum arquivo do app** (a raiz e as pastas `leitura/`, `leitores/` e `formatos/`) usa "olhar para trás"; antes conferia só a base do motor. As bibliotecas de fora (`libs/`, `tesseract/`) não usam (conferido à mão nesta fatia; não entram no teste). **Como foi provado que nada mudou**: teste antes do código (a conferência nova, vermelha, apontando os dois arquivos; e cinco casos inventados que fixam o que as três expressões garantem, que passam no código antigo e falham, 4 de 5, com o conserto ingênuo de só apagar o trecho); depois, fora do repositório, o código antigo e o novo comparados (a) nas leituras guardadas dos papéis do dono e (b) em textos montados ao acaso com os pedaços que caem nos casos protegidos. Contagens em "Resultado da 0.9.22". **O que não foi feito**: teste num iPhone antigo de verdade (não há um; continua na pendência 22, junto com o cabeçalho de segurança e o leitor neural nesses navegadores). O conserto tira a causa conhecida; não garante que não haja outra coisa que o aparelho antigo não entenda nas bibliotecas de fora (o leitor de PDF, por exemplo). **Limite novo, pequeno**: numa linha com milhares de dígitos colados a busca de valores fica mais lenta do que era (medido em "Resultado da 0.9.22").
52. **Treino no conjunto inteiro dos papéis do dono, com a leitura da IA como gabarito: dez consertos de regra** (motor 1.21.0, app 0.9.23; pedido 52, 02/01/2027). **A ordem do dono**: "a inteligência artificial consegue detectar qualquer valor; o robô é pra não precisar da inteligência artificial". **O que foi feito antes de mexer**: os 207 arquivos que o dono mandou até 01/01/2027 (199 imagens e 28 PDFs com texto; duas planilhas dele, fora do repositório, em que uma IA registrou tipo, valor e data de cada um) foram lidos pela 0.9.22 no navegador, sem IA: 250 papéis. As leituras de cada papel ficaram guardadas (fora do repositório) e uma ferramenta as repassa pelo motor sem navegador, o que dá o "antes e depois" de uma regra em segundos (conferido: o repasse da 0.9.22 dá o mesmo valor, data e tipo do navegador em 61 papéis). **Os consertos**, cada um com o teste escrito antes e visto falhar: (1) **data de papel antigo**: a data de mais de cinco anos que duas leituras feitas de jeitos diferentes leram igual (ou que veio no texto exato de um arquivo) vale como está escrita, se nenhuma leitura traz uma data de agora; antes o ano virava o atual ou a data sumia (`buildResult` e `parseDocument`, `leitura/texto.js`). A data depois de "desde" ("cliente desde...") não é a do papel. (2) **Comprovante de pagamento ou de transferência do app do banco sem a palavra Pix**: as palavras de comprovante de banco ("comprovante de pagamento", "pagamento realizado", "conta debitada") contam para transferência e para boleto ("valor pago" e "data do pagamento" só para transferência, que exige uma marca própria: estão também no recibo de aluguel e no demonstrativo de salário); com marca de transferência é transferência, sem ela é boleto; e o comprovante que diz como vai aparecer "no extrato" ou "na fatura" não vira extrato (a citação sai do texto antes de contar os sinais). (3) **Tela do app do banco**: o valor fica sozinho na linha, em letra grande, e o "R$" dele sai como símbolo numa das leituras; o valor que uma leitura achou e que outra, feita de outro jeito e sem valor nenhum, leu igual sozinho na linha foi lido duas vezes (só boleto e transferência, marca `sozinho` do leitor; só quando nenhuma leitura traz outro valor, nem como candidato nem sozinho na linha). (4) **Data por extenso** ("Cidade Exemplo, 10 de março de 2026") vira data quando é a do fecho do papel: abre a linha, ou vem logo depois da cidade ou de um rótulo; e conta em dobro. A data no meio de uma frase fica como texto: lei (também quebrada em duas linhas), nascimento, fundação, validade, vencimento, prazo, promoção e sorteio (`mesEmNumero`, `fechoDoPapel`). Limite: "emitido em 10 de março de 2026" também fica como texto. (5) **Comprovante de transferência que só diz "data da transferência"** (sozinha na linha, como rótulo), de/para e autenticação: reconhecido; a mesma frase no meio de um contrato não conta. (6) **Recibo** e (7) **orçamento** ganham leitor (`leitores/recibo.js`, `leitores/orcamento.js`): passam a ter o campo Valor. O valor só aparece quando duas leituras concordam e o papel traz **um valor só** (marca `unico`): com outro valor diferente em qualquer leitura (o total do serviço e o sinal recebido, duas opções de orçamento, um dígito lido errado) o campo fica vazio, com todos como opção; o número em letra grande sozinho não vale. No orçamento só a linha de total vale (o preço de um item, mesmo com "R$", não; o nome da coluna "valor total" no cabeçalho de uma tabela também não), e o total tem de ser **o maior valor do papel** (marca `maior`): com um valor maior em outra linha, o campo fica vazio com os dois como opção. Nos dois o teto de 100 mil dos outros papéis não vale. Os dois **continuam papel de texto** (marca `texto`): o texto inteiro fica guardado, nenhuma loja é adivinhada (a primeira linha deles é "RECIBO" ou o nome do cliente) e a data antiga vale como escrita (a regra dos cinco anos é do papel de maquininha). O recibo de bloco preenchido à mão é reconhecido por "referente" e "para maior clareza firmo o presente". (8) **Nota em folha que abrevia o rótulo** ("V. TOTAL DA NOTA"): o total da linha de baixo vale, como com "VALOR TOTAL DA NOTA". (9) **A data sozinha na linha, logo abaixo do rótulo da data do próprio acontecimento** ("data", "data da transferência", "data do pagamento", "data de emissão"...; "data de vencimento" não; tela do app do banco), conta como a data com o rótulo na mesma linha, e ganha da data em que a transferência foi agendada. (10) **A regra da vírgula perdida** ("R$42086" lido no lugar de "R$ 420,86") só vale no papel impresso na loja, que sempre traz os centavos (canhoto, cupom, conta): no Pix, no boleto pago, no recibo e no orçamento o valor redondo pode vir sem centavos, e "R$ 150" saía como 1,50, confirmado (defeito antigo, já na versão publicada, apontado pela revisão). **"Usar a IA sozinho"**: como o recibo e o orçamento passam a ter valor, entrariam no envio automático; ficam de fora (`Leitura.ia.vaiSozinho`, `leitura/ia.js`), porque trazem nome, CPF e assinatura: só vão quando a pessoa aperta "Ler com IA". **O que foi tentado e não ficou**: (a) deixar de perguntar "são vários papéis?" quando o achador diz que a foto parece uma folha só. A medida nova é forte (nas 199 imagens, as 52 em que o achador diz "folha" são todas uma folha só, e nas 7 fotos de vários papéis de verdade ele não diz), mas não cobre o caso que derrubou a mesma ideia na 0.9.20 (item 49): vários canhotos que juntos ocupam a foto também dão "folha", e uma compra sumiria. A pergunta continua (aparece em 85 das 207 linhas, 7 delas de vários papéis de verdade). (b) Um "valor opcional" para o papel lido como texto livre (número com "R$" e palavra de total, igual em duas leituras): no conjunto deu 1 ou 2 valores certos e mostrou valor em 2 papéis em que a planilha não tem nenhum; não compensa o risco. **Resultado**: ver "Resultado da 0.9.23". **O que sobra**: `PENDENCIAS.md` 29.
53. **Segunda rodada do treino no conjunto inteiro: o que o próprio papel prova** (motor 1.22.0, app 0.9.24; mesmo pedido 52, 02/01/2027). Cada regra foi primeiro contada em todos os papéis guardados (quantas vezes ela vale e quantas vezes ela acerta) e só depois virou teste vermelho e código. **Valor**: (a) a linha "CREDITO PARCELADO 1.250,00" do canhoto traz o valor da compra e era pulada por causa da palavra "parcela"; com o número de parcelas na linha ("PARCELADO 3X50,00", "PARCELADO 50,00 EM 3 VEZES") continua pulada; (b) **a conta do quadro da nota em folha** (`quadroDaNota`, `leitores/nfce.js`): na foto os nomes das colunas saem ilegíveis, mas os números saem, e a ordem do quadro é fixa; quando produtos + frete + seguro − desconto + outras despesas + IPI dá o total da linha de baixo, o total está provado (vale em 3 papéis, certo nos 3). Com frete, desconto e o resto zerados a conta é só o mesmo número duas vezes, e outra leitura precisa ter visto esse número; leituras que fecham com totais diferentes deixam o campo vazio; o milhar separado ou mal lido ("1 234,56") estraga a linha. **Data**: (c) "05/3/2026", com o dia ou o mês de um número só, vale no texto exato de um arquivo; na foto não, porque ali um número só costuma ser a leitura que perdeu o outro; (d) a data da nota segue o **mês e o ano da chave de acesso**, que tem dígito verificador: a nota antiga saía com o ano atual, porque a regra da data da compra, que roda depois, desfazia a conferência; (e) a data de dois anos atrás ou mais que uma leitura chama de nascimento, ou que vem seguida da idade em anos, meses e dias, não é a do papel em nenhuma leitura; (f) no título da ata ("Ata da assembleia... realizada em 10 de março de 2026") a data por extenso é a do papel e ganha da data do protocolo do cartório, que se repete na folha. **Tipo**: (g) o relatório com massa muscular ou gordura e a medida do braço e da perna é bioimpedância. **Tirado depois da revisão independente**: o único número do papel como valor (valia em 25 papéis reais, certo nos 25, mas num papel meio lido o único número pode ser a alíquota, o peso ou a parcela); "emitido em" e "assinado em" como data do papel (são fatos que o texto cita); o rodapé "confira sua mercadoria na retirada" como sinal de recibo. **Tentado e descartado**: sinais do médico (CRM, paciente) para o pedido de exame (acertava um papel, estragava dois e nove testes); o título "orçamento" decidir contra a conta (o valor desse papel já sai certo hoje). **Foto de vários papéis**: a mais cheia (14 papéis numa mesa) foi lida com "ler separados" e conferida a olho: 12 separados, 7 valores mostrados e os 7 certos, 2 em dúvida com o certo entre as opções, 3 vazios; a planilha da IA é que traz um valor que não está na foto.
54. **Terceira rodada do treino: o que a leitura já trazia e a regra perdia** (motor 1.22.1, app 0.9.25; mesmo pedido 52, 02/01/2027). O sinal de recibo estava escrito errado: procurava "RECEBI DE" ou "RECEBIEMOS DE", e "RECEBEMOS DE", que é como o bloco traz, nunca contou. Como a carta, o contrato, a cobrança e o canhoto da nota em folha também dizem "recebemos de", o recibo passou a precisar de uma marca própria (`PROPRIOS`, `leitura/catalogo.js`): "recibo", "recebi de", "a importância de", "por ser verdade", "termo de quitação", "para maior clareza" ou "firmo o presente". **Tentado e tirado depois da revisão independente: o total da conta de luz embaixo do rótulo.** Sem o código de barras, o número embaixo de "TOTAL A PAGAR (R$)", igual em todas as leituras, acertava o único papel real em que valia, mas a revisão montou vários casos em que ele é outro número (fatura anterior, item, parcela, desconto, milhar partido), e leituras iguais erram iguais. Os casos ficaram como trava em `testes/campos-do-papel.js`: quem tentar de novo precisa passar por eles. **Tentado e descartado: insistir na foto de um papel só que ficou sem tipo.** O motor para na segunda leitura quando não reconhece o papel; as 45 fotos nessa situação foram relidas com até seis leituras cada. Dois papéis passaram de valor vazio a dúvida com o certo entre as opções e um ganhou o tipo certo; em troca, dois ganharam um tipo errado, quatro ganharam um tipo que a planilha não confirma, uma data certa ficou errada e uma vazia também, com mais que o dobro das leituras por foto. **Também contado e descartado**: valor sem centavos ("R$ 1.500"), que não explica nenhum dos valores vazios.
17. **Leitura sem foto não inventa nada**: se o OCR falhar numa foto de verdade (ex.: sem internet antes de o leitor de fotos estar guardado), aparece um aviso e nenhum campo. Até a 0.6 o app preenchia os campos com um comprovante de exemplo inventado ("AUTO POSTO CENTRAL", R$ 85,00), como se tivesse lido a foto; só os três comprovantes de demonstração continuam com texto próprio.

Cada comprovante salvo guarda o `tipo` (e os lançamentos, quando é extrato), e o histórico mostra o tipo no cartão. No console do navegador, `window.ocrDebug` tem as leituras, os candidatos e os sinais de tipo da última foto.

## Decisões tomadas (e por quê)

- **Campo vazio em vermelho é melhor que valor errado.** Tentativas extras com giros de 90° e ampliação maior chegaram a ler R$ 61,00 e R$ 39.070,00 num comprovante de R$ 97,00. Foram retiradas.
- **Duas leituras precisam concordar.** Uma leitura sozinha errava dígito ("R$ 855,35" num papel de R$ 85,35) com toda a cara de certa. Exigir concordância custa tempo (a foto fácil leva 2 leituras em vez de 1), mas zerou os valores errados. Quando as leituras discordam, mostrar os valores lidos como botões é melhor que escolher um: a pessoa decide com um toque.
- **O tipo do documento manda na leitura.** Numa nota fiscal, o número ao lado de "Tributos" ou de um item nunca é o total; num pedido médico não existe valor. Perguntar o tipo antes de ler deixa o app esperar os campos certos e ignorar o resto.
- **Fundo neutralizado antes de ler.** O comprovante de um estacionamento (rosa sobre azul) saía vazio em qualquer modo de segmentação de página, e lido direito em preto e branco: o problema era o Tesseract tratar a área escura como figura. Comparar cada pixel com a média da vizinhança resolve sem o custo de binarizar tudo, e de quebra o canhoto de uma farmácia passou a ler R$ 85,35 certo.
- **Giro descoberto pelo próprio motor.** Medir a inclinação pela projeção da tinta não distingue 0° de 180° nem acerta em mesa com letras gravadas; contar palavras confiáveis em cada posição distingue. Só roda quando a primeira leitura sai ruim, para não encarecer a foto normal.
- **Separar papéis pela mancha clara, não pelo texto.** Agrupar as letras em blocos (uma variante testada) separava melhor papéis encostados, mas estourava fotos de um papel só em 3 a 10 pedaços (seções da conta de luz, colunas do comprovante). A mancha clara com o corte por faixas erra para o lado seguro: no máximo junta dois papéis que se tocam. E a pergunta "ler separados?" com a foto marcada deixa a pessoa desfazer um erro de contagem antes de ler.
- **Nome do estabelecimento pela confiança do motor, não pela posição.** A primeira linha da foto costuma ser lixo (borda, mesa, cabeçalho do papel); a linha que o motor leu com confiança e tem cara de nome é bem mais segura. As linhas vêm com a confiança do próprio Tesseract.
- **Chave de acesso conferida pelo dígito verificador.** Uma chave lida com erro é descartada em vez de contaminar CNPJ e número da nota; a que passa serve para validar o mês da data.
- **Duas leituras iguais só confirmam se foram processadas diferente** (outro tamanho, giro ou preto e branco). Dois recortes do mesmo tamanho repetiam o mesmo erro de dígito ("83,87" num cupom de 83,82) e se "confirmavam".
- **As leituras foram escolhidas por teste, não por chute.** Uma grade de 20 combinações (5 ângulos × cinza/preto e branco × largura 1000/1400) em 6 fotos reais mostrou que só as três primeiras acertam algum valor; a largura 1400 voltou como terceira leitura porque serve de segunda opinião para confirmar o valor (5 fotos passaram de incerto a confirmado com ela).
- **Os 3 botões de exemplo** (Posto Ipiranga, Pizzaria Bella, Drogasil) continuam funcionando e servem de teste rápido; entram como comprovante de maquininha sem passar pelo pop-up.

## Resultado nos testes (6 fotos reais, recebidas pelo WhatsApp e por isso comprimidas)

| Comprovante | Resultado |
|---|---|
| Getnet, valor de três dígitos | certo |
| Laranjinha/Itaú, valor de três dígitos | certo |
| iFood Pago, valor de três dígitos | certo |
| Cielo, valor pequeno (muito apagado, amassado, foto girada ~120°) | não lido → campo vermelho |
| Posto de gasolina (reflexo e dobra em cima do valor) | não lido → campo vermelho |
| Estacionamento (impressão muito clara) | não lido → campo vermelho |

Antes dessas mudanças só o Getnet saía certo. O Cielo não foi lido em nenhuma das 20 combinações, mesmo com a imagem na posição certa: ampliados, os traços se juntam em manchas.

As fotos **não estão no repositório**, porque têm dados pessoais e o repositório é público. Se precisar testar com fotos reais, peça ao Marcelo que mande na conversa e não as grave no repositório.

## Como testar sem celular

Tudo roda num Chromium invisível, sem internet:

```
node testes/medir.js /pasta/com/as/fotos            # todas as fotos da pasta
node testes/medir.js /pasta/com/as/fotos f05.jpeg   # só uma
```

Precisa de Node e do Playwright com Chromium (no ambiente do Claude já vem instalado). O script sobe um servidor local com o repositório, abre o `index.html`, envia cada foto pelo botão Galeria e lê os campos que apareceram na tela. Qualquer pedido para fora do servidor local é bloqueado e listado no fim: se o app tentar buscar algo na internet, aparece ali.

Se a pasta tiver um `gabarito.json`, o script imprime a tabela certo/vazio/errado (formato explicado no começo do `testes/medir.js`). As fotos, o gabarito e o `_resultado.json` (que tem o texto lido) ficam **fora do repositório**, porque têm dados pessoais. A pasta também pode ter PDFs.

O app instalável tem seu próprio teste, sem fotos pessoais (tudo é gerado na hora):

```
node testes/offline.js
```

Ele guarda os arquivos do app, desliga a internet e abre o app de novo (tem que abrir e ler o comprovante de exemplo), manda um PDF de 2 páginas e 2 fotos de uma vez (cada um vira uma aba com seu valor) e testa a câmera do computador com uma câmera falsa do Chromium. Os dois scripts avisam se a versão do `sw.js` não bate com a do `index.html`.

## Resultado nos testes (17 fotos reais pelo WhatsApp, 8/10/2026)

Conjunto novo, com mais tipos de papel: 2 pedidos médicos (sem valor), 4 notas fiscais NFC-e, 1 conferência de conta de restaurante, 3 fotos com vários comprovantes juntos, 4 comprovantes girados ou de cabeça para baixo e o resto comprovantes de maquininha normais. Medição com o app da etapa 1 (antes de qualquer mudança na leitura):

| Campo | Certo | Vazio | Errado |
|---|---|---|---|
| Valor | 6 | 6 | 5 |
| Data | 8 | 6 | 3 |
| Estabelecimento | 1 | - | 12 |

Os 2 pedidos médicos saíram vazios, que é o certo, e estão contados nos 6 certos do valor. Os 5 valores errados eram o problema principal: linha de tributos ("R$ 0,00") e preço de item lidos como total numa nota fiscal, item de conta lido como total, e dígito a mais ("855,35" num papel de 85,35).

## Resultado da etapa 2 (36 fotos, 8/10/2026)

As 17 acima mais 19 originais do celular: comprovantes Stone e InfinitePay, conta de gás e de luz, DANFE, NFC-e de farmácia, 6 cupons americanos (dois com gorjeta à mão), cartão de vacina, recibo manuscrito, comprovante de comparecimento preenchido à mão, receita impressa e uma redação à mão. Tipo escolhido no pop-up como a pessoa escolheria:

| Campo | Certo | Incerto, certo entre as opções | Incerto | Vazio | Errado |
|---|---|---|---|---|---|
| Valor | 16 | 4 | 5 | 11 | 0 |
| Data | 25 | - | - | 7 | 4 |
| Estabelecimento | 5 | - | - | - | 21 |

Com "não sei, descobrir" em todas, o app acertou o tipo em 27 das 36 e o valor ficou: 16 certos, 3 + 4 incertos, 13 vazios, 0 errados. Tempo médio por foto no servidor de teste: 9.0 s (no celular, espere o dobro ou o triplo).

O que ainda fica vazio ou incerto: fotos giradas de lado ou de cabeça para baixo (etapa 3), papéis pequenos numa foto grande e fotos com vários comprovantes (etapa 5), conta de luz e de gás com o valor numa coluna separada do rótulo (leitor próprio de contas) e a nota com pouca luz. Nenhum valor errado é mostrado como certo.

## Resultado da etapa 3 (37 fotos, 8/10/2026)

As mesmas da etapa 2 mais a caixa de sabonete de cabeça para baixo. Tipo escolhido no pop-up:

| Campo | Certo | Incerto, certo entre as opções | Incerto | Vazio | Errado |
|---|---|---|---|---|---|
| Valor | 24 | 5 | 1 | 7 | 0 |
| Data | 26 | - | - | 7 | 4 |
| Estabelecimento | 3 | - | - | - | 23 |

Tempo médio por foto no servidor de teste: 12.7 s. Passaram a ler ou a confirmar: o Stone girado de lado (original do celular), o Stone do estacionamento (fundo azul), a caixa de sabonete de cabeça para baixo, a conta de gás, o InfinitePay, o canhoto de uma farmácia (agora R$ 85,35 certo), o de outra farmácia e os cupons americanos de um posto e de duas lanchonetes. O tempo médio subiu porque as fotos difíceis passam pelo modo de recuperação; as fáceis continuam em 2 a 4 segundos. Continuam vazios os quatro comprovantes girados do WhatsApp (f10, f11, f14, f15): com 960 px de largura e o papel ocupando um terço da foto, as letras têm 5 a 7 px e nenhuma posição lê; são o caso de pedir a foto original ou mais de perto.

## Resultado da etapa 4 (37 fotos, 8/10/2026)

Mesmo conjunto da etapa 3. Tipo escolhido no pop-up:

| Campo | Certo | Incerto, certo entre as opções | Incerto | Vazio | Errado |
|---|---|---|---|---|---|
| Valor | 24 | 5 | 1 | 7 | 0 |
| Data | 27 | - | - | 7 | 3 |
| Estabelecimento | 8 | - | - | - | 18 |

Estabelecimento passou de 3 para 8 certos entre as 26 fotos com gabarito de nome. QR code ou código de barras lidos em 3 fotos do conjunto (o conjunto tem poucos códigos; em testes à parte, 6 de 13 fotos com código foram lidas: QR em tela, QR e EAN em caixa de produto, QR em etiqueta de peça, EAN em pote de iogurte fotografado de lado; falham o QR de NFC-e em papel térmico amassado, o código de barras ITF da conta de gás e o Code 128 do DANFE). Tempo médio por foto: 13.4 s.

## Resultado da etapa 5 (14 fotos, 9/10/2026)

Conjunto novo: 4 fotos com vários comprovantes vindas do WhatsApp, as mesmas 4 em original do celular (4000 px) e 6 fotos de um papel só, de controle, para garantir que nada é separado sem motivo. O roteiro responde à pergunta de ler separados como quem sabe o que fotografou: sim nas fotos com vários papéis, "é um papel só" nas outras.

| | Fotos | Contagem de papéis certa |
|---|---|---|
| Com vários papéis | 8 | 3 |
| Um papel só (controle) | 6 | 6 |

Nos 27 papéis lidos no total (cada aba conta um): valor certo em 17, incerto com o certo entre as opções em 4, incerto em 0, vazio em 6, errado em 0. "Mesma compra" marcada em 4 papéis.

O que falha na contagem: papéis sobrepostos (um em cima do outro, como a foto de um restaurante com cinco papéis) saem juntos, porque a mancha clara é uma só e não há faixa em branco entre os textos. Nas fotos do WhatsApp o papel pequeno recortado fica com letras de 5 a 7 px e não lê; nos originais do celular o mesmo papel lê.

**Regressão nas 37 fotos das etapas anteriores** (4 delas têm vários papéis e agora o gabarito diz isso). Na primeira rodada o app ofereceu "ler separados" em 11 fotos de um papel só: faixa clara da mesa, reflexo no granito, piso claro ao lado do papel, o "obrigado" no fim de um cupom tomado por outro papel e a conta de gás partida em tiras pelas faixas escuras impressas. Lendo os pedaços, uma tira da conta de gás deu valor errado (R$ 148,53, que é um subtotal). Correção: um pedaço só vira papel com 3 linhas de texto, e tiras alinhadas que quase se encostam são coladas de volta. Com isso a pergunta sem precisar caiu para 4 fotos (reflexo, piso e madeira clara ao lado do papel); nelas a pessoa toca "É um papel só" e a leitura segue igual à etapa 4.

| Campo | Certo | Incerto, certo entre as opções | Incerto | Vazio | Errado |
|---|---|---|---|---|---|
| valor (43 papéis nas 37 fotos) | 28 | 5 | 1 | 9 | 0 |

Foto a foto, em relação à etapa 4, nada piorou: f07 (nota fiscal + cartão da mesma compra) passou de incerto para certo, porque cada papel é lido sozinho. Os 6 papéis a mais das fotos com vários papéis deram 3 certos, 1 incerto com o certo entre as opções e 2 vazios (papéis pequenos em foto do WhatsApp). As 3 datas erradas são as mesmas da etapa 4.

## Resultado da etapa 7 (app sem internet, 9/10/2026)

Nada mudou na leitura, só na entrada (PDF, várias fotos, câmera do computador) e no empacotamento (sem internet, instalável). Conferido de dois jeitos:

- `node testes/offline.js`: 10 verificações, todas certas (33 arquivos guardados; abre e lê sem internet em 2,5 s; PDF de 2 páginas vira 2 abas com os valores certos; 2 fotos de uma vez viram 2 abas com os valores certos; câmera do computador abre e manda a foto; nenhum pedido para fora; nenhum erro).
- As 14 fotos da etapa 5 de novo: 17 certo, 4 incerto com o certo entre as opções, 0 incerto, 6 vazio, 0 errado, papel por papel igual à etapa 5.

Decisões: o pdf.js vai na versão 5.7 **legacy** (`legacy/build`), porque a 6.x e a 5.7 normal usam um recurso de JavaScript tão novo (`Map.getOrInsertComputed`) que o Chromium 141 do teste, e celulares um pouco mais velhos, não têm. O `sw.js` guarda tudo de uma vez na primeira visita (não aos poucos): simples, e é o que garante que a leitura funcione sem internet logo depois. O arquivo único (`index.html` com tudo dentro, para copiar para o celular) ficou para depois: o motor OCR busca o idioma e o núcleo por `fetch`, que o Chrome não deixa fazer de `file://`; precisa embutir tudo em base64 e testar.

## Resultado da etapa 8 (motor em módulos, arquivos e pagamento dividido, 17/10/2026)

**A separação em módulos não mudou a leitura.** Com o código separado e antes da correção abaixo, as 51 fotos deram o mesmo valor, data e estabelecimento papel por papel; a única diferença foi o campo novo "Cartão: final ..." em 4 vias (e o lixo lido como estabelecimento numa foto em que ele já estava errado).

**Papel recortado lido inteiro** (só muda fotos com vários papéis; as de um papel só seguem o mesmo caminho de antes):

| Conjunto | Valor certo | Incerto, certo entre as opções | Incerto | Vazio | Errado |
|---|---|---|---|---|---|
| 14 fotos com vários papéis (27 papéis), antes | 17 | 4 | 0 | 6 | 0 |
| 14 fotos com vários papéis (27 papéis), depois | 18 | 3 | 0 | 6 | 0 |
| 37 fotos das etapas 2 a 5 (43 papéis), antes | 28 | 5 | 1 | 9 | 0 |
| 37 fotos das etapas 2 a 5 (43 papéis), depois | 28 | 5 | 1 | 9 | 0 |

Data e estabelecimento ficaram empatados nas 14 (um papel ganhou e outro perdeu em cada); nas 37, uma data a menos e um estabelecimento a mais, no mesmo papel.

**Pagamento dividido na foto real** (conta de 4 pessoas, R$ 386,40, e a via do cartão da pessoa, R$ 291,40): antes da correção, a via saía cortada ao meio e sem valor, e nada era ligado; depois, os dois valores e as duas datas saem certos, a conta ganha "Pago em partes: papel 2 R$ 291,40 · faltam R$ 95,00" e a via "Parte da conta: papel 1, total R$ 386,40".

**`testes/offline.js`**: 26 verificações, todas certas: a cópia de outro app continua lá; na primeira visita só o básico (24 arquivos) é guardado e o leitor de fotos não baixa sozinho; depois do primeiro uso ele fica guardado e o exemplo é lido **pelo OCR** sem internet; "Guardar tudo" guarda foto, PDF e códigos; PDF com texto (sem OCR) e escaneado (com OCR); 2 fotos; TXT, CSV de banco em Windows-1252, OFX de fatura (sem perguntar o tipo), XLSX com datas do Excel, DOCX com tabela; uma receita médica fictícia reconhecida como "Saúde › Receita médica"; `.xls` recusado com o motivo; conta paga em 2 partes e "O cartão final 1234 é meu" mostrando a minha parte; câmera; nenhum pedido para fora e nenhum erro.

Decisões: o leitor de XLSX e DOCX não usa biblioteca (são zips de XML; o navegador descompacta); o OFX é lido pelas etiquetas, que servem para as versões 1 e 2; tabela de banco sem cabeçalho tem as colunas descobertas pelo que as células parecem (data, valor, a mais comprida é a descrição); a "minha parte" usa só os 4 últimos dígitos do cartão, guardados no aparelho quando a pessoa toca no botão, nunca adivinhados.

**Detecção automática do tipo**, nas 52 fotos novas de 17/10 lidas com "Não sei, descobrir" (gabarito só de tipo, com mais de um tipo aceito quando a foto é as duas coisas):

| | Tipo certo |
|---|---|
| Antes (só os leitores de dinheiro) | 12 de 52 |
| Com as palavras de cada tipo do catálogo | 25 de 52 |

Nenhuma foto que acertava passou a errar, e a detecção dos comprovantes não mudou. Passaram a acertar: prints de notificação de compra, ingresso com texto, CNH (frente), rótulos de informação nutricional, bioimpedância e os pedidos médicos. Ainda erram: 11 comprovantes girados ou pequenos que a leitura em si não pega bem no modo automático, 4 visores de esteira (números de LED, que o OCR não lê: falta a capacidade "visor"), 4 telas de rótulo enquadradas nos ingredientes (saem como "Ingredientes" em vez de "Informação nutricional"), embalagens e garrafa com letra artística, o verso da CNH, um ingresso só com QR code e dois prints.

Fotos novas recebidas em 17/10 (52): prints de notificação de compra e de aplicativo de banco, ingressos com QR code, visores de esteira, CNH, rótulos e garrafas (inclusive pote redondo), pedidos médicos, bioimpedância e mais comprovantes. Servem de gabarito para os leitores próprios desses tipos, um por vez, por ordem de valor.

## Resultado da 0.7.2 (PDF com senha, prints de notificação, remédio e fatura, 18/10/2026)

**Prints de notificação** (2 prints de 12/10, cada um em duas versões: a do WhatsApp e a mais nítida; 12 compras no total):

| | Compras certas | Faltaram | A mais |
|---|---|---|---|
| Antes (só o texto, nenhum lançamento) | 0 | 12 | 0 |
| Depois | 12 | 0 | 0 |

Todas com data e hora, menos a recarga da Tag no print do banco (o próprio aviso não traz a data). Na versão nítida do print de mensagens, uma compra só apareceu numa das leituras (a outra leu um traço no meio do valor): ela entra, e a tela diz "confira os valores".

**Fotos novas de 17/10** (caixa e bula de remédio, 2 potes de farmácia de manipulação, latas de leite em pó e de achocolatado), tipo descoberto com "Não sei, descobrir":

| | Tipo certo |
|---|---|
| Antes | 4 de 15 |
| Depois | 8 de 15 |

Passaram a acertar: a caixa e a bula do remédio, o pote da farmácia mais nítido e a tabela nutricional da lata que saía como "pedido de exame" (vitamina A, D, E, cálcio, ferro: agora a unidade entre parênteses, "(mg)", conta para a tabela). Ainda erram: a frente das latas (letra artística na curva: o OCR quase não lê nada) e o outro pote da farmácia (foto tremida).

**Fatura em PDF** (6 páginas, o PDF "impresso", que virou imagem): antes, as 6 páginas saíam como comprovante de maquininha e a página de simulação mostrava o valor simulado como valor; depois, as 6 são fatura, nenhuma mostra valor, e a leitura caiu de 86 para 65 segundos (fatura não precisa da terceira leitura que confere o valor). Os lançamentos ainda não são lidos: nesse PDF o texto é imagem pequena e o OCR perde as vírgulas ("31000" no lugar de 310,00).

**Regressão** (nenhuma diferença papel por papel em valor, data e estabelecimento):

| Conjunto | Valor certo | Incerto, certo entre as opções | Incerto | Vazio | Errado |
|---|---|---|---|---|---|
| 37 fotos das etapas 2 a 5 (43 papéis), antes | 28 | 5 | 1 | 9 | 0 |
| 37 fotos das etapas 2 a 5 (43 papéis), depois | 28 | 5 | 1 | 9 | 0 |
| 14 fotos com vários papéis (27 papéis), antes | 18 | 3 | 0 | 6 | 0 |
| 14 fotos com vários papéis (27 papéis), depois | 18 | 3 | 0 | 6 | 0 |

Detecção nas 52 fotos de 17/10: 25 → 27 certas (duas telas de tabela nutricional deixaram de sair como "Ingredientes"); nenhuma piorou.

**`testes/offline.js`**: 28 verificações, todas certas, com a nova: um PDF fictício com senha (gerado na hora) pede a senha, avisa a errada, abre com a certa e a senha não fica no aparelho.

## Resultado da 0.7.3 (boletos, contas, faturas e extratos em PDF, 18/10/2026)

**Documentos novos de 18/10** (todos de verdade, fora do repositório; "Não sei, descobrir"):

| Documento | 0.7.2 | 0.7.3 |
|---|---|---|
| Boleto de condomínio com a prestação de contas na mesma página | comprovante, **valor errado** (um número da prestação) | boleto, valor e vencimento pelo código, 3 partes do valor |
| Boleto de condomínio com consumo de água, gás e luz | nota fiscal, **valor errado** (a taxa de 2ª via do rodapé) | boleto, valor pelo código, 7 partes (com "consumo de gás 4,2 m³") |
| Conta de luz | "fatura", sem valor | conta de consumo, valor pelo código, vencimento |
| Comprovante de pagamento de boleto (escola, com desconto) | sem valor | o valor pago, e o do boleto à parte |
| NF-e de compra online (DANFE) | sem valor | total conferido pela soma da nota |
| Comprovante de Pix | "rótulo", sem valor | Pix, valor e para quem |
| 3 faturas de cartão em PDF (11, 91 e 96 compras) | uma aba por página, sem compras | um papel só, total, vencimento e todas as compras, soma conferida |
| Extrato de conta em PDF | 6 abas, uma com **valor errado** (o IOF) | 133 lançamentos, conferidos pelo saldo, iguais aos do OFX |
| Mesmo extrato em OFX / TXT / OFC 1.06 (Money e Quicken) | 133 / sem lançamentos / recusado | 133 / 144 / 144 (TXT e OFC trazem também os 11 agendados) |
| 3 extratos OFX da conta internacional | dólares mostrados como **R$** | US$ |
| Demonstrativo de reembolso de saúde para o IR | conta de restaurante, **valor errado** | Imposto de Renda, sem valor |
| Apólice de seguro (10 páginas) | 10 abas, uma como comprovante com valor | Apólice de seguro, um papel |
| Informes de rendimentos, recibo do IRPF, 3 extratos de previdência, prestação de contas | rótulo, nota, cartão, restaurante | Imposto de Renda, Investimento, Prestação de contas |

Valores errados mostrados: **5 → 0**. Ficam como antes: o PDF "impresso" (vira imagem, o OCR quase não lê), o OFC antigo de uma linha por número e o .xls (recusados com o motivo), os extratos de fundo que são imagem (sem lançamentos) e a carta da contabilidade (texto livre).

**Regressão** (nenhuma diferença papel por papel em tipo, valor, data e estabelecimento):

| Conjunto | Valor certo | Incerto, certo entre as opções | Incerto | Vazio | Errado |
|---|---|---|---|---|---|
| 37 fotos das etapas 2 a 5 (43 papéis), antes e depois | 28 | 5 | 1 | 9 | 0 |
| 14 fotos com vários papéis (27 papéis), antes e depois | 18 | 3 | 0 | 6 | 0 |

Nas 52 fotos de tipos (27 certas), nas 15 de remédio e latas (8 certas) e nos 4 prints de notificação (12 compras certas), também nenhuma diferença. `testes/offline.js`: 30 de 30 (novos: boleto fictício com as partes do valor, e o mesmo boleto com um número trocado na linha, que deixa o valor vazio). Um print de e-mail de aviso de vencimento de boleto sai como boleto, com o valor confirmado nas duas leituras e o vencimento.

## Resultado da 0.7.5 (um leitor de lançamentos só, 18/10/2026)

**Extratos e faturas de verdade** (fora do repositório; "Não sei, descobrir"). "Certos" é contado contra a lista conferida de cada documento (o OFX do banco, as linhas do PDF ou a imagem da página):

| Documento | 0.7.4 | 0.7.5 |
|---|---|---|
| Extrato do Banco do Brasil em PDF (21 movimentos) | 0 (só o texto) | **21 de 21**, a soma fecha com o saldo; os 9 pagamentos estornados no mesmo dia ficam, anulados (18) |
| Extrato do Itaú em PDF (133) | 133, confere com o saldo | 133, confere com o saldo, pelo mesmo caminho |
| O mesmo extrato em OFX | 133 | 133 |
| Fatura Porto Seguro em PDF (11) | 11, confere | 11, confere |
| Fatura Mastercard de setembro em PDF (91) | 91, confere | 91, confere; 26 parcelas; o cartão de cada compra bate com os 10 subtotais da fatura |
| Fatura Mastercard de junho em PDF (96) | 96, confere | 96, confere; 23 parcelas; o cartão de cada compra bate com os subtotais |
| Extrato PJ escaneado, conta em dólar, outro banco (19) | 0 | **18 certos, 0 errados**; 1 ficou de fora (o OCR leu "-]5.00"); sem saldo final na página para conferir |
| Fatura escaneada, 6 páginas em imagem (duas colunas) | 0 | 3 certos, 0 errados; 5 linhas com as duas colunas misturadas pelo OCR ficaram de fora, com aviso |
| Extrato de fundo escaneado (lido como extrato) | 0 | 4 lançamentos com "a soma não fecha: confira"; 1 linha sem a vírgula ficou de fora |
| Extrato "impresso" em PDF (imagem de página inteira) | texto livre | igual: o OCR quase não lê essa imagem |

Lançamento errado mostrado: nenhum. Os documentos de 18/10 que não são extrato nem fatura (boletos, conta de luz, NF-e, Pix, informes, apólice) não mudaram.

**Prints de notificação e regressão** (nenhuma diferença papel por papel em tipo, valor, data e estabelecimento):

| Conjunto | 0.7.4 | 0.7.5 |
|---|---|---|
| 4 prints de notificação (12 compras) | 12 certas, 0 a mais | 12 certas, 0 a mais |
| 2 prints do banco (5 compras) | 5 certas, 0 a mais | 5 certas, 0 a mais |
| 37 fotos das etapas 2 a 5 (43 papéis): valor certo / incerto com o certo / incerto / vazio / errado | 28 / 5 / 1 / 9 / 0 | 28 / 5 / 1 / 9 / 0 |
| 14 fotos com vários papéis (27 papéis) | 18 / 3 / 0 / 6 / 0 | 18 / 3 / 0 / 6 / 0 |

`testes/offline.js`: 38 de 38 (eram 31; os 7 novos falham na 0.7.4). Novos, todos com documentos de mentira: valor na linha de baixo com saldo no fim (e pagamento e estorno do mesmo dia, anulados e riscados), débito e crédito em colunas sem saldo, fatura com parcela 3/10 (comprada em agosto, cobrada em novembro), print com uma compra, soma que não fecha (os lançamentos aparecem com "diferença de R$ 10,00"), extrato sem lançamento (mostra o texto e diz por quê) e o formato combinado em todos os lançamentos.

## Resultado da 0.7.6 (loja, produtos, prints e a mesma compra, 22/10/2026)

Medido antes (0.7.5) e depois (0.7.6) nas mesmas fotos e arquivos (fora do repositório; "Não sei, descobrir").

| Conjunto | 0.7.5 | 0.7.6 |
|---|---|---|
| 37 fotos das etapas 2 a 5 (43 papéis): valor certo / incerto com o certo / incerto / vazio / errado | 28 / 5 / 1 / 9 / 0 | 28 / 5 / 1 / 9 / 0, igual papel por papel |
| As mesmas 37: estabelecimento certo (32 papéis com gabarito) | 9 | 11 (a drogaria pela raiz do CNPJ) |
| 14 fotos com vários papéis (27 papéis): valor | 18 / 3 / 0 / 6 / 0 | 18 / 3 / 0 / 6 / 0, igual papel por papel |
| As mesmas 14: estabelecimento certo (27) | 10 | 11 |
| Cupom de supermercado com 12 produtos e desconto | valor em dúvida (o certo não estava entre as opções); loja errada; nenhum produto | **valor certo** (o valor a pagar, lido igual em 3 leituras); loja certa (nome fantasia, razão social e categoria pela raiz do CNPJ); **8 dos 12 produtos certos, nenhum errado**; com 4 faltando a soma não fecha, e a lista aparece marcada para conferir |
| Cupom de drogaria | sem produtos | 4 produtos, marcados para conferir (a soma não fecha) |
| 52 fotos de tipos variados: tipo descoberto certo | 27 | 30 (4 prints de tela escura passaram a ser lidos; 1 tabela nutricional virou "ingredientes") |
| Extratos e faturas (504 lançamentos) | 503 certos | 503 certos |
| 4 prints de notificação de 12/10 (12 compras) e 2 prints do banco (5) | 12 e 5 certas | 12 e 5 certas |
| Notas em PDF, boletos e os outros documentos de 18/10 | — | iguais |

**Prints e canhotos de 19/10 e 22/10** (lançamentos certos contra a lista conferida de cada um):

| Conjunto | 0.7.5 | 0.7.6 |
|---|---|---|
| Print 1 (5 compras, tela escura) | 1 | 5 |
| Print 2 (5) | 2 | 5 |
| Prints 1 e 2 juntos (6 diferentes: 5 compras e 1 Pix) | 2 certos, 1 a mais | **6 certos, 0 a mais**; os 4 avisos repetidos riscados ("já em Foto 1"); o Pix como transferência e sem data |
| Print 3 (2 compras) | 0 | 2 |
| Print de uma compra e o canhoto dela | 0, sem ligação | 1, **ligados** ("Mesma compra"); a loja do canhoto certa |
| Foto com 5 canhotos e os 3 prints juntos | 2 de 8, 1 a mais | **8 de 8**, 0 a mais; o canhoto reto ligado ao aviso dele; dos 4 canhotos tortos ou de cabeça para baixo, nenhum é lido (pendência) |
| Conta de restaurante e canhoto na mesma foto | conta certa, canhoto sem valor | igual: o valor do canhoto, em letra grande, não é lido, então não ligam (pendência) |

Valor errado mostrado: nenhum. Lançamento a mais: nenhum. Categoria só aparece em loja da base; nenhuma das lojas dos prints está na base, então nenhuma ganhou categoria.

`testes/offline.js`: 45 de 45 (eram 38). Os 7 novos usam material de mentira: loja pela raiz do CNPJ de uma rede da base (escolhida na hora), produtos nos dois jeitos de linha somando o valor a pagar, cupom que não fecha (lista para conferir), nome corrigido lembrado, dois prints com um aviso repetido e um Pix só com a hora, e o canhoto ligado ao aviso da mesma compra.

## Resultado da 0.7.7 (papel girado e valor em letra grande, 29/10/2026)

Medido antes (0.7.6) e depois (0.7.7) nas mesmas fotos e arquivos (fora do repositório; "Não sei, descobrir"). Valor: certo / em dúvida com o certo entre as opções / em dúvida / vazio / errado.

| Conjunto | 0.7.6 | 0.7.7 |
|---|---|---|
| 37 fotos das etapas 2 a 5 (43 papéis): valor | 28 / 5 / 1 / 9 / 0 | **33** / 3 / 1 / 6 / 0 |
| As mesmas 37: estabelecimento certo | 11 | 13 |
| 14 fotos com vários papéis (27 papéis): valor | 18 / 3 / 0 / 6 / 0 | **21** / 3 / 1 / 2 / 0 |
| As mesmas 14: estabelecimento certo | 11 | 12 |
| Foto de 4 canhotos amassados (25/10: letra grande, de lado, de cabeça para baixo, "47.00" com ponto) | 0 / 0 / 0 / 3 / **1 errado** (47,09) | **3** / 0 / 0 / 1 / 0 (o de lado tem o valor borrado pela dobra) |
| Foto de 5 canhotos amassados | 1 de 5 | 1 de 5 (os tortos continuam sem valor) |
| Canhoto de lado, "0" com o miolo cheio (29/10) | — | em dúvida (a faixa leu 52,08 e foi marcada duvidosa; o app não preencheu) |
| Cupom de supermercado (12 produtos) | 140,35 certo; 8 produtos | 140,35 certo; **10** produtos |
| Cupom de sacolão de cabeça para baixo (29/10, 24 produtos, impressão apagada) | — | **603,29 certo** pela soma da nota (uma leitura trocou o último dígito; produtos + acessórias fecharam a conta); produtos ainda não lidos nesse formato |
| Cupom de café (29/10, 4 itens) | — | em dúvida (uma leitura leu 108,44); produtos não lidos nesse formato |
| Conta de restaurante e canhoto na mesma foto | conta certa, canhoto sem valor | igual (a impressão do canhoto é fraca demais) |
| Prints de notificação e canhotos lidos juntos (lançamentos certos) | 28 de 28 | **36 de 36** (8 avisos novos de 29/10); nenhum a mais |
| Canhoto ligado ao aviso do banco | 2 | 2 (os dois canhotos sem valor confirmado não ligam) |
| 52 fotos de tipos variados: tipo certo | 30 | **35** (3 fotos novas de rótulo de caixinha: nenhuma reconhecida) |
| Extratos e faturas (504 lançamentos) | 503 | 503 |
| 4 prints de 12/10 e 2 do banco (12 + 5 compras) | 12 + 5 | 12 + 5 |
| Notas em PDF, boletos e os outros documentos de 18/10 | — | iguais |
| Tempo médio por foto (37 fotos / 14 fotos / 4 canhotos) | 16,4 s / 19,5 s / 50,9 s | 15,4 s / 19,6 s / ~30 s |

Valor errado mostrado: nenhum (o 47,09 da 0.7.6 sumiu). Durante o trabalho a faixa grande mostrou 52,08 (de 52,00) e 178,18 (de 170,10) com confiança alta: daí a conferência de desenhos iguais e a exigência de três tamanhos, que deixaram esses dois em dúvida em vez de errados.

`testes/offline.js`: 50 de 50 (eram 45). Os 5 novos usam canhotos de mentira: valor em letra grande inclinado, de cabeça para baixo, de lado com "23.00", dois girados numa foto só lidos separados, e a nota de mentira ligada ao aviso do banco.

## Resultado da 0.7.8 (loja pelo CNPJ na Receita e a nota na Sefaz, 30/10/2026)

Medido antes (0.7.7) e depois (0.7.8) nas mesmas fotos e arquivos (fora do repositório; "Não sei, descobrir"; o medidor com `INTERNET=cnpj`, que deixa passar só a consulta do CNPJ). A consulta roda depois da leitura, então o valor, a data e os lançamentos não podiam mudar, e não mudaram em nenhum papel. Valor: certo / em dúvida com o certo entre as opções / em dúvida / vazio / errado.

| Conjunto | 0.7.7 | 0.7.8 |
|---|---|---|
| 37 fotos das etapas 2 a 5 (43 papéis): valor | 33 / 3 / 1 / 6 / 0 | 33 / 3 / 1 / 6 / 0 (igual) |
| As mesmas 37: estabelecimento certo | 13 | **16** |
| As mesmas 37: papéis com categoria | 2 | **10** (de 13 com CNPJ lido; mais 2 com a atividade, sem categoria) |
| 14 fotos com vários papéis (27 papéis): valor | 21 / 3 / 1 / 2 / 0 | igual |
| As mesmas 14: estabelecimento certo | 12 | **17** |
| As mesmas 14: papéis com categoria | 1 | **13** (de 16 com CNPJ lido) |
| Canhotos e prints da mesma compra (33 papéis): lançamentos certos | 36 de 36 | 36 de 36; estabelecimento certo 2 → 3; com categoria 0 → 8 (8 com CNPJ lido) |
| Cupom de supermercado e sacolão | estabelecimento 1 de 2, categoria 1 | **2 de 2**, categoria 2 |
| Foto de 4 canhotos amassados: valor | 3 / 0 / 0 / 1 / 0 | igual; estabelecimento certo 1 → 2, categoria 0 → 2 |
| 52 fotos de tipos variados: tipo certo | 35 de 55 | 35 de 55 (igual); 8 papéis ganharam categoria |
| **Total das pastas de dinheiro (109 papéis, 41 com CNPJ lido): estabelecimento certo / com categoria** | 29 / 4 | **40 / 35** (mais 3 com a atividade sem categoria); nenhum papel piorou |
| Tempo médio por foto (37 fotos / 14 fotos / 4 canhotos) | 15,4 s / 19,6 s / 37,6 s | 13,3 s / 17,3 s / 39,7 s (a consulta leva menos de 1 s; o resto é a oscilação da máquina) |

Na primeira medição dois papéis pioraram: a Receita não registra nome fantasia para essas lojas, e o app trocou o nome impresso no papel pela razão social, que a pessoa não reconhece. Daí a regra de manter o nome do papel em Estabelecimento (e a razão social exata no campo dela) quando a Receita não tem nome fantasia; na medição final nenhum papel piorou. Dos 41 CNPJs lidos, 3 ficaram sem nada: dois sem CNPJ válido na Receita (dígito trocado na leitura que passou na conferência, ou CNPJ que não existe) e um com a atividade fora da tabela, mostrada em "Atividade". Num DANFE o único CNPJ lido era o da transportadora (pendência abaixo).

Valor errado mostrado: nenhum. Pedidos para fora do app: só as consultas de CNPJ, uma por loja nova.

`testes/offline.js`: 61 de 61 (eram 50). Os 11 novos simulam o serviço de CNPJ por uma rota (nada sai de verdade): loja fora da base ganha nome fantasia, razão social e categoria; sem internet a resposta guardada vale; o segundo serviço responde quando o primeiro cai; loja sem nome fantasia mostra a razão social, ou o nome impresso no papel quando é outro; atividade fora da tabela mostra a descrição e o CPF mascarado de um MEI sai da razão social; a chave em Ajustes desliga e religa a consulta; só o número do CNPJ sai do aparelho; o QR code `.gov.br` de uma nota ganha o botão da Sefaz, e outro endereço impresso num papel não ganha nada.

## Resultado da 0.8.0 (ler com IA pela chave da pessoa, 30/10/2026)

A 0.8.0 não mexe na leitura do aparelho (os arquivos `leitura/foto.js`, `leitura/texto.js` e `leitores/*` não mudaram): a IA entra depois, só quando a pessoa manda. Por isso não há tabela de valores antes e depois; os testes anteriores continuam passando iguais.

A leitura por IA de verdade **não foi medida aqui**: não há chave de IA no ambiente (e uma chave nunca entra no chat nem no repositório). O Marcelo testa no celular com a chave dele; se quiser a medição nas mesmas fotos, a chave pode entrar como segredo do ambiente do Claude Code, sem aparecer para ninguém.

`testes/offline.js`: **70 de 70** (eram 61). Os 9 novos usam o Gemini e o Claude simulados por rotas, com um canhoto de mentira sem o valor impresso: sem chave o botão não existe; chave com formato errado é recusada sem sair do aparelho e a certa é testada na lista de modelos e guardada no cofre comum (`dgo:global:chaves-ia`, modelo escolhido `gemini-3.1-flash` na lista de mentira); o botão pede confirmação e só a foto e o pedido saem (o corpo do pedido não traz nada do aparelho); a IA preenche o que faltava, marcado, e o valor não entra sozinho; um toque em "Usar R$ 36,00" preenche; saúde sempre pergunta e "Agora não" não manda nada; cota esgotada vira aviso em linguagem simples e o botão continua; "usar a IA sozinho" lê sem perguntar; a chave do Claude vai com os três cabeçalhos do navegador e a resposta com cerca de código é entendida; apagar as chaves limpa o cofre.

Prints em tamanho de celular (fora do repositório): Ajustes → Ler com IA sem e com chave, o diálogo "Mandar a foto para a IA?", o resultado com a sugestão "Usar R$ 36,00" logo abaixo do campo Valor e os campos da IA com borda tracejada.

## Resultado da 0.8.1 (leitura que não cancela, a linha dos impostos, 30/10/2026)

Medido antes (0.7.8/0.8.0) e depois (0.8.1) nas mesmas fotos (fora do repositório; "Não sei, descobrir"; medidor com `INTERNET=cnpj`). Valor: certo / em dúvida com o certo entre as opções / em dúvida / vazio / errado.

| Conjunto | antes | 0.8.1 |
|---|---|---|
| Foto de 4 papéis amassados em mesa escura (30/10): valor | 0 / 0 / 1 / 3 / 0, com **28,04 (a linha dos impostos) oferecido como opção**; no celular, preenchido como certo | 0 / 0 / 1 / 3 / 0, **sem o 28,04** (a opção que sobra é 147,28, o total antes do desconto com um dígito trocado; o valor fica vazio) |
| 37 fotos das etapas 2 a 5 (43 papéis): valor | 33 / 3 / 1 / 6 / 0 | 32 / 3 / 1 / 7 / 0 (uma conta de gás lida como cupom, com o valor numa célula de tabela sem palavra nenhuma, passou de certo a vazio) |
| 14 fotos com vários papéis (27 papéis): valor | 21 / 3 / 1 / 2 / 0 | igual |
| Canhotos e prints da mesma compra (33 papéis) | 3 / 0 / 2 / 4 / 0; 36 de 36 lançamentos | igual |
| Cupom de supermercado e sacolão | 2 certos; 10 produtos | igual |
| 4 canhotos amassados (25/10) | 3 / 0 / 0 / 1 / 0 | igual |
| 52 fotos de tipos variados: tipo certo | 35 de 55 | igual |
| Estabelecimento certo / com categoria (164 papéis) | 40 / 43 | igual |
| Tempo médio por foto (37 / 14 fotos) | 13,3 s / 17,3 s | 15,3 s / 20,2 s (oscilação da máquina; a mudança não acrescenta leitura) |

Valor errado mostrado: nenhum. A primeira versão da regra ("R$" sozinho não basta num cupom) perdeu também dois canhotos lidos como cupom, com o valor na linha "CRÉDITO À VISTA R$ 48,19"; as palavras de pagamento (crédito, débito, cartão, Pix) passaram a contar como palavra do valor e os dois voltaram. Sobrou a conta de gás: vazio em vez de certo, o lado certo da regra do app.

A primeira rodada da medição saiu inválida por causa do próprio "trabalho guardado": o medidor abre uma página por foto no mesmo navegador, e o resultado pronto da foto anterior voltava na tela antes de a nova leitura começar. O medidor passou a apagar o trabalho guardado antes de cada foto (`testes/medir.js`); o mesmo vale para `testes/offline.js`, menos no teste que retoma de propósito.

`testes/offline.js`: **76 de 76** (eram 70). Os 6 novos: o cupom com os totais ilegíveis não mostra o "R$ 9,06" da linha dos impostos nem como opção; o comprovante com ano 2006 fica sem data; a página recarregada no meio da leitura continua sozinha até o fim (com o trabalho guardado e a pílula de andamento em outra aba); recarregada depois de pronta, o resultado e o que a pessoa digitou voltam em menos de um segundo, sem ler de novo; a tela é segurada acesa e solta no fim; descartar apaga o trabalho. O teste dos dois canhotos girados confere que cada papel guarda a própria caixa (a IA recebe só o recorte).

Não medido aqui: o comportamento no celular de verdade (tela apagando, troca de app); o Marcelo testa.

## Resultado da 0.9.0 (leitura por modelo, 06/11/2026)

A 0.9.0 mexe só na leitura de **arquivos com texto**; a de foto não mudou (os arquivos `leitura/foto.js`, `leitura/texto.js` e `leitores/*` ficaram iguais), e a medição confirma:

| Conjunto | 0.8.1 | 0.9.0 |
|---|---|---|
| 14 fotos com vários papéis (27 papéis): valor | 21 / 3 / 1 / 2 / 0 | igual |
| 4 canhotos amassados: valor | 3 / 0 / 0 / 1 / 0 | igual |

**Peso do motor só para arquivo**: ler um PDF com texto carrega a página, o motor e o pdf.js (ver o número de arquivos e KB no teste 16 de `testes/offline.js`), e **nenhum arquivo do Tesseract** (o leitor de fotos, 11 MB, só baixa quando a primeira foto é lida).

`testes/offline.js`: **83 de 83** (eram 76). Os 7 novos: boleto da matrícula lido pelo modelo (bruto − desconto = a pagar, vencimento na coluna, beneficiário, aluno, CNPJ); só arquivo não carrega o Tesseract; extrato do FGTS (campos e 3 lançamentos da tabela, o último bate com o saldo); contrato da escola (escola, ano, o aluno é o 1º "Nome Completo", dia, parcelas, tabela de etapas); boleto com a conta que não fecha (aviso "mudou de formato", valor vazio com a opção, falha contada); modelo ensinado no aparelho com preferência; esqueleto.

Não medido aqui: os documentos reais (fatura Porto, BS2 em PDF, apólice): precisam das amostras.

## Resultado da 0.9.1 (modelo da fatura Porto, 06/11/2026)

Só a leitura por modelo mudou (`leitura/modelos.js`, catálogo); foto, texto e leitores ficaram iguais. A fatura real: lida pelo modelo, conferida, 100% dos rótulos, os lançamentos (anuidade, cartas de consórcio e pagamento), todos com o ano completado.

| Conjunto | 0.9.0 | 0.9.1 |
|---|---|---|
| 14 fotos com vários papéis (27 papéis): valor | 21 / 3 / 1 / 2 / 0 | igual |
| 4 canhotos amassados: valor | 3 / 0 / 0 / 1 / 0 | igual |

`testes/offline.js`: **84 de 84** (era 83): a fatura de mentira com 7 cartas, anuidade, seguro e pagamento, vencendo em janeiro com compras de dezembro (ano completado), divisão por classe.

## Resultado da 0.9.2 (cartão de crédito pela câmera, pedido 32, 11/11/2026)

`leitores/cartao-plastico.js`, `Leitura.lerCartao(foto)` (ver ARQUITETURA.md). Antes não havia leitor de cartão: 0 de tudo. Medido em fotos de cartões de mentira geradas na hora (números de teste públicos das bandeiras, nomes fictícios; fora do repositório), cada cartão fotografado de 6 jeitos (reto, torto 6°, de cabeça para baixo, de lado, borrado, em perspectiva), e nos comprovantes reais de 02/11 (que não têm cartão: nenhum número pode sair).

| Conjunto | final certo (conferido pelo Luhn) | final errado | nome | validade | banco |
|---|---|---|---|---|---|
| A: 8 cartões × 6 jeitos (letra mono, mesa de madeira listrada) | 47 de 48 | 0 | 46 | 48 | 48 |
| B: os mesmos 8 em outro desenho (letra Courier, cartão menor, mesa clara, reflexo de luz) | 45 de 48 | 0 | 31 | 47 | 48 |
| Comprovantes de 02/11 (8 fotos, sem cartão) | nenhum número inventado | 0 | — | — | — |

Como se chegou lá (cada passo medido nos conjuntos A e B):

- Sem o número inteiro conferido, a primeira versão devolvia os 4 últimos dígitos de uma linha de grupos de 4: 5 finais errados em 48 (o OCR perdia o último grupo e o penúltimo virava "final"). Tirado: sem Luhn, o final fica vazio.
- O número partido em 2 ou 3 linhas pelo OCR ("6362 9700 0045" e "7013") é juntado; o cartão torto é endireitado pela inclinação das letras e, quando nada confere, a posição que leu melhor é tentada girada 5° e 10° para cada lado; a medida da inclinação engana com mesa listrada, então as posições deitada e de cabeça para baixo são sempre tentadas também.
- Juntar grupos soltos montou números falsos que passavam no Luhn: um final errado no conjunto B (cartão borrado) e um "cartão" num canhoto da PagBank. Agora o número só vale em blocos inteiros do jeito do cartão (4 4 4 4, 4 6 5, 4 6 4, 4 4 4 4 3), sem outro número colado na mesma linha e com no máximo 2 letras trocadas: 0 errados nos três conjuntos.
- Cartão amarelo em mesa branca não era lido (o OCR corta claro e escuro uma vez só para a foto toda): passada em preto e branco pelo claro de cada pedaço da foto. Conjunto B de 31 para 45.

Tempo: 2,6 s (A) e 3,5 s (B) por foto no computador; numa foto sem cartão (comprovante grande) o leitor tenta todas as posições e leva até um minuto. O caminho comum (`Leitura.ler`) esconde o número de um cartão que confere no texto lido: nos 7 comprovantes recortados de 02/11 a leitura ficou igual à da 0.9.1 (valor 3 / 1 / 1 / 1 / 1; datas 4). `testes/offline.js`: 88 de 88 (4 novos: o Visa de teste com só os 6 campos; o Mastercard escuro de cabeça para baixo pela tela, sem nada guardado no aparelho nem no console; a máscara num texto e o comprovante intacto; o cartão pelo caminho comum com o número escondido no que fica guardado).

Não medido: cartão de verdade (relevo, holograma, reflexo do plástico, letra prateada ou dourada em relevo, número só no verso). O Marcelo testa no celular: "💳 Ler cartão (frente)" em Capturar.
## Resultado da 0.9.3 (a linha dos impostos no canhoto e o dígito trocado, pedido 33, medido em 02/11/2026, publicado em 11/11/2026)

Foto nova de 02/11 (fora do repositório): 7 papéis na mesma mesa clara, vários de lado ou de cabeça para baixo (3 cupons NFC-e e 4 canhotos). Medida inteira e também com cada papel recortado da mesma foto, como se fosse fotografado sozinho.

Duas correções, as duas para não mostrar valor errado:

1. **A linha dos impostos no canhoto.** Um cupom amassado, achado só pela metade de baixo, foi lido como canhoto; a regra que tira a linha dos tributos (0.8.1) estava só no leitor de cupom, e o do canhoto só olhava "TRIB", que no papel saiu "Triputacao". Agora o leitor de canhoto (`leitores/cartao.js`) ignora também a linha com "12.741", "Lei Fed", "Incid" e "aprox".
2. **O dígito trocado.** Num cupom recortado, duas leituras leram "VALOR A PAGAR 108,47" (o papel diz 108,42) e o app preenchia 108,47; a terceira leitura trazia 108,42 na linha do cartão. Quando outra leitura do mesmo papel traz, numa linha de total ou de pagamento, um valor que só difere num dígito do combinado, o app fica em dúvida e oferece os dois (`leitura/texto.js`, `decidirValor`; e no cupom, `leitores/nfce.js`, `aPagarDe`). Os valores conferidos por soma (da nota, dos produtos, do cupom) e os de arquivo continuam valendo sozinhos.

Valor: certo / em dúvida com o certo entre as opções / em dúvida / vazio / errado. Medido de novo por cima da 0.9.2 em 11/11, com os mesmos números (a 0.9.2 lê como a 0.8.1 nestas fotos).

| Conjunto | 0.8.1 | 0.9.3 |
|---|---|---|
| Foto de 7 papéis inteira: papéis achados | 4 de 7 | 4 de 7 |
| Foto de 7 papéis inteira: valor nos 4 achados | 1 / 1 / 1 / 1 / 0, com **a linha dos tributos oferecida como opção** | 1 / 1 / 0 / 2 / 0 |
| Os 7 papéis recortados: valor | 3 / 1 / 0 / 2 / **1 errado** (108,47) | 3 / 2 / 0 / 2 / **0** |
| `testes/offline.js` | 76 de 76 na 0.8.1, 88 de 88 na 0.9.2 (o canhoto inventado do teste novo saía com o valor dos tributos **preenchido**) | 89 de 89 |

**Não medido:** as 37, as 14 e as outras coleções ficaram no ambiente de trabalho anterior e não existem mais aqui. A regra do dígito pode passar algum papel de "certo" para "em dúvida com o certo entre as opções" (um toque a mais), nunca para errado. O dígito trocado só pode ser testado com foto (com texto de arquivo há uma leitura só), então não ganhou teste no `testes/offline.js`. O teste "página recarregada no meio da leitura" falhava às vezes nesta máquina, também na 0.8.1: olhava a pílula no mesmo instante do toque na aba, antes de o app mostrá-la; agora espera por ela (até meio segundo).

Ainda não resolvido nesta foto: na foto inteira, 3 dos 7 papéis não são achados (um cupom comprido de cabeça para baixo, um canhoto pequeno e um canhoto de lado) e um canhoto pequeno é juntado ao cupom vizinho; recortados, a via da PagBank girada (valor em letra grande) e o cupom amassado do delivery saem vazios. Recortar melhora muito: de 1 certo e 1 em dúvida-certo em 7 papéis para 3 e 2.

## Resultado da 0.9.4 (imagem da galeria e print do cartão virtual, pedido 34, 11/11/2026)

Botão "🖼️ Imagem ou print do cartão" (galeria, sem câmera) ao lado de "💳 Fotografar cartão". Medido em 24 prints de tela de celular de mentira (4 cartões de teste × modo claro e escuro × 3 jeitos de app mostrar: desenho do cartão com o número, lista de dados com número e CVV, número escondido "•••• 1234"), mais os conjuntos A e B de cartões físicos e os comprovantes de 02/11, antes (0.9.3) e depois.

| Conjunto | 0.9.3: final certo / errado | 0.9.4: final certo / errado |
|---|---|---|
| Prints com o número à mostra (16) | 12 / 0 | 13 / 0 |
| Prints com o número escondido (8) | 0 / 0 | 0 / 0 (de propósito, ver abaixo) |
| Prints: nome / validade / banco (24) | — | 24 / 24 / 24 (antes: 22 / 22 / 11) |
| Cartões A (48) | 47 / 0 | 47 / 0 |
| Cartões B (48) | 45 / 0 | 45 / 0 |
| Comprovantes de 02/11, sem cartão (8) | nenhum número | nenhum número |

O que mudou no leitor: a foto em pé tenta primeiro o texto em pé (o print é em pé, e só as posições de lado eram tentadas: dois prints escuros não liam nada); todas as quatro posições são tentadas quando a medida da inclinação não resolve; uma passada pelo "quão branco" é cada ponto, sem esticar o contraste (letra branca em cartão roxo ou laranja; esticar juntava o roxo com a letra num print escuro); `virtual` pelas palavras da tela ("temporário" → `'temporario'`, "virtual" → `'virtual'`); "Banco Inter" reconhecido.

Tentado e tirado (medido):

- **O final do número escondido** ("•••• •••• •••• 4444"): uma regra pegava o último bloco de 4 dígitos depois das bolinhas (que o OCR lê como "ece00", "coco", "0000"). Primeira versão: um "0000" (as bolinhas lidas de cabeça para baixo); depois, 2 finais errados em cartões físicos borrados e 1 num comprovante; restrita a telas que dizem "virtual" ou "temporário", ainda deu "1177" no lugar de "1111" num print, lido igual em duas leituras. Sem o número inteiro não há conferência: o final fica vazio e a tela pede "mostrar número" no app do banco antes do print, ou que a pessoa digite.
- **Corrigir um dígito pelo Luhn** (o "1" da letra do print lido como "7"): simulado em 200 mil números, a correção única acerta sempre quando o OCR errou um dígito, mas com dois errados dá um final errado em 18,5% das vezes, e não dá para saber quantos o OCR errou. Não entrou.
- Ler o print num tamanho menor (1000 e 700 de largura): quase igual (13 e 12 de 24).

Os 3 prints com o número à mostra que não saem: dois do cartão de teste "4111 1111 1111 1111" (na letra do print o "1" vira "7"; número que não existe em cartão de verdade) e um cartão roxo no modo escuro. Tempo: 9 s por print no computador (mais no celular); o print com o número escondido tenta todas as leituras antes de desistir. `testes/offline.js`: 90 de 90 (novo: um print com o número escondido dá validade, nome e "temporário" sem final; uma lista com o número inteiro dá o final conferido, sem o número nem o CVV no resultado).

Não medido: prints de apps de banco de verdade. O Marcelo testa: no app do banco, "mostrar número" no cartão virtual, print, e "🖼️ Imagem ou print do cartão" no leitor.

## Resultado da 0.9.5 (vários canhotos numa foto, `Leitura.lerVarios`, pedido 35, 19/11/2026)

Fotos novas das pastas de exemplos de 18 e 19/11 do Drive (fora do repositório; dados pessoais): uma mesa bege com 14 papéis (11 canhotos de 5 maquininhas, um recibo, um canhoto da mesma compra do recibo e um cupom NFC-e comprido), um cupom NFC-e segurado na mão e uma mesa rosa com 4 papéis (ticket de estacionamento com a via PagBank, cupom NFC-e, Cielo e Laranjinha). Mais a foto de 7 papéis e os 7 recortes de 02/11. Um canhoto da mesa bege tem o valor apagado demais até para ler a olho: conta como papel, sem nota de valor. Valor: certo / em dúvida com o certo entre as opções / em dúvida / vazio / errado.

| Conjunto | 0.9.4 | 0.9.5 |
|---|---|---|
| Mesa bege, 14 papéis: papéis achados | 4 | 12 |
| Mesa rosa, 4 papéis: papéis achados | 1 | 3 |
| Cupom na mão: papéis achados | 1 | 1 |
| As 3 fotos novas: valor | 2 / 1 / 0 / 2 / **1** ("R$ 3,00" num recibo de 300,00) | 6 / 2 / 0 / 8 / **0** |
| Foto de 7 papéis (02/11): papéis achados | 4 | 7 |
| Foto de 7 papéis: valor | 1 / 1 / 0 / 2 / 0 | 3 / 1 / 0 / 3 / 0 |
| 7 recortes de 02/11: valor | 3 / 2 / 0 / 2 / 0 | 2 / 3 / 0 / 2 / 0 |
| `testes/offline.js` | 90 | 91 de 91 |

O que mudou na busca dos papéis (`findPapers`, `leitura/foto.js`): a foto reduzida a 700 pontos (com 400, canhotos pequenos viravam manchas de poucos pontos); o papel pelo "quão branco" é cada ponto (o menor dos três canais) e não pelo claro e escuro: na mesa bege clara a mesa inteira virava um "papel" e os canhotos dentro dela sumiam; um papel só é descartado como mancha dentro de outro quando a moldura em volta dele é desse outro (o Cielo e o Laranjinha da mesa rosa caíam dentro do retângulo do ticket com o cupom e eram jogados fora); um bloco que não é retângulo (dois papéis tortos encostados) é afinado aos poucos até se partir em pedaços que não se sobrepõem (pedaços sobrepostos são o mesmo papel cortado por uma mão: o cupom na mão continua um papel só); caixa quase toda dentro de outra de tamanho parecido é o mesmo papel (a Rede saía duas vezes: o MoneyTRIO contaria a compra em dobro); pedaços do mesmo bloco, alinhados um embaixo do outro, colam de mais longe; "tem texto" conta as linhas também na vertical (um canhoto de lado sumia com a foto maior).

O que mudou na leitura: "Valor a Pagar R$ 276 49" (vírgula lida como espaço) dava 2,76 em três leituras e saía como valor, errado: agora vira 276,49 (`findMoney`, `leitura/texto.js`). Duas leituras da mesma imagem em tamanhos diferentes erram juntas (o canhoto de 52,00 lido 52,08 nas duas, com a foto de 7 papéis agora achando esse canhoto): o valor só fecha depois de uma leitura em preto e branco, que, lendo outro dígito, deixa o valor em dúvida (é o que fez um dos cupons passar de certo a "em dúvida com o certo entre as opções": um toque a mais, nunca errado); custa uma leitura a mais por papel. A autorização aceita letras e números ("AUTO:AB12CD", `leitores/cartao.js`).

Na `lerVarios` (`leitura/varios.js`): a data no futuro ou de mais de 5 anos atrás fica vazia (o "05/10/2020" e o "30/10/2026" da tela, em papéis não reconhecidos como canhoto); parcelas só no canhoto e só pela palavra "parcela" ou "à vista" (o "1,000 UN X" de um cupom dava 8 parcelas).

Tempo: 64 s para a foto de 14 papéis, 34 s para a de 4, 59 s para a de 7 (computador). Não resolvido: 2 dos 14 papéis da mesa bege não são achados (um Cielo com o papel acinzentado e um Getnet de impressão fraca) e dois canhotos encostados (InfinitePay e Stone) saem como um papel; na mesa rosa, o ticket de estacionamento e o cupom de uma loja, tortos e encostados, saem juntos; o final do cartão quase não sai nas fotos de longe (a linha "****1234" fica pequena demais); a loja de vários canhotos vem com o nome mal lido (confiança `media` ou `baixa`).

## Resultado da 0.9.6 (cupom e canhoto da mesma compra numa mesa de madeira, pedido 36, 20/11/2026)

Foto de 20/11 (fora do repositório): o cupom NFC-e de uma loja (27,60, 2 itens) e, encostado na ponta de baixo dele, o canhoto Rede/Getnet da mesma compra (27,60, Visa, crédito à vista, "AUT:K7M2PX"), numa mesa de madeira escura com um reflexo de luz no canto.

| Na `lerVarios` | 0.9.5 | 0.9.6 |
|---|---|---|
| Itens | 2 (o cupom e o canhoto juntos num item; o reflexo da mesa num item vazio) | 1 |
| Valor | 27,60, confiança alta | 27,60, confiança alta |
| Data, hora, CNPJ, bandeira, tipo | certos | certos |
| Autorização | o "Protocolo de autorização" da nota (15 dígitos), errada | vazia |

- Na tela (`testes/medir.js`, medido na 0.9.5): 2 papéis achados de 2 (um é o cupom com o canhoto, o outro o reflexo); valor 1 certo, 1 vazio, 0 errados. A 0.9.6 não mexe na leitura do valor nem na busca dos papéis.
- O cupom e o canhoto encostados saem como um papel só. Tentado: soltar blocos mais retangulares (afinar com o bloco até 85% cheio, em vez de 70%). Não soltou estes dois e partiu um recorte de 02/11 em 3; voltou para 70%. Como são a mesma compra, o valor sai certo e a compra conta uma vez.
- `leitores/cartao.js`: a autorização com letras e números ("AUT:K7M2PX") vale antes da só de números, e a só de números tem até 12 dígitos e nunca vem depois de "PROTOCOLO DE". Ficou vazia aqui porque o OCR não leu o "K7M2PX" com os dois-pontos.
- `leitura/varios.js`: item sem nada lido não entra na lista.
- `testes/offline.js`: 91 de 91.

## Resultado da 0.9.7 (ordem de serviço de oficina, pedido 37, 23/11/2026)

Duas fotos reais do dono (fora do repositório, com gabarito): a OS inteira (papel dobrado, perspectiva, sombra, o canhoto do cartão dobrado no canto, marca-texto no rodapé, carimbo sobre o texto, três linhas com R$ 0,00) e o canhoto Stone grampeado por cima do canto, de perto.

| OS inteira | 0.9.6 | 0.9.7 |
|---|---|---|
| Tipo descoberto | conta de restaurante | ordem de serviço de oficina |
| Valor | vazio, com 5 opções erradas (valores das linhas) | certo (rodapé, lido em 2 leituras) |
| Loja | errada (um pedaço do endereço) | certa |
| Serviços e peças | 0 de 17 | 17 de 17, soma dos serviços, das peças e da tabela conferida |
| Emissão, entrada, prazo, veículo, sistema | só a data | todos (o modelo do carro com uma letra a mais, da foto) |
| Tempo | 26 s | 32 s (3 releituras do rodapé) |

| Canhoto de perto | 0.9.6 | 0.9.7 |
|---|---|---|
| Tipo | comprovante de maquininha | ordem de serviço (a OS aparece atrás); valor pelo comprovante |
| Valor | certo | certo, com as parcelas |
| CNPJ | o "STONEID" do canhoto, inválido | vazio (só CNPJ com dígitos certos) |

Os conjuntos de fotos das etapas anteriores (27 papéis e 4 canhotos) não estavam mais na pasta de trabalho desta sessão (a pasta temporária foi limpa); a regressão foi medida pela suíte (`testes/offline.js`, que lê por OCR canhotos, cupons, contas, notificações e cartões de mentira) e pelo chat principal, que tem as pastas. `testes/offline.js`: **97 de 97** (eram 91): a OS de mentira (tipo descoberto, 18 campos, nada do cliente nem a placa, serviços com peça/tipo/posição, peças ligadas ao serviço, totais, valor fechado em 4x, lançamento), a OS sem rodapé com a conta errada (valor vazio com a tabela como opção, situação orçamento, aviso com as dicas) e a OS com o canhoto em outra foto (mesma compra).

## Resultado da 0.9.8 (mesas com vários papéis, pedido 38, 23/12/2026)

Fotos reais do dono, fora do repositório, com gabarito: 4 novas de 23/12 (duas mesas de madeira com 7 e 6 papéis, um cupom amassado de perto, três canhotos num granito preto; chegaram reduzidas pela conversa, 1659 x 2212), 6 antigas em tamanho original (3000 x 4000, da pasta de exemplos do Drive) e as 2 da ordem de serviço. O total do "depois" foi o mesmo em três rodadas (as duas primeiras antes dos últimos ajustes de texto); o tempo muda de uma rodada para outra com a carga da máquina.

| Valor, por papel lido (12 fotos) | 0.9.7 | 0.9.8 |
|---|---|---|
| Certo | 14 | 18 |
| Em dúvida, com o valor certo entre as opções | 5 | 8 |
| Em dúvida, sem o valor certo nas opções | 1 | 2 |
| Vazio | 22 | 12 |
| **Errado** | **0** | **0** |
| Data certa / vazia / errada | 10 / 16 / 3 | 12 / 13 / 2 |

| Foto | Papéis achados | Valor certo ou com a opção certa | Tempo |
|---|---|---|---|
| Granito, 3 canhotos (nova) | 5 → 3 (certo) | 2 → 2 (o do meio continua vazio: a linha do valor não sai na foto reduzida) | 48 → 39 s |
| Mesa de madeira, 7 papéis (nova) | 7 → 8 (achou o canhoto de impressão clara; o cupom amassado continua partido em dois) | 0 → 2 | 117 → 144 s |
| Mesa de madeira, 6 papéis (nova) | 6 → 6 | 3 → 4 | 74 → 76 s |
| Cupom amassado de perto (nova) | perguntava por 5 papéis → não pergunta | em dúvida antes e depois (as opções ficam a um dígito do certo) | 34 → 40 s |
| Mesa bege, 14 papéis (antiga) | 12 → 12 | 6 → 8 | 84 → 92 s |
| Mesa rosa (antiga) | 3 → 3 | 1 → 3 | 43 → 41 s |
| Cupom e canhoto encostados (antiga) | 2 → 1 (os dois encostados já saíam como um papel só, pendência antiga; o segundo "papel" da 0.9.7 era um pedaço da borda, sem nada lido) | 1 → 1 | 72 → 40 s |
| As outras 5 (canhoto amassado, cupom na mão, dois canhotos, as 2 da OS) | iguais | iguais | iguais (± 6 s) |

O que piorou, para ficar anotado: um pedaço de cupom que antes ficava vazio agora fica em dúvida com opções que não são o valor (o total de desconto, lido numa linha em que a palavra "desconto" não saiu); um canhoto que antes não era reconhecido agora mostra a data com um dígito trocado (fonte de pontinhos: "8" lido "6" nas três leituras). Nenhum valor errado. `testes/offline.js`: **101 de 101** (eram 97): o teste 19 desenha as três mesas de mentira (granito com pintas e um canhoto comprido, cupom com pedaços de papel na borda, canhoto pequeno de impressão clara numa foto de 3000 x 4000) e confere as regras de texto; rodado na 0.9.7, os quatro falham (caixa do canhoto comprido com 1306 de altura em vez de 374; 3 "papéis" e a pergunta na foto do cupom; 2 papéis em vez de 3 na foto grande; canhoto de letras faltando sem tipo, "VIA CLIENTE" torta como loja, desconto como opção de valor e a bandeira lida torta como grade de horários).

Regressão nas fotos antigas, medida pelo chat principal do Leitor OCR depois da publicação (23/12/2026), por `Leitura.lerVarios`: 7 fotos guardadas no Drive (a mesa de 7 papéis de 02/11, as três de 18 e 19/11, e as de 20 e 22/11), 30 papéis, todas em 1500 x 2000.

| Valor, por papel (7 fotos antigas) | 0.9.7 | 0.9.8 |
|---|---|---|
| Certo | 8 | 11 |
| Em dúvida, com o valor certo entre as opções | 5 | 5 |
| Em dúvida, sem o valor certo nas opções | 3 | 3 |
| Vazio | 14 | 11 |
| **Errado** | **0** | **0** |

Nenhum valor firme piorou. Um caso novo ficou anotado: num canhoto que antes ficava vazio, a 0.9.8 oferece uma opção absurda (o valor certo com um milhar colado na frente); ver `PENDENCIAS.md` 8.

## Resultado da 0.9.9 (opções de valor e data da compra, pedido 39, 24/12/2026)

Fotos reais do dono, fora do repositório, com gabarito: as 12 da 0.9.8 e a mesa de 7 papéis de 02/11 (a cópia de 1500 x 2000 que o chat principal guardou no Drive, onde apareceu a opção absurda): 13 fotos, 48 papéis achados. O "antes" foi medido de novo no mesmo dia e na mesma máquina que o "depois": a máquina estava mais lenta que na véspera e duas fotos oscilam com isso (ver o fim desta seção).

| Valor, por papel lido (13 fotos, 48 papéis) | 0.9.8 | 0.9.9 |
|---|---|---|
| Certo | 18 | 18 |
| Em dúvida, com o valor certo entre as opções | 11 | 11 |
| Em dúvida, sem o valor certo nas opções | 4 | 3 |
| Vazio | 15 | 16 |
| **Errado** | **0** | **0** |

| Data, nos 35 papéis com data no gabarito | 0.9.8 | 0.9.9 |
|---|---|---|
| Certa | 15 | 21 |
| Vazia | 18 | 13 |
| Errada | 2 | 1 |

| O que mudou | Papéis |
|---|---|
| Opção que enganava deixou de ser oferecida (o campo já ficava vazio) | 2: o total de desconto num pedaço de cupom e o valor com um milhar colado na frente |
| Data vazia que passou a sair certa, pela regra do ano | 4 (uma delas sem gabarito, conferida no olho) |
| Data vazia que passou a sair certa, pela linha relida de perto | 3 (uma delas sem gabarito, conferida no olho) |
| Data errada (ano passado) que passou a sair certa, pelo ano mais recente entre as leituras e a releitura | 1 |
| Valor firme que mudou | nenhum |
| Tempo das 13 fotos | 815 s → 858 s (5% a mais: a releitura da linha da data) |

A regra descartada, para ficar anotado: com cada releitura votando junto com as leituras, um canhoto que tinha a data certa (lida numa leitura só) passou a mostrar o dia com um dígito trocado, porque as três releituras leram o mesmo dígito errado. O total de datas "certas" não mostrou isso (a data errada existe em outro papel da mesma foto e a nota é por foto); apareceu conferindo no olho cada data que mudou. Daí a regra que ficou: a releitura confirma ou desempata, não troca.

O que continua: uma data errada (fonte de pontinhos, todas as leituras leem o mesmo dígito trocado: `PENDENCIAS.md` 6); 13 datas vazias, entre elas duas com o mês em letras (`PENDENCIAS.md` 10) e as de canhotos em que a linha da data não sai em leitura nenhuma. `testes/offline.js`: **106 de 106** (eram 101): o teste 20 confere as opções (o espaço sem "R$", o desconto, o número que continua), a regra do ano, o voto da releitura (confirma, desempata, não troca, preenche com duas iguais) e, na foto de três canhotos de mentira, que a linha da data de cada um é achada e relida.

Duas fotos que oscilam de uma rodada para outra **com a mesma versão** (a 0.9.8 medida na véspera e de novo no dia): no cupom e canhoto encostados, o valor saiu certo na véspera e em dúvida, com a opção certa, no dia; no cupom amassado de perto, a opção a um dígito do certo apareceu na véspera e não no dia. A primeira tem causa achada: a procura da posição certa para depois de 12 segundos sem ter chegado à posição certa (`PENDENCIAS.md` 9; consertado na 0.9.10, onde está a causa exata); a segunda não foi investigada (provavelmente os limites de tempo da leitura). Nenhuma das duas dá valor errado. Por isso a comparação desta seção é do mesmo dia.

Regressão nas fotos antigas, medida pelo chat principal do Leitor OCR depois da publicação (24/12/2026), por `Leitura.lerVarios`, nas mesmas 7 fotos da regressão da 0.9.8 (30 papéis, todas em 1500 x 2000): nenhum valor firme mudou (os 11 iguais); as opções ficaram iguais, menos a absurda (o valor com um milhar colado na frente), que deixou de ser oferecida; contagem informada: certo 11, em dúvida com o valor certo 5, em dúvida sem o valor certo 3, vazio 11, errado 0. Quatro papéis ganharam data, as quatro conferidas na foto; nenhuma data que já vinha mudou e nenhuma data errada nova.

## Resultado da 0.9.10 (procura da posição em aparelho lento, pedido 40, 24/12/2026)

As mesmas 13 fotos reais da 0.9.9 (48 papéis achados), no mesmo dia e nas mesmas condições (três pastas ao mesmo tempo, que deixam a máquina lenta, e a mesa de 02/11 sozinha). É nessa condição carregada que a foto do cupom e canhoto encostados oscila.

| | 0.9.9 | 0.9.10 |
|---|---|---|
| Valor certo | 18 | **19** |
| Em dúvida, com o valor certo entre as opções | 11 | 10 |
| Em dúvida, sem o valor certo | 3 | 3 |
| Vazio | 16 | 16 |
| Errado | 0 | **0** |
| Data certa / vazia / errada (35 conferidas) | 21 / 13 / 1 | 21 / 13 / 1 |
| Tempo das 13 fotos | 858 s | 761 s (oscilação da máquina: as pastas em que nada mudou também caíram) |

Um papel mudou, nos 48: o cupom e canhoto encostados. Antes, cinco leituras, a primeira de cabeça para baixo, o tipo trocado e o valor em dúvida com o certo entre as opções; agora, três leituras, todas na posição certa, e o valor certo, firme (53 s → 41 s nessa foto). Nenhum outro campo de nenhum outro papel mudou.

A primeira tentativa (limite valendo depois de duas posições) foi medida do mesmo jeito e deu exatamente os números da 0.9.9, com a mesma foto oscilando: serviu de segundo "antes" na mesma hora. Com um registro do que a procura fazia nessa foto (fora do repositório), a ordem era: de lado (0 palavras boas), de lado para o outro lado (0), de cabeça para baixo (5 a 10) e a certa (94); com a máquina carregada, as três primeiras passavam de 12 segundos.

A outra foto que oscila (o cupom amassado de perto) não mudou: as leituras dela já são todas na posição certa; a causa é outra (`PENDENCIAS.md` 5).

`testes/offline.js`: **108 de 108** (eram 106). O teste 21 faz o relógio do app andar 13 segundos a cada leitura do OCR e manda um canhoto de mentira de lado, junto de uma área clara sem texto (a primeira leitura pega a área clara, e a posição certa é a quarta que a procura tenta): na velocidade normal e no "aparelho lento" o canhoto tem de ser lido na mesma posição, com a hora certa; o valor, no aparelho lento, pode sair certo ou vazio, nunca outro. Gravado vermelho antes do conserto, em duas versões (a primeira, com a posição certa em segundo lugar, passou com a tentativa descartada; a segunda só passa com as quatro posições).

Regressão nas fotos antigas, medida pelo chat principal do Leitor OCR depois da publicação (24/12/2026), por `Leitura.lerVarios`, nas mesmas 7 fotos das regressões anteriores (30 papéis, todas em 1500 x 2000), a 0.9.9 contra a 0.9.10: contagens iguais (certo 11, em dúvida com o valor certo 5, em dúvida sem o valor certo 3, vazio 11, errado 0); datas iguais (16 preenchidas, nenhuma errada; aqui estava anotado 17, erro de soma corrigido pelo chat principal em 24/12/2026: a conta certa é 12 → 16 da 0.9.8 para a 0.9.9, e 16 na 0.9.10); nenhum valor firme mudou. Um papel mudou: continua em dúvida com o valor certo entre as opções, mas ganhou uma terceira opção, errada (um número de dois dígitos sem centavos). **É oscilação, não efeito da mudança**: o chat principal rodou essa foto sozinha três vezes em cada versão, alternando, e as duas versões dão as mesmas três opções nas três rodadas; foi na rodada em lote que a 0.9.9 não mostrou a opção. Ou seja, a mesma versão mostra ou não mostra a opção conforme a carga da máquina (os limites de tempo decidem quantas leituras o papel recebe). Nas 13 fotos desta seção nenhum papel ganhou opção. Uma diferença ficou estável nessas rodadas sozinhas: nesse papel (um cupom de estacionamento comprido, numa mesa de quatro papéis) a 0.9.9 faz cinco leituras e a 0.9.10 quatro, sem a de contraste forte, com as mesmas posições e as mesmas opções. Explicação provável, pelo código (não confirmada nesse papel): quando a procura da posição roda e não acha posição melhor, o tempo dela conta no limite de 20 segundos das leituras extras; a 0.9.10 pode gastar mais tempo na procura (vai até a quarta posição), e sobra menos para a leitura extra. Nas 13 fotos desta seção nenhum papel perdeu leitura por isso (as leituras de 46 dos 48 papéis ficaram iguais em número e posição; mudaram a foto consertada e um papel que ganhou uma leitura). Fica em `PENDENCIAS.md` 12 (resolvido na 0.9.11: seção seguinte).

## Resultado da 0.9.11 (a leitura não olha mais o relógio, pedido 41, 24/12/2026)

As mesmas 13 fotos reais da 0.9.10 (48 papéis achados), no mesmo dia e nas mesmas condições (três pastas ao mesmo tempo e a mesa de 02/11 sozinha). Cada versão foi medida duas vezes: na velocidade da máquina ("rápido") e com o relógio do app andando 13 segundos a cada passada do OCR ("lento", o mesmo truque do teste 21; a máquina trabalha igual, só o app acha que demorou).

| | 0.9.10 rápido | 0.9.10 lento | 0.9.11 rápido | 0.9.11 lento |
|---|---|---|---|---|
| Valor certo | 19 | 13 | 19 | **19** |
| Em dúvida, com o valor certo entre as opções | 10 | 12 | 10 | 10 |
| Em dúvida, sem o valor certo | 3 | 2 | 3 | 3 |
| Vazio | 16 | 21 | 16 | **16** |
| Errado | 0 | 0 | 0 | **0** |
| Data certa / vazia / errada (35 conferidas) | 21 / 13 / 1 | 19 / 14 / 2 | 21 / 13 / 1 | 21 / 13 / 1 |
| Loja certa (25 conferidas) | 8 | 4 | 8 | 8 |
| Leituras por papel | 4,2 | 2,4 | 4,3 | 4,3 |
| Passadas do OCR nas 13 fotos | não contadas | 538 | 660 | 660 |

**No aparelho rápido nada mudou**: nenhum campo de nenhum dos 48 papéis (valor, opções, data, loja, tipo). Três papéis receberam mais leituras (3 → 5, 3 → 4 e 5 → 7), sem mudar o resultado.

**No aparelho lento** a 0.9.11 dá exatamente a resposta do rápido: os mesmos campos nos 48 papéis, as mesmas leituras (posição, tipo e tamanho) e a mesma conta de passadas do OCR em cada foto. Contra a 0.9.10 lenta, 24 papéis mudaram algum campo. No valor: oito ganharam o valor certo, firme (sete estavam em dúvida com o certo entre as opções, um estava vazio); três vazios passaram a oferecer o valor certo e um passou a oferecer só uma opção errada (o cupom amassado de perto, `PENDENCIAS.md` 5, igual ao rápido); e dois que saíam com o valor certo preenchido ficaram em dúvida, com o certo entre as opções, como no rápido: são os dois em que o lento preenchia sem a leitura de conferência. Duas datas a mais certas e uma errada a menos; loja certa de 4 para 8.

**Custo no aparelho lento**: ele faz as mesmas 660 passadas do rápido, em vez de 538 (parava no meio): 23% a mais de trabalho de leitura nessas fotos. A conta que vale é a de passadas: o tempo da máquina oscila demais de uma rodada para outra para servir de medida (a mesma 0.9.10 lenta levou 475 s numa rodada e 572 s em outra; a 0.9.11 rápida, 800 s, e uma rodada intermediária com as mesmas 660 passadas, 650 s).

O caminho até aqui, medido passo a passo no mesmo dia:

1. Só as leituras de conferência sem relógio (a procura ainda com o limite de 12 segundos): rápido e lento já deram os mesmos campos nos 48 papéis, mas o lento fazia 632 passadas em vez de 660 (a procura parava antes em quatro fotos, sem mudar nenhum resultado nessas fotos), e um pedaço de cupom ganhou uma opção de valor errada, vinda da leitura em preto e branco, que agora é sempre feita (em dúvida sem o valor certo 3 → 4).
2. Um canhoto de mentira fotografado na diagonal (35°) mostrou que o limite da procura também muda o resultado: a posição certa é a quinta tentada, o lento parava na quarta e o papel ficava sem leitura (7 passadas contra 13). A procura ficou sem relógio.
3. O mesmo canhoto de mentira, com um valor que começa com 5, saiu com o valor errado e preenchido ("R$58,40" lido certo e mostrado "R$ 8,40"): conserto (a) do item 40. Nas fotos reais não mudou nada, porque nenhum papel conferido tem valor começando com 5.
4. A linha "des... no cartão" tirou a opção errada do passo 1 (em dúvida sem o valor certo 4 → 3).

`testes/offline.js`: **114 de 114** (eram 108). Teste 21: o aparelho lento faz as mesmas leituras do rápido, com a em preto e branco, e chega ao mesmo valor; e o canhoto na diagonal sai igual nos dois, com a mesma conta de passadas do OCR. Teste 12: o canhoto na diagonal com "R$58,40". Teste 20: o "R$" colado num 5 (e "R5", "RS", "R$S" e "H$" continuam valendo como "R$" mal lido) e o total de desconto com a palavra e dois dígitos trocados. Todos gravados vermelhos antes do conserto.

Regressão nas fotos antigas, medida pelo chat principal do Leitor OCR depois da publicação (24/12/2026), por `Leitura.lerVarios`, nas mesmas 7 fotos das regressões anteriores (30 papéis, todas em 1500 x 2000), a 0.9.10 contra a 0.9.11: **nenhum papel mudou** (valor, opções, data e confiança iguais nos 30). Contagens: certo 11, em dúvida com o valor certo 5, em dúvida sem o valor certo 3, vazio 11, errado 0; 16 datas preenchidas, nenhuma errada. O cupom de estacionamento da regressão da 0.9.10, lido sozinho, voltou a fazer cinco leituras na 0.9.11 (como na 0.9.9), com as mesmas opções: era o limite de tempo que tirava a quinta.

## Resultado da 0.9.12 (mês em letras, código sem relógio e nome da loja, pedido 42, 24/12/2026)

As mesmas 13 fotos reais (48 papéis achados), no mesmo dia e nas mesmas condições da 0.9.11 (três pastas ao mesmo tempo e a mesa de 02/11 sozinha). A 0.9.11 foi medida de novo antes de mexer e deu, papel por papel, a mesma resposta da medição anterior (a leitura não olha mais o relógio: a mesma foto dá a mesma resposta).

| | 0.9.11 | 0.9.12 |
|---|---|---|
| Valor certo | 19 | 19 |
| Em dúvida, com o valor certo entre as opções | 10 | 10 |
| Em dúvida, sem o valor certo | 3 | 3 |
| Vazio | 16 | 16 |
| Errado | 0 | **0** |
| Data certa / vazia / errada (35 conferidas) | 21 / 13 / 1 | **22** / 12 / 1 |
| Loja certa (25 conferidas) | 8 | **10** |
| Leituras por papel | 4,3 | 4,3 |
| Passadas do OCR nas 13 fotos | 660 | 660 |
| Tentativas de ler código (até 4 por papel) | 186 | 186 |
| Códigos lidos | 2 | 2 |

**O que mudou, campo por campo** (os 48 papéis comparados, todos os campos, as opções de valor, o tipo e a conta de papéis): 12 papéis mudaram um campo, e só um campo. Nenhum valor, nenhuma opção de valor e nenhum tipo mudou.

- **Data** (1 papel): o canhoto com o mês em letras, lido com a primeira letra trocada nas leituras e nas releituras, passou de vazio para a data certa.
- **Loja** (11 papéis): dois passaram a sair com o nome certo (num o rótulo "OPERAÇÃO" ganhava; no outro, uma linha embaralhada com "SA"); três saíram mais limpos ou mais completos (dois sem a letra solta da borda, um com a razão social inteira, que antes saía só com a metade de baixo); e em seis o nome era ilegível e continua ilegível (trocou uma linha embaralhada por outra). Nenhum nome que saía certo deixou de sair.

**QR code e código de barras**: na velocidade da máquina nada mudou (186 tentativas e os mesmos 2 códigos). Com o relógio do app andando 3 segundos a cada tentativa (o "aparelho lento" do teste 21 para os códigos), nas duas fotos reais que têm QR code: a 0.9.11 fazia 8 tentativas por foto (uma por papel e parava) e a 0.9.12 faz 29 (quatro por papel, menos no papel em que o código sai na primeira); os códigos lidos são os mesmos, porque nos dois papéis o código sai na primeira tentativa. O ganho é para o código que só sai na segunda, terceira ou quarta tentativa (o jeito do QR code pelo segundo leitor, a foto menor, o código de barras impresso de pé): o aparelho lento agora chega lá. Custo: até três tentativas a mais por papel sem código; na máquina de medição cada tentativa leva perto de 0,1 segundo.

`testes/offline.js`: **119 de 119** (eram 114). Teste 20: a data com o mês em letras (inteiro, com uma letra trocada, com traço; e os casos que ficam sem data: duas letras trocadas, mês que serve para dois, separado por pontos), a foto de um canhoto com o mês em letras, a conta de releituras da linha da data (só ela, não a do CNPJ) e o nome da loja (ruído com "SA" e "ME", "OPERAÇÃO", vendedor, razão social em duas linhas, letra solta da borda). Teste 21: o código que só sai na quarta tentativa, com cada tentativa levando 3 segundos. Todos gravados vermelhos antes do conserto.

Regressão nas fotos antigas, medida pelo chat principal do Leitor OCR depois da publicação (24/12/2026), por `Leitura.lerVarios`, nas mesmas 7 fotos das regressões anteriores (30 papéis, 27 com valor legível no gabarito), 0.9.11 → 0.9.12, sem o leitor neural: valor certo 10 → 10; em dúvida com o certo entre as opções 5 → 5; sem o certo ou vazio 12 → 12; errado 0 → 0; nenhuma opção de valor mudou. Datas preenchidas 16 → 18 (as duas novas com o mês em letras; uma delas não deu para conferir na foto). Loja: 4 papéis mudaram, todos para melhor, e nenhum nome que saía certo deixou de sair. Ao todo, 6 papéis mudaram algum campo. (0.9.10 → 0.9.11, repetida no mesmo dia: 0 papéis mudaram.)

## Resultado da 0.9.13 (segundo leitor, neural, no aparelho; pedido 43, 24/12/2026)

As 7 fotos guardadas pela sessão do Opus (a mesa de 7 papéis de 02/11, a mesa bege de 14 papéis, o cupom na mão, a mesa rosa, o chocolate, a foto de dois canhotos e a do canhoto amassado; 1500 x 2000), pela `Leitura.lerVarios`, no mesmo dia. Gabarito com os 27 papéis de valor legível (um canhoto da mesa bege tem o valor ilegível na foto e fica fora da conta).

| | 0.9.12 | 0.9.13 |
|---|---|---|
| Valor certo | 10 | **15** |
| Em dúvida, com o valor certo entre as opções | 5 | 4 |
| Sem o valor certo, ou vazio | 12 | 8 |
| Errado | 0 | **0** |
| Datas preenchidas | 18 (1 errada) | **23 (0 erradas conhecidas)** |

Os cinco valores que passaram a fechar, todos conferidos: o canhoto amassado, um ticket de estacionamento, uma nota de hortifrúti (antes em dúvida entre dois valores com um dígito de diferença) e dois canhotos de maquininha. Entre as opções apareceu o valor certo de mais três canhotos. Datas: a única data errada conhecida (um canhoto da mesa bege, com o dia trocado) agora sai certa, e mais cinco papéis ganharam data (um deles ainda não conferido na foto). Lojas: 21 papéis mudaram o nome; a maioria saiu mais limpa ou certa (seis que antes vinham com letras trocadas ou lixo), mas três trocaram um nome errado por outro errado (uma frase do papel no lugar da loja); a leitura neural é a mais confiante e passa a ser a escolhida para os outros campos em vários papéis. Tempo total das 7 fotos: cerca de 300 → 480 segundos neste computador (60% a mais).

**Medido depois nas 13 fotos reais da sessão do motor** (48 papéis, as mesmas das medições da 0.9.8 à 0.9.12; 24/12/2026, pela conversa do motor, com a 0.9.13 publicada):

| | 0.9.12 | 0.9.13 |
|---|---|---|
| Valor certo | 19 | **28** |
| Em dúvida, com o valor certo entre as opções | 10 | 4 |
| Em dúvida, sem o valor certo | 3 | 4 |
| Vazio | 16 | 10 |
| **Errado** | 0 | **2** |
| Datas certas (dos 35 papéis com data no gabarito) | 22 | 26 |
| Datas erradas | 1 | 1 |
| Lojas certas (dos 25 papéis com loja no gabarito) | 8 a 10 | 13 |

Tempo das 13 fotos: 583 a 790 segundos (três rodadas da 0.9.12) → 848. **Os 2 valores errados** quebram a regra principal (vazio é melhor que errado) e têm a mesma causa, que não é das duas regras novas do `decidirValor`: duas leituras do Tesseract da mesma imagem (tamanhos 1000 e 1400) concordam num valor errado, a em preto e branco não lê valor, e o laço do `readPaper` para ("valor fechado") sem fazer a leitura de contraste forte ('faixa'). Na 0.9.12 esses dois papéis ficavam em dúvida ou vazios porque a 'faixa' era feita cedo, pelo ramo do papel recortado sem tipo, e trazia o vizinho de um dígito; com a leitura neural antes do laço, o tipo sai na hora e esse ramo não roda. Nos dois, a leitura neural **não confirma** o valor (não tem candidato). Dos 30 valores preenchidos: 26 certos com o primeiro candidato da neural igual ao valor, 1 certo com a neural dizendo outro, 1 da ordem de serviço, e os 2 errados, os únicos sem candidato da neural. Conserto: `PENDENCIAS.md` 14.

**Um conserto que os testes acharam**: a releitura de perto da linha da data (`lerDataDePerto`, item 38) escolhe a leitura com mais palavras boas para achar a linha; a leitura neural, a mais confiante, passava a ser a escolhida, mas ela não traz a posição de cada palavra, e a releitura não acontecia (nos três canhotos de mentira do teste 20, nenhuma releitura). Ela agora escolhe só entre as leituras do Tesseract.

`testes/offline.js`: **120 de 120** (eram 119). Teste 2b novo (o leitor neural guardado lê sem internet um canhoto de mentira desenhado no teste); o teste 2 passa a esperar quatro partes em Ajustes → Guardar tudo.

## Resultado da 0.9.14 (chaves de IA no cofre, cabeçalho de segurança, cópias dos mestres e manifesto; pedido 44, 24/12/2026)

As regras de leitura não mudaram (item 43). Para provar, as 13 fotos reais (48 papéis) foram medidas na 0.9.13 publicada e na 0.9.14, no mesmo dia: **nenhum papel mudou em nenhum campo** (valor, opções, data, loja, tipo).

| | 0.9.13 | 0.9.14 |
|---|---|---|
| Valor certo | 28 | 28 |
| Em dúvida, com o valor certo entre as opções | 4 | 4 |
| Em dúvida, sem o valor certo | 4 | 4 |
| Vazio | 10 | 10 |
| Errado | 2 | 2 (os mesmos; conserto na `PENDENCIAS.md` 14) |
| Datas certas / erradas | 26 / 1 | 26 / 1 |
| Lojas certas | 13 | 13 |

Tempo das 13 fotos: 848 → 875 segundos (as duas rodadas dividiram a máquina com outras tarefas; é variação, não custo).

**Nas 7 fotos da outra conversa** (27 papéis com valor no gabarito; medição dela, 24/12/2026), 0.9.13 → 0.9.14: também nenhum papel mudou em nenhum campo. Valor certo 15 → 15; em dúvida com o valor certo entre as opções 4 → 4; em dúvida sem o certo ou vazio 8 → 8; errado 0 → 0. Para quem mede com roteiro próprio dentro da página: o cabeçalho de segurança barra `fetch('data:...')`; o arquivo da foto se monta com `atob` + `Blob` (o `testes/medir.js` não usa isso e não precisou mudar).

`testes/offline.js`: **143 de 143** (eram 120). Teste 14 refeito para o cofre (a chave só sai do cofre, com PIN; "Agora não"; chave de versão antiga; apagar; cópia antiga em texto aberto, com aviso e botão; o quadro acompanha o cofre; falha que não é de PIN). Teste 22 novo (cópias dos mestres iguais byte a byte; tela sem script dentro; cabeçalho de segurança sem nenhuma recusa em toda a bateria, script injetado que não roda, pedido para fora que não sai; navegador que não conhece a permissão de WebAssembly; manifesto no contrato e igual ao código).

## Resultado da 0.9.15 (sem o neural confirmar, a leitura de contraste forte não é pulada; pedido 45, 24/12/2026)

As 13 fotos reais (48 papéis), medidas no mesmo dia na 0.9.14 (que lê igual à 0.9.13) e na 0.9.15:

| | 0.9.12 | 0.9.13 e 0.9.14 | 0.9.15 |
|---|---|---|---|
| Valor certo | 19 | 28 | **28** |
| Em dúvida, com o valor certo entre as opções | 10 | 4 | 5 |
| Em dúvida, sem o valor certo | 3 | 4 | 4 |
| Vazio | 16 | 10 | 11 |
| **Errado** | 0 | 2 | **0** |
| Datas certas / erradas | 22 / 1 | 26 / 1 | 26 / 1 |
| Lojas certas | 8 a 10 | 13 | 13 |

Da 0.9.14 para a 0.9.15 mudaram **só os dois papéis errados**: um voltou a ficar em dúvida com o valor certo entre as opções, o outro voltou a ficar vazio. Nenhum outro papel mudou em nenhum campo. A leitura a mais foi feita em 3 papéis (os dois errados e um certo, que continuou certo). Tempo das 13 fotos: 875 → 944 segundos, com a máquina dividida com a bateria de testes nas duas rodadas (é mais variação que custo: são 3 leituras a mais em 48 papéis).

**Nas 7 fotos da outra conversa** (30 papéis, 27 com valor no gabarito; medição dela, 24/12/2026), 0.9.13 → 0.9.15: **nenhum papel mudou em nenhum campo** (0 de 30). Valor certo 15 → 15; em dúvida com o valor certo entre as opções 4 → 4; em dúvida sem o certo ou vazio 8 → 8; errado 0 → 0; datas preenchidas 23 → 23; lojas iguais. O conserto não custou nenhum acerto nos dois conjuntos de fotos.

`testes/offline.js`: **147 de 147** (eram 143). Teste 21: com o leitor neural trocado por um dublê, a leitura de contraste forte é feita quando ele não leu valor nenhum e quando leu outro valor, continua dispensada quando ele leu o mesmo valor, e sem leitor neural fica como antes.

## Resultado da 0.9.16 (o leitor neural desiste de vez quando o navegador recusa, 24/12/2026)

Nenhuma regra de leitura mudou: só o que acontece num navegador que não roda o leitor neural. Nas 7 fotos da sessão do Opus, 0.9.15 × 0.9.16: nenhum papel mudou em nenhum campo (valor certo 15 → 15, errado 0 → 0). Observação sobre os testes: a verificação da faixa de versão nova (teste 10) depende de a versão nova chegar enquanto o exemplo ainda está sendo lido; em duas rodadas inteiras ela falhou e em outras três, com o mesmo código, passou. Rodada só, ela passa nas duas versões: é corrida de tempo do teste, não do app. `testes/offline.js`, teste 22: no navegador antigo simulado, mais duas leituras não tentam montar o leitor neural de novo (era uma tentativa por papel). `testes/offline.js`: **148 de 148**.

## Resultado da 0.9.17 (aparelho sem espaço lê a foto assim mesmo; teste da faixa de versão nova sem corrida de tempo; pedido 46, 24/12/2026)

Nenhuma regra de leitura mudou (`sw.js` e um aviso da tela), por isso as fotos reais não foram medidas de novo.

**Aparelho sem espaço** (item 46), com um canhoto de mentira e o limite de espaço do site igual ao que já estava em uso:

| | 0.9.16 | 0.9.17 |
|---|---|---|
| Primeira leitura de foto, com internet | "Não consegui ler. Tente de novo." | Valor lido certo |
| "Guardar tudo" em Ajustes | "Não consegui guardar tudo. Confira a internet..." | "Falta espaço neste aparelho para guardar tudo. Com internet, o app lê do mesmo jeito." |

**Teste 10 (faixa de versão nova)**, que falhava de vez em quando nas duas conversas. A causa, medida passo a passo: o teste precisava que a versão nova assumisse enquanto o app baixava as partes pesadas pela primeira vez; nessa hora o navegador às vezes deixa a versão nova instalada, esperando, por mais de um minuto, e a faixa não aparece dentro do prazo do teste. O app se recupera sozinho: em todas as falhas, a troca seguinte de versão mostrou a faixa e "Atualizar" recarregou. Com a máquina ocupada por uma medição de fotos, o teste antigo falhou 3 vezes em 11 voltas. O teste novo segura a leitura num portão até a versão nova assumir, confere que a faixa **não** aparece enquanto lê, solta a leitura e confere que a faixa aparece no fim: 12 de 12 com a mesma máquina ocupada. Prova de que o teste pega: com dois erros plantados no app (a faixa no meio da leitura; a faixa adiada que não volta), ele falha nos dois.

`testes/offline.js`: **150 de 150** (eram 148). Teste 10b novo, com duas verificações: aparelho sem espaço lê a foto; "Guardar tudo" diz que faltou espaço.

## Resultado da 0.9.18 (pedido de entrega: valor pela soma do pedido, loja pelo cabeçalho; pedido 47, 28/12/2026)

As duas fotos novas (o mesmo papel, uma com a mão esticando e outra sem), 0.9.17 × 0.9.18:

| | 0.9.17 | 0.9.18 |
|---|---|---|
| Valor | errado nas 2 (o total dos itens, "confirmado em 2 leituras") | certo nas 2 ("Valor conferido pela soma do pedido") |
| Data e hora | certas nas 2 | certas nas 2 |
| Loja | errada nas 2 (uma linha diferente em cada foto) | certa nas 2 |
| As duas fotos dão o mesmo resultado | só no valor (errado) e na data | em tudo: valor, data, hora e loja, letra por letra |
| Campos com nome, telefone, endereço ou CPF do cliente | nenhum | nenhum |
| Leituras por foto | 4 e 5 | 5 e 6 (uma a mais, só do cabeçalho) |

Nas 13 fotos antigas (48 papéis), 0.9.17 × 0.9.18: nenhum dos 48 papéis mudou em nada (valor, opções de valor, data, loja e tipo iguais). Valor: 28 certos, 9 em dúvida, 11 vazios e nenhum errado, nas duas versões. Tempo total das 13 fotos: 933 s → 937 s.

`testes/offline.js`: **161 de 161, "Tudo certo"** (eram 150). Teste 23 novo, com 11 verificações: três numa foto de mentira (valor pago e não o total dos itens; loja acima da tarja preta, lida de perto pelo leitor neural; nada do cliente nos campos) e oito nas regras de texto (quando o valor vale e quando fica vazio com opções; valor errado nunca sai como certo: sete casos; a loja e o cabeçalho; nada do cliente vira loja nem CNPJ; cupom fiscal e recibo de balcão continuam como eram; a leitura de perto do cabeçalho e o corte dela). Gravado vermelho antes do código, em quatro commits: o do pedido, o do cabeçalho de perto, o do recibo de balcão e o dos achados da revisão independente. Prova de que pega: com dois erros plantados na primeira versão do leitor (sem a leitura de perto do cabeçalho; soma que aceita qualquer leitura), falha nos dois; e com outros dois plantados no código final (valor aceito só com a soma fechando, sem a segunda leitura de acordo; leitura de perto sem o corte nas linhas do cabeçalho), falha nos dois também.

## Resultado da 0.9.19 (tipo do papel pelas marcas próprias, total da nota em folha, datas, rótulo que não é a loja; pedido 48, 01/01/2027)

Medição com leitura de verdade (navegador, as mesmas fotos, fora do repositório), 0.9.18 × 0.9.19. Só contagens.

**Dois lotes de papéis guardados pelo dono no Duet** (66 fotos: 35 de 31/12 e 31 de 01/01; 32 de saúde e 34 de outros assuntos):

| | 0.9.18 | 0.9.19 |
|---|---|---|
| Tipo do papel certo | 28 de 66 | **55 de 66** |
| Tipo errado (um papel tomado por outro) | 33 | 5 |
| Tipo não reconhecido (fica em texto livre) | 5 | 6 |
| Valor certo no campo (21 papéis com valor julgado) | 6 | **11** |
| Valor em dúvida, com o certo entre as opções | 2 | 4 |
| Valor vazio | 13 | 6 |
| Valor errado no campo | 0 | **0** |
| Papel sem valor que mostrou valor (42 papéis) | 0 | 0 |
| Data certa | 21 | 26 |
| Data errada | 4 | 3 |
| Data vazia | 19 | 15 |
| Data mostrada em papel que não tem data do papel (era a de nascimento) | 2 | 0 |
| Pergunta "são vários papéis?" para uma folha só | 42 de 66 | 42 de 66 |
| Tempo total | 1.636 s | 1.418 s |

Por lote: tipo certo 15 → 29 de 35 (31/12) e 13 → 26 de 31 (01/01). Nenhum papel piorou no tipo nem na data. No valor, um papel perdeu a opção que tinha: era lido, por engano, como conta de restaurante (que oferecia o valor certo entre as opções) e agora sai como texto livre, que não tem campo de valor.

**Fotos antigas** (15 fotos, 50 papéis):

| | 0.9.18 | 0.9.19 |
|---|---|---|
| Valor: certo / em dúvida / vazio / errado | 30 / 9 / 11 / 0 | 30 / 9 / 11 / 0 |
| Data: certa / errada / vazia | 28 / 1 / 8 | 28 / 1 / 8 |
| Loja: certa / errada | 15 / 12 | 15 / 12 |
| Tempo total | 977 s | 1.005 s |

Dos 50 papéis, 6 mudaram em alguma coisa, nenhum no valor nem na data: um canhoto passou a sair como cupom (valor vazio nos dois, uma opção a mais); quatro canhotos mudaram o nome da loja (fora do gabarito, ou errado antes e depois; item 48 e pendência 26); um papel sem tipo ganhou uma leitura a mais.

**O que a primeira medição desta versão pegou, antes de publicar** (e que os testes de texto não pegavam): um cupom das fotos antigas ficou em texto livre (a ordem das leituras, item 48); uma nota de serviço de dois anos atrás passou a mostrar a data com o ano atual (o ano mal lido numa leitura); três canhotos trocaram o nome do programa da maquininha por sujeira. Os dois primeiros foram consertados e medidos de novo; o terceiro ficou na pendência 26.

Testes: `node testes/tipo-do-papel.js` **40 de 40**; `node testes/campos-do-papel.js` **41 de 41** (os dois novos, sem navegador, com papéis inventados); `node testes/offline.js` **161 de 161, "Tudo certo"**; `node testes/arquitetura.js --codigo-estrito` sem diferença. Nos papéis já medidos (116), refeitos só com as regras de texto: a regra do ano muda uma data só (a da nota, que fica certa).

Revisão independente (uma, em outro modelo, com os testes verdes): 15 achados; 14 reproduzidos e consertados, cada um com teste escrito antes (29 testes); 1 incerto resolvido mantendo o comportamento de antes (na nota de serviço com imposto retido vale o valor líquido). Três consertos pequenos vieram depois da revisão, achados pela medição: o nome da maquininha com sujeira (com teste), o ano da data (com teste) e a leitura "como fotografado" do papel recortado (sem teste automático; pendência 26).

## Resultado da 0.9.20 (folha que ocupa a imagem inteira lida inteira com "É um papel só"; marca de canhoto lida por engano; pedido 49, 01/01/2027)

Medição com leitura de verdade (navegador, as mesmas fotos, fora do repositório), 0.9.19 × 0.9.20. Só contagens. Na medição a pergunta "são vários papéis?" é respondida como o dono responderia: "É um papel só" nas fotos de uma folha, "ler separados" nas mesas com vários canhotos.

**Dois lotes de papéis guardados pelo dono no Duet** (66 fotos: 35 de 31/12 e 31 de 01/01):

| | 0.9.19 | 0.9.20 |
|---|---|---|
| Pergunta "são vários papéis?" para uma folha só | 42 de 66 | 42 de 66 |
| Dessas, lidas pela folha inteira depois de "É um papel só" | 0 | **31** |
| Tipo do papel certo | 55 de 66 | 55 de 66 |
| Tipo errado / não reconhecido | 5 / 6 | 5 / 6 |
| Valor certo no campo (21 papéis com valor julgado) | 11 | 11 |
| Valor em dúvida, com o certo entre as opções | 4 | 3 |
| Valor vazio | 6 | 7 |
| Valor errado no campo | 0 | **0** |
| Papel sem valor que mostrou valor (42 papéis) | 0 | 0 |
| Data certa | 26 | **28** |
| Data errada | 3 | 3 |
| Data vazia | 15 | 13 |
| Tempo total | 1.418 s | 1.442 s |

**A pergunta continua aparecendo nas mesmas 42 fotos.** A versão que deixava de perguntar (42 → 11) não foi publicada: a revisão independente mostrou que ela juntava vários canhotos que ocupam a foto, e uma compra sumia (item 49). O ganho que ficou é na leitura depois da resposta: duas datas que ficavam vazias agora saem certas (a folha lida inteira tem a linha da data, que o recorte deixava de fora). **Uma piora**: uma nota em folha inteira perdeu a opção de valor que tinha (o valor certo aparecia numa leitura só; agora o rótulo do total sai mal lido nessa leitura e o número não vira opção). O campo já ficava vazio antes e continua vazio: nenhum valor errado. O tempo foi medido com a bateria de testes rodando na mesma máquina: não dá para afirmar diferença.

As 11 fotos em que a pergunta aparece e a foto não ganha a caixa da folha: fotos de verdade com a mesa em volta e mais de um bloco claro, documentos digitais em forma de cartões (dois blocos soltos ou mais), uma folha com só dois lados claros e uma com quatro blocos pequenos soltos. Nessas, "É um papel só" lê pelo recorte do papel, como antes.

**Fotos antigas** (15 fotos, 50 papéis):

| | 0.9.19 | 0.9.20 |
|---|---|---|
| Valor: certo / em dúvida / vazio / errado | 30 / 9 / 11 / 0 | 30 / 9 / 11 / 0 |
| Data: certa / errada / vazia | 28 / 1 / 8 | 28 / 1 / 8 |
| Loja: certa / errada | 15 / 12 | 15 / 12 |
| Papéis que mudaram em algum campo, nas opções ou no tipo | | **0 de 50** |
| Fotos em que a pergunta aparece | as mesmas | as mesmas |
| Tempo total | 1.005 s | 1.096 s |

Nenhum dos 50 papéis mudou. O tempo foi medido com a medição dos lotes rodando na mesma máquina: não dá para afirmar diferença.

**O que a medição e a revisão pegaram antes de publicar** (e que os testes de mentira não pegavam): na primeira versão a folha inteira era tratada como papel recortado; uma data e um tipo se perderam em folhas cheias de tabelas, lidas de lado (a medida da inclinação se engana nelas), e uma folha difícil virou canhoto de cartão por duas palavras soltas numa leitura ruim. Os dois viraram teste antes do conserto (item 49). O primeiro teste da folha de tabela falhava também com o conserto: a folha de mentira tinha tão poucas palavras que o app procurava a posição de qualquer jeito; ganhou texto corrido, e foi conferido nas duas versões (antes do conserto procura a posição, depois não).

**Revisão independente** (uma, no fim da fatia, com os testes verdes, por conversa nova sem contexto, em outro modelo): 2 achados reproduzidos, 0 incertos. Um crítico (vários canhotos que juntos ocupam a foto viravam uma folha só, e uma compra sumia) e um alto (um canhoto de verdade virava texto livre na terceira leitura e perdia o valor). Cada um virou teste vermelho antes do conserto: a bateria rodada no teste vermelho falhou só nas 5 conferências novas do teste 24 (163 certas), e o teste do tipo falhou nos 3 casos novos. Não houve segunda rodada de revisão: o conserto foi conferido por teste e por medição (as caixas achadas nas 81 fotos reais são iguais às da 0.9.19). O relatório completo não fica no repositório.

Testes: `node testes/tipo-do-papel.js` **46 de 46**; `node testes/campos-do-papel.js` **41 de 41**; `node testes/offline.js` **168 de 168, "Tudo certo"** (teste 24 novo: dois canhotos de perto numa mesa escura e dois numa mesa clara, encostados, um cortado pela borda e os dois cortados pela borda, continuam dois papéis, e `Leitura.lerVarios` dá um item por canhoto, cada um com o seu valor; duas folhas de mentira que ocupam a imagem, uma com faixas escuras e outra com blocos espaçados, saem em pedaços e com a caixa da folha; três canhotos brancos numa mesa quase branca são três, sem a caixa da folha; no app, a pergunta aparece e, com "É um papel só", a folha é lida inteira, do cabeçalho ao rodapé; a folha de tabela é lida em pé sem procurar a posição; o recorte de uma imagem de 5000 × 7000 sai com 4096 de lado); `node testes/arquitetura.js --codigo-estrito` sem diferença.

## Resultado da 0.9.21 (laudo de exame de imagem reconhecido; PDF de laudo como um papel só; pedido 50, 01/01/2027)

Medição com leitura de verdade (navegador, os mesmos arquivos, fora do repositório), 0.9.20 × 0.9.21. Só contagens.

**Os 25 PDFs com texto guardados pelo dono** (os mesmos da medição de 01/01/2027, `PENDENCIAS.md` 27):

| | 0.9.20 | 0.9.21 |
|---|---|---|
| Tipo do papel certo | 11 de 25 | **23 de 25** |
| Tipo não reconhecido (texto livre) | 11 | **0** |
| Tipo errado | 3 | 2 (as duas atas de reunião) |
| Valor certo (8 arquivos com valor) | 7 | 7 |
| Valor vazio | 1 | 1 |
| Valor errado | 0 | **0** |
| Arquivo sem valor em que o app não mostra valor | 17 de 17 | 17 de 17 |
| Data do primeiro papel | | igual nos 25 |
| Papéis (abas) que os 25 arquivos viram | 54 | **30** |

Os 13 arquivos que mudaram são os 13 laudos de exame (12 que não são de laboratório e 1 de laboratório, de 10 páginas): cada um virou um papel só, com o tipo certo. Nos outros 12 arquivos nada mudou: tipo, valor, data e número de papéis iguais.

**As fotos** (os dois lotes do Duet e as fotos antigas: 116 papéis): as leituras guardadas da 0.9.20 foram repassadas pelas regras de tipo da 0.9.20 e da 0.9.21, a cada leitura, como o app faz. **Nenhum dos 116 papéis muda de tipo.** As fotos não foram lidas de novo no navegador: a mudança é só nas regras de texto, e o texto lido seria o mesmo. Não há foto de laudo de exame de imagem nos dois lotes.

**A medição foi feita duas vezes**: na primeira versão da fatia e, depois da revisão independente, na versão consertada. O resultado nos 25 PDFs foi o mesmo, papel por papel (tipo e campos); o que mudou com o conserto foi o que a medição não tinha como mostrar, porque os arquivos do dono não trazem esses casos: a nota de clínica que cita exames, dois exames diferentes no mesmo arquivo, o recibo depois do laudo.

**Revisão independente** (uma, no fim da fatia, com os testes verdes, por conversa nova sem contexto, em outro modelo): 9 achados reproduzidos (3 altos, 5 médios, 1 baixo) e 2 incertos; a publicação foi segurada. Os 9 viraram teste vermelho antes do conserto; os 2 incertos ficaram resolvidos pela regra nova das páginas (a página escaneada no meio do laudo fica fora do papel do laudo; com o tipo escolhido à mão vale a mesma regra de continuar o mesmo laudo). O que ficou como limite conhecido está no item 50. Não houve segunda rodada de revisão.

Testes: `node testes/tipo-do-papel.js` **105 de 105** (59 novos nesta fatia: tipo do papel, o PDF de várias páginas lido por `Leitura.ler` sem navegador, e a conferência de que o motor base não usa "olhar para trás" nas expressões); `node testes/campos-do-papel.js` **41 de 41**; `node testes/offline.js` **171 de 171, "Tudo certo"** (teste 25 novo: três PDFs de mentira, o laudo de três páginas que vira um papel só sem carregar o leitor de fotos, o exame de laboratório de duas páginas, e o laudo com a nota da clínica no mesmo arquivo, que continuam dois papéis, a nota com o valor); `node testes/arquitetura.js --codigo-estrito` OK.

## Resultado da 0.9.22 (leitor de canhoto e de extrato sem "olhar para trás"; pedido 51, 02/01/2027)

A leitura não muda: a fatia é uma reescrita de três expressões. Por isso a medição é uma **comparação do código antigo (0.9.21) com o novo**, sem navegador, e não uma nova leitura das fotos. Só contagens.

| Comparação | Quantas | Diferentes |
|---|---|---|
| Fotos do dono: leituras guardadas de 116 papéis, a cada leitura, no tipo em que o papel foi lido e forçando canhoto, extrato e fatura (resultado inteiro: campos, valor, opções, lançamentos) | 1.650 | **0** |
| PDFs com texto do dono: 25 arquivos, no tipo descoberto e forçando canhoto, extrato e fatura | 100 | **0** |
| Textos ao acaso, datas do extrato | 500.000 | **0** |
| Textos ao acaso, valores do extrato | 500.000 | **0** |
| Textos ao acaso, autorização do canhoto (com e sem "protocolo de" antes) | 50.000 | **0** |

**A comparação enxerga o que importa?** Sim para os textos ao acaso: o conserto ingênuo (só apagar o trecho) dá resultado diferente em 8.161 de 60.000 textos de data, 4.774 de 60.000 de valor e 479 de 6.000 de autorização. **Não para os papéis do dono**: neles o conserto ingênuo também dá zero diferença, ou seja, os papéis medidos não trazem os casos que essas três regras protegem; a comparação nos papéis mostra só que nada regrediu no uso comum.

Testes: `node testes/tipo-do-papel.js` **105 de 105** (a conferência do "olhar para trás" agora vale para todo o código do app); `node testes/campos-do-papel.js` **46 de 46** (5 novos); `node testes/offline.js` **171 de 171, "Tudo certo"**; `node testes/arquitetura.js --codigo-estrito` OK.

**Revisão independente** (uma, no fim da fatia, com os testes verdes, por conversa nova sem contexto, em outro modelo): nenhum achado crítico, alto ou médio. 1 baixo, reproduzido: os documentos desta versão ainda não estavam nos commits revisados (entraram neste mesmo pedido de junção, com estas contagens). 1 incerto: não há iPhone antigo para testar (pendência 22). A revisão repetiu a comparação por conta própria, com textos inventados: 2.000.000 de textos ao acaso para cada uma das três expressões e 12.000 papéis inventados (6.000 extratos e 6.000 canhotos) pelo motor inteiro, zero diferença; e conferiu que os casos novos pegam erro (4 dos 5 falham sem as guardas). **Um limite medido por ela, que fica anotado**: a busca de valores do extrato passou a custar o quadrado do tamanho de uma sequência de dígitos colados (antes o navegador pulava o meio da sequência): 60 dígitos, 0,01 ms; 10.000 dígitos numa linha só, 76 ms; 50.000, 1,9 s. Não acontece em documento de verdade (a maior sequência comum é a linha digitável de um boleto, com 48). Sem segunda rodada.

## Resultado da 0.9.23 (treino no conjunto inteiro, com a leitura da IA como gabarito; pedido 52, 02/01/2027)

Conjunto: **207 arquivos** do dono (199 imagens e 28 PDFs com texto), **250 papéis lidos**, sem IA. Gabarito: o que a IA registrou nas duas planilhas do dono (tipo, valor e data). Só contagens; nenhum arquivo, valor, nome ou trecho de leitura fica no repositório.

| O que foi conferido (207 arquivos) | Antes (0.9.22) | Depois (0.9.23) |
|---|---|---|
| **Valor certo** (dos 102 arquivos de um papel só em que a planilha tem valor) | 56 | **71** |
| Valor vazio (a planilha tem) | 42 | **25** |
| Valor em dúvida, com o certo entre as opções | 4 | 6 |
| **Valor errado mostrado** | 0 | **0** |
| Data certa | 109 | **132** |
| Data vazia (a planilha tem) | 52 | 41 |
| Data errada | 28 | **16** |
| Tipo certo (dos 144 em que dá para comparar) | 93 | **104** |
| Tipo errado | 20 | 14 |
| Tipo "texto livre" (não reconhecido) | 31 | 26 |

Nenhum arquivo piorou em nenhum dos três campos (conferido linha a linha). Ficam iguais: 91 arquivos em que a planilha não tem valor e o campo fica vazio; 5 em que a planilha não tem valor e o app mostra um (não dá para dizer se está certo); 9 fotos de vários papéis, contadas à parte (22 valores citados na planilha, 6 achados, 4 em dúvida com o certo, nenhum valor que a planilha não confirme; medidas em parte com "É um papel só": falta medir com "ler separados", pendência 29).

**Como o "depois" foi medido**: as leituras guardadas dos 250 papéis (da 0.9.22, no navegador) repassadas pelas regras finais, sem navegador. Os 19 arquivos em que o tratamento muda (passam a ser lidos como transferência, boleto, recibo ou orçamento, que pedem valor e por isso ganham mais leituras no app de verdade) foram relidos **no navegador** com o código final: 14 valores certos, 1 em dúvida com o certo, 4 vazios (letra de mão), **nenhum errado**; 14 datas certas, 5 vazias, nenhuma errada. Igual ao repasse, menos um arquivo que no navegador ficou vazio em vez de em dúvida.

**Papéis de loja de 2026** (os conjuntos de fotos mais antigos, com gabarito próprio: 50 papéis, canhotos, cupons, pedido e ordem de serviço): nenhum campo mudou em nenhum papel (repasse das leituras da 0.9.22). É a população em que a regra da data antiga podia estragar.

**A pergunta "são vários papéis?"**: aparece em 85 das 207 linhas; só 7 são de vários papéis de verdade. Não mudou nesta versão (notas, item 52).

Testes: `node testes/tipo-do-papel.js` **118 de 118** (13 novos); `node testes/campos-do-papel.js` **128 de 128** (82 novos); `node testes/offline.js` **171 de 171**; `node testes/arquitetura.js --codigo-estrito` OK.

**Revisão independente** (uma, no fim da fatia, com os testes verdes, por conversa nova sem contexto, em outro modelo): 8 achados reproduzidos (2 altos, 4 médios, 2 baixos) e 1 incerto; a publicação foi segurada até o conserto. Cada um virou teste vermelho antes do conserto (27 casos), e depois a medição inteira foi refeita, com os mesmos números. Os dois altos eram valor errado mostrado em recibo e orçamento (valor sem centavos dividido por 100; total parcial no lugar do total). Os médios: valor sozinho na linha confirmado com outro número ao lado; data por extenso de promoção ou sorteio; data antiga ganhando da data de agora; "data de vencimento" em cima da data. Os baixos: data de lei, nascimento e fundação; recibo de aluguel e de salário lidos como boleto. O incerto (recibo e orçamento indo sozinhos para a IA) foi fechado pelo lado seguro. Não houve segunda rodada.

## Resultado da 0.9.25 (terceira rodada do treino; pedido 52, 02/01/2027)

Medido como na 0.9.24: as leituras guardadas dos 207 arquivos do dono (250 papéis) repassadas pelo motor de antes e pelo de depois (notas, item 54).

| | 0.9.24 | 0.9.25 |
|---|---|---|
| Valor certo | 74 | 75 |
| Valor vazio | 22 | 21 |
| Valor em dúvida, com o certo entre as opções | 6 | 6 |
| Valor errado | 0 | 0 |
| Data certa | 138 | 138 |
| Tipo certo | 105 | 105 |

Um papel melhorou e nada mais mudou, nem nos 50 comprovantes de 2026 medidos antes.

Testes: `campos-do-papel.js` 155 de 155, `tipo-do-papel.js` 128 de 128, `offline.js` ainda rodando (resultado entra antes de publicar). Uma revisão independente, antes de publicar, reproduziu cinco achados (dois críticos, todos na regra da conta de luz e no sinal do recibo); cada um virou teste vermelho, a regra da conta de luz saiu e o sinal do recibo ficou mais exigente.

## Resultado da 0.9.24 (segunda rodada do treino no conjunto inteiro; pedido 52, 02/01/2027)

Medido como na 0.9.23: as leituras guardadas dos 207 arquivos do dono (250 papéis) repassadas pelo motor de antes e pelo de depois, com a leitura da IA nas planilhas dele como gabarito (notas, item 53).

| | 0.9.23 | 0.9.24 |
|---|---|---|
| Valor certo | 71 | 74 |
| Valor vazio | 25 | 22 |
| Valor em dúvida, com o certo entre as opções | 6 | 6 |
| Valor errado | 0 | 0 |
| Data certa | 132 | 138 |
| Data vazia | 41 | 40 |
| Data errada | 16 | 11 |
| Tipo certo | 104 | 105 |

Onze papéis melhoraram e nenhum piorou. Nos 50 comprovantes de 2026 medidos antes (fora desse conjunto), nada mudou.

Testes: `campos-do-papel.js` 154 de 154, `tipo-do-papel.js` 122 de 122, `offline.js` 171 de 171. Uma revisão independente, com os testes verdes e antes de publicar, reproduziu nove achados (dois críticos: valor errado mostrado como certo); cada um virou teste vermelho e foi consertado, e os 37 casos que o revisor inventou dão hoje o mesmo resultado da versão publicada.

## Pendências conhecidas (ninguém pediu ainda)

- **OS de oficina**: o modelo do carro pode sair com uma letra a mais colada pela foto; OS de duas páginas ainda não junta as páginas; a placa e o nome do cliente não viram campo, mas continuam no texto lido guardado no aparelho (esconder no texto, como o número do cartão); o canhoto dobrado no canto da OS conta como "papel" na pergunta "ler separados?" (visto na 0.9.12: na foto, a folha e o canhoto saem como duas caixas lado a lado, iguais às de dois papéis numa mesa; só depois de ler dá para saber que é um documento só, `PENDENCIAS.md` 7).
- **PDF sem camada de texto com muitas páginas** (letras desenhadas, como a apólice da Porto): o app passa até 10 páginas pelo OCR em resolução alta, e isso demora minutos no celular sem avisar quanto falta. Avisar antes ("este PDF não tem texto, vou ler N páginas por OCR") e deixar escolher as páginas; e um modelo tolerante a erros de OCR para esse caso.
- **PDF escaneado de várias páginas:** cada página é lida como um papel; o saldo do fim não confere os lançamentos das páginas de antes, e a fatura escaneada não acha o total na página das compras. Juntar as páginas escaneadas num papel só, como já acontece com as páginas de texto.
- **Fatura escaneada em duas colunas:** o OCR lê as duas colunas na mesma linha; as linhas misturadas ficam de fora. Com a capacidade "tabela" (posição das palavras na foto) dá para ler uma coluna de cada vez, como no PDF com texto.

- **Canhoto com a impressão borrada no valor** (dobra do papel em cima dos dígitos, ou o "0" com o miolo cheio): a faixa grande lê "R$48. O" ou "52,08"; o app deixa vazio ou em dúvida, nunca preenche. Só uma foto melhor resolve (ou, com internet, o aviso do banco: nível B dos pedidos, 28).
- **Canhotos muito amassados ou com impressão fraca** (3 dos 5 da foto de 21/10, o da conta do restaurante): a posição é achada, mas as letras não saem. Só uma foto melhor resolve.
- **Produtos em outros formatos de cupom**: o nome do item numa linha e o código com os valores na de baixo (café), ou a linha "310Z 020 ... 1,84 kg 7,49 13,78" do sacolão, ainda não são lidos.
- **Dois papéis encostados** numa foto com vários viram um papel só.
- **Cupom muito amassado, de perto, e foto de mesa que chega reduzida** (23/12): no cupom amassado nenhuma leitura fecha o valor (fica em dúvida); na mesa de 7 papéis recebida em 1659 x 2212, 5 valores ficam vazios. A foto original (3000 x 4000) e os papéis sem encostar resolvem a maior parte. Ver `PENDENCIAS.md` 5 a 7.
- **Print claro de notificações sobre papel de parede escuro:** os avisos são cartões brancos separados; o recorte do papel pega só o mais claro. O print escuro (modo noturno) e a tela branca são lidos inteiros.
- **Produtos de cupom amassado:** a linha do peso que cola na linha do produto seguinte e o mesmo produto duas vezes seguidas (o alinhamento das leituras junta os dois) ficam de fora; a lista aparece marcada para conferir.

- **Chamada da IA fora do módulo `Fundo` da diretriz:** a resposta chega ao papel mesmo trocando de aba, mas não há pílula de andamento nem aviso antes de fechar; entra quando o `Fundo` for feito neste app (regra zero).
- **Arquivo único para copiar ao celular:** ver decisões da etapa 7.
- **PDF com mais de 10 páginas:** só as 10 primeiras são lidas (o app avisa).

- **Estabelecimento:** quando o motor não lê nenhuma linha com confiança, o nome sai embaralhado ou vazio (6 dos 25 papéis conferidos na 0.9.12); o lixo de várias letras antes do nome ("E CAARRDEENNS LOJA EXEMPLO COMERCIO LTDA") ainda não é cortado (a letra solta da borda, sim, desde a 0.9.12); e o nome com uma letra trocada pela leitura em todas as leituras ("PADAFIA" por "PADARIA") sai como foi lido. Deixar o campo vazio quando a linha foi lida com pouca confiança foi visto e não feito (item 41).
- **CNPJ de outra parte no DANFE:** na nota em folha A4 o único CNPJ lido pode ser o da transportadora (o do emitente e a chave não saíram na foto); com internet, a razão social e a atividade mostradas são dela. O nome do emitente continua em Estabelecimento. Resolver = ler a chave de acesso (que traz o CNPJ do emitente) ou o CNPJ do bloco do emitente.
- **Códigos em papel térmico:** o QR da NFC-e amassada e os códigos de barras finos (ITF da conta de gás, Code 128 do DANFE) não leem nas fotos atuais; uma foto mais de perto, só do código, resolve.
- **Conta de luz e de gás:** o valor fica numa coluna separada do rótulo "Total a pagar", então as regras por linha não acham; a linha digitável do código de barras carrega o valor e resolve isso (leitor próprio de contas).
- **Rótulo impresso/à mão:** é calculado pela confiança do motor por palavra. Foto escura de texto impresso também sai como "parece escrito à mão ou apagado"; por isso o rótulo diz "ou apagado" e não decide nada sozinho.
- **Papéis um em cima do outro:** saem como um papel só; a pergunta "ler separados?" mostra a contagem para a pessoa conferir, mas ainda não dá para desenhar as caixas na mão.
- **Pergunta "ler separados?" sem precisar:** reflexo, piso ou madeira clara ao lado do papel ainda passam por papel em 4 das 33 fotos de um papel só (é um toque a mais em "É um papel só", não um erro de leitura).
- **Folha inteira (0.9.20), o que sobrou:** a pergunta "são vários papéis?" continua aparecendo para uma folha só (42 das 66 fotos dos lotes do dono): deixar de perguntar sozinho juntava vários canhotos que ocupam a foto (item 49). Falta um jeito seguro de separar os dois casos, ou de tornar a resposta mais fácil (por exemplo, destacar o botão "É um papel só" quando a foto tem a caixa da folha: é decisão de tela, não feita); em 11 das 42 a foto não ganha a caixa da folha (fotos com a mesa em volta, documentos digitais em forma de cartões, folha com só dois lados claros) e "É um papel só" ainda lê pelo recorte do papel, que pode deixar texto de fora; `Leitura.lerVarios` continua separando a folha em pedaços (não tem a quem perguntar); com o tipo escolhido à mão em "texto livre" o app não procura papéis e o recorte continua; a folha inteira é lida nos tamanhos de sempre (1000 a 1600 pontos), menos nítida que um recorte: falta medir um tamanho maior para folha cheia de letra miúda; uma nota em folha inteira perdeu a opção de valor (campo vazio antes e depois).
- **Fotos pequenas do WhatsApp com o papel longe:** não há o que ler; o app avisa "tire mais de perto".

Resolvidas na etapa 2: hora pegando o ano ("26:13"), selo de confiança mentindo, Autorização pegando "POSTO".
