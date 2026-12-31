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

  // Restore a clearly labelled company summary without changing its source data.
  const oldCompanyDescription = '<p>${escapeHTML(company.description)}</p>';
  const newCompanyDescription = '<section class="company-summary"><b>会社の説明</b><p>${escapeHTML(company.description || "会社説明は準備中です。")}</p></section>';
  app = replaceOnce(app, oldCompanyDescription, newCompanyDescription, 'company description panel');

  // Only the pack-opening presentation changes: reveal its existing cards one at a time.
  if (!app.includes('function showPackReveal(')) {
    const packStart = app.indexOf('  openModal(`<div class="pack-opening-head"><p class="eyebrow">PACK OPENED</p>');
    const packEnd = app.indexOf(String.fromCharCode(10) + '}', packStart);
    if (packStart < 0 || packEnd < 0) throw new Error('Card reveal patch could not locate the existing pack opening view.');
    app = app.slice(0, packStart) + '  showPackReveal(title, pulled, ultra);' + app.slice(packEnd);
    const revealHelper = "function showPackReveal(title, pulled, ultra) {\n  if (!Array.isArray(pulled) || pulled.length === 0) return toast('開封できるカードがありません。');\n  let cardIndex = 0;\n  let revealed = false;\n  const render = () => {\n    const company = pulled[cardIndex];\n    const lastCard = cardIndex === pulled.length - 1;\n    const progress = Math.round(((cardIndex + 1) / pulled.length) * 100);\n    const description = company.description || '会社説明は準備中です。';\n    const moveDetails = (company.moves || []).slice(0, 2).map(move =>\n      '<div class=\"pack-reveal-move\"><b>' + escapeHTML(move.name) + '</b><span>' + escapeHTML(move.effect || '事業の強みを生かしたアクション') + '</span></div>'\n    ).join('');\n    const html =\n      '<div class=\"pack-opening-head\"><p class=\"eyebrow\">ONE BY ONE · CARD REVEAL</p><h2 id=\"modal-title\">' + escapeHTML(title) + '</h2><p>カードを1枚ずつめくって、会社の特徴まで確認できます。</p>' + (ultra ? '<div class=\"ultra-banner\">★★★ ULTRA RARE DISCOVERED ★★★</div>' : '') + '</div>' +\n      '<div class=\"pack-reveal-progress\"><span id=\"pack-reveal-count\">' + (cardIndex + 1) + ' / ' + pulled.length + '</span><div class=\"pack-reveal-progress-track\"><i id=\"pack-reveal-progress-fill\" style=\"width:' + progress + '%\"></i></div></div>' +\n      '<div class=\"pack-reveal-stage\"><div class=\"pack-card-flip\" id=\"pack-card-flip\">' +\n        '<button class=\"pack-card-back\" id=\"pack-card-back\" type=\"button\" aria-label=\"カードをめくる\"><span class=\"pack-back-top\">COMPANY ARENA</span><span class=\"pack-back-emblem\">CA</span><span class=\"pack-back-lines\"></span><span class=\"pack-back-bottom\">CORPORATE COLLECTION · ' + String(cardIndex + 1).padStart(2, '0') + '</span></button>' +\n        '<div class=\"pack-card-front\">' + cardHTML(company, { compact: false, interactive: false, showcase: true }) + '</div>' +\n      '</div></div>' +\n      '<section class=\"pack-reveal-info\" id=\"pack-reveal-info\" aria-live=\"polite\"><div class=\"pack-reveal-info-kicker\">COMPANY DISCOVERED · ' + escapeHTML(TYPE_LABELS[companyTypeKey(company.type)] || company.type) + '</div><h3>' + escapeHTML(company.nameJa) + ' <small>' + escapeHTML(company.nameEn || '') + '</small></h3><p>' + escapeHTML(description) + '</p>' + (moveDetails ? '<div class=\"pack-reveal-moves\">' + moveDetails + '</div>' : '') + '</section>' +\n      '<div class=\"opening-footer\"><span class=\"pack-reveal-status\" id=\"pack-reveal-status\">裏面をタップするか、ボタンを押してめくろう。</span><button class=\"primary-button\" id=\"pack-reveal-action\" type=\"button\">カードをめくる ↻</button></div>';\n    openModal(html, 'pack-reveal-modal');\n    const flip = document.getElementById('pack-card-flip');\n    const back = document.getElementById('pack-card-back');\n    const info = document.getElementById('pack-reveal-info');\n    const action = document.getElementById('pack-reveal-action');\n    const status = document.getElementById('pack-reveal-status');\n    const revealCard = () => {\n      if (revealed) return;\n      revealed = true;\n      flip.classList.add('is-revealed');\n      info.classList.add('is-visible');\n      status.textContent = company.nameJa + ' を発見！';\n      action.textContent = lastCard ? 'コレクションに追加 ✓' : '次のカードへ →';\n    };\n    back.addEventListener('click', revealCard);\n    action.addEventListener('click', () => {\n      if (!revealed) return revealCard();\n      if (!lastCard) {\n        cardIndex += 1;\n        revealed = false;\n        render();\n        return;\n      }\n      closeModal();\n      renderHome();\n    });\n  };\n  render();\n}";
    const pickerAnchor = 'function showTypePackPicker() {';
    if (app.split(pickerAnchor).length !== 2) throw new Error('Card reveal patch could not locate showTypePackPicker insertion point.');
    app = app.replace(pickerAnchor, revealHelper + String.fromCharCode(10) + pickerAnchor);
  }
  fs.writeFileSync(appPath, app, 'utf8');

  if (!css.includes('One-card-at-a-time company pack reveal')) {
    css += String.fromCharCode(10) + fs.readFileSync(path.join(__dirname, 'card-opening-overrides.css'), 'utf8');
    fs.writeFileSync(cssPath, css, 'utf8');
  }

  console.log('Applied 3D trading-card presentation patch.');
};
