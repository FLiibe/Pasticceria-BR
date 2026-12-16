const samples = [
  { file: 'bolo-solado', title: 'Bolo solado', family: 'Bolos e massas', detail: 'Miolo compacto ou miolo fofo', size: 704 },
  { file: 'recheio', title: 'Recheio que escorre', family: 'Recheios e cremes', detail: 'Camadas firmes ou recheio escorrendo', size: 704 },
  { file: 'brigadeiro', title: 'Brigadeiro açucarado', family: 'Brigadeiros e docinhos', detail: 'Textura granulada ou lisa', size: 704 },
  { file: 'chantininho', title: 'Chantininho sem ponto de bico', family: 'Coberturas e acabamentos', detail: 'Bico sem definição ou roseta firme', size: 544 },
  { file: 'ganache-br', title: 'Ganache talhada', family: 'Ganaches e emulsões', detail: 'Gordura separada ou ganache lisa', size: 544 },
];

const themes = [
  ['Bolos e massas', 'Bolo solado, bolo que afunda, miolo seco ou pesado, pão de ló baixo e massa que quebra ao enrolar.', '◎'],
  ['Recheios e cremes', 'Recheio que escorre, creme com grumos, recheio que solta água e creme que talha.', '◐'],
  ['Brigadeiros e docinhos', 'Brigadeiro açucarado, beijinho mole, docinhos que racham e brigadeiro que gruda ao enrolar.', '◔'],
  ['Ganaches e emulsões', 'Ganache que talha, fica muito líquida, endurece demais ou perde o brilho depois do descanso.', '▦'],
  ['Coberturas e acabamentos', 'Chantininho sem ponto, cobertura que racha, decoração que escorre e pasta americana que rasga.', '◉'],
  ['Tortas e massas quebradiças', 'Base que estufa, borda que encolhe, torta que fica úmida e massa que quebra.', '≋'],
  ['Biscoitos, cookies e brownies', 'Cookies que espalham, brownie seco ou sem casquinha e biscoito que perde a forma.', '◇'],
  ['Chocolate e caramelo', 'Chocolate esbranquiçado, casca que gruda na forma, caramelo que cristaliza e caldas fora do ponto.', '▤'],
  ['Sobremesas, mousses e pudins', 'Mousse que perde a estrutura, pudim com furinhos, camada de fruta que escorre e sobremesa que solta água.', '✧'],
  ['Merengues, suspiros e carolinas', 'Suspiro que mela, merengue que perde volume, carolina que murcha e macarons rachados.', '≡'],
  ['Massas fermentadas e folhadas', 'Massa que não cresce, miolo compacto, folhado que perde manteiga e sonho que absorve muito óleo.', '◈'],
  ['Montagem, armazenamento e transporte', 'Bolo que inclina, camadas que deslizam, condensação e fatias que desmancham no corte.', '□'],
];

const bonuses = [
  ['Índice por problema', 'assets/bonus-index.webp', 'Parta de um sinal visível e encontre a categoria ou a ficha correspondente.', 'Encontre mais rápido a ficha certa.'],
  ['Caderno de testes', 'assets/bonus-carnet.webp', 'Anote a receita, o que mudou no preparo e o resultado depois de assar ou esfriar.', 'Compare suas tentativas de uma fornada para outra.'],
  ['Checklists antes de assar', 'assets/bonus-checklists.webp', 'Tenha à mão os pontos de atenção no preparo, na montagem e no forno.', 'Confira as etapas antes de levar ao forno.'],
  ['Tabela de pontos e texturas', 'assets/bonus-textures.webp', 'Consulte os pontos de referência para dar estrutura e acabamento a cada preparo.', 'Tenha os pontos principais sempre à mão.'],
];

function renderSample(sample, index, isDetail) {
  const sizes = 'auto, (max-width: 384px) 75vw, (max-width: 720px) 288px, clamp(232px, calc(28vw - 14px), 350px)';
  const image = `assets/${sample.file}-${isDetail ? 'detalhe' : 'apercu'}`;
  const height = Math.round(sample.size * (isDetail ? 1 / 2 : 5 / 4));
  return `<a class="sample-card${isDetail ? ' detail' : ''}" href="assets/${sample.file}.webp?v=4" data-sample="${index}">
    <div class="sample-image"><img src="${image}-432.webp?v=4" srcset="${image}-320.webp?v=4 320w, ${image}-432.webp?v=4 432w, ${image}.webp?v=4 ${sample.size}w" sizes="${sizes}" alt="" width="${sample.size}" height="${height}" decoding="async" loading="lazy"></div>
    <div class="sample-copy"><small>${sample.family}</small><strong>${isDetail ? sample.detail : sample.title}</strong></div>
  </a>`;
}

function setupSampleCarousel(row) {
  const label = row.getAttribute('aria-label');
  row.insertAdjacentHTML('beforebegin', `
    <div class="sample-controls" role="group" aria-label="${label}">
      <button type="button" class="sample-arrow previous" aria-label="Rolar para a esquerda" aria-controls="${row.id}">
        <span aria-hidden="true"></span>
      </button>
      <button type="button" class="sample-arrow next" aria-label="Rolar para a direita" aria-controls="${row.id}">
        <span aria-hidden="true"></span>
      </button>
      <button type="button" class="sample-autoplay" aria-controls="${row.id}">
        <span aria-hidden="true"></span>
      </button>
    </div>`);

  const [previous, next, playback] = row.previousElementSibling.querySelectorAll('button');
  const originals = [...row.children];
  function copyCards() {
    return originals.map(card => {
      const copy = card.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      if (copy.matches('a')) copy.tabIndex = -1;
      for (const link of copy.querySelectorAll('a')) link.tabIndex = -1;
      return copy;
    });
  }

  // The adjoining copies let a swipe or button cross either end without a visible reset.
  const before = copyCards();
  const after = copyCards();
  row.prepend(...before);
  row.append(...after);
  row.tabIndex = 0;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = window.matchMedia('(hover: hover)');
  let playing;
  let inView = false;
  let autoplayTimer;
  let touching = false;
  let cycle = 0;
  let settling;

  function jump(left) {
    row.scrollTo({ left, behavior: 'instant' });
  }

  function measure() {
    const width = after[0].getBoundingClientRect().left - originals[0].getBoundingClientRect().left;
    if (!width || Math.abs(width - cycle) < 0.5) return;
    const selected = cycle ? Math.round(row.scrollLeft / cycle * originals.length) % originals.length : 0;
    cycle = width;
    jump(cycle + selected * cycle / originals.length);
  }

  function normalizePosition() {
    settling = undefined;
    if (row.scrollLeft < cycle - 1) jump(row.scrollLeft + cycle);
    else if (row.scrollLeft >= 2 * cycle - 1) jump(row.scrollLeft - cycle);
  }

  function move(direction) {
    if (!cycle) return;
    const step = cycle / originals.length;
    row.scrollTo({ left: (Math.round(row.scrollLeft / step) + direction) * step });
  }

  function syncAutoplay() {
    if (playing && inView && !document.hidden) {
      if (autoplayTimer !== undefined) return;
      autoplayTimer = setInterval(() => {
        if (touching || settling || row.matches(':focus-within')) return;
        if ((canHover.matches && row.matches(':hover')) || document.querySelector('dialog[open]')) return;
        move(-1);
      }, 3200);
      return;
    }
    clearInterval(autoplayTimer);
    autoplayTimer = undefined;
  }

  function setPlayback(enabled) {
    playing = enabled;
    playback.dataset.playing = String(enabled);
    playback.setAttribute('aria-label', enabled ? 'Pausar a rolagem' : 'Retomar a rolagem');
    syncAutoplay();
  }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  playback.addEventListener('click', () => setPlayback(!playing));
  reducedMotion.addEventListener('change', event => setPlayback(!event.matches));
  row.addEventListener('keydown', event => {
    if (event.target !== row || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  row.addEventListener('scroll', () => {
    clearTimeout(settling);
    settling = setTimeout(normalizePosition, 140);
  }, { passive: true });
  row.addEventListener('touchstart', () => { touching = true; }, { passive: true });
  for (const event of ['touchend', 'touchcancel']) {
    row.addEventListener(event, () => { touching = false; }, { passive: true });
  }

  new ResizeObserver(measure).observe(row);
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= 0.25;
    syncAutoplay();
  }, { threshold: 0.25 }).observe(row);
  document.addEventListener('visibilitychange', syncAutoplay);

  measure();
  setPlayback(!reducedMotion.matches);
}

const fanTemplate = document.createElement('template');
fanTemplate.innerHTML = document.querySelector('.fan-hero').innerHTML;
for (const image of fanTemplate.content.querySelectorAll('img')) {
  image.loading = 'lazy';
  image.sizes = `auto, ${image.sizes}`;
  image.removeAttribute('fetchpriority');
}
for (const fan of document.querySelectorAll('[data-fan]:not(.fan-hero)')) {
  fan.append(fanTemplate.content.cloneNode(true));
}

for (const gallery of document.querySelectorAll('[data-samples]')) {
  const paired = gallery.dataset.samples === 'paired';
  gallery.innerHTML = samples.map((sample, index) => {
    const full = renderSample(sample, index, false);
    if (!paired) return full;
    return `<div class="sample-pair">${full}${renderSample(sample, index, true)}</div>`;
  }).join('');
  setupSampleCarousel(gallery);
}

document.querySelector('#modules').innerHTML = themes.map(([title, description, icon], index) =>
  `<article class="module-card"><header aria-hidden="true"><span>${String(index + 1).padStart(2, '0')}</span><i></i><span class="module-icon">${icon}</span></header><h3>${title}</h3><p>${description}</p></article>`
).join('');

document.querySelector('#themes').innerHTML = themes.map(([title]) => `<li>${title}</li>`).join('');

document.querySelector('#bonus-items').innerHTML = bonuses.map(([title, cover, description, benefit], index) =>
  `<article class="bonus-card">
    <div class="bonus-cover" aria-hidden="true">
      <div class="bonus-book">
        <img src="${cover}" alt="" width="444" height="666" loading="lazy" decoding="async">
      </div>
    </div>
    <p class="bonus-label">BÔNUS ${index + 1}</p><h3>${title}</h3><p>${description}</p><p class="bonus-result">${benefit}</p>
  </article>`
).join('');

const fiche = document.querySelector('#fiche');
const viewerImage = fiche.querySelector('#viewer-image');
const viewerTitle = fiche.querySelector('#viewer-title');

for (const gallery of document.querySelectorAll('[data-samples]')) {
  gallery.addEventListener('click', event => {
    const link = event.target.closest('a[data-sample]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const { title } = samples[Number(link.dataset.sample)];
    viewerTitle.textContent = title;
    viewerImage.alt = `Ficha visual completa – ${title}`;
    viewerImage.src = link.href;
    fiche.showModal();
    fiche.querySelector('.viewer-content').scrollTop = 0;
  });
}

for (const dialog of document.querySelectorAll('dialog')) {
  for (const button of dialog.querySelectorAll('[data-close]')) {
    button.addEventListener('click', () => dialog.close());
  }
}

const kitchenCards = document.getElementById('fiches-en-cuisine');
const kitchenPrevious = document.querySelector('.kitchen-carousel .previous');
const kitchenNext = document.querySelector('.kitchen-carousel .next');

function updateKitchenControls() {
  kitchenPrevious.disabled = kitchenCards.scrollLeft <= 1;
  kitchenNext.disabled = kitchenCards.scrollLeft + kitchenCards.clientWidth >= kitchenCards.scrollWidth - 1;
}

function moveKitchenCards(direction) {
  const [first, second] = kitchenCards.children;
  const step = second.offsetLeft - first.offsetLeft;
  kitchenCards.scrollTo({ left: (Math.round(kitchenCards.scrollLeft / step) + direction) * step });
}

kitchenPrevious.addEventListener('click', () => moveKitchenCards(-1));
kitchenNext.addEventListener('click', () => moveKitchenCards(1));
kitchenCards.addEventListener('scroll', updateKitchenControls, { passive: true });
new ResizeObserver(updateKitchenControls).observe(kitchenCards);
updateKitchenControls();
