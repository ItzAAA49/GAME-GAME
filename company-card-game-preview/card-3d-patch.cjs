const fs = require('node:fs');
const path = require('node:path');

function replaceOnce(source, before, after, label) {
  if (source.includes(after)) return source;
  const count = source.split(before).length - 1;
  if (count !== 1) throw new Error(`Card 3D patch could not safely update ${label}: expected 1 match, found ${count}.`);
  return source.replace(before, after);
}

module.exports = function patchCard3D(dist) {
  const appPath = path.join(dist, 'src', 'app.js');
  const cssPath = path.join(dist, 'styles.css');
  let app = fs.readFileSync(appPath, 'utf8');

  if (!app.includes('function setCardTilt(')) {
    app = replaceOnce(
      app,
      'function cardHTML(company, { locked = false, compact = false, index = null, interactive = true } = {}) {',
      'function cardHTML(company, { locked = false, compact = false, index = null, interactive = true, showcase = false } = {}) {',
      'cardHTML options'
    );

    const oldArticleAttrs = '${frameClass}" ${interactive ? `data-card-id="${escapeHTML(company.id)}"` : \'\'} ${locked || !interactive ? \'\' : \'tabindex="0" role="button"\'}';
    const newArticleAttrs = '${frameClass}${showcase ? \' card-showcase\' : \'\'}" ${interactive ? `data-card-id="${escapeHTML(company.id)}"` : \'\'} ${showcase ? \'data-card-showcase="true"\' : \'\'} ${locked || !interactive ? \'\' : \'tabindex="0" role="button"\'}';
    app = replaceOnce(app, oldArticleAttrs, newArticleAttrs, 'card showcase attributes');

    const cardStart = app.indexOf('function cardHTML(');
    const cardEnd = app.indexOf('  </article>`;', cardStart);
    if (cardStart < 0 || cardEnd < 0) throw new Error('Card 3D patch could not locate cardHTML closing markup.');
    app = app.slice(0, cardEnd) + '    <span class="card-holo-layer" aria-hidden="true"></span><span class="card-glare-layer" aria-hidden="true"></span><span class="card-edge-layer" aria-hidden="true"></span>\n' + app.slice(cardEnd);

    const oldDetailPrefix = 'openModal(`<div class="company-detail-layout"><div>${cardHTML(company, { interactive: false })}</div><div class="detail-info">';
    const newDetailPrefix = 'openModal(`<div class="company-detail-layout card-detail-layout"><div class="card-showcase-stage"><span class="card-showcase-label">3D COLLECTION VIEW</span>${cardHTML(company, { interactive: false, showcase: true })}<p class="card-showcase-hint">カーソルを動かす／指でなぞると、カードの角度と光が変わります。</p></div><div class="detail-info">';
    app = replaceOnce(app, oldDetailPrefix, newDetailPrefix, 'company detail showcase');
    const detailStart = app.indexOf(newDetailPrefix);
    const detailEndToken = '</div></div>`);';
    const detailEnd = app.indexOf(detailEndToken, detailStart);
    if (detailEnd < 0) throw new Error('Card 3D patch could not locate company detail modal end.');
    app = app.slice(0, detailEnd) + '</div></div>`, \'card-detail-modal\');' + app.slice(detailEnd + detailEndToken.length);

    const attachStart = app.indexOf('function attachCardInteractions(root = document) {');
    const attachEnd = app.indexOf('\nfunction chooseStarter(', attachStart);
    if (attachStart < 0 || attachEnd < 0) throw new Error('Card 3D patch could not locate attachCardInteractions.');
    const newInteractions = `function setCardTilt(card, event, maxAngle = 12) {
  const rect = card.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
  const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
  card.style.setProperty('--tilt-x', \`${'${(0.5 - y) * maxAngle}'}deg\`);
  card.style.setProperty('--tilt-y', \`${'${(x - 0.5) * maxAngle}'}deg\`);
  card.style.setProperty('--pointer-x', \`${'${x * 100}'}%\`);
  card.style.setProperty('--pointer-y', \`${'${y * 100}'}%\`);
  card.classList.add('is-tilted');
}
function resetCardTilt(card) {
  card.style.setProperty('--tilt-x', '0deg');
  card.style.setProperty('--tilt-y', '0deg');
  card.style.setProperty('--pointer-x', '50%');
  card.style.setProperty('--pointer-y', '50%');
  card.classList.remove('is-tilted');
}
function attachCardInteractions(root = document) {
  root.querySelectorAll('.company-card:not(.locked-card)').forEach(card => {
    card.addEventListener('click', () => {
      if (card.dataset.cardId) showDetail(getCompanyById(card.dataset.cardId));
    });
    card.addEventListener('pointerdown', event => {
      if (!card.matches('[data-card-showcase="true"]') || event.pointerType !== 'touch') return;
      card.dataset.touchTiltActive = 'true';
      try { card.setPointerCapture(event.pointerId); } catch {}
      if (state.liteEffects) setCardTilt(card, event, 18);
    });
    card.addEventListener('pointermove', event => {
      if (!state.liteEffects) return;
      if (event.pointerType === 'touch' && card.dataset.touchTiltActive !== 'true') return;
      setCardTilt(card, event, card.matches('[data-card-showcase="true"]') ? 18 : 12);
    });
    const endPointer = event => {
      if (event.pointerType === 'touch') {
        delete card.dataset.touchTiltActive;
        window.setTimeout(() => resetCardTilt(card), 40);
      } else resetCardTilt(card);
    };
    card.addEventListener('pointerup', endPointer);
    card.addEventListener('pointercancel', endPointer);
    card.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch' && !card.matches(':focus')) resetCardTilt(card);
    });
    card.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); card.click(); } });
  });
}`;
    app = app.slice(0, attachStart) + newInteractions + app.slice(attachEnd);

    const oldGridPointer = `  document.getElementById('company-grid').addEventListener('pointermove', event => {
    if (!state.liteEffects || event.pointerType === 'touch') return;
    const card = event.target.closest('.company-card:not(.locked-card)'); if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    card.style.transform = \`perspective(800px) rotateY(\${x * 4}deg) rotateX(\${-y * 4}deg) translateY(-2px)\`;
  });
  document.getElementById('company-grid').addEventListener('pointerout', event => {
    const card = event.target.closest('.company-card');
    if (card && !card.contains(event.relatedTarget)) card.style.transform = '';
  });`;
    const newGridPointer = `  document.getElementById('company-grid').addEventListener('pointermove', event => {
    if (!state.liteEffects || event.pointerType === 'touch') return;
    const card = event.target.closest('.company-card:not(.locked-card)'); if (!card) return;
    setCardTilt(card, event, 12);
  });
  document.getElementById('company-grid').addEventListener('pointerout', event => {
    const card = event.target.closest('.company-card');
    if (card && !card.contains(event.relatedTarget)) resetCardTilt(card);
  });`;
    app = replaceOnce(app, oldGridPointer, newGridPointer, 'company grid tilt listener');
    fs.writeFileSync(appPath, app, 'utf8');
  }

  let css = fs.readFileSync(cssPath, 'utf8');
  if (!css.includes('Physical trading-card presentation: depth, foil and cursor-following light')) {
    css += '\n' + fs.readFileSync(path.join(__dirname, 'card-3d-overrides.css'), 'utf8');
    fs.writeFileSync(cssPath, css, 'utf8');
  }
  console.log('Applied 3D trading-card presentation patch.');
};
