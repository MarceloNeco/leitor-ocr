# Leitor OCR (motor de leitura) — pendências (lista oficial e viva)

Lista do que ainda falta neste repositório. Item novo entra no fim, com o próximo número (números não mudam nem são
reaproveitados). Criada em 08/Dez/2026, na rodada única de varredura do código (decisão do dono, 08/Dez/2026, registrada em
`rootify-one/docs/PENDENCIAS-DO-DONO.md`, D25). A varredura só anota diferenças em relação à diretriz geral
(`rootify-one/diretrizes/DIRETRIZES-GERAIS.md`, "Definição de pronto", ponto 7); nada foi consertado.

**Situações:** 🟡 aberta · 🔵 em andamento · ⏸ aguardando decisão do dono · ✅ feita (com a versão)

| # | Pendência | Origem | Situação |
|---|---|---|---|
| 1 | `leitura/ia.js` lê as chaves de IA direto do `localStorage` (`dgo:global:chaves-ia`, em texto aberto, linha ~107) sem o `cofre.js`: nos apps que já têm o cofre 1.4.0+ as chaves estão cifradas e esse jeito deixa de enxergar a chave. Passar a pedir pelo `DGO.ia` (módulo comum) quando o leitor for carregado dentro de um app. | Varredura única do código (conversa de diretrizes, `rootify-one`, decisão do dono de 08/Dez/2026) | 🟡 aberta |
| 2 | Sem `arquitetura.json` (manifesto do ArchONE): quando ele for criado, os endereços de fora listados abaixo entram nele e as diferenças são conferidas de novo. Endereços de fora chamados pelo motor: `api.anthropic.com` e `generativelanguage.googleapis.com` (IA, `leitura/ia.js`); `brasilapi.com.br` e `minhareceita.org` (consulta de CNPJ, `leitura/estabelecimentos.js` — o CNPJ da loja sai do aparelho para esses serviços; declarar na privacidade). O Tesseract roda da pasta própria `tesseract/` (hospedado, conforme a diretriz); a menção a `cdn.jsdelivr.net` está só dentro da biblioteca minificada. | Varredura única do código (conversa de diretrizes, `rootify-one`, decisão do dono de 08/Dez/2026) | 🟡 aberta |
| 3 | Sem cabeçalho de segurança `Content-Security-Policy` no `index.html`. | Varredura única do código (conversa de diretrizes, `rootify-one`, decisão do dono de 08/Dez/2026) | 🟡 aberta |
| 4 | Nenhuma cópia dos masters do `rootify-one` (o motor não carrega o módulo comum). Nenhum segredo encontrado; os endereços em `testes/offline.js` são exemplos de teste. | Varredura única do código (conversa de diretrizes, `rootify-one`, decisão do dono de 08/Dez/2026) | 🟡 aberta |
| 5 | Cupom muito amassado fotografado de perto: nenhuma leitura fecha o valor (testados 3 tamanhos, 7 curvas de contraste e 4 modos do Tesseract); fica em dúvida, com opções a um dígito do certo. Caminho: desamassar a imagem (alisar as dobras antes do OCR) ou ler o QR code da nota. | Medição da 0.9.8 (fotos do dono de 23/12/2026) | 🟡 aberta |
| 6 | Data em canhoto de fonte de pontinhos: "8", "6" e "0" se confundem e as leituras erram juntas (data com um dígito trocado em 2 de 40 papéis). Caminho: data em dúvida quando outro papel da mesma foto ou a hora não batem; hoje a data não tem "em dúvida". | Medição da 0.9.8 | 🟡 aberta |
| 7 | Opção de valor que não é o valor: num pedaço de cupom, o total de desconto vira opção quando a palavra "desconto" não sai na linha (o campo fica vazio, mas a opção engana). E a pergunta "ler separados?" ainda aparece sem precisar na foto do canhoto grampeado na ordem de serviço. | Medição da 0.9.8 | 🟡 aberta |
