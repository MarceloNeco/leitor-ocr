/* =====================================================================
   VERIFICADOR DO MANIFESTO DE ARQUITETURA  —  teste/arquitetura.js  (1.8.0, 11/Dez/2026)
   ---------------------------------------------------------------------
   POR QUE ESTE ARQUIVO EXISTE
   O "mapa vivo" da SolverONE (spec em docs/specs/mapa-vivo.md) não é desenhado à mão: ele nasce do arquivo
   arquitetura.json que cada repositório publica. O que não estiver no manifesto não aparece no mapa, e o que
   estiver errado no manifesto aparece errado. Este verificador confere o manifesto contra o CONTRATO versão 1
   (docs/specs/arquitetura-json-v1.md) antes de o PR entrar, igual ao sql-grants.js confere os scripts SQL.

   O QUE CONFERE
   - JSON válido, "contrato": 1, "nivel" 0 (plataforma) ou 1 (app), slug do app igual ao de sol_apps.codigo.
   - Campos obrigatórios por nível, tipos, enums, textos sempre em PT e EN ({ "pt": …, "en": … }).
   - Ids únicos em cada lista; toda referência cruzada aponta para um id que existe
     (fluxo → módulos, dados, integrações e robôs; ligação da plataforma → serviço ou app).
   - Chave no lugar certo: "da-pessoa" só no cofre; "do-servidor" só em Secrets (Edge Function ou Actions);
     "nenhuma"/"publica" não têm lugar de chave. Qualquer outra combinação reprova.
   - Nenhum segredo no texto (padrões de chave do Supabase, OpenAI, Google, GitHub, Resend, JWT, chave privada)
     e nenhum e-mail de pessoa (só endereços @solverone.com.br, que são de função, passam).
   - Com o repositório ao lado (opção --raiz ou o manifesto na raiz): os arquivos citados existem
     (interruptores, workflows dos robôs, testes, arquivos mestre, documentos), a versão bate com o versoes.json
     e cada "recurso" de módulo existe no recursos-do-app.json.
   - 1.7.0: funções de servidor (funcoes_servidor), NOMES de segredos (segredos, nunca valores), integração MCP e o lugar de chave
     secrets-cloudflare; ajustes da conferência do código (conferencia_do_codigo).
   - 1.7.0, com --codigo ou --codigo-estrito: CONFERÊNCIA DO CÓDIGO contra o manifesto, sem IA e sem rede (contrato, seção 9):
     hosts externos que o código usa e o manifesto não declara; chaves em localStorage/sessionStorage fora do cofre;
     bibliotecas, estilos e fontes carregados de CDN; nota de integração declarada que o código não usa.
   Avisos (não reprovam): dado sensível sem cifra no aparelho; dependência carregada por CDN; módulo sem
   "recurso" quando o app tem recursos-do-app.json; chave pública (sb_publishable_…) escrita no manifesto fora de "leitura.chave_publica".

   USO (na pasta raiz do repositório):
       node teste/arquitetura.js                      → confere ./arquitetura.json (raiz = este repositório)
       node teste/arquitetura.js caminho/para/x.json  → confere esse arquivo (raiz = pasta do arquivo)
       node teste/arquitetura.js --raiz /outro/repo docs/specs/mapa-vivo/manifestos/omnilife-one.arquitetura.json
                                                      → confere o manifesto olhando os arquivos de /outro/repo
       node teste/arquitetura.js --sem-arquivos x.json → não confere a existência de arquivos (só o contrato)
       (--raiz precisa ser uma pasta que existe; senão sai com código 2 e uma mensagem, com ou sem --codigo)
       node teste/arquitetura.js --codigo             → além do contrato, confere o código (diferenças são AVISOS; saída não muda)
       node teste/arquitetura.js --codigo-estrito     → igual, mas diferença dos tipos 1 a 3 faz sair com 1
       node teste/arquitetura.js --codigo --json      → as diferenças em um objeto JSON (--json sozinho já liga --codigo)
   Saída 0 = tudo certo; 1 = reprovado (a lista diz o que falta); 2 = erro de uso (opções que não combinam, --raiz que não existe). Antes de conferir, roda o autoteste embutido
   (exemplos certos e errados), para o próprio verificador nunca aprovar por engano.

   1.8.0 (11/Dez/2026): cada app do manifesto da plataforma (nível 0) aceita o campo opcional "papel" (aplicativo | motor | plataforma;
   ausente vale aplicativo). Manifesto válido na 1.7.0 continua válido. Spec: docs/specs/arquitetura-json-v1.md, seção 5.

   1.7.0 (10/Dez/2026): contrato cobre funções de servidor, integração MCP e NOMES de segredos (tudo opcional: manifesto válido
   na 1.6.0 continua válido) e a conferência do código contra o manifesto (--codigo, --codigo-estrito, --json). Spec e critérios
   de aceite: docs/specs/arquitetura-json-v1.md, seções 5 e 9.

   1.6.0 (03/Dez/2026): capacidade de serviço (nível 0) aceita "leitura" { tipo: rpc-supabase, url, chave_publica, campo } (o navegador
   lê o uso numa função pública do Supabase; só com "medicao": "automatica-sem-chave") e "alerta" (número > 0 e < limite: amarelo antes
   dos 70 %). A chave pública sb_publishable_ só pode aparecer dentro de leitura.chave_publica; fora dela continua o aviso. Primeiro uso:
   "dias sem atividade" dos projetos Supabase (Pulso da plataforma, solverone-app/docs/specs/pulso-da-plataforma.md).

   1.5.0 (01/Dez/2026): nível 1 aceita "assistone" { pacote, contrato } (referência ao pacote do AssistONE, contrato ≥ 1; o arquivo

   citado tem de existir; referenciar, não duplicar). Decisão do dono de 01/Dez/2026; o validador do pacote em si é do AssistONE.

   1.4.0 (24/Nov/2026): integração (nível 1) e ligação (nível 0) aceitam "situacao" (ativa | em-construcao | por-usuario |
   aprovada; padrão ativa) e "nota" {pt,en}: o ArchONE desenha tracejado com a anotação o que ainda não está no ar ou
   depende de cada pessoa configurar (pedido do dono pelo chat do MoneyTRIO, 24/Nov/2026).
   1.3.0 (14/Nov/2026): serviço da plataforma aceita "capacidades" [{ id, nome{pt,en}, limite, unidade, periodo, medicao, ao_estourar,
   fonte?, nota?{pt,en}, uso_declarado?{valor, data, por?} }] (camada Capacidade do ArchONE, C0); serviço com chave sem capacidades
   passa com AVISO ("limite ainda não declarado"). Spec: rootify-one/docs/specs/capacidades-e-limites.md.
   1.1.0 (31/Out/2026): serviço da plataforma aceita "empresa" { nome, pais?, site?, cnpj? } (a etiqueta de quem fornece) e
   "atualizacao" (automatica-sem-chave | automatica-com-chave | declarado), pedido do dono: o mapa diz o que se atualiza sozinho.

   1.2.0 (02/Nov/2026): "onde_chave" aceita "vault-supabase" (chave do serviço cifrada no Supabase Vault, lida só por Edge
   Function com service_role, como no GuiaXpert) e "servidor-proprio" (variável de ambiente ou arquivo chmod 600 numa VPS
   do dono, como no financas-robo). As duas só valem para chave "do-servidor". Pedido do dono: as conexões de API de
   cada app aparecem no mapa, dizendo onde a chave mora.

   ARQUIVO MASTER: mora no rootify-one e vai IGUAL para os outros repositórios na F1 (contrato pronto para quem
   executa em cada app). Node puro, sem dependências. Na F0 ainda NÃO está no teste/rodar.js (entra na F1).
   ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');

const VERSAO = '1.8.0';
const CONTRATO = 1;

/* ---------- 1. formas e listas fechadas do contrato ---------- */
const RE = {
  slug: /^[a-z0-9][a-z0-9-]{1,39}$/,              /* igual a sol_apps.codigo */
  id: /^[a-z0-9][a-z0-9._-]{0,63}$/,               /* ids internos (aceita ponto, como em recursos-do-app.json) */
  versao: /^\d+(\.\d+){1,3}$/,
  data: /^\d{4}-\d{2}-\d{2}$/,
  url: /^https:\/\/[^\s"']+$/,
  repo: /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/,
  host: /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/,
  tabela: /^[a-z_][a-z0-9_]{1,62}$/,
  caminho: /^[^\s\\:*?"<>|]+$/,
  urlRpc: /^https:\/\/[a-z0-9]+\.supabase\.co\/rest\/v1\/rpc\/[a-z_][a-z0-9_]*$/,   /* 1.6.0: leitura.url */
  chavePublica: /^sb_publishable_[A-Za-z0-9_-]{8,}$/,                              /* 1.6.0: leitura.chave_publica (nunca outra) */
  campo: /^[a-z_][a-z0-9_]{0,62}$/                                                  /* 1.6.0: leitura.campo */
};
const ENUM = {
  visibilidade: ['publico', 'privado'],
  hospedagem: ['github-pages', 'cloudflare-pages', 'nenhuma', 'outra'],
  protecao: ['cloudflare-access', 'login-supabase', 'nenhuma'],
  estado: ['alpha', 'beta', 'producao', 'backlog', 'arquivado'],
  onde: ['aparelho', 'supabase', 'arquivo-publico', 'drive-da-pessoa', 'servidor-externo'],
  tipoIntegracao: ['supabase', 'auth', 'github', 'cloudflare', 'dns', 'email', 'ia', 'voz', 'mapa', 'api-externa', 'biblioteca', 'plataforma', 'mcp'],
  chave: ['nenhuma', 'publica', 'da-pessoa', 'do-servidor'],
  ondeChave: ['nao-se-aplica', 'cofre', 'secrets-edge-function', 'secrets-actions', 'vault-supabase', 'servidor-proprio', 'secrets-cloudflare'],
  como: ['copiado', 'cdn'],
  tipoServico: ['dominio', 'dns', 'cdn', 'hospedagem', 'repositorios', 'banco', 'auth', 'storage', 'funcoes', 'email-envio', 'email-recebimento', 'robos', 'dados-publicados', 'ia', 'api-externa', 'monitoramento'],
  tipoLigacao: ['hospeda', 'publica-em', 'le', 'escreve', 'autentica', 'resolve', 'envia', 'chama', 'depende'],
  atualizacao: ['automatica-sem-chave', 'automatica-com-chave', 'declarado'],
  periodo: ['total', 'mes', 'dia', 'hora', 'minuto'],
  medicao: ['automatica-sem-chave', 'automatica-com-chave', 'manual'],
  aoEstourar: ['cobra', 'bloqueia', 'pausa', 'degrada'],
  situacao: ['ativa', 'em-construcao', 'por-usuario', 'aprovada'],
  tipoLeitura: ['rpc-supabase'],
  ondeFuncao: ['supabase-edge-function', 'supabase-banco', 'cloudflare-worker', 'cloudflare-pages-function', 'google-apps-script', 'servidor-proprio'],   /* 1.7.0 */
  acessoFuncao: ['publico', 'login', 'chave', 'interno'],
  ondeSegredo: ['secrets-edge-function', 'secrets-actions', 'vault-supabase', 'servidor-proprio', 'secrets-cloudflare'],
  sentido: ['consome', 'oferece'],
  papel: ['aplicativo', 'motor', 'plataforma']   /* 1.8.0 */
};
/* chave ↔ onde ela mora: qualquer outra combinação é "chave fora do lugar" */
/* listas sem id próprio (ligação é um par de→para; arquivo mestre e dependência se identificam pelo nome) */
const SEM_ID = ['ligacoes', 'arquivos_mestre', 'dependencias', 'segredos'];   /* segredos se identificam pelo nome */
const LUGAR_DA_CHAVE = { nenhuma: ['nao-se-aplica'], publica: ['nao-se-aplica'], 'da-pessoa': ['cofre'], 'do-servidor': ['secrets-edge-function', 'secrets-actions', 'vault-supabase', 'servidor-proprio', 'secrets-cloudflare'] };
const RE_NOME_SEGREDO = /^[A-Za-z][A-Za-z0-9_]{2,63}$/;   /* 1.7.0 */

/* padrões de segredo que nunca podem aparecer (valores, não nomes de variável) */
const SEGREDOS = [
  [/sb_secret_[A-Za-z0-9_-]{8,}/, 'chave secreta do Supabase (sb_secret_…)'],
  [/\bsk-[A-Za-z0-9_-]{20,}/, 'chave de API no formato sk-…'],
  [/\bAIza[0-9A-Za-z_-]{30,}/, 'chave de API do Google (AIza…)'],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'token do GitHub (ghp_/gho_/ghu_/ghs_/ghr_…)'],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}/, 'token fine-grained do GitHub (github_pat_…)'],
  [/\bre_[A-Za-z0-9]{20,}/, 'chave de API do Resend (re_…)'],
  [/\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/, 'JWT (eyJ…)'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'chave privada (PEM)'],
  [/\bxox[baprs]-[A-Za-z0-9-]{10,}/, 'token do Slack']
];
const RE_EMAIL = /[\w.+-]+@([\w-]+\.)+[a-z]{2,}/gi;
const DOMINIO_DE_FUNCAO = /@(www\.)?solverone\.com\.br$/i;

/* ---------- 2. utilitários ---------- */
const ehObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const ehTexto = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= (max || 2000);
function ptEn(v, max) { return ehObj(v) && ehTexto(v.pt, max) && ehTexto(v.en, max); }

/* ---------- 3. analisar um manifesto ---------- */
/* opcoes.raiz: pasta do repositório para conferir arquivos; null = não confere arquivos */
function analisar(texto, opcoes) {
  opcoes = opcoes || {};
  const raiz = opcoes.raiz || null;
  const faltam = [], avisos = [];
  const F = m => faltam.push(m), A = m => avisos.push(m);
  let m;
  try { m = JSON.parse(texto); } catch (e) { return { faltam: ['não é um JSON válido: ' + e.message], avisos: [], resumo: null }; }
  if (!ehObj(m)) return { faltam: ['o manifesto precisa ser um objeto JSON'], avisos: [], resumo: null };

  /* 3a. segredos e e-mails no texto inteiro */
  SEGREDOS.forEach(([re, nome]) => { if (re.test(texto)) F('contém o que parece ser ' + nome + ' — nenhum segredo entra no manifesto'); });
  /* 1.6.0: a chave pública só tem lugar dentro de leitura.chave_publica de uma capacidade; em qualquer outro ponto é desnecessária */
  const chavesDeLeitura = new Set(chavesPublicasDeclaradas(m));
  if ((texto.match(/sb_publishable_[A-Za-z0-9_-]{8,}/g) || []).some(k => !chavesDeLeitura.has(k))) A('chave pública do Supabase (sb_publishable_…) escrita no manifesto fora de "leitura.chave_publica": desnecessária aqui, deixe só no config do app');
  const emails = texto.match(RE_EMAIL) || [];
  emails.filter(e => !DOMINIO_DE_FUNCAO.test(e)).forEach(e => F('e-mail de pessoa no manifesto (' + e.replace(/^(.).*(@.*)$/, '$1…$2') + '): só endereços de função @solverone.com.br podem aparecer'));

  /* 3b. cabeçalho comum */
  if (m.contrato !== CONTRATO) F('"contrato" precisa ser ' + CONTRATO + ' (veio ' + JSON.stringify(m.contrato) + ')');
  if (!RE.slug.test(String(m.app))) F('"app" precisa ser um slug como o de sol_apps.codigo (a-z, 0-9, hífen; 2 a 40): ' + JSON.stringify(m.app));
  if (m.nivel !== 0 && m.nivel !== 1) F('"nivel" precisa ser 0 (plataforma) ou 1 (app)');
  if (!ptEn(m.nome, 80)) F('"nome" precisa ter "pt" e "en" (até 80 caracteres cada)');
  if (m.descricao !== undefined && !ptEn(m.descricao, 600)) F('"descricao", quando existe, precisa ter "pt" e "en"');
  if (!RE.versao.test(String(m.versao))) F('"versao" precisa ser número como 2.19.0 (veio ' + JSON.stringify(m.versao) + ')');
  if (!RE.data.test(String(m.atualizado))) F('"atualizado" precisa ser data aaaa-mm-dd');
  if (!Array.isArray(m.linguagens) || !m.linguagens.length || !m.linguagens.every(l => /^[a-z0-9+#-]+$/.test(String(l)))) F('"linguagens" precisa ser lista não vazia em minúsculas (ex.: ["html","css","js"])');

  /* lista com ids únicos */
  function lista(nome, obrigatoria, fn) {
    const l = m[nome];
    if (l === undefined || l === null) { if (obrigatoria) F('falta a lista "' + nome + '"'); return []; }
    if (!Array.isArray(l)) { F('"' + nome + '" precisa ser uma lista'); return []; }
    if (obrigatoria && !l.length) F('"' + nome + '" não pode ser vazia');
    const ids = new Set();
    l.forEach((item, i) => {
      const onde = nome + '[' + i + ']';
      if (!ehObj(item)) { F(onde + ' precisa ser um objeto'); return; }
      if (SEM_ID.indexOf(nome) === -1) {                       /* listas com identidade: id único (apps usa "app") */
        const chaveId = nome === 'apps' ? 'app' : 'id';
        const re = nome === 'apps' ? RE.slug : RE.id;
        if (!re.test(String(item[chaveId]))) F(onde + ': "' + chaveId + '" inválido: ' + JSON.stringify(item[chaveId]));
        else if (ids.has(item[chaveId])) F(onde + ': "' + chaveId + '" repetido: ' + item[chaveId]);
        ids.add(item[chaveId]);
      }
      fn(item, onde);
    });
    return l;
  }
  function chaveNoLugar(item, onde) {
    if (ENUM.chave.indexOf(item.chave) === -1) F(onde + ': "chave" precisa ser ' + ENUM.chave.join(' | '));
    if (ENUM.ondeChave.indexOf(item.onde_chave) === -1) F(onde + ': "onde_chave" precisa ser ' + ENUM.ondeChave.join(' | '));
    const ok = LUGAR_DA_CHAVE[item.chave];
    if (ok && ENUM.ondeChave.indexOf(item.onde_chave) !== -1 && ok.indexOf(item.onde_chave) === -1) F(onde + ': chave fora do lugar — chave "' + item.chave + '" só pode morar em ' + ok.join(' | ') + ' (veio "' + item.onde_chave + '")');
  }
  function existe(rel, onde) {
    if (!raiz || typeof rel !== 'string') return;
    if (!RE.caminho.test(rel)) { F(onde + ': caminho inválido ' + JSON.stringify(rel)); return; }
    const p = path.resolve(raiz, rel);
    if (!p.startsWith(path.resolve(raiz))) { F(onde + ': caminho fora do repositório: ' + rel); return; }
    if (!fs.existsSync(p)) F(onde + ': o arquivo citado não existe no repositório: ' + rel);
  }

  const resumo = { app: m.app, nivel: m.nivel, contagens: {} };

  if (m.nivel === 1) {
    /* 3c. app */
    if (!ehObj(m.repositorio)) F('falta "repositorio" { github, visibilidade, branch }');
    else {
      if (!RE.repo.test(String(m.repositorio.github))) F('"repositorio.github" precisa ser dono/repositorio');
      if (ENUM.visibilidade.indexOf(m.repositorio.visibilidade) === -1) F('"repositorio.visibilidade" precisa ser publico | privado');
      if (m.repositorio.branch !== undefined && !ehTexto(m.repositorio.branch, 100)) F('"repositorio.branch" precisa ser texto');
    }
    if (!ehObj(m.hospedagem)) F('falta "hospedagem" { tipo, url, protegido_por }');
    else {
      if (ENUM.hospedagem.indexOf(m.hospedagem.tipo) === -1) F('"hospedagem.tipo" precisa ser ' + ENUM.hospedagem.join(' | '));
      if (m.hospedagem.tipo !== 'nenhuma' && !RE.url.test(String(m.hospedagem.url))) F('"hospedagem.url" precisa começar com https://');
      if (m.hospedagem.protegido_por !== undefined && (!Array.isArray(m.hospedagem.protegido_por) || !m.hospedagem.protegido_por.every(p => ENUM.protecao.indexOf(p) !== -1))) F('"hospedagem.protegido_por" precisa ser lista de ' + ENUM.protecao.join(' | '));
      if (m.repositorio && m.repositorio.visibilidade === 'privado' && m.hospedagem.tipo === 'github-pages') F('repositório privado não publica no GitHub Pages no plano gratuito (use cloudflare-pages)');
    }
    if (ENUM.estado.indexOf(m.estado) === -1) F('"estado" precisa ser ' + ENUM.estado.join(' | '));

    let recursosDoApp = null;
    if (m.interruptores !== null && m.interruptores !== undefined) {
      if (!ehTexto(m.interruptores, 200)) F('"interruptores" precisa ser null ou o caminho do recursos-do-app.json');
      else {
        existe(m.interruptores, '"interruptores"');
        if (raiz && fs.existsSync(path.resolve(raiz, m.interruptores))) {
          try {
            const r = JSON.parse(fs.readFileSync(path.resolve(raiz, m.interruptores), 'utf8'));
            if (r.app !== m.app) F('o ' + m.interruptores + ' é do app "' + r.app + '", não de "' + m.app + '"');
            recursosDoApp = new Set((r.recursos || []).map(x => typeof x === 'string' ? x : x && x.id).filter(Boolean));
          } catch (e) { F('"interruptores": ' + m.interruptores + ' não é um JSON válido'); }
        }
      }
    } else if (m.interruptores === undefined) F('falta "interruptores" (caminho do recursos-do-app.json, ou null se o app ainda não obedece ao RootifyONE)');

    const modulos = lista('modulos', true, (it, onde) => {
      if (!ptEn(it.nome, 120)) F(onde + ': "nome" precisa ter "pt" e "en"');
      if (it.descricao !== undefined && !ptEn(it.descricao, 600)) F(onde + ': "descricao" precisa ter "pt" e "en"');
      if (it.arquivos !== undefined && (!Array.isArray(it.arquivos) || !it.arquivos.every(a => ehTexto(a, 200)))) F(onde + ': "arquivos" precisa ser lista de caminhos');
      if (it.recurso !== undefined) {
        if (!RE.id.test(String(it.recurso))) F(onde + ': "recurso" inválido');
        else if (recursosDoApp && !recursosDoApp.has(it.recurso)) F(onde + ': o recurso "' + it.recurso + '" não está no ' + m.interruptores);
      } else if (recursosDoApp) A(onde + ' (' + it.id + '): módulo sem "recurso" — o Modo DEUS não consegue desligá-lo');
    });
    const dados = lista('dados', true, (it, onde) => {
      if (!ptEn(it.nome, 120)) F(onde + ': "nome" precisa ter "pt" e "en"');
      if (ENUM.onde.indexOf(it.onde) === -1) F(onde + ': "onde" precisa ser ' + ENUM.onde.join(' | '));
      if (typeof it.pessoal !== 'boolean') F(onde + ': "pessoal" precisa ser true ou false (dado que identifica uma pessoa?)');
      if (typeof it.sensivel !== 'boolean') F(onde + ': "sensivel" precisa ser true ou false (sensível pela LGPD: saúde, criança, documento, segredo?)');
      if (it.onde === 'supabase') {
        if (!Array.isArray(it.tabelas) || !it.tabelas.length || !it.tabelas.every(t => RE.tabela.test(String(t)))) F(onde + ': dado no Supabase precisa de "tabelas" (nomes em minúsculas, sem o schema)');
      }
      if (it.sensivel === true && it.cifrado_no_aparelho !== true) A(onde + ' (' + it.id + '): dado sensível sem "cifrado_no_aparelho": true — confira a diretriz de segurança');
      if (it.retencao !== undefined && !ptEn(it.retencao, 300)) F(onde + ': "retencao" precisa ter "pt" e "en"');
    });
    /* 1.7.0: nomes de segredos declarados (lidos antes, porque funções e integrações os citam) */
    const nomesSegredoVistos = new Set();
    const nomesSegredo = new Set((Array.isArray(m.segredos) ? m.segredos : []).map(x => x && x.nome).filter(n => typeof n === 'string'));
    const temListaSegredos = Array.isArray(m.segredos);
    const integracoes = lista('integracoes', true, (it, onde) => {
      if (!ehTexto(it.nome, 120)) F(onde + ': falta "nome"');
      if (ENUM.tipoIntegracao.indexOf(it.tipo) === -1) F(onde + ': "tipo" precisa ser ' + ENUM.tipoIntegracao.join(' | '));
      if (it.host !== undefined && !RE.host.test(String(it.host))) F(onde + ': "host" inválido (só o domínio, ex.: api.github.com)');
      chaveNoLugar(it, onde);
      if (it.contrato !== undefined) { if (!ehTexto(it.contrato, 300)) F(onde + ': "contrato" precisa ser caminho ou URL'); else if (!/^https?:\/\//.test(it.contrato)) existe(it.contrato, onde + ' "contrato"'); }
      if (it.plano !== undefined && !ehTexto(it.plano, 120)) F(onde + ': "plano" precisa ser texto');
      situacaoENota(it, onde, F);
      /* 1.7.0: sentido, app e segredo (todos opcionais) */
      if (it.sentido !== undefined && ENUM.sentido.indexOf(it.sentido) === -1) F(onde + ': "sentido" precisa ser ' + ENUM.sentido.join(' | '));
      if (it.app !== undefined) {
        if (!RE.slug.test(String(it.app))) F(onde + ': "app" precisa ser o slug de outro app da plataforma');
        else if (it.tipo !== 'plataforma' && it.tipo !== 'mcp') F(onde + ': "app" só vale com "tipo" plataforma ou mcp (veio "' + it.tipo + '")');
      }
      if (it.segredo !== undefined) {
        if (it.chave !== 'do-servidor') F(onde + ': "segredo" só vale com "chave": "do-servidor"');
        else if (!nomesSegredo.has(it.segredo)) F(onde + ': "segredo" cita "' + it.segredo + '", que não está na lista "segredos"');
      } else if (temListaSegredos && it.chave === 'do-servidor') A(onde + ' (' + it.id + '): integração com chave do servidor sem "segredo" — diga qual nome da lista "segredos" ela usa');
    });
    const robos = lista('robos', false, (it, onde) => {
      if (!ehTexto(it.workflow, 200)) F(onde + ': falta "workflow" (caminho do .yml)'); else existe(it.workflow, onde + ' "workflow"');
      if (!ehTexto(it.cadencia, 120)) F(onde + ': falta "cadencia"');
      if (!ptEn(it.faz, 300)) F(onde + ': "faz" precisa ter "pt" e "en"');
    });
    const funcoes = lista('funcoes_servidor', false, (it, onde) => {   /* 1.7.0 */
      if (!ptEn(it.nome, 120)) F(onde + ': "nome" precisa ter "pt" e "en"');
      if (ENUM.ondeFuncao.indexOf(it.onde) === -1) F(onde + ': "onde" precisa ser ' + ENUM.ondeFuncao.join(' | '));
      if (it.acesso !== undefined && ENUM.acessoFuncao.indexOf(it.acesso) === -1) F(onde + ': "acesso" precisa ser ' + ENUM.acessoFuncao.join(' | '));
      if (it.arquivos !== undefined) {
        if (!Array.isArray(it.arquivos) || !it.arquivos.every(a => ehTexto(a, 200))) F(onde + ': "arquivos" precisa ser lista de caminhos');
        else it.arquivos.forEach(a => existe(a, onde + ' "arquivos"'));
      }
      if (it.segredos !== undefined) {
        if (!Array.isArray(it.segredos)) F(onde + ': "segredos" precisa ser lista de nomes');
        else it.segredos.forEach(n => { if (!nomesSegredo.has(n)) F(onde + ' (' + it.id + '): cita o segredo "' + n + '", que não está na lista "segredos"'); });
      }
      if (it.descricao !== undefined && !ptEn(it.descricao, 600)) F(onde + ': "descricao" precisa ter "pt" e "en"');
    });
    const idsDe = l => new Set(l.map(x => x && x.id));
    const idM = idsDe(modulos), idD = idsDe(dados), idI = idsDe(integracoes), idR = idsDe(robos), idF = idsDe(funcoes);
    /* 1.7.0: segredos (só NOMES) */
    if (m.segredos !== undefined && m.segredos !== null) lista('segredos', false, (it, onde) => {
      const extras = Object.keys(it).filter(k => ['nome', 'onde', 'para', 'usado_por'].indexOf(k) === -1);
      if (extras.length) F(onde + ': campo(s) não permitido(s) ' + extras.map(k => '"' + k + '"').join(', ') + ' — na lista "segredos" entra só o NOME do segredo, nunca o valor');
      if (typeof it.nome !== 'string' || !RE_NOME_SEGREDO.test(it.nome)) F(onde + ': "nome" inválido (letras, números e _, começando por letra, 3 a 64 caracteres): ' + JSON.stringify(it.nome));
      else {
        if (SEGREDOS.some(([re]) => re.test(it.nome))) F(onde + ': o "nome" parece o VALOR de um segredo — escreva só o nome da variável');
        else if (/^[0-9a-f]{16,}$/i.test(it.nome) || (it.nome.length >= 24 && it.nome.indexOf('_') === -1)) F(onde + ': "nome" parece um valor, não um nome (só dígitos hexadecimais com 16 ou mais caracteres, ou 24 ou mais caracteres sem sublinhado): ' + it.nome.slice(0, 6) + '…');
        if (nomesSegredoVistos.has(it.nome)) F(onde + ': "nome" repetido: ' + it.nome);
        nomesSegredoVistos.add(it.nome);
      }
      if (ENUM.ondeSegredo.indexOf(it.onde) === -1) F(onde + ': "onde" precisa ser ' + ENUM.ondeSegredo.join(' | '));
      if (it.para !== undefined && !ptEn(it.para, 300)) F(onde + ': "para" precisa ter "pt" e "en"');
      if (it.usado_por !== undefined) {
        if (!Array.isArray(it.usado_por)) F(onde + ': "usado_por" precisa ser lista de ids');
        else it.usado_por.forEach(ref => { if (!idF.has(ref) && !idR.has(ref) && !idI.has(ref)) F(onde + ' (' + it.nome + '): "usado_por" cita "' + ref + '", que não é função, robô nem integração do manifesto'); });
      }
    });
    /* 1.7.0: ajustes da conferência do código */
    if (m.conferencia_do_codigo !== undefined) {
      const c = m.conferencia_do_codigo;
      if (!ehObj(c)) F('"conferencia_do_codigo" precisa ser objeto { ignorar_hosts?, pastas_fora?, arquivos_do_cofre? }');
      else {
        Object.keys(c).filter(k => ['ignorar_hosts', 'pastas_fora', 'arquivos_do_cofre'].indexOf(k) === -1).forEach(k => F('"conferencia_do_codigo.' + k + '" não existe no contrato'));
        if (c.ignorar_hosts !== undefined) {
          if (!Array.isArray(c.ignorar_hosts)) F('"conferencia_do_codigo.ignorar_hosts" precisa ser lista de { host, motivo }');
          else c.ignorar_hosts.forEach((h, i) => {
            const o = 'conferencia_do_codigo.ignorar_hosts[' + i + ']';
            if (!ehObj(h) || !RE.host.test(String(h.host))) F(o + ': "host" inválido (só o domínio)');
            if (!ehObj(h) || !ehTexto(h.motivo, 300)) F(o + ': falta o "motivo" (texto visível que explica por que o host é ignorado)');
          });
        }
        ['pastas_fora', 'arquivos_do_cofre'].forEach(campo => {
          if (c[campo] === undefined) return;
          if (!Array.isArray(c[campo]) || !c[campo].every(x => ehTexto(x, 200) && RE.caminho.test(x) && x.split('/').indexOf('..') === -1 && !x.startsWith('/'))) F('"conferencia_do_codigo.' + campo + '" precisa ser lista de caminhos dentro do repositório');
        });
      }
    }
    lista('fluxos', false, (it, onde) => {
      if (!ptEn(it.nome, 120)) F(onde + ': "nome" precisa ter "pt" e "en"');
      if (!ptEn(it.gatilho, 300)) F(onde + ': "gatilho" precisa ter "pt" e "en"');
      if (!Array.isArray(it.passos) || !it.passos.length || !it.passos.every(p => ptEn(p, 300))) F(onde + ': "passos" precisa ser lista não vazia de { pt, en }');
      [['modulos', idM], ['dados', idD], ['integracoes', idI], ['robos', idR], ['funcoes', idF]].forEach(([campo, ids]) => {
        if (it[campo] === undefined) return;
        if (!Array.isArray(it[campo])) { F(onde + ': "' + campo + '" precisa ser lista de ids'); return; }
        it[campo].forEach(ref => { if (!ids.has(ref)) F(onde + ' (' + it.id + '): cita ' + (campo === 'funcoes' ? 'funcao' : campo.replace(/s$/, '')) + ' "' + ref + '" que não existe no manifesto'); });
      });
    });
    lista('arquivos_mestre', false, (it, onde) => {
      if (!ehTexto(it.arquivo, 200)) F(onde + ': falta "arquivo"'); else existe(it.arquivo, onde + ' "arquivo"');
      if (!RE.slug.test(String(it.origem))) F(onde + ': "origem" precisa ser o slug do repositório master (ex.: rootify-one)');
      if (it.versao !== undefined && !RE.versao.test(String(it.versao))) F(onde + ': "versao" inválida');
    });
    lista('dependencias', false, (it, onde) => {
      if (!ehTexto(it.nome, 120)) F(onde + ': falta "nome"');
      if (it.versao !== undefined && !ehTexto(it.versao, 40)) F(onde + ': "versao" precisa ser texto');
      if (!ehTexto(it.licenca, 60)) F(onde + ': falta "licenca" (ex.: MIT)');
      if (ENUM.como.indexOf(it.como) === -1) F(onde + ': "como" precisa ser copiado | cdn');
      if (it.como === 'cdn') A(onde + ' (' + it.nome + '): carregada por CDN — a diretriz pede cópia no repositório (ou integrity)');
    });
    if (!ehObj(m.testes) || !ehTexto(m.testes.comando, 200)) F('falta "testes" { comando, arquivos? }');
    else if (m.testes.arquivos !== undefined) {
      if (!Array.isArray(m.testes.arquivos)) F('"testes.arquivos" precisa ser lista'); else m.testes.arquivos.forEach(a => existe(a, '"testes.arquivos"'));
    }
    if (m.documentos !== undefined) {
      if (!ehObj(m.documentos)) F('"documentos" precisa ser objeto { nome: caminho }');
      else Object.keys(m.documentos).forEach(k => { if (!ehTexto(m.documentos[k], 200)) F('"documentos.' + k + '" precisa ser caminho'); else existe(m.documentos[k], '"documentos.' + k + '"'); });
    }
    if (m.assistone !== undefined && m.assistone !== null) {
      if (!ehObj(m.assistone)) F('"assistone" precisa ser objeto { pacote, contrato }');
      else {
        if (!ehTexto(m.assistone.pacote, 200)) F('"assistone.pacote" precisa ser o caminho do assistone.json'); else existe(m.assistone.pacote, '"assistone.pacote"');
        if (!Number.isInteger(m.assistone.contrato) || m.assistone.contrato < 1) F('"assistone.contrato" precisa ser número inteiro maior ou igual a 1');
      }
    }
    if (m.liga_com !== undefined && (!Array.isArray(m.liga_com) || !m.liga_com.every(s => RE.slug.test(String(s))))) F('"liga_com" precisa ser lista de slugs (ex.: ["rootify-one","solverone-dados"])');

    /* versão bate com o versoes.json do repositório? (os apps usam dois formatos) */
    if (raiz && fs.existsSync(path.join(raiz, 'versoes.json'))) {
      try {
        const v = JSON.parse(fs.readFileSync(path.join(raiz, 'versoes.json'), 'utf8'));
        const lista = Array.isArray(v) ? v : (v && Array.isArray(v.versoes) ? v.versoes : []);
        const topo = lista[0] && (lista[0].versao || lista[0].v);
        if (topo && String(topo) !== String(m.versao)) F('"versao" ' + m.versao + ' não bate com a versão mais recente do versoes.json (' + topo + ')');
      } catch (e) { A('versoes.json não pôde ser lido para conferir a versão'); }
    }
    resumo.contagens = { modulos: modulos.length, dados: dados.length, fluxos: (m.fluxos || []).length, integracoes: integracoes.length, robos: robos.length };
    if (funcoes.length) resumo.contagens.funcoes_servidor = funcoes.length;
    if (temListaSegredos) resumo.contagens.segredos = m.segredos.length;
  } else if (m.nivel === 0) {
    /* 3d. plataforma */
    const servicos = lista('servicos', true, (it, onde) => {
      if (!ptEn(it.nome, 120)) F(onde + ': "nome" precisa ter "pt" e "en"');
      if (ENUM.tipoServico.indexOf(it.tipo) === -1) F(onde + ': "tipo" precisa ser ' + ENUM.tipoServico.join(' | '));
      if (!ehTexto(it.fornecedor, 80)) F(onde + ': falta "fornecedor"');
      if (!ehTexto(it.plano, 120)) F(onde + ': falta "plano" (ex.: "gratuito")');
      chaveNoLugar(it, onde);
      if (it.estado_vivo !== undefined && (!ehObj(it.estado_vivo) || !ehTexto(it.estado_vivo.fonte, 400))) F(onde + ': "estado_vivo" precisa ser { fonte, … }');
      if (it.limites !== undefined && !ptEn(it.limites, 600)) F(onde + ': "limites" precisa ter "pt" e "en"');
      if (it.atualizacao !== undefined && ENUM.atualizacao.indexOf(it.atualizacao) === -1) F(onde + ': "atualizacao" precisa ser ' + ENUM.atualizacao.join(' | '));
      if (it.empresa !== undefined) {
        if (!ehObj(it.empresa) || !ehTexto(it.empresa.nome, 160)) F(onde + ': "empresa" precisa ser { nome, pais?, site?, cnpj? }');
        else {
          if (it.empresa.site !== undefined && !RE.url.test(String(it.empresa.site))) F(onde + ': "empresa.site" precisa começar com https://');
          if (it.empresa.cnpj !== undefined && !/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/.test(String(it.empresa.cnpj))) F(onde + ': "empresa.cnpj" no formato 00.000.000/0000-00');
        }
      }
      /* 1.3.0: capacidades (limite, unidade, período, como mede, o que acontece ao estourar; uso declarado com data) */
      if (it.capacidades !== undefined) {
        if (!Array.isArray(it.capacidades)) F(onde + ': "capacidades" precisa ser lista');
        else {
          const idsCap = {};
          it.capacidades.forEach((c, j) => {
            const o = onde + '.capacidades[' + j + ']';
            if (!ehObj(c) || !RE.slug.test(String(c.id))) { F(o + ': falta "id" (slug, ex.: banco, chamadas, pessoas)'); return; }
            if (idsCap[c.id]) F(o + ': id repetido "' + c.id + '"'); idsCap[c.id] = true;
            if (!ptEn(c.nome, 120)) F(o + ': "nome" precisa ter "pt" e "en"');
            if (typeof c.limite !== 'number' || !(c.limite > 0)) F(o + ': "limite" precisa ser número maior que zero');
            if (!ehTexto(c.unidade, 16)) F(o + ': falta "unidade" (MB, GB, chamadas, pessoas…)');
            if (ENUM.periodo.indexOf(c.periodo) === -1) F(o + ': "periodo" precisa ser ' + ENUM.periodo.join(' | '));
            if (ENUM.medicao.indexOf(c.medicao) === -1) F(o + ': "medicao" precisa ser ' + ENUM.medicao.join(' | '));
            if (ENUM.aoEstourar.indexOf(c.ao_estourar) === -1) F(o + ': "ao_estourar" precisa ser ' + ENUM.aoEstourar.join(' | '));
            if (c.fonte !== undefined && !ehTexto(c.fonte, 400)) F(o + ': "fonte" precisa ser texto (até 400)');
            if (c.nota !== undefined && !ptEn(c.nota, 400)) F(o + ': "nota" precisa ter "pt" e "en"');
            if (c.uso_declarado !== undefined) {
              const u = c.uso_declarado;
              if (!ehObj(u) || typeof u.valor !== 'number' || u.valor < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(String(u.data))) F(o + ': "uso_declarado" precisa ser { valor (número ≥ 0), data (AAAA-MM-DD), por? }');
              else if (u.por !== undefined && !ehTexto(u.por, 80)) F(o + ': "uso_declarado.por" precisa ser texto curto');
            }
            /* 1.6.0: leitura sem chave secreta (o navegador lê o uso numa função pública do Supabase) e alerta antes dos 70 % */
            if (c.leitura !== undefined) {
              const l = c.leitura;
              if (!ehObj(l)) F(o + ': "leitura" precisa ser { tipo, url, chave_publica, campo }');
              else {
                if (c.medicao !== 'automatica-sem-chave') F(o + ': "leitura" só vale com "medicao": "automatica-sem-chave"');
                if (ENUM.tipoLeitura.indexOf(l.tipo) === -1) F(o + ': "leitura.tipo" precisa ser ' + ENUM.tipoLeitura.join(' | '));
                if (!RE.urlRpc.test(String(l.url))) F(o + ': "leitura.url" precisa ser https://<ref>.supabase.co/rest/v1/rpc/<funcao>');
                if (!RE.chavePublica.test(String(l.chave_publica))) F(o + ': "leitura.chave_publica" precisa ser a chave pública sb_publishable_… (nunca outra)');
                if (typeof l.campo !== 'string' || !RE.campo.test(l.campo)) F(o + ': "leitura.campo" precisa ser o nome do campo numérico da resposta (ex.: dias_sem_pulso)');
              }
            }
            if (c.alerta !== undefined && !(typeof c.alerta === 'number' && c.alerta > 0 && (typeof c.limite !== 'number' || c.alerta < c.limite))) F(o + ': "alerta" precisa ser número maior que zero e menor que "limite"');
          });
        }
      }
      if ((it.chave === 'do-servidor' || it.chave === 'publica') && !(Array.isArray(it.capacidades) && it.capacidades.length)) A(onde + ' (' + it.id + '): serviço com chave sem "capacidades" — no mapa aparece como "limite ainda não declarado"');
    });
    const apps = lista('apps', true, (it, onde) => {
      if (!RE.repo.test(String(it.repositorio))) F(onde + ': "repositorio" precisa ser dono/repositorio');
      if (ENUM.visibilidade.indexOf(it.visibilidade) === -1) F(onde + ': "visibilidade" precisa ser publico | privado');
      if (ENUM.hospedagem.indexOf(it.hospedagem) === -1) F(onde + ': "hospedagem" precisa ser ' + ENUM.hospedagem.join(' | '));
      if (it.hospedagem !== 'nenhuma' && !RE.url.test(String(it.url))) F(onde + ': "url" precisa começar com https://');
      if (it.visibilidade === 'privado' && it.hospedagem === 'github-pages') F(onde + ': repositório privado não publica no GitHub Pages no plano gratuito');
      if (ENUM.estado.indexOf(it.estado) === -1) F(onde + ': "estado" precisa ser ' + ENUM.estado.join(' | '));
      if (it.papel !== undefined && ENUM.papel.indexOf(it.papel) === -1) F(onde + ': "papel", quando existe, precisa ser ' + ENUM.papel.join(' | '));   /* 1.8.0 */
      if (it.manifesto !== null && it.manifesto !== undefined && !ehTexto(it.manifesto, 200)) F(onde + ': "manifesto" precisa ser null ou caminho dentro do repositório do app');
      if (it.manifesto === undefined) F(onde + ': falta "manifesto" (caminho ou null quando o app ainda não tem)');
      if (it.nome !== undefined && !ptEn(it.nome, 80)) F(onde + ': "nome", quando existe, precisa ter "pt" e "en"');
    });
    const nos = new Set([].concat(servicos.map(s => s && s.id), apps.map(a => a && a.app)));
    lista('ligacoes', false, (it, onde) => {
      situacaoENota(it, onde, F);
      if (!nos.has(it.de)) F(onde + ': "de" cita "' + it.de + '", que não é serviço nem app do manifesto');
      if (!nos.has(it.para)) F(onde + ': "para" cita "' + it.para + '", que não é serviço nem app do manifesto');
      if (ENUM.tipoLigacao.indexOf(it.tipo) === -1) F(onde + ': "tipo" precisa ser ' + ENUM.tipoLigacao.join(' | '));
    });
    resumo.contagens = { servicos: servicos.length, apps: apps.length, ligacoes: (m.ligacoes || []).length };
  }
  return { faltam, avisos, resumo };
}

/* 1.4.0: situação de uma integração ou ligação (tracejada no ArchONE quando não está "ativa") e nota PT/EN */
function situacaoENota(it, onde, F) {
  if (it.situacao !== undefined && ENUM.situacao.indexOf(it.situacao) === -1) F(onde + ': "situacao" precisa ser ' + ENUM.situacao.join(' | '));
  if (it.nota !== undefined && !ptEn(it.nota, 400)) F(onde + ': "nota" precisa ter "pt" e "en" (até 400)');
}

/* 1.6.0: as chaves públicas que as capacidades declaram em leitura.chave_publica (o único lugar onde uma sb_publishable_ pode aparecer) */
function chavesPublicasDeclaradas(m) {
  const r = [];
  (Array.isArray(m.servicos) ? m.servicos : []).forEach(s => {
    (s && Array.isArray(s.capacidades) ? s.capacidades : []).forEach(c => { if (c && ehObj(c.leitura) && typeof c.leitura.chave_publica === 'string') r.push(c.leitura.chave_publica); });
  });
  return r;
}

/* ---------- 3b. 1.7.0: conferência do código contra o manifesto (sem IA, sem rede; contrato, seção 9) ---------- */
const CODIGO = {
  extensoes: ['.html', '.htm', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.css', '.py', '.sql', '.yml', '.yaml', '.sh', '.toml'],
  pastasFora: ['.git', 'node_modules', 'lib', 'libs', 'vendor', 'dist', 'build', 'coverage', 'teste', 'test', 'tests', 'docs', 'manifestos'],
  maxBytes: 1024 * 1024,
  hostsNeutros: ['localhost', '127.0.0.1', '0.0.0.0', 'example.com', 'example.org', 'example.net', 'www.w3.org', 'w3.org', 'schema.org', 'www.schema.org', 'json-schema.org', 'purl.org', 'www.sitemaps.org', 'ns.adobe.com'],
  hostDaPlataforma: 'solverone.com.br',
  tldReservado: /\.(test|invalid|example|localhost|local)$/,   /* RFC 2606: nunca são endereço de verdade */
  reSensivel: /(key|chave|token|secret|segredo|senha|password|apikey|api_key|bearer|jwt)/i
};
const jsLike = ext => ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx'].indexOf(ext) !== -1;
const hostDe = h => String(h).replace(/^.*@/, '').replace(/:\d*$/, '').replace(/\.+$/, '').toLowerCase();
const cobre = (host, lista) => lista.some(h => host === h || host.endsWith('.' + h));

/* tira do trecho tudo que parece segredo (padrões do verificador e sequências opacas longas) e limita a 120 caracteres */
function mascarar(linha, pos) {
  if (linha.length > 1000) {                       /* linha enorme (arquivo empacotado): só a janela em volta do ponto, para o custo não crescer com o tamanho da linha */
    const de = Math.max(0, (pos || 0) - 300);
    linha = linha.slice(de, de + 600); pos = (pos || 0) - de;
  }
  let t = linha.trim();
  const deslocamento = linha.indexOf(t);
  SEGREDOS.forEach(([re]) => { t = t.replace(new RegExp(re.source, 'g'), '[mascarado]'); });
  t = t.replace(/[A-Za-z0-9_+\/=-]{32,}/g, '[mascarado]');   /* inclui os caracteres do base64 */
  if (t.length <= 120) return t;
  const ini = Math.max(0, Math.min((pos || 0) - deslocamento - 40, t.length - 120));
  return t.slice(ini, ini + 120);
}

/* trecho de um endereço: só esquema e host, mais "…" (nunca usuário, senha, caminho ou consulta, que podem guardar segredo curto) */
function trechoDeEndereco(linha, pos, host) {
  const aqui = /^(https?|wss?):\/\//i.exec(linha.slice(pos, pos + 8)) || /\b(https?|wss?):\/\/$/i.exec(linha.slice(Math.max(0, pos - 12), pos));
  return (aqui ? aqui[1].toLowerCase() : 'https') + '://' + host + '…';
}

function listarArquivosDoCodigo(raiz, pastasFora) {
  const fora = (Array.isArray(pastasFora) ? pastasFora : []).map(p => String(p).replace(/\/+$/, '')).filter(Boolean);
  const achados = [];
  (function andar(dir, rel) {
    let itens;
    try { itens = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
    itens.forEach(it => {
      const r = rel ? rel + '/' + it.name : it.name;
      if (it.isSymbolicLink()) return;
      if (it.isDirectory()) { if (CODIGO.pastasFora.indexOf(it.name) !== -1 || fora.indexOf(r) !== -1) return; andar(path.join(dir, it.name), r); return; }
      if (!it.isFile() || /\.(min|test|spec)\./i.test(it.name) || CODIGO.extensoes.indexOf(path.extname(it.name).toLowerCase()) === -1) return;
      achados.push(r);
    });
  })(raiz, '');
  return achados;
}

/* o texto do segundo argumento de setItem(nome, VALOR): do ponto dado até o ")" que fecha a chamada (conta parênteses e aspas) */
function argumentoAteFechar(linha, de) {
  let prof = 0, asp = null;
  const fim = Math.min(linha.length, de + 500);          /* teto: o custo não cresce com o tamanho da linha */
  for (let i = de; i < fim; i++) {
    const ch = linha[i];
    if (asp) { if (ch === '\\') i++; else if (ch === asp) asp = null; continue; }
    if (ch === '"' || ch === "'" || ch === '`') asp = ch;
    else if (ch === '(' || ch === '[' || ch === '{') prof++;
    else if (ch === ')' || ch === ']' || ch === '}') { if (prof === 0) return linha.slice(de, i); prof--; }
  }
  return linha.slice(de, fim);
}

/* onde começa um comentário // no fim da linha: varre uma vez, sabendo se está dentro de '...', "..." ou `...` (com \ de escape).
   "//" só abre comentário no começo da linha ou depois de espaço, ; , { } ( ) — "https://" nunca abre — e "///" não conta */
function inicioDoComentario(linha) {
  let asp = null;
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    if (asp) { if (ch === '\\') i++; else if (ch === asp) asp = null; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { asp = ch; continue; }
    if (ch === '/' && linha[i + 1] === '/' && linha[i + 2] !== '/' && (i === 0 || /[\s;,{}()]/.test(linha[i - 1]))) return i;
  }
  return linha.length;
}

/* devolve { diferencas, notas, arquivos, ms }. m = manifesto (objeto, nível 1); raiz = pasta do repositório */
function conferirCodigo(m, raiz) {
  const t0 = Date.now();
  const diferencas = [], notas = [];
  const conf = ehObj(m.conferencia_do_codigo) ? m.conferencia_do_codigo : {};
  const ignorados = (Array.isArray(conf.ignorar_hosts) ? conf.ignorar_hosts : []).map(h => h && h.host && hostDe(h.host)).filter(Boolean);
  const cofres = (Array.isArray(conf.arquivos_do_cofre) ? conf.arquivos_do_cofre : []).map(String);
  const integ = (Array.isArray(m.integracoes) ? m.integracoes : []).filter(ehObj);
  const declarados = integ.map(i => i.host && hostDe(i.host)).filter(Boolean);
  let proprio = null;
  try { if (ehObj(m.hospedagem) && m.hospedagem.url) proprio = hostDe(new URL(m.hospedagem.url).host); } catch (e) { /* url ruim já é falha do contrato */ }
  const okHost = [].concat(declarados, proprio ? [proprio] : [], ignorados);
  const okCdn = [].concat(proprio ? [proprio] : [], [CODIGO.hostDaPlataforma], ignorados);
  const faltaVer = new Set(declarados);   /* hosts declarados ainda não vistos no código */
  const arquivos = listarArquivosDoCodigo(raiz, conf.pastas_fora);
  const reUrl = /\b(?:https?|wss?):\/\/([^\s\/"'`<>()\[\]\\?#,;|]+)/gi;
  let lidos = 0;

  arquivos.forEach(rel => {
    const abs = path.join(raiz, rel);
    let buf;
    try { if (fs.statSync(abs).size > CODIGO.maxBytes) return; buf = fs.readFileSync(abs); } catch (e) { return; }
    if (buf.indexOf(0) !== -1) return;                       /* binário */
    lidos++;
    const texto = buf.toString('utf8');
    const ext = path.extname(rel).toLowerCase();
    const ehCofre = path.basename(rel) === 'cofre.js' || cofres.indexOf(rel) !== -1;
    if (faltaVer.size) { const baixo = texto.toLowerCase(); faltaVer.forEach(h => { if (baixo.indexOf(h) !== -1) faltaVer.delete(h); }); }
    if (!/(https?|wss?):\/\/|[Ss]torage|@import|\/\/[a-z0-9.-]+\.[a-z]{2,}\//.test(texto)) return;   /* nada a conferir neste arquivo */
    /* constantes de texto do próprio arquivo (const K = 'chave_x'), para resolver setItem(K, …) */
    const consts = {};
    if (/[Ss]torage/.test(texto)) { const reC = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(['"`])([^'"`\n]*)\2/g; let c; while ((c = reC.exec(texto))) consts[c[1]] = c[3]; }
    const linhas = texto.split(/\r?\n/);
    let blocoJs = false, blocoHtml = false;
    linhas.forEach((linha, n) => {
      const ap = linha.trim();
      /* comentários: bloco de várias linhas e linha só de comentário */
      if (blocoJs) { if (ap.indexOf('*/') !== -1) blocoJs = false; return; }
      if (blocoHtml) { if (ap.indexOf('-->') !== -1) blocoHtml = false; return; }
      if (ap.startsWith('/*') && ap.indexOf('*/') === -1) { blocoJs = true; return; }
      if (ap.startsWith('<!--') && ap.indexOf('-->') === -1) { blocoHtml = true; return; }
      if (!ap || /^(\/\/|\*|\/\*|#|--|<!--)/.test(ap)) return;
      const add = (tipo, host, pos, pronto) => { const d = { tipo }; if (host) d.host = host; d.arquivo = rel; d.linha = n + 1; d.trecho = tipo === 'chave-fora-do-cofre' ? mascarar(pronto, 0) : trechoDeEndereco(linha, pos, host); diferencas.push(d); };
      /* onde começa um comentário // no fim da linha (só JS/TS; "https://" não tem espaço antes do //) */
      let corte = linha.length;
      if (jsLike(ext) && linha.indexOf('//') !== -1) corte = inicioDoComentario(linha);
      const consumidos = new Set();   /* posições de host já tratadas como CDN (não contam de novo no tipo 1) */
      const cdn = (host, pos) => { consumidos.add(pos); host = host.split(/[?#:]/)[0]; if (host.indexOf('.') !== -1 && !cobre(host, okCdn)) add('cdn', host, pos); };
      let r;
      if (ext === '.html' || ext === '.htm' || jsLike(ext)) {
        /* etiquetas: acha o início com regex de texto fixo e o ">" com indexOf, e continua depois dele (custo linear no tamanho da linha) */
        const reIniScript = /<script\b/gi, reSrc = /\bsrc\s*=\s*\\?["']?(?:https?:)?\/\/([^\s\/"'`>\\]+)/i;
        while ((r = reIniScript.exec(linha))) {
          const fimTag = linha.indexOf('>', r.index);
          if (fimTag === -1) break;
          const tag = linha.slice(r.index, fimTag + 1), sm = reSrc.exec(tag);
          if (sm) cdn(hostDe(sm[1]), r.index + sm.index + sm[0].length - sm[1].length);
          reIniScript.lastIndex = fimTag + 1;
        }
        const reIniLink = /<link\b/gi;
        while ((r = reIniLink.exec(linha))) {
          const fimTag = linha.indexOf('>', r.index);
          if (fimTag === -1) break;
          const tag = linha.slice(r.index, fimTag + 1);
          const rl = /\brel\s*=\s*\\?["']?([a-z ]+)/i.exec(tag), hr = /\bhref\s*=\s*\\?["']?(?:https?:)?\/\/([^\s\/"'`>\\]+)/i.exec(tag);
          if (hr && rl && /\b(stylesheet|preload|modulepreload)\b/i.test(rl[1])) cdn(hostDe(hr[1]), r.index + hr.index + hr[0].length - hr[1].length);
          reIniLink.lastIndex = fimTag + 1;
        }
      }
      if (jsLike(ext) || ext === '.html' || ext === '.htm') {
        const reImp = /\bimport\s*(?:[^'"`()]{0,300}?\bfrom\s*)?(['"`])https?:\/\/([^'"`\s\/]+)/g;
        while ((r = reImp.exec(linha))) cdn(hostDe(r[2]), r.index + r[0].length - r[2].length);
        const reImpD = /\bimport\s*\(\s*(['"`])https?:\/\/([^'"`\s\/]+)/g;
        while ((r = reImpD.exec(linha))) cdn(hostDe(r[2]), r.index + r[0].length - r[2].length);
        const reIs = /\bimportScripts\s*\(([^)]{0,1000})\)/g;
        while ((r = reIs.exec(linha))) { const reU = /https?:\/\/([^'"`\s\/]+)/g; let u2; while ((u2 = reU.exec(r[1]))) cdn(hostDe(u2[1]), r.index + r[0].indexOf(r[1]) + u2.index + u2[0].length - u2[1].length); }
      }
      if (ext === '.css' || ext === '.html' || ext === '.htm') {
        const reCss = /(?:@import\s+(?:url\(\s*)?|\bsrc\s*:[^;]{0,300}?url\(\s*)(['"]?)https?:\/\/([^'")\s\/]+)/gi;
        while ((r = reCss.exec(linha))) cdn(hostDe(r[2]), r.index + r[0].length - r[2].length);
      }
      /* 1. hosts não declarados */
      reUrl.lastIndex = 0;
      let u;
      while ((u = reUrl.exec(linha))) {
        if (u.index >= corte) break;
        const bruto = u[1];
        if (consumidos.has(u.index + u[0].length - bruto.length)) continue;
        if (/[${}%*+=]|&#|\.\.\./.test(bruto)) continue;                              /* modelo: não dá para ler o host */
        const h = hostDe(bruto);
        if (!/^[a-z0-9.-]+$/.test(h) || (h.indexOf('.') === -1 && h !== 'localhost') || /^\./.test(h)) continue;
        /* só o contexto de perto importa (a etiqueta aberta mais recente; as últimas 120 letras): não corta a linha inteira a cada endereço */
        const perto = linha.slice(Math.max(0, u.index - 300), u.index), abre = perto.lastIndexOf('<');
        const etiqueta = abre === -1 ? perto : perto.slice(abre), antes = perto.slice(-120);
        if (/^<a\b[^>]*\bhref\s*=\s*\\?["']?$/i.test(etiqueta)) continue;                  /* link de navegação */
        if (/(window\.open\s*\(|\blocation(\.href)?\s*=|\blocation\.(assign|replace)\s*\()\s*\\?["'`]?$/.test(antes)) continue;
        if (/^<meta\b[^>]*\bcontent\s*=\s*\\?["']?$/i.test(etiqueta)) continue;
        if (/^<link\b[^>]*\brel\s*=\s*\\?["']?(canonical|alternate|me|author|license|help|next|prev|shortlink)\b[^>]*\bhref\s*=\s*\\?["']?$/i.test(etiqueta)) continue;
        if (/\b(xmlns(:\w+)?|xlink:href)\s*=\s*\\?["']?$/i.test(antes)) continue;
        if (cobre(h, CODIGO.hostsNeutros) || CODIGO.tldReservado.test(h) || cobre(h, okHost)) continue;
        add('host-nao-declarado', h, u.index);
      }
      /* 2. chaves em localStorage / sessionStorage fora do cofre */
      if (!ehCofre && /[Ss]torage/.test(linha)) {
        const limpo = s2 => String(s2).replace(/keyboard/gi, '').replace(/\b(keydown|keyup|keypress|keycode|keys|event\.key|e\.key)\b/gi, '');
        const sens = s2 => CODIGO.reSensivel.test(limpo(s2));
        const reSet = /\b(?:local|session)Storage\s*\.\s*setItem\s*\(\s*(?:(['"`])([^'"`]*)\1|([A-Za-z_$][\w$.]*))\s*,\s*/g;
        while ((r = reSet.exec(linha))) {
          const nome = r[2] !== undefined ? r[2] : (consts[r[3]] !== undefined ? consts[r[3]] : '');
          if (sens(nome) || sens(argumentoAteFechar(linha, reSet.lastIndex))) add('chave-fora-do-cofre', null, r.index, r[0].slice(0, r[0].lastIndexOf(',')) + ', …');   /* nunca o valor */
        }
        const reCol = /\b(?:local|session)Storage\s*\[\s*(?:(['"`])([^'"`]*)\1|([A-Za-z_$][\w$.]*))\s*\]\s*=(?!=)/g;
        while ((r = reCol.exec(linha))) { const nome = r[2] !== undefined ? r[2] : (consts[r[3]] !== undefined ? consts[r[3]] : ''); if (sens(nome)) add('chave-fora-do-cofre', null, r.index, r[0].replace(/\s*=$/, '') + ' = …'); }
        const rePt = /\b(?:local|session)Storage\s*\.\s*([A-Za-z_$][\w$]*)\s*=(?!=)/g;
        while ((r = rePt.exec(linha))) { if (sens(r[1])) add('chave-fora-do-cofre', null, r.index, r[0].replace(/\s*=$/, '') + ' = …'); }
      }
    });
  });
  integ.forEach(i => { if (i.host && faltaVer.has(hostDe(i.host))) notas.push('integracao-sem-uso: a integração "' + i.id + '" declara o host ' + i.host + ', que não aparece em nenhum arquivo lido (pode viver no servidor ou em outro repositório)'); });
  return { diferencas, notas, arquivos: lidos, ms: Date.now() - t0 };
}

/* texto para a pessoa: agrupa por tipo e host (tipo 2: por arquivo), até 5 arquivo:linha por grupo */
function relatorioDoCodigo(r) {
  const out = [];
  const tipos = ['host-nao-declarado', 'chave-fora-do-cofre', 'cdn'];
  const contagem = {};
  tipos.forEach(t => {
    const ds = r.diferencas.filter(d => d.tipo === t);
    contagem[t] = ds.length;
    if (!ds.length) return;
    out.push('  ' + t + ' (' + ds.length + ')');
    const grupos = {};
    ds.forEach(d => { const k = d.host || d.arquivo; (grupos[k] = grupos[k] || []).push(d); });
    Object.keys(grupos).sort((a, b) => grupos[b].length - grupos[a].length || (a < b ? -1 : 1)).forEach(k => {
      const g = grupos[k];
      out.push('    ' + k + ' — ' + g.length + 'x: ' + g.slice(0, 5).map(d => d.arquivo + ':' + d.linha).join(', ') + (g.length > 5 ? ' (+' + (g.length - 5) + ')' : ''));
    });
  });
  r.notas.forEach(n => out.push('  nota: ' + n));
  out.push('  Conferência do código: ' + r.diferencas.length + ' diferença(s) (' + tipos.map(t => contagem[t] + ' ' + t).join(', ') + '), ' + r.notas.length + ' nota(s), ' + r.arquivos + ' arquivo(s) lido(s) em ' + r.ms + ' ms');
  return out;
}

/* ---------- 4. autoteste: exemplos certos e errados (o verificador nunca aprova por engano) ---------- */
function exemploApp() {
  return {
    contrato: 1, app: 'exemplo-one', nivel: 1, nome: { pt: 'ExemploONE', en: 'ExampleONE' }, versao: '1.2.0', atualizado: '2026-10-23',
    repositorio: { github: 'MarceloNeco/exemplo-one', visibilidade: 'publico', branch: 'main' },
    hospedagem: { tipo: 'github-pages', url: 'https://solverone.com.br/exemplo-one/', protegido_por: [] },
    estado: 'beta', linguagens: ['html', 'css', 'js'], interruptores: null,
    modulos: [{ id: 'inicio', nome: { pt: 'Início', en: 'Home' } }, { id: 'lista', nome: { pt: 'Lista', en: 'List' }, recurso: 'lista' }],
    dados: [{ id: 'itens', nome: { pt: 'Itens', en: 'Items' }, onde: 'supabase', tabelas: ['ex_itens'], pessoal: false, sensivel: false }],
    integracoes: [
      { id: 'supabase', nome: 'Supabase', tipo: 'supabase', host: 'qvdvkqydhnadhewcidia.supabase.co', chave: 'publica', onde_chave: 'nao-se-aplica' },
      { id: 'ia', nome: 'IA da pessoa', tipo: 'ia', chave: 'da-pessoa', onde_chave: 'cofre' }
    ],
    fluxos: [{ id: 'salvar', nome: { pt: 'Salvar item', en: 'Save item' }, gatilho: { pt: 'botão Salvar', en: 'Save button' }, passos: [{ pt: 'grava no Supabase', en: 'writes to Supabase' }], modulos: ['lista'], dados: ['itens'], integracoes: ['supabase'] }],
    robos: [], testes: { comando: 'node teste/rodar.js' }
  };
}
function exemploPlataforma() {
  return {
    contrato: 1, app: 'plataforma', nivel: 0, nome: { pt: 'Plataforma SolverONE', en: 'SolverONE platform' }, versao: '1.0', atualizado: '2026-10-23', linguagens: ['html', 'css', 'js', 'sql'],
    servicos: [
      { id: 'supabase', nome: { pt: 'Supabase', en: 'Supabase' }, tipo: 'banco', fornecedor: 'Supabase', plano: 'gratuito', chave: 'do-servidor', onde_chave: 'secrets-edge-function',
        capacidades: [{ id: 'banco', nome: { pt: 'Tamanho do banco', en: 'Database size' }, limite: 500, unidade: 'MB', periodo: 'total', medicao: 'automatica-com-chave', ao_estourar: 'pausa', uso_declarado: { valor: 120, data: '2026-11-14', por: 'dono' } }] },
      { id: 'github-pages', nome: { pt: 'GitHub Pages', en: 'GitHub Pages' }, tipo: 'hospedagem', fornecedor: 'GitHub', plano: 'gratuito', chave: 'nenhuma', onde_chave: 'nao-se-aplica' }
    ],
    apps: [{ app: 'exemplo-one', repositorio: 'MarceloNeco/exemplo-one', visibilidade: 'publico', hospedagem: 'github-pages', url: 'https://solverone.com.br/exemplo-one/', manifesto: 'arquitetura.json', estado: 'beta' }],
    ligacoes: [{ de: 'exemplo-one', para: 'supabase', tipo: 'le' }, { de: 'github-pages', para: 'exemplo-one', tipo: 'hospeda' }]
  };
}
/* repositórios de mentira para o autoteste da conferência do código; devolve quantos exemplos rodou */
function codigoDoAutoteste(erros) {
  let n = 0;
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'arq-autoteste-'));
  const montar = arquivos => {
    const d = fs.mkdtempSync(path.join(base, 'repo-'));
    Object.keys(arquivos).forEach(k => { const f = path.join(d, k); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, arquivos[k]); });
    return d;
  };
  const manifesto = extra => Object.assign(exemploApp(), extra || {});
  const quando = (nome, arquivos, extra, confere) => {
    n++;
    try {
      const raiz = montar(arquivos);
      const r = conferirCodigo(manifesto(extra), raiz);
      const msg = confere(r, raiz);
      if (msg) erros.push('código: ' + nome + ' (' + msg + ')');
    } catch (e) { erros.push('código: ' + nome + ' (erro: ' + e.message + ')'); }
  };
  const tipos = r => r.diferencas.map(d => d.tipo).join(',');
  const so = (r, esperado) => tipos(r) === esperado ? '' : 'veio "' + tipos(r) + '", esperado "' + esperado + '"';
  try {
    quando('host declarado passa', { 'app.js': "fetch('https://qvdvkqydhnadhewcidia.supabase.co/rest/v1/x');\n" }, null, r => so(r, ''));
    quando('fetch de host não declarado é apontado', { 'js/app.js': "const a = 1;\nfetch('https://api.outro.com.br/v1/x');\n" }, null, r => so(r, 'host-nao-declarado') || (r.diferencas[0].arquivo === 'js/app.js' && r.diferencas[0].linha === 2 && r.diferencas[0].host === 'api.outro.com.br' ? '' : 'arquivo, linha ou host errado'));
    quando('subdomínio de host declarado passa', { 'app.js': "fetch('https://abc.qvdvkqydhnadhewcidia.supabase.co/x');\n" }, null, r => so(r, ''));
    quando('link de âncora não é apontado', { 'index.html': '<a class="x" href="https://github.com/MarceloNeco/exemplo-one">código</a>\n' }, null, r => so(r, ''));
    quando('linha de comentário não é apontada', { 'app.js': "// veja https://api.outro.com.br/doc\n/* https://api.outro.com.br */\n * https://api.outro.com.br\n/* bloco\n https://api.outro.com.br\n*/\n" }, null, r => so(r, ''));
    quando('setItem de token fora do cofre é apontado', { 'app.js': "localStorage.setItem('meu_token', t);\n" }, null, r => so(r, 'chave-fora-do-cofre'));
    quando('o mesmo dentro de cofre.js passa', { 'js/cofre.js': "localStorage.setItem('meu_token', t);\n" }, null, r => so(r, ''));
    quando('arquivos_do_cofre também libera', { 'js/guardar.js': "sessionStorage['apikey'] = t;\n" }, { conferencia_do_codigo: { arquivos_do_cofre: ['js/guardar.js'] } }, r => so(r, ''));
    quando('chave comum do navegador (idioma) não é apontada', { 'app.js': "localStorage.setItem('idioma', 'pt');\nlocalStorage.setItem('atalho', e.keyCode);\n" }, null, r => so(r, ''));
    quando('nome guardado em constante do arquivo é resolvido', { 'app.js': "const K = 'solver_jwt';\nlocalStorage.setItem(K, v);\nlocalStorage.chaveApi = v;\n" }, null, r => so(r, 'chave-fora-do-cofre,chave-fora-do-cofre'));
    quando('CDN em script src é apontada (e não conta como host)', { 'index.html': '<script src="https://cdn.exemplo-lib.com/lib.js"></script>\n<link rel="stylesheet" href="https://fonts.exemplo-lib.com/a.css">\n<script src="https://solverone.com.br/exemplo-one/x.js"></script>\n' }, null, r => so(r, 'cdn,cdn'));
    quando('CDN em import e @import é apontada', { 'a.js': "import x from 'https://esm.exemplo-lib.com/x.js';\nconst m = await import('https://esm.exemplo-lib.com/y.js');\n", 'a.css': "@import url(https://fonts.exemplo-lib.com/f.css);\n@font-face { src: url(https://fonts.exemplo-lib.com/f.woff2); }\n" }, null, r => so(r, 'cdn,cdn,cdn,cdn'));
    quando('ignorar_hosts silencia o host e a CDN', { 'a.js': "fetch('https://api.outro.com.br/x');\n", 'i.html': '<script src="https://cdn.outro.com.br/a.js"></script>\n' }, { conferencia_do_codigo: { ignorar_hosts: [{ host: 'outro.com.br', motivo: 'teste' }] } }, r => so(r, ''));
    quando('endereço com modelo, XML e hosts neutros não são apontados', { 'a.js': "fetch(`https://${h}/x`);\nconst ns = 'http://www.w3.org/2000/svg'; const l = 'http://localhost:8080/';\n" }, null, r => so(r, ''));
    quando('comentário no fim da linha não é apontado', { 'a.js': "const a = 1; // https://api.outro.com.br\n" }, null, r => so(r, ''));
    quando('integração sem uso é só nota', { 'a.js': 'var a = 1;\n' }, null, r => (r.diferencas.length === 0 && r.notas.length === 1 && /integracao-sem-uso/.test(r.notas[0])) ? '' : 'diferenças ' + r.diferencas.length + ', notas ' + r.notas.length);
    quando('pastas, arquivos grandes e binários não são lidos', { 'node_modules/x/a.js': "fetch('https://api.outro.com.br/x');\n", 'docs/a.html': '<script src="https://cdn.outro.com.br/a.js"></script>\n', 'a.min.js': "fetch('https://api.outro.com.br/x');\n", 'b.js': "fetch('https://api.outro.com.br/x');\n" + ' '.repeat(1024 * 1024), 'c.js': "fetch('https://api.outro.com.br/x');\n\u0000", 'ext/d.js': "fetch('https://api.outro.com.br/x');\n" }, { conferencia_do_codigo: { pastas_fora: ['ext'] } }, r => so(r, ''));
    quando('segredo montado em tempo de execução sai mascarado', {}, null, (r, raiz) => {
      const falso = 'sk-' + 'Ab1'.repeat(12);                     /* nunca escrito por extenso neste arquivo */
      fs.writeFileSync(path.join(raiz, 'a.js'), "localStorage.setItem('token', '" + falso + "');\nfetch('https://api.outro.com.br/x?k=" + 'x9'.repeat(20) + "');\n");
      const r2 = conferirCodigo(manifesto(), raiz);
      if (r2.diferencas.length !== 2) return 'esperava 2 diferenças, veio ' + r2.diferencas.length;
      const bruto = JSON.stringify(r2.diferencas);
      if (bruto.indexOf('Ab1Ab1') !== -1 || bruto.indexOf('x9x9x9') !== -1 || SEGREDOS.some(([re]) => re.test(bruto)) || r2.diferencas.some(d => d.trecho.length > 120)) return 'o trecho deixou passar o segredo';
      return r2.diferencas[1].trecho === 'https://api.outro.com.br…' && /^localStorage\.setItem\('token', …$/.test(r2.diferencas[0].trecho) ? '' : 'trecho fora do formato';   /* a chave-fora-do-cofre nunca leva o valor; o endereço leva só esquema e host (CA-36) */
    });
    /* o exemplo exato do pedido: --codigo-estrito muda o código de saída; --sem-arquivos é recusado; nível 0 não se aplica */
    n++;
    {
      const raiz = montar({ 'a.js': "fetch('https://api.outro.com.br/x');\n" });
      const man = path.join(raiz, 'arquitetura.json');
      fs.writeFileSync(man, JSON.stringify(manifesto({ interruptores: null })));
      const mudo = console.log, mudoE = console.error;
      let c1, c2, c3, c4;
      try { console.log = console.error = () => {}; c1 = principal([man, '--codigo'], { pularAutoteste: true }); c2 = principal([man, '--codigo-estrito'], { pularAutoteste: true }); c3 = principal([man, '--codigo', '--sem-arquivos'], { pularAutoteste: true }); c4 = principal([man], { pularAutoteste: true }); } finally { console.log = mudo; console.error = mudoE; }
      if (c1 !== 0 || c2 !== 1) erros.push('código: --codigo-estrito muda o código de saída (--codigo ' + c1 + ', --codigo-estrito ' + c2 + ')');
      if (c3 !== 2) erros.push('código: --codigo com --sem-arquivos é recusado (código ' + c3 + ')');
      if (c4 !== 0) erros.push('código: sem --codigo a saída não muda (código ' + c4 + ')');
      n += 2;
      const pl = path.join(raiz, 'plataforma.json');
      fs.writeFileSync(pl, JSON.stringify(exemploPlataforma()));
      let saida = '';
      try { console.log = l => { saida += l + '\n'; }; principal([pl, '--codigo'], { pularAutoteste: true }); } finally { console.log = mudo; }
      if (!/não se aplica ao nível 0/.test(saida)) erros.push('código: nível 0 não se aplica (a saída não disse)');
    }
    /* função com arquivo que não existe reprova quando o repositório está à mão */
    n++;
    {
      const raiz = montar({ 'ok.js': 'x\n' });
      const y = exemploApp(); y.funcoes_servidor = [{ id: 'f', nome: { pt: 'F', en: 'F' }, onde: 'cloudflare-worker', arquivos: ['ok.js', 'falta.js'] }];
      const rr = analisar(JSON.stringify(y), { raiz });
      if (rr.faltam.length !== 1 || !/falta\.js/.test(rr.faltam[0])) erros.push('código: arquivo de função inexistente reprova (1.7.0) (' + rr.faltam.join('; ') + ')');
    }
    /* 1.7.0 revisão: tempo linear em linha longa (900 KB numa linha só; 2 s é folga para CI lenta, o normal é bem menos) */
    const LIM_MS = 2000;
    const rapido = (r, extra) => r.ms < LIM_MS ? (extra ? extra(r) : '') : 'levou ' + r.ms + ' ms (limite ' + LIM_MS + ')';
    quando('linha longa com <link repetido é linear', { 'a.html': 'https:// ' + '<link '.repeat(150000) }, null, r => rapido(r));
    quando('linha longa com <script repetido é linear', { 'a.html': 'https:// ' + '<script '.repeat(112000) }, null, r => rapido(r));
    quando('linha longa com import repetido é linear', { 'a.js': 'https:// ' + 'import '.repeat(128000) }, null, r => rapido(r));
    quando('linha longa com import e aspas misturados é linear', { 'a.js': 'https:// ' + "import x ' ".repeat(80000) + 'import "'.repeat(10000) }, null, r => rapido(r));
    quando('linha longa com importScripts( repetido é linear', { 'a.js': 'https:// ' + 'importScripts('.repeat(64000) }, null, r => rapido(r));
    quando('linha longa com src: repetido em CSS é linear', { 'a.css': 'https:// ' + 'src:'.repeat(220000) }, null, r => rapido(r));
    quando('linha longa com setItem( aberto repetido é linear', { 'a.js': 'https:// ' + "localStorage.setItem('a',(".repeat(33000) }, null, r => rapido(r));
    quando('linha longa com muitos endereços é linear e aponta todos', { 'a.js': "fetch('https://api.outro.com.br/x');".repeat(26000) }, null, r => rapido(r, q => q.diferencas.length === 26000 ? '' : 'esperava 26000 diferenças, veio ' + q.diferencas.length));
    quando('linha longa com <a e endereços repetidos é linear', { 'a.html': '<a <a https://api.outro.com.br/x '.repeat(28000) }, null, r => rapido(r));
    const fim200k = tag => 'a '.repeat(100000) + tag + '\n';
    quando('script de CDN no fim de uma linha de 200 KB ainda é apontado', { 'a.html': 'https:// ' + '<script '.repeat(25000) + '<script src="https://cdn.example.org/x.js">\n' }, null, r => so(r, 'cdn'));
    quando('link de CDN no fim de uma linha de 200 KB ainda é apontado', { 'a.html': 'https:// ' + '<link '.repeat(30000) + '<link rel="stylesheet" href="https://cdn.example.org/x.css">\n' }, null, r => so(r, 'cdn'));
    quando('import de CDN no fim de uma linha de 200 KB ainda é apontado', { 'a.js': 'https:// ' + 'import '.repeat(28000) + "import x from 'https://cdn.example.org/x.js';\n" }, null, r => so(r, 'cdn'));
    quando('script, link e import de CDN depois de 200 KB de texto comum são apontados', { 'a.html': 'https:// ' + fim200k('<script src="https://cdn.example.org/x.js"></script>'), 'b.html': 'https:// ' + fim200k('<link rel="stylesheet" href="https://cdn.example.org/x.css">'), 'c.js': 'https:// ' + fim200k("import x from 'https://cdn.example.org/x.js';") }, null, r => so(r, 'cdn,cdn,cdn'));
    /* revisão: o trecho de chave-fora-do-cofre nunca leva o valor */
    const valorFalso = 'Hunter2-' + 'Hunter2';                     /* montado aqui, nunca escrito por extenso */
    const capturar = fn => { let saida = ''; const mudo = console.log, mudoE = console.error; try { console.log = l => { saida += l + '\n'; }; console.error = l => { saida += l + '\n'; }; fn(); } finally { console.log = mudo; console.error = mudoE; } return saida; };
    quando('valor de setItem de chave não aparece no trecho nem na saída', { 'a.js': "localStorage.setItem('password','" + valorFalso + "');\nsessionStorage.setItem( \"token\" , '" + valorFalso + "' );\n" }, null, (r, raiz) => {
      if (tipos(r) !== 'chave-fora-do-cofre,chave-fora-do-cofre') return 'veio "' + tipos(r) + '"';
      if (JSON.stringify(r).indexOf('Hunter2') !== -1) return 'o valor está no objeto das diferenças';
      if (!r.diferencas.every(d => /…$/.test(d.trecho) && /^(local|session)Storage\.setItem\(\s*['"](password|token)['"]\s*, …$/.test(d.trecho))) return 'trecho fora do formato: ' + JSON.stringify(r.diferencas.map(d => d.trecho));
      const man = path.join(raiz, 'arquitetura.json'); fs.writeFileSync(man, JSON.stringify(manifesto()));
      const texto = capturar(() => principal([man, '--codigo'], { pularAutoteste: true }));
      const js = capturar(() => principal([man, '--json'], { pularAutoteste: true }));
      return (texto + js).indexOf('Hunter2') === -1 && /"tipo":"chave-fora-do-cofre"/.test(js) ? '' : 'o valor apareceu na saída em texto ou em JSON';
    });
    quando('valor de atribuição de chave (ponto e colchetes) não aparece no trecho', { 'a.js': "localStorage.token = '" + valorFalso + "';\nlocalStorage['password'] = '" + valorFalso + "';\nsessionStorage.apiKey = x + '" + valorFalso + "';\n" }, null, r => {
      if (tipos(r) !== 'chave-fora-do-cofre,chave-fora-do-cofre,chave-fora-do-cofre') return 'veio "' + tipos(r) + '"';
      if (JSON.stringify(r).indexOf('Hunter2') !== -1) return 'o valor está no objeto das diferenças';
      return r.diferencas.every(d => /…$/.test(d.trecho)) ? '' : 'trecho sem corte: ' + JSON.stringify(r.diferencas.map(d => d.trecho));
    });
    quando('sequência opaca com + / = também sai mascarada', { 'a.js': "fetch('https://api.outro.com.br/x', { h: '" + ['Qk9v', '+Zm9v', 'YmFy', '/Q2Fz', 'ZG9v', '+Zm9v', 'YmFy', '/QQ=='].join('') + "' });\n" }, null, r => {
      if (tipos(r) !== 'host-nao-declarado') return 'veio "' + tipos(r) + '"';
      return /Zm9vYmFy|Q2FzZG9v/.test(r.diferencas[0].trecho) ? 'a sequência base64 passou' : '';
    });
    /* revisão: palavras inofensivas com "keyboard" */
    quando('keyboardLayout e parentes não são apontados', { 'a.js': "localStorage.setItem('keyboardLayout','x');\nlocalStorage.setItem('onScreenKeyboard','1');\nlocalStorage.setItem('KEYBOARD_MODE','2');\nlocalStorage.setItem('apiKeyboard','3');\n" }, null, r => so(r, ''));
    quando('apiKey, key e userToken continuam apontados', { 'a.js': "localStorage.setItem('apiKey','x');\nlocalStorage.setItem('key','x');\nlocalStorage.setItem('userToken','x');\n" }, null, r => so(r, 'chave-fora-do-cofre,chave-fora-do-cofre,chave-fora-do-cofre'));
    /* revisão: "//" dentro de texto não esconde o resto da linha */
    quando('// dentro de texto entre aspas não esconde o resto da linha', { 'a.js': "var s = 'a // b'; fetch('https://hid.outro.com.br/q');\nvar t = \"x // y\"; fetch('https://hid2.outro.com.br/q');\nvar u = `p // q`; fetch('https://hid3.outro.com.br/q');\nvar v = 'it\\'s // w'; fetch('https://hid4.outro.com.br/q');\n" }, null, r => so(r, 'host-nao-declarado,host-nao-declarado,host-nao-declarado,host-nao-declarado') || (r.diferencas.map(d => d.host).join(',') === 'hid.outro.com.br,hid2.outro.com.br,hid3.outro.com.br,hid4.outro.com.br' ? '' : 'hosts: ' + r.diferencas.map(d => d.host).join(',')));
    quando('comentário de verdade depois de texto com // ainda é ignorado', { 'a.js': "x = 1; // see https://docs.outro.com.br\nvar s = 'a // b'; // veja https://docs2.outro.com.br\nfetch('https://api.outro.com.br/x');\n" }, null, r => so(r, 'host-nao-declarado') || (r.diferencas[0].host === 'api.outro.com.br' ? '' : 'host ' + r.diferencas[0].host));
    /* segunda revisão (CA-36): o trecho de endereço (host-nao-declarado e cdn) leva só esquema e host, nunca usuário, senha, caminho ou consulta */
    {
      const V = ['Zq4' + 'Lm8' + 'Xv', 'k9Rt' + 'w3Pz', 'Mn5' + 'Bc7' + 'Hd1', 'p8Ys' + 'u2Qe' + 'Tf', 'a1B2' + 'c3D4' + 'e5F6', 'Gh7' + 'Jk9' + 'Lm3' + 'Np', 'r4St' + 'v6Wx', 'Yz2' + 'Ab4' + 'Cd6' + 'Ef'];   /* 8 a 14 caracteres, montados aqui, nunca escritos por extenso */
      const reTrecho = /^[a-z][a-z0-9+.-]*:\/\/[^\/?#@\s]+…$/;
      const arquivosCA36 = {
        'a.js': 'fetch("https://api.ext-one.com/a?apikey=' + V[0] + '", {headers:{Authorization:\'Bearer ' + V[1] + '\'}});\n' +
                "var h = {'x-api-key':'" + V[2] + "', u:'https://api.ext-two.com/'};\n" +
                'var d = "https://user:' + V[3] + '@db.ext-three.com/x";\n' +
                'new WebSocket("wss://ext-four.com/s?token=' + V[4] + '");\n',
        'b.html': '<script src="https://cdn.host-a.com/lib.js?key=' + V[5] + '"></script>\n' +
                  '<link rel="stylesheet" href="https://user:' + V[6] + '@cdn.host-b.com/a.css">\n' +
                  '<script src="https://cdn.host-c.com?key=' + V[7] + '"></script>\n'
      };
      quando('trecho de endereço leva só esquema e host (valores curtos não vazam)', arquivosCA36, null, (r, raiz) => {
        if (r.diferencas.length !== 7) return 'esperava 7 diferenças, veio "' + tipos(r) + '"';
        const vazou = V.filter(x => JSON.stringify(r).indexOf(x) !== -1);
        if (vazou.length) return 'valor no objeto das diferenças: ' + vazou.length + ' de ' + V.length;
        const ruins = r.diferencas.filter(d => !reTrecho.test(d.trecho));
        if (ruins.length) return 'trecho fora do formato esquema://host…: ' + JSON.stringify(ruins.map(d => d.trecho));
        if (!r.diferencas.every(d => d.host && d.arquivo && d.linha)) return 'host, arquivo e linha precisam continuar';
        const man = path.join(raiz, 'arquitetura.json'); fs.writeFileSync(man, JSON.stringify(manifesto()));
        const texto = capturar(() => principal([man, '--codigo'], { pularAutoteste: true }));
        const js = capturar(() => principal([man, '--json'], { pularAutoteste: true }));
        const acho = V.filter(x => (texto + js).indexOf(x) !== -1);
        return acho.length ? 'valor na saída em texto ou JSON: ' + acho.length + ' de ' + V.length : '';
      });
    }
    /* segunda revisão (CA-32): "//" fora de aspas que não abre comentário (fim de expressão regular) não esconde o resto da linha */
    quando('// no fim de uma expressão regular não esconde o endereço seguinte', { 'a.js': "var re = /^https?:\\/\\//; fetch('https://hid.outro.com.br/x');\n" }, null, r => so(r, 'host-nao-declarado') || (r.diferencas[0].host === 'hid.outro.com.br' ? '' : 'host ' + r.diferencas[0].host));
    /* segunda revisão (CA-37): manifesto que reprova no contrato não é varrido, e a varredura nunca quebra com tipo errado */
    quando('conferirCodigo aceita listas com tipo errado sem quebrar', { 'a.js': "fetch('https://api.outro.com.br/x');\n" }, { conferencia_do_codigo: { pastas_fora: 'x', ignorar_hosts: 'y', arquivos_do_cofre: 5 } }, r => so(r, 'host-nao-declarado'));
    n++;
    {
      const raiz = montar({ 'a.js': "fetch('https://api.outro.com.br/x');\n" });
      const man = path.join(raiz, 'arquitetura.json');
      fs.writeFileSync(man, JSON.stringify(manifesto({ conferencia_do_codigo: { pastas_fora: 'x' } })));
      let saida = '', cod, caiu = '';
      try { saida = capturar(() => { cod = principal([man, '--codigo', '--raiz', raiz], { pularAutoteste: true }); }); } catch (e) { caiu = ' (quebrou: ' + String(e.stack || e).split('\n').slice(0, 2).join(' | ') + ')'; }
      let js = '', codJ, caiuJ = '';
      try { js = capturar(() => { codJ = principal([man, '--json', '--raiz', raiz], { pularAutoteste: true }); }); } catch (e) { caiuJ = ' (quebrou: ' + String(e.message) + ')'; }
      let objJ = null; try { objJ = JSON.parse(js.slice(js.indexOf('{'), js.lastIndexOf('}') + 1)); } catch (e) { /* conferido abaixo */ }
      if (caiu || caiuJ) erros.push('código: manifesto reprovado não varre o código' + caiu + caiuJ);
      else if (cod !== 1 || codJ !== 1) erros.push('código: manifesto reprovado sai com 1 (códigos ' + cod + ',' + codJ + ')');
      else if (!/pastas_fora/.test(saida) || !/conferência do código: não rodou/.test(saida)) erros.push('código: manifesto reprovado diz o contrato e que a conferência não rodou (' + saida.trim().slice(0, 120) + ')');
      else if (/TypeError|^\s+at /m.test(saida + js)) erros.push('código: manifesto reprovado não mostra pilha de erro');
      else if (!objJ || !Array.isArray(objJ.diferencas) || objJ.diferencas.length !== 0 || !Array.isArray(objJ.notas) || !objJ.notas.length) erros.push('código: --json de manifesto reprovado traz diferencas vazio e uma nota (' + js.trim().slice(0, 120) + ')');
    }
    /* revisão: --raiz que não existe é erro de uso (código 2), com ou sem --codigo */
    n++;
    {
      const raiz = montar({ 'a.js': 'var a = 1;\n' });
      const man = path.join(raiz, 'arquitetura.json');
      fs.writeFileSync(man, JSON.stringify(manifesto()));
      const sumiu = path.join(raiz, 'nao', 'existe');
      const arquivoNoLugar = path.join(raiz, 'a.js');
      const cs = [];
      const msgs = capturar(() => { cs.push(principal([man, '--raiz', sumiu], { pularAutoteste: true }), principal([man, '--raiz', sumiu, '--codigo'], { pularAutoteste: true }), principal([man, '--codigo-estrito', '--raiz', arquivoNoLugar], { pularAutoteste: true })); });
      if (cs.join(',') !== '2,2,2') erros.push('código: --raiz que não existe é erro de uso (códigos ' + cs.join(',') + ')');
      else if (!/--raiz/.test(msgs) || !/não existe|não é uma pasta/.test(msgs)) erros.push('código: --raiz que não existe diz o motivo (' + msgs.trim().slice(0, 100) + ')');
    }
  } finally { fs.rmSync(base, { recursive: true, force: true }); }
  return n;
}

function autoteste() {
  const casos = [];
  const certo = (nome, obj, avisosEsperados) => casos.push([nome, obj, 0, avisosEsperados || 0]);
  const errado = (nome, obj, motivo) => casos.push([nome, obj, 1, undefined, motivo]);   /* motivo: trecho que a mensagem de falha tem de conter (reprovar pelo motivo certo) */
  const app = exemploApp;
  certo('app completo passa', app());
  certo('plataforma completa passa', exemploPlataforma());
  let x;
  x = app(); x.contrato = 2; errado('contrato diferente de 1 reprova', x);
  x = app(); x.assistone = { pacote: 'assistone.json', contrato: 1 }; certo('assistone com pacote e contrato passa (1.5.0)', x);
  x = app(); x.assistone = { pacote: 'assistone.json' }; errado('assistone sem contrato reprova (1.5.0)', x);
  x = app(); x.assistone = { pacote: 'assistone.json', contrato: 0 }; errado('assistone com contrato 0 reprova (1.5.0)', x);
  x = app(); x.assistone = 'assistone.json'; errado('assistone que não é objeto reprova (1.5.0)', x);
  x = app(); x.app = 'Exemplo ONE'; errado('slug com espaço e maiúscula reprova', x);
  x = app(); x.nome = { pt: 'Só PT' }; errado('nome sem en reprova', x);
  x = app(); x.versao = 'v1'; errado('versão fora do padrão reprova', x);
  x = app(); x.modulos.push({ id: 'lista', nome: { pt: 'Outra', en: 'Other' } }); errado('id repetido reprova', x);
  x = app(); x.fluxos[0].integracoes = ['github']; errado('fluxo citando integração inexistente reprova', x);
  x = app(); x.integracoes[1].onde_chave = 'secrets-edge-function'; errado('chave da pessoa fora do cofre reprova', x);
  x = app(); x.integracoes[0].chave = 'do-servidor'; x.integracoes[0].onde_chave = 'cofre'; errado('chave do servidor no cofre reprova', x);
  x = app(); x.integracoes[0].chave = 'nenhuma'; x.integracoes[0].onde_chave = 'cofre'; errado('chave nenhuma com lugar de chave reprova', x);
  x = app(); x.integracoes[1].onde_chave = 'vault-supabase'; errado('chave da pessoa no Vault reprova (Vault é só para chave do servidor, 1.2.0)', x);
  x = app(); x.integracoes[0].chave = 'do-servidor'; x.integracoes[0].onde_chave = 'vault-supabase'; certo('chave do servidor no Supabase Vault passa (1.2.0)', x);
  x = app(); x.integracoes[0].chave = 'do-servidor'; x.integracoes[0].onde_chave = 'servidor-proprio'; certo('chave do servidor numa VPS do dono passa (1.2.0)', x);
  x = app(); x.integracoes[0].chave = 'do-servidor'; x.integracoes[0].onde_chave = 'planilha'; errado('lugar de chave desconhecido reprova', x);
  x = app(); x.descricao = { pt: 'chave sb_secret_abcdefghijklmnop1234', en: 'x' }; errado('segredo do Supabase no texto reprova', x);
  x = app(); x.descricao = { pt: 'token ghp_' + 'A'.repeat(36), en: 'x' }; errado('token do GitHub no texto reprova', x);
  x = app(); x.descricao = { pt: 'fale com fulano@gmail.com', en: 'x' }; errado('e-mail de pessoa reprova', x);
  x = app(); x.descricao = { pt: 'fale com contato@solverone.com.br', en: 'write to contato@solverone.com.br' }; certo('e-mail de função @solverone.com.br passa', x);
  x = app(); x.dados[0].tabelas = []; errado('dado no Supabase sem tabelas reprova', x);
  x = app(); delete x.dados[0].pessoal; errado('dado sem "pessoal" reprova', x);
  x = app(); x.repositorio.visibilidade = 'privado'; errado('repositório privado no GitHub Pages reprova', x);
  x = app(); delete x.interruptores; errado('sem o campo interruptores reprova', x);
  x = app(); x.robos = [{ id: 'r', cadencia: 'diária', faz: { pt: 'x', en: 'y' } }]; errado('robô sem workflow reprova', x);
  x = app(); x.dados[0].sensivel = true; certo('dado sensível sem cifra passa com aviso', x, 1);
  x = app(); x.dependencias = [{ nome: 'lib', versao: '1', licenca: 'MIT', como: 'cdn' }]; certo('dependência por CDN passa com aviso', x, 1);
  x = app(); x.dependencias = [{ nome: 'lib', versao: '1', licenca: 'MIT', como: 'baixado' }]; errado('dependência com "como" desconhecido reprova', x);
  x = exemploPlataforma(); x.servicos = []; errado('plataforma sem serviços reprova', x);
  x = exemploPlataforma(); x.ligacoes[0].para = 'cloudflare'; errado('ligação para nó inexistente reprova', x);
  x = exemploPlataforma(); x.apps[0].manifesto = undefined; errado('app da plataforma sem o campo manifesto reprova', x);
  x = exemploPlataforma(); x.servicos[0].onde_chave = 'cofre'; errado('serviço com chave do servidor no cofre reprova', x);
  x = exemploPlataforma(); x.nivel = 2; errado('nível 2 não existe', x);
  x = exemploPlataforma(); delete x.servicos[0].capacidades; certo('serviço com chave sem capacidades passa com aviso (1.3.0)', x, 1);
  x = exemploPlataforma(); x.apps[0].papel = 'robo'; errado('papel desconhecido reprova (1.8.0)', x, 'papel');
  ['aplicativo', 'motor', 'plataforma'].forEach(v => { x = exemploPlataforma(); x.apps[0].papel = v; certo('papel ' + v + ' passa (1.8.0)', x); });
  x = app(); x.integracoes[1].situacao = 'por-usuario'; x.integracoes[1].nota = { pt: 'cada pessoa liga a sua', en: 'each person connects their own' }; certo('integração por usuário com nota passa (1.4.0)', x);
  x = app(); x.integracoes[1].situacao = 'planejada'; errado('situação desconhecida reprova (1.4.0)', x);
  x = app(); x.integracoes[1].situacao = 'em-construcao'; x.integracoes[1].nota = { pt: 'só PT' }; errado('nota sem en reprova (1.4.0)', x);
  x = exemploPlataforma(); x.ligacoes[0].situacao = 'em-construcao'; x.ligacoes[0].nota = { pt: 'em construção', en: 'under construction' }; certo('ligação em construção passa (1.4.0)', x);
  x = exemploPlataforma(); delete x.servicos[0].capacidades[0].ao_estourar; errado('capacidade sem ao_estourar reprova (1.3.0)', x);
  x = exemploPlataforma(); x.servicos[0].capacidades[0].periodo = 'ano'; errado('período desconhecido reprova (1.3.0)', x);
  x = exemploPlataforma(); x.servicos[0].capacidades[0].uso_declarado = { valor: 2 }; errado('uso declarado sem data reprova (1.3.0)', x);
  x = exemploPlataforma(); x.servicos[0].capacidades.push({ id: 'banco', nome: { pt: 'x', en: 'y' }, limite: 1, unidade: 'GB', periodo: 'total', medicao: 'manual', ao_estourar: 'pausa' }); errado('capacidade com id repetido reprova (1.3.0)', x);
  /* 1.6.0: leitura pública e alerta (chave de exemplo, não é de projeto nenhum) */
  const capDias = () => ({ id: 'dias-sem-atividade', nome: { pt: 'Dias sem atividade', en: 'Idle days' }, limite: 7, unidade: 'dias', periodo: 'total', medicao: 'automatica-sem-chave', ao_estourar: 'pausa', alerta: 2,
    leitura: { tipo: 'rpc-supabase', url: 'https://abcdefghijklmnopqrst.supabase.co/rest/v1/rpc/sol_pulso_estado', chave_publica: 'sb_publishable_exemplo_de_chave_publica_1234', campo: 'dias_sem_pulso' } });
  const comLeitura = () => { const p = exemploPlataforma(); p.servicos[0].capacidades.push(capDias()); return p; };
  certo('capacidade com leitura pública e alerta passa, sem aviso da chave (1.6.0)', comLeitura());
  x = comLeitura(); x.servicos[0].capacidades[1].medicao = 'manual'; errado('leitura com medição manual reprova (1.6.0)', x);
  x = comLeitura(); delete x.servicos[0].capacidades[1].leitura.campo; errado('leitura sem campo reprova (1.6.0)', x);
  x = comLeitura(); x.servicos[0].capacidades[1].leitura.chave_publica = 'chave_qualquer_1234567890'; errado('leitura com chave que não é a pública reprova (1.6.0)', x);
  x = comLeitura(); x.servicos[0].capacidades[1].leitura.url = 'https://exemplo.com/api/estado'; errado('leitura fora de rpc do Supabase reprova (1.6.0)', x);
  x = comLeitura(); x.servicos[0].capacidades[1].leitura.tipo = 'http'; errado('leitura de tipo desconhecido reprova (1.6.0)', x);
  x = comLeitura(); x.servicos[0].capacidades[1].alerta = 7; errado('alerta igual ao limite reprova (1.6.0)', x);
  x = comLeitura(); x.servicos[0].capacidades[1].alerta = 0; errado('alerta zero reprova (1.6.0)', x);
  x = exemploPlataforma(); x.descricao = { pt: 'chave sb_publishable_exemplo_de_chave_publica_1234', en: 'key' }; certo('chave pública fora de leitura passa com aviso (1.6.0)', x, 1);
  /* 1.7.0: funções de servidor, segredos (só nomes), integração mcp, secrets-cloudflare */
  const com17 = () => {
    const y = app();
    y.segredos = [{ nome: 'SERVICE_ROLE_KEY', onde: 'secrets-edge-function', para: { pt: 'gravar no banco', en: 'write to the database' }, usado_por: ['salvar-item', 'ia'] }];
    y.funcoes_servidor = [{ id: 'salvar-item', nome: { pt: 'Salvar item', en: 'Save item' }, onde: 'supabase-edge-function', acesso: 'login', segredos: ['SERVICE_ROLE_KEY'], descricao: { pt: 'grava', en: 'writes' } }];
    y.integracoes[1] = { id: 'ia', nome: 'IA da plataforma', tipo: 'mcp', sentido: 'oferece', app: 'omnilife-one', chave: 'do-servidor', onde_chave: 'secrets-cloudflare', segredo: 'SERVICE_ROLE_KEY' };
    y.fluxos[0].funcoes = ['salvar-item'];
    return y;
  };
  certo('funções, segredos e integração mcp completos passam (1.7.0)', com17(), 0);
  x = com17(); x.funcoes_servidor[0].onde = 'lambda'; errado('função com onde desconhecido reprova (1.7.0)', x, 'funcoes_servidor[0]: "onde"');
  x = com17(); x.funcoes_servidor[0].acesso = 'todos'; errado('função com acesso desconhecido reprova (1.7.0)', x, '"acesso" precisa');
  x = com17(); x.funcoes_servidor[0].segredos = ['OUTRO_SEGREDO']; errado('função que cita segredo inexistente reprova (1.7.0)', x, 'cita o segredo "OUTRO_SEGREDO"');
  x = com17(); x.segredos[0].nome = 'chave-com-hifen'; errado('segredo com nome inválido reprova (1.7.0)', x, 'segredos[0]: "nome" inválido');
  x = com17(); x.segredos.push({ nome: 'SERVICE_ROLE_KEY', onde: 'vault-supabase' }); errado('segredo com nome repetido reprova (1.7.0)', x, '"nome" repetido');
  x = com17(); x.segredos[0].nome = 'sb_secret_abcdefghijklmnop1234'; errado('segredo com nome que parece valor reprova (1.7.0)', x, 'o "nome" parece o VALOR');
  x = com17(); x.segredos[0].valor = 'abc'; errado('segredo com campo valor reprova (1.7.0)', x, 'campo(s) não permitido(s) "valor"');
  x = com17(); x.segredos[0].onde = 'planilha'; errado('segredo com onde desconhecido reprova (1.7.0)', x, 'segredos[0]: "onde"');
  x = com17(); x.segredos[0].usado_por = ['nao-existe']; errado('segredo usado por id inexistente reprova (1.7.0)', x, '"usado_por" cita "nao-existe"');
  x = app(); x.integracoes[0].chave = 'do-servidor'; x.integracoes[0].onde_chave = 'secrets-cloudflare'; certo('secrets-cloudflare vale como lugar de chave do servidor (1.7.0)', x);
  x = app(); x.integracoes[1].onde_chave = 'secrets-cloudflare'; errado('chave da pessoa em secrets-cloudflare reprova (1.7.0)', x, 'chave fora do lugar');
  x = exemploPlataforma(); x.servicos[0].onde_chave = 'secrets-cloudflare'; certo('serviço da plataforma com secrets-cloudflare passa (1.7.0)', x, 0);
  x = com17(); x.integracoes[1].sentido = 'troca'; errado('sentido desconhecido reprova (1.7.0)', x, '"sentido" precisa');
  x = com17(); x.integracoes[1].tipo = 'api-externa'; errado('app em integração api-externa reprova (1.7.0)', x, '"app" só vale');
  x = com17(); x.integracoes[1].chave = 'publica'; x.integracoes[1].onde_chave = 'nao-se-aplica'; errado('segredo em integração sem chave do servidor reprova (1.7.0)', x, '"segredo" só vale');
  x = com17(); x.integracoes[1].segredo = 'NAO_EXISTE'; errado('integração que cita segredo inexistente reprova (1.7.0)', x, '"segredo" cita "NAO_EXISTE"');
  x = com17(); x.fluxos[0].funcoes = ['nao-existe']; errado('fluxo citando função inexistente reprova (1.7.0)', x, 'cita funcao "nao-existe"');
  x = com17(); delete x.integracoes[1].segredo; certo('integração do-servidor sem segredo avisa (1.7.0)', x, 1);
  x = app(); x.integracoes[1] = { id: 'porta', nome: 'Porta MCP', tipo: 'mcp', sentido: 'oferece', app: 'omnilife-one', chave: 'nenhuma', onde_chave: 'nao-se-aplica' }; certo('integração mcp que oferece a porta passa (1.7.0)', x, 0);
  x = app(); x.funcoes_servidor = [{ id: 'salvar-item', nome: { pt: 'Salvar item', en: 'Save item' }, onde: 'supabase-edge-function' }]; x.fluxos[0].funcoes = ['salvar-item']; certo('fluxo citando função existente passa (1.7.0)', x, 0);
  x = app(); x.segredos = [{ nome: 'RESEND_API_KEY', onde: 'secrets-edge-function' }, { nome: 'COLHEITA_GH_TOKEN', onde: 'secrets-actions' }, { nome: 'SUPABASE_SERVICE_ROLE_KEY', onde: 'vault-supabase' }, { nome: 'MAPA_GH_TOKEN', onde: 'secrets-actions' }, { nome: 'resendKey', onde: 'secrets-cloudflare' }]; certo('nomes de segredo de verdade continuam passando (1.7.0)', x, 0);
  x = com17(); x.segredos[0].nome = 'abcdef0123456789abcdef'; errado('segredo com nome só hexadecimal longo reprova (1.7.0)', x, 'parece um valor, não um nome');
  x = com17(); x.segredos[0].nome = 'AbCdEfGhIjKlMnOpQrStUvWxYz'; errado('segredo com nome longo sem sublinhado reprova (1.7.0)', x, 'parece um valor, não um nome');
  x = app(); x.conferencia_do_codigo = { ignorar_hosts: [{ host: 'api.exemplo.com.br', motivo: 'só no servidor' }], pastas_fora: ['externo'], arquivos_do_cofre: ['js/meu-cofre.js'] }; certo('conferencia_do_codigo válida passa (1.7.0)', x, 0);
  x = app(); x.conferencia_do_codigo = { ignorar_hosts: [{ host: 'api.exemplo.com.br' }] }; errado('ignorar_hosts sem motivo reprova (1.7.0)', x, 'falta o "motivo"');
  casos.push(['texto que não é JSON reprova', '{ isto não é json', 1]);
  const erros = [];
  casos.forEach(([nome, obj, esperado, avisosEsperados, motivo]) => {
    const r = analisar(typeof obj === 'string' ? obj : JSON.stringify(obj), { raiz: null });
    const reprovou = r.faltam.length ? 1 : 0;
    if (reprovou !== esperado) erros.push(nome + ' (reprovou=' + reprovou + ', esperado ' + esperado + (r.faltam.length ? ': ' + r.faltam[0] : '') + ')');
    else if (esperado === 1 && motivo && !r.faltam.some(f => f.indexOf(motivo) !== -1)) erros.push(nome + ' (reprovou, mas não pelo motivo esperado "' + motivo + '": ' + r.faltam[0] + ')');
    else if (esperado === 0 && avisosEsperados !== undefined && r.avisos.length !== avisosEsperados) erros.push(nome + ' (avisos ' + r.avisos.length + ', esperado ' + avisosEsperados + ')');
  });
  /* 1.7.0: conferência do código, com repositórios de mentira criados e apagados aqui */
  const cod = codigoDoAutoteste(erros);
  return { total: casos.length + cod, erros };
}

/* ---------- 5. rodar ---------- */
/* opc.pularAutoteste: só para o próprio autoteste chamar principal() sem recursão */
function principal(args, opc) {
  opc = opc || {};
  let raizPedida = null, semArquivos = false, codigo = false, estrito = false, json = false;
  const arquivos = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--raiz') { raizPedida = path.resolve(args[++i] || '.'); continue; }
    if (args[i] === '--sem-arquivos') { semArquivos = true; continue; }
    if (args[i] === '--codigo') { codigo = true; continue; }
    if (args[i] === '--codigo-estrito') { codigo = true; estrito = true; continue; }
    if (args[i] === '--json') { json = true; codigo = true; continue; }
    if (args[i] === '--so-autoteste') { arquivos.length = 0; semArquivos = 'so'; break; }
    arquivos.push(args[i]);
  }
  const say = json ? function () {} : console.log;
  if (codigo && semArquivos === true) { console.error('Uso: --codigo, --codigo-estrito e --json precisam dos arquivos do repositório; não use junto com --sem-arquivos.'); return 2; }
  if (raizPedida && semArquivos !== 'so') {
    let st = null;
    try { st = fs.statSync(raizPedida); } catch (e) { /* não existe */ }
    if (!st || !st.isDirectory()) { console.error('Uso: --raiz ' + (st ? 'não é uma pasta: ' : 'não existe: ') + raizPedida + ' — passe a pasta do repositório.'); return 2; }
  }
  if (json && arquivos.length > 1) { console.error('Uso: --json confere um manifesto por vez.'); return 2; }
  if (!opc.pularAutoteste) {
    const at = autoteste();
    if (at.erros.length) { (json ? console.error : console.log)('FALHOU o autoteste do verificador ' + VERSAO + ':\n - ' + at.erros.join('\n - ')); return 1; }
    say('  ✓ autoteste do verificador ' + VERSAO + ' (contrato ' + CONTRATO + '): ' + at.total + ' exemplos certos e errados');
  }
  if (semArquivos === 'so') return 0;
  if (!arquivos.length) arquivos.push(path.join(path.dirname(__dirname), 'arquitetura.json'));
  const falhas = [];
  let ok = 0, comDiferenca = false;
  for (const a of arquivos) {
    const p = path.resolve(a);
    const rel = path.relative(process.cwd(), p).split(path.sep).join('/') || a;
    if (!fs.existsSync(p)) { falhas.push(rel + ': arquivo não encontrado'); continue; }
    const raiz = semArquivos ? null : (raizPedida || path.dirname(p));
    const texto = fs.readFileSync(p, 'utf8');
    const r = analisar(texto, { raiz });
    if (r.faltam.length) falhas.push(rel + ':\n     - ' + r.faltam.join('\n     - '));
    else {
      ok++;
      const c = r.resumo.contagens;
      say('  ✓ ' + rel + ' (' + r.resumo.app + ', nível ' + r.resumo.nivel + '): ' + Object.keys(c).map(k => c[k] + ' ' + k).join(', ') + (raiz ? '' : ' · sem conferir arquivos'));
      r.avisos.forEach(x => say('      aviso: ' + x));
    }
    if (codigo) {                                  /* 1.7.0: código × manifesto (avisos; --codigo-estrito reprova os tipos 1 a 3) */
      let m = null;
      try { m = JSON.parse(texto); } catch (e) { /* o contrato já reprovou */ }
      if (ehObj(m) && m.nivel === 0) {
        say('      conferência do código: não se aplica ao nível 0 (plataforma): não há código de app para conferir');
        if (json) console.log(JSON.stringify({ validador: 'arquitetura.js ' + VERSAO, manifesto: rel, diferencas: [], notas: ['nao-se-aplica: manifesto de nível 0 (plataforma)'] }));
      } else if (ehObj(m) && r.faltam.length) {          /* contrato reprovado: o código não é varrido (as opções podem estar com tipo errado) */
        say('      conferência do código: não rodou, o manifesto reprovou no contrato');
        if (json) console.log(JSON.stringify({ validador: 'arquitetura.js ' + VERSAO, manifesto: rel, diferencas: [], notas: ['nao-rodou: o manifesto reprovou no contrato'] }));
      } else if (ehObj(m)) {
        const c = conferirCodigo(m, raiz);
        if (c.diferencas.length) comDiferenca = true;
        if (json) console.log(JSON.stringify({ validador: 'arquitetura.js ' + VERSAO, manifesto: rel, diferencas: c.diferencas, notas: c.notas }));
        else { console.log('      conferência do código (' + (estrito ? 'estrita: diferença reprova' : 'avisos') + '):'); relatorioDoCodigo(c).forEach(l => console.log(l)); }
      }
    }
  }
  if (falhas.length) { (json ? console.error : console.log)('\nFALHOU:\n - ' + falhas.join('\n - ') + '\n\nComo resolver: veja o contrato em docs/specs/arquitetura-json-v1.md (cada campo, cada lista fechada e a regra da chave no lugar certo).'); return 1; }
  say('OK: ' + ok + ' manifesto(s) no contrato ' + CONTRATO + '.');
  if (estrito && comDiferenca) { (json ? console.error : console.log)('FALHOU a conferência estrita do código: há diferença entre o código e o manifesto (veja a lista acima).'); return 1; }
  return 0;
}

if (require.main === module) process.exit(principal(process.argv.slice(2)));
module.exports = { VERSAO, CONTRATO, ENUM, analisar, conferirCodigo, principal, autoteste, exemploApp, exemploPlataforma };
