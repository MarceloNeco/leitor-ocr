// Carrega o motor de leitura sem navegador, para os testes de regra que só precisam do texto
// (testes/tipo-do-papel.js, testes/campos-do-papel.js). Os arquivos são os do index.html, na mesma ordem.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');

module.exports = function motor() {
  const caixa = {
    console, URL, TextDecoder, setTimeout, clearTimeout, AbortController,
    navigator: { onLine: false },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    fetch: async () => { throw new Error('sem rede no teste'); },
    document: { currentScript: { src: 'https://exemplo.invalid/leitura.js' }, addEventListener() {}, createElement: () => ({}) }
  };
  caixa.window = caixa;
  vm.createContext(caixa);
  const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
  [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(s => !/^(app|janela|cofre)\.js$/.test(s))
    .forEach(s => vm.runInContext(fs.readFileSync(path.join(RAIZ, s), 'utf8'), caixa, { filename: s }));
  return caixa.window.Leitura;
};
