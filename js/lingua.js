(function (raiz) {
  // Línguas do site: os textos da interface em português e em inglês, e a troca de uma para a outra com a página já montada.
  // Um texto que muda com a língua é um par { pt, en }; um que é igual nas duas é um texto simples. A língua atual é a de <html lang>.

  const TEXTOS = {
    topo1: { pt: 'Produção', en: 'Music' }, topo2: { pt: 'musical', en: 'production' },      // o título grande do topo, em duas linhas
    tituloPagina: { pt: 'Produção musical', en: 'Music production' },
    por: { pt: 'por', en: 'by' },
    trabalhos: { pt: 'Trabalhos', en: 'Work' }, sobre: { pt: 'Sobre', en: 'About' }, contacto: { pt: 'Contacto', en: 'Contact' },
    navPrincipal: { pt: 'Principal', en: 'Main' }, navCategorias: { pt: 'Categorias', en: 'Categories' },
    instrumentais: { pt: 'Instrumentais', en: 'Instrumentals' },
    mistura: { pt: 'Mistura e masterização', en: 'Mixing and mastering' },
    cinematografico: { pt: 'Áudio cinematográfico', en: 'Audio for film' },
    daws: { pt: 'DAWs', en: 'DAWs' }, formacao: { pt: 'Formação', en: 'Education' }, tecnicas: { pt: 'Técnicas', en: 'Techniques' },
    ouvir: { pt: 'Ouvir', en: 'Play' }, pausar: { pt: 'Pausar', en: 'Pause' }, ver: { pt: 'Ver', en: 'Watch' },
    antes: { pt: 'Antes', en: 'Before' }, depois: { pt: 'Depois', en: 'After' }, comparar: { pt: 'Comparar versões', en: 'Compare versions' },
    verMais: { pt: 'Ver mais', en: 'See more' }, outroSeparador: { pt: 'abre noutro separador', en: 'opens in a new tab' },
    indisponivel: { pt: 'Indisponível', en: 'Unavailable' },
    posicao: { pt: 'Posição na faixa', en: 'Position in the track' },
    nivel: { pt: 'Nível', en: 'Level' }, pico: { pt: 'Pico', en: 'Peak' }, rms: { pt: 'RMS', en: 'RMS' }, lufs: { pt: 'LUFS', en: 'LUFS' }, correlacao: { pt: 'Correlação', en: 'Correlation' },
    espectro: { pt: 'Espectro', en: 'Spectrum' }, estereo: { pt: 'Campo estéreo', en: 'Stereo field' },
    // O botão mostra a língua para onde se vai, escrita nessa língua (e com o «lang» dela, para os leitores de ecrã a lerem bem).
    botao: { pt: 'English', en: 'Português' }, botaoRotulo: { pt: 'Switch to English', en: 'Mudar para português' }, botaoLang: { pt: 'en', en: 'pt-PT' },
  };

  // ---- Pares (puro) ----

  const ePar = (v) => !!v && typeof v === 'object' && typeof v.pt === 'string' && typeof v.en === 'string';
  const em = (texto, lingua) => (ePar(texto) ? texto[lingua] : texto);
  // Sem tradução (ou igual), ou sem o texto português, fica o texto simples: nunca aparece um sem o outro.
  const par = (pt, en) => (pt && en && en !== pt ? { pt, en } : pt);
  // Uma frase feita de várias partes: «fazer» recebe a língua e devolve o texto.
  const frase = (fazer) => par(fazer('pt'), fazer('en'));

  // ---- Página ----

  const PARES = new WeakMap();           // elemento → { texto ou atributo: par }; quando um painel fecha, desaparece com ele
  const atual = (doc) => (doc.documentElement.lang === 'en' ? 'en' : 'pt');

  function por(el, chave, valor) {
    if (chave === 'texto') el.textContent = valor; else el.setAttribute(chave, valor);
  }
  // Escreve um texto (chave «texto») ou um atributo na língua atual e, se for um par, guarda-o para a troca de língua.
  function definir(el, chave, valor) {
    const pares = PARES.get(el) || {};
    if (ePar(valor)) { pares[chave] = valor; PARES.set(el, pares); el.setAttribute('data-traduz', ''); } else delete pares[chave];
    por(el, chave, em(valor, atual(el.ownerDocument)));
  }
  function mudar(doc, lingua) {
    doc.documentElement.lang = lingua === 'en' ? 'en' : 'pt-PT';
    for (const el of doc.querySelectorAll('[data-traduz]')) for (const [chave, valor] of Object.entries(PARES.get(el) || {})) por(el, chave, em(valor, lingua));
  }

  const Lingua = { TEXTOS, ePar, em, par, frase, atual, definir, mudar };
  raiz.Lingua = Lingua;
  if (typeof module === 'object' && module.exports) module.exports = Lingua;
})(typeof window !== 'undefined' ? (window.Portfolio = window.Portfolio || {}) : {});
