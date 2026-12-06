'use strict';
(() => {
  document.documentElement.classList.add('js');
  const $ = (query, root = document) => root.querySelector(query);
  const $$ = (query, root = document) => [...root.querySelectorAll(query)];
  let language = 'pl';
  try { if (localStorage.getItem('minevora-language') === 'en') language = 'en'; } catch {}
  const t = (pl, en) => language === 'en' ? en : pl;
  const create = (tag, content, className) => {
    const element = document.createElement(tag);
    if (content != null) element.textContent = content;
    if (className) element.className = className;
    return element;
  };
  const icon = name => {
    const el = create('img', null, 'ico');
    el.src = 'assets/forest/' + name + '.webp'; el.alt = ''; el.width = el.height = 24;
    return el;
  };
  const select = (nodes, active) => nodes.forEach(node => node.setAttribute('aria-pressed', String(node === active)));
  const updateCallbacks = [];
  function setLanguage(next, remember = true) {
    language = next === 'en' ? 'en' : 'pl';
    document.documentElement.lang = language;
    document.title = language === 'en' ? document.body.dataset.titleEn : document.body.dataset.titlePl;
    $$('[data-pl][data-en]').forEach(node => { node.textContent = node.dataset[language]; });
    $$('[data-placeholder-pl]').forEach(node => node.placeholder = t(node.dataset.placeholderPl, node.dataset.placeholderEn));
    $$('[data-aria-pl]').forEach(node => node.setAttribute('aria-label', t(node.dataset.ariaPl, node.dataset.ariaEn)));
    $$('[data-content-pl]').forEach(node => node.content = t(node.dataset.contentPl, node.dataset.contentEn));
    select($$('[data-language]'), $('[data-language="' + language + '"]'));
    updateCallbacks.forEach(callback => callback());
    if (remember) { try { localStorage.setItem('minevora-language', language); } catch {} }
  }
  $$('[data-language]').forEach(node => node.addEventListener('click', () => setLanguage(node.dataset.language)));
  const nav = $('#main-nav'), menu = $('#menu-toggle');
  function closeMenu() { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(nav.classList.toggle('open'))));
  $$('a', nav).forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menu.focus(); }
  });
  const modeButtons = $$('[data-mode-filter]');
  if (modeButtons.length) {
    let category = 'all';
    function renderModes() {
      let count = 0;
      $$('[data-mode-category]').forEach(card => {
        card.hidden = category !== 'all' && card.dataset.modeCategory !== category;
        if (!card.hidden) count++;
      });
      $('#mode-count').textContent = t(count + ' z 9 trybów', count + ' of 9 modes');
    }
    modeButtons.forEach(button => button.addEventListener('click', () => {
      category = button.dataset.modeFilter; select(modeButtons, button); renderModes();
    }));
    updateCallbacks.push(renderModes);
  }
  const mapButtons = $$('[data-map-view]');
  if (mapButtons.length) {
    let view = 'render';
    const dialog = $('#map-dialog'), dialogImage = $('#map-dialog-image'), title = $('#map-dialog-title');
    let openCard = null;
    function renderMap() {
      $$('img[data-render][data-plan]').forEach(img => {
        img.src = img.dataset[view];
        img.classList.toggle('plan', view === 'plan');
        img.alt = $('h3', img.closest('.tile')).textContent + ' — ' + (view === 'plan' ? t('rzut schematu', 'schematic plan') : t('wizualizacja', 'concept art'));
      });
      if (openCard && dialog.open) {
        const source = $('img[data-render]', openCard);
        dialogImage.src = source.src; dialogImage.alt = source.alt; title.textContent = source.alt;
      }
    }
    mapButtons.forEach(btn => btn.addEventListener('click', () => { view = btn.dataset.mapView; select(mapButtons, btn); renderMap(); }));
    $$('[data-map-open]').forEach(btn => btn.addEventListener('click', () => {
      openCard = btn.closest('.tile'); const source = $('img[data-render]', openCard);
      title.textContent = source.alt; dialogImage.src = source.src; dialogImage.alt = source.alt;
      dialog.showModal(); $('#map-close').focus();
    }));
    $('#map-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) { const bounds = dialog.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close(); } });
    dialog.addEventListener('close', () => { dialogImage.removeAttribute('src'); openCard = null; });
    updateCallbacks.push(renderMap);
  }
  const directory = $('#server-list');
  if (directory) {
    const categories = $$('[data-server-category]');
    const search = $('#server-query');
    let category = 'all', servers = [], state = 'loading';
    const validCategories = new Set(categories.map(b => b.dataset.serverCategory).filter(x => x !== 'all'));
    function cleanServer(raw) {
      if (!raw || typeof raw.name !== 'string' || typeof raw.address !== 'string' || !Array.isArray(raw.categories)) return null;
      const name = raw.name.trim().slice(0,80), address = raw.address.trim().slice(0,160);
      if (!name || !address || /[\s<>]/.test(address)) return null;
      const cats = [...new Set(raw.categories.filter(x => validCategories.has(x)))];
      if (!cats.length) return null;
      return {name,address,categories:cats,description:typeof raw.description === 'object' && raw.description ? raw.description : {}};
    }
    function renderDirectory() {
      const query = search.value.trim().toLocaleLowerCase(language);
      const matching = servers.filter(s => (category === 'all' || s.categories.includes(category)) && [s.name,s.address,...s.categories].join(' ').toLocaleLowerCase(language).includes(query));
      directory.replaceChildren();
      for (const s of matching) {
        const card = create('article', null, 'panel'), top = create('div', null, 'tile-top');
        top.append(icon('servers'), create('h3',s.name)); card.append(top, create('p',s.address));
        const tags = create('div', null, 'filters');
        s.categories.forEach(cat => tags.append(create('span',cat,'pill')));
        card.append(tags);
        const description = s.description[language];
        if (typeof description === 'string') card.append(create('p', description.slice(0,300)));
        card.append(create('p', t('Status: niezweryfikowany', 'Status: not verified'), 'result-count')); directory.append(card);
      }
      $('#server-count').textContent = state === 'ready' ? t('Wyniki: ', 'Results: ') + matching.length + ' / ' + servers.length : state === 'loading' ? t('Wczytywanie listy…','Loading directory…') : t('Nie udało się wczytać listy.','Could not load directory.');
      $('#server-empty').hidden = matching.length > 0;
      let title, description;
      if (state !== 'ready') {
        title = state === 'loading' ? t('Wczytywanie…','Loading…') : t('Lista chwilowo niedostępna','Directory temporarily unavailable');
        description = state === 'loading' ? t('Poczekaj na wczytanie danych.','Please wait for the data.') : t('Odśwież stronę. Jeśli problem się powtarza, skontaktuj się z administracją.','Refresh the page. If the problem persists, contact the administrator.');
      } else if (!servers.length) {
        title = t('Brak opublikowanych serwerów','No published servers'); description = t('Katalog jest obecnie pusty. Nie publikujemy fikcyjnych adresów ani liczby graczy.','The directory is currently empty. We do not publish fake addresses or player counts.');
      } else {
        title = t('Brak wyników','No results'); description = t('Zmień nazwę lub kategorię, albo wyczyść filtry.','Change the name or category, or reset your filters.');
      }
      $('#server-empty-title').textContent = title; $('#server-empty-text').textContent = description;
    }
    categories.forEach(btn => btn.addEventListener('click', () => { category = btn.dataset.serverCategory; select(categories,btn); renderDirectory(); }));
    search.addEventListener('input',renderDirectory);
    $('#server-reset').addEventListener('click', () => { search.value = ''; category = 'all'; select(categories,categories[0]); renderDirectory(); search.focus(); });
    fetch('servers.json', {cache:'no-cache'}).then(r => { if (!r.ok) throw Error('HTTP'); return r.json(); }).then(raw => {
      if (!Array.isArray(raw.servers)) throw Error('Invalid directory');
      servers = raw.servers.slice(0,1000).map(cleanServer).filter(Boolean); state = 'ready'; renderDirectory();
    }).catch(() => { state = 'error'; renderDirectory(); });
    updateCallbacks.push(renderDirectory);
  }
  const rankRows = $('#rank-rows');
  if (rankRows) {
    let players = [], publicPlayers = null, source = 'loading', rankMode = 'xp', fileStatus = '';
    const nums = ['xp','wins','losses','kills','deaths'];
    const rankNames = [[21,'Arcymistrz','Grandmaster'],[15,'Legenda','Legend'],[10,'Mistrz','Master'],[6,'Architekt','Architect'],[3,'Budowniczy','Builder'],[1,'Odkrywca','Explorer']];
    const rankButtons = $$('[data-rank-mode]');
    function parseRank(raw) {
      if (!raw || !Array.isArray(raw.players)) throw Error('schema');
      const seen = new Set(), result = [];
      for (const p of raw.players.slice(0,500)) {
        if (!p || typeof p.nick !== 'string' || !/^[A-Za-z0-9_]{3,16}$/.test(p.nick) || seen.has(p.nick.toLowerCase()) || !nums.every(k => Number.isSafeInteger(p[k]) && p[k] >= 0 && p[k] <= 1000000000)) continue;
        seen.add(p.nick.toLowerCase()); result.push(p);
        if (result.length === 250) break;
      }
      return result;
    }
    const level = xp => Math.min(5000, Math.floor((Math.sqrt(1 + 4*xp/50)-1)/2)+1);
    const kd = p => p.deaths ? (p.kills/p.deaths).toFixed(2) : p.kills ? '∞' : '0.00';
    function renderRank() {
      const ordered = [...players].sort((a,b) => rankMode === 'xp' ? b.xp-a.xp || a.nick.localeCompare(b.nick) : b.wins-a.wins || a.losses-b.losses || b.kills-a.kills || a.nick.localeCompare(b.nick));
      const needle = $('#rank-search').value.toLowerCase().trim(), visible = ordered.filter(p => p.nick.toLowerCase().includes(needle));
      const status = source === 'loading' ? t('Wczytywanie…','Loading…') : source === 'error' ? t('Publiczny ranking niedostępny. Możesz wczytać plik lokalnie.','Public rankings unavailable. You can import a local file.') : t('Wyniki: ','Results: ') + players.length + ' · ' + (source === 'local' ? t('lokalny podgląd','local preview') : t('publiczny eksport, niezweryfikowany','public export, unverified'));
      $('#rank-summary').textContent = status;
      const podium = $('#rank-podium'); podium.replaceChildren();
      for (let i=0;i<3;i++) {
        const p = ordered[i], box = create('div',null,'panel podium-item');
        box.append(icon('trophy'),create('small','#'+(i+1)),create('strong',p?p.nick:'—'),create('small',p?(rankMode==='xp'?p.xp+' XP':p.wins+' '+t('wygranych','wins')):t('Brak danych','No data'))); podium.append(box);
      }
      $('#rank-main').textContent = rankMode === 'xp' ? 'XP / Lv' : t('Wygrane','Wins');
      $('#rank-level').textContent = rankMode === 'xp' ? t('Ranga','Rank') : t('Przegrane','Losses');
      $('#rank-wins').textContent = rankMode === 'xp' ? t('Wygrane','Wins') : t('Zabójstwa','Kills');
      rankRows.replaceChildren();
      for (const p of visible) {
        const row = create('tr'), lv = level(p.xp), name = rankNames.find(x => lv >= x[0]);
        const values = [ordered.indexOf(p)+1,p.nick,rankMode==='xp'?p.xp+' / Lv '+lv:p.wins,rankMode==='xp'?t(name[1],name[2]):p.losses,rankMode==='xp'?p.wins:p.kills,kd(p)];
        values.forEach(value => row.append(create('td',value))); rankRows.append(row);
      }
      if (!visible.length) {
        const row = create('tr'), td = create('td',players.length?t('Nie znaleziono graczy.','No matching players.'):t('Brak opublikowanych wyników do wyświetlenia.','No published results to display.'),'empty-cell');
        td.colSpan = 6; row.append(td); rankRows.append(row);
      }
      $('#rank-file-status').textContent = fileStatus === 'ok' ? t('Plik wczytany lokalnie.','File imported locally.') : fileStatus === 'size' ? t('Plik przekracza 1 MB.','File exceeds 1 MB.') : fileStatus === 'invalid' ? t('Nieprawidłowy plik rankingu.','Invalid ranking file.') : '';
    }
    rankButtons.forEach(btn => btn.addEventListener('click', () => { rankMode = btn.dataset.rankMode; select(rankButtons,btn); renderRank(); }));
    $('#rank-search').addEventListener('input',renderRank);
    $('#rank-file').addEventListener('change', async event => {
      const f = event.target.files[0]; if (!f) return;
      if (f.size > 1000000) { fileStatus = 'size'; renderRank(); return; }
      try { players = parseRank(JSON.parse(await f.text())); source = 'local'; fileStatus = 'ok'; } catch { fileStatus = 'invalid'; }
      renderRank();
    });
    async function loadPublic() {
      if (publicPlayers !== null) { players = publicPlayers; source = 'public'; renderRank(); return; }
      source = 'loading'; renderRank();
      try {
        const response = await fetch('ranking.json',{cache:'no-cache'});
        if (!response.ok) throw Error('HTTP');
        publicPlayers = parseRank(await response.json());
        if (source !== 'local') { players = publicPlayers; source = 'public'; }
      } catch { if (source !== 'local') { source = 'error'; players = []; } }
      renderRank();
    }
    $('#rank-restore').addEventListener('click', () => { fileStatus = ''; $('#rank-file').value = ''; loadPublic(); });
    updateCallbacks.push(renderRank); loadPublic();
  }
  setLanguage(language,false);
})();
