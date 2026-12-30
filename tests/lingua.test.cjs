// tests/lingua.test.cjs
// O interruptor do topo (duas bandeiras) muda o site todo entre português e inglês, sem recarregar a página nem parar a música.
const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../js/pagina.js'), { TEXTOS } = require('../js/lingua.js');
const { base, comoJs } = require('./apoio/conteudo.cjs'), { comPagina } = require('./apoio/navegador.cjs'), { faixasTeste } = require('./apoio/sinal.cjs');

// O conteúdo de teste com todos os textos também em inglês, e o que nele existe só em português.
function bilingue() {
  const c = base(), { instrumentais, mistura, cinematografico } = c.categorias;
  c.localIngles = 'Lisbon, Portugal';
  c.sobre.formacao[0].tituloIngles = 'Test Conservatory'; c.sobre.tecnicasIngles = ['Stereo mixing', 'Mastering'];
  instrumentais.descricaoIngles = 'Test instrumentals.'; instrumentais.verMais = 'https://exemplo.pt/u/ana';
  Object.assign(instrumentais.faixas[0], { tituloIngles: 'First', generoIngles: 'Trap beat' });
  mistura.descricaoIngles = 'Before and after mixing.'; Object.assign(mistura.faixas[0], { tituloIngles: 'Track', artistaIngles: 'Artist', servicoIngles: 'Mix and master' });
  cinematografico.descricaoIngles = 'Test projects.'; Object.assign(cinematografico.faixas[0], { tituloIngles: 'Project', tipoIngles: 'Short film' });
  return c;
}
const PORTUGUES = /ção|ções|inglês|Lisboa|Primeira|Artista|Faixa|Projeto|Trabalhos|Sobre|Contacto|Antes|Depois|Ouvir|Pausar|Ver mais|Nível|Espectro|Campo|Posição|Conservatório|teste|separador|\bpor\b/i;   // sem distinguir maiúsculas: alguns rótulos aparecem todos em maiúsculas

// Tudo o que se lê ou se ouve num leitor de ecrã: textos, nomes acessíveis, título do separador e língua da página.
const tudo = (page) => page.evaluate(() => ({
  lingua: document.documentElement.lang, titulo: document.title, texto: document.body.innerText,
  rotulos: [...document.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')),
}));
const mudar = (page) => page.click('.lingua');
const estado = (page, id) => page.getAttribute(`[data-faixa="${id}"]`, 'data-estado');
const leitura = async (page, l) => (await page.textContent(`[data-leitura="${l}"] dd`)).trim();

test('todos os textos do site têm as duas línguas', () => {
  for (const [chave, t] of Object.entries(TEXTOS)) assert.ok(t.pt && t.en, `falta uma língua em «${chave}»`);
});
test('preparar: um campo com «Ingles» dá um par; sem ele, o texto fica igual nas duas línguas', () => {
  const m = P.preparar(bilingue());
  assert.deepEqual(m.local, { pt: 'Lisboa, Portugal', en: 'Lisbon, Portugal' });
  assert.deepEqual(m.categorias[1].faixas[0].titulo, { pt: 'Artista — Faixa', en: 'Artist — Track' });
  assert.deepEqual(m.categorias[2].faixas[0].detalhes, { pt: 'Curta-metragem · 2026', en: 'Short film · 2026' });
  assert.equal(P.preparar(base()).categorias[0].faixas[0].titulo, 'Primeira');
  assert.equal(P.preparar({ nome: 'N', localIngles: 'Lisbon' }).local, null);
});
test('o botão muda o site todo para inglês e de volta, sem deixar nada na outra língua', () => comPagina({ conteudo: comoJs(bilingue()), ficheiros: faixasTeste() }, async (page, { erros }) => {
  await page.waitForTimeout(300);
  const antes = await tudo(page); assert.equal(antes.lingua, 'pt-PT');
  const ligado = () => page.locator('.lingua[role="switch"]').getAttribute('aria-checked');
  assert.equal(await ligado(), 'false'); assert.deepEqual(await page.$$eval('.lingua svg', (s) => s.map((e) => e.dataset.bandeira)), ['pt', 'en']);
  await mudar(page);
  const en = await tudo(page); assert.equal(en.lingua, 'en'); assert.equal(en.titulo, 'Ana Teste — Music production');
  assert.equal(await ligado(), 'true');
  for (const s of [en.texto, ...en.rotulos]) assert.doesNotMatch(s.replaceAll('Ana Teste', ''), PORTUGUES);
  for (const s of ['Work', 'About', 'Contact', 'Music', 'production', 'by Ana Teste', 'LISBON, PORTUGAL', 'Instrumentals', 'Mixing and mastering', 'Before', 'After', 'See more', 'Artist — Track', 'EDUCATION', 'Mastering']) assert.ok(en.texto.includes(s), `falta «${s}»`);
  await mudar(page); assert.deepEqual(await tudo(page), antes); assert.deepEqual(erros, []);
}));
test('com uma faixa a tocar: continua a tocar, o painel muda de língua e os números trocam a vírgula pelo ponto', () => comPagina({ conteudo: comoJs(bilingue()), ficheiros: faixasTeste() }, async (page, { erros }) => {
  await page.click('[data-faixa="instrumentais-0"] .play'); await page.waitForTimeout(1200);
  assert.match(await leitura(page, 'lufs'), /^−\d+,\d$/);
  const pos = async () => Number(await page.getAttribute('.onda', 'aria-valuenow')), p0 = await pos();
  await mudar(page); await page.waitForTimeout(500);
  assert.equal(await estado(page, 'instrumentais-0'), 'a-tocar'); assert.ok(await pos() > p0 + 0.3); assert.equal(await page.locator('.painel').count(), 1);
  assert.match(await leitura(page, 'lufs'), /^−\d+\.\d$/); assert.equal(await leitura(page, 'correlacao'), '+1.00');
  assert.deepEqual(await page.$$eval('.leituras dt, figcaption', (e) => e.map((x) => x.textContent)), ['Spectrum', 'Stereo field', 'Level', 'Peak', 'RMS', 'LUFS', 'Correlation']);
  assert.equal(await page.getAttribute('[data-faixa="instrumentais-0"] .play', 'aria-label'), 'Pause First'); assert.equal(await page.getAttribute('.onda', 'aria-label'), 'Position in the track');
  // Em pausa não há desenho: as leituras têm de mudar na mesma.
  await page.click('[data-faixa="instrumentais-0"] .play'); await mudar(page);
  assert.equal(await estado(page, 'instrumentais-0'), 'em-pausa'); assert.match(await leitura(page, 'pico'), /^−\d+,\d dB$/); assert.equal(await page.getAttribute('[data-faixa="instrumentais-0"] .play', 'aria-label'), 'Ouvir Primeira');
  // E um painel aberto já em inglês nasce em inglês.
  await mudar(page); await page.click('[data-faixa="mistura-0"] .play'); await page.waitForTimeout(200);
  assert.equal(await page.textContent('.leituras dt'), 'Level'); assert.deepEqual(erros, []);
}));
test('a língua escolhida mantém-se ao voltar a abrir o site', () => comPagina({ conteudo: comoJs(bilingue()) }, async (page) => {
  await mudar(page); await page.reload(); assert.equal(await page.getAttribute('html', 'lang'), 'en'); assert.equal(await page.textContent('#sobre h2'), 'About');
  await mudar(page); await page.reload(); assert.equal(await page.getAttribute('html', 'lang'), 'pt-PT'); assert.equal(await page.textContent('#sobre h2'), 'Sobre');
}));
test('sem tradução no conteúdo, o texto fica em português; uma faixa indisponível também muda de língua', () => {
  const c = base(); c.categorias.instrumentais.faixas[0].ficheiro = 'audio/nao-existe.mp3';
  return comPagina({ conteudo: comoJs(c) }, async (page) => {
    await page.click('[data-faixa="instrumentais-0"] .play'); await page.waitForFunction(() => document.querySelector('[data-faixa="instrumentais-0"]').dataset.estado === 'indisponivel');
    await mudar(page);
    assert.equal(await page.textContent('#instrumentais .nome'), 'Primeira'); assert.equal(await page.textContent('#instrumentais .tempo'), 'Unavailable');
  });
});
test('o botão fica no topo, com alvo de toque de 44 px e sem alargar a página, de 320 a 1280 px, nas duas línguas', async () => {
  for (const largura of [320, 390, 1280]) {
    await comPagina({ conteudo: comoJs(bilingue()), largura }, async (page) => {
      for (const lingua of ['pt', 'en']) {
        const b = await page.locator('.lingua').boundingBox(), nome = await page.locator('.nome-site').boundingBox(), onde = `${largura} px, ${lingua}`;
        assert.ok(b.width >= 44 && b.height >= 44, `${onde}: ${b.width} × ${b.height}`);
        assert.ok(Math.abs((b.y + b.height / 2) - (nome.y + nome.height / 2)) < 12, `${onde}: o botão não está na linha do nome`);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${onde}: a página alargou`);
        await mudar(page);
      }
    });
  }
});
