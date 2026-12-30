(() => {
  const icon = name => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const catalog = window.LAND_CATALOG || [];
  const grid = document.querySelector('#catalog-grid');
  const count = document.querySelector('#catalog-count');
  const search = document.querySelector('#catalog-search');
  const filters = [...document.querySelectorAll('.filter')];
  const dialog = document.querySelector('#property-dialog');
  let activeFilter = 'all';
  let lastTrigger;
  let currentItem;

  const normalize = s => String(s).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  const matches = (item, query) => !query || normalize([
    item.title, item.location, item.typeLabel, item.cad || '',
    ...(item.lots || []).map(lot => lot.name + ' ' + lot.cad)
  ].join(' ')).includes(query);
  function card(item) {
    const media = window.LandCarousel.render(item);
    return '<article class="property-card"><div class="property-media">' + media +
      '</div>' +
      '<div class="property-body"><p class="property-location">' + icon('pin') + escape(item.location) + '</p>' +
      '<h3><a href="uchastok-' + escape(item.id) + '.html">' + escape(item.title) + '</a></h3><div class="property-meta"><span>' + escape(item.area) + '</span><span>Аренда</span></div>' +
      '<div class="property-bottom"><span>' + escape(item.price || 'Цена по запросу') + '</span><button type="button" class="card-button" data-id="' + escape(item.id) + '" aria-label="Быстрый просмотр: ' + escape(item.title + ', ' + (item.cad || item.area)) + '">Просмотр</button></div></div></article>';
  }
  function render() {
    const query = normalize(search.value);
    const visible = catalog.filter(item => (activeFilter === 'all' || item.type === activeFilter) && matches(item, query));
    grid.innerHTML = visible.length ? visible.map(card).join('') :
      '<div class="no-results"><h3>Ничего не найдено</h3><p>Попробуйте другую локацию или кадастровый номер.</p><button class="btn btn-secondary" type="button" id="reset-search">Сбросить фильтры</button></div>';
    const lots = visible.reduce((n, item) => n + item.count, 0);
    count.textContent = visible.length + ' ' + (visible.length === 1 ? 'предложение' : visible.length < 5 ? 'предложения' : 'предложений') + ' · ' + lots + ' ' + (lots === 1 ? 'участок' : lots < 5 ? 'участка' : 'участков');
    filters.forEach(button => {
      const selected = button.dataset.filter === activeFilter;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }
  filters.forEach(button => button.addEventListener('click', () => {activeFilter = button.dataset.filter; render();}));
  search.addEventListener('input', render);
  grid.addEventListener('click', event => {
    const reset = event.target.closest('#reset-search');
    if (reset) {activeFilter = 'all'; search.value = ''; render(); search.focus(); return;}
    const button = event.target.closest('[data-id]');
    if (!button) return;
    currentItem = catalog.find(item => item.id === button.dataset.id);
    if (!currentItem) return;
    lastTrigger = button;
    const query = normalize(search.value);
    const selected = currentItem.lots?.find(lot => query && normalize(lot.name + ' ' + lot.cad).includes(query));
    showDetails(selected);
    dialog.showModal();
  });
  function showDetails(selected) {
    const item = currentItem;
    const lot = selected || item;
    let lotSelect = '';
    if (item.lots) {
      lotSelect = '<label class="lot-label" for="lot-select">Выберите участок</label><select id="lot-select"><option value="">Все участки группы</option>' +
        item.lots.map((l,i) => '<option value="' + i + '"' + (selected === l ? ' selected' : '') + '>' + escape(l.name + ' · ' + l.area) + '</option>').join('') + '</select>';
    }
    const media = window.LandCarousel.render(item, 'dialog-carousel');
    const facts = (item.facts || []).map(([label,value]) => '<div><dt>' + escape(label) + '</dt><dd>' + escape(value) + '</dd></div>').join('');
    document.querySelector('#dialog-content').innerHTML = media +
      '<div class="dialog-copy"><div class="eyebrow">' + escape(item.typeLabel) + '</div><h2 id="dialog-title">' + escape(selected ? selected.name : item.title) + '</h2>' +
      '<p class="property-location">' + icon('pin') + escape(item.location) + '</p><p>' + escape(item.description) + '</p>' +
      lotSelect + '<dl class="detail-facts"><div><dt>Площадь</dt><dd>' + escape(lot.area) + '</dd></div>' +
      (lot.cad ? '<div><dt>Кадастровый номер</dt><dd>' + escape(lot.cad) + '</dd></div>' : '') +
      '<div><dt>Стоимость</dt><dd>' + escape(lot.price || item.price || 'По запросу') + '</dd></div>' + facts + '</dl>' +
      (lot.note ? '<p class="detail-note">' + escape(lot.note) + '</p>' : '') +
      '<div class="dialog-actions"><a class="btn btn-primary" href="tel:+79214666621">Позвонить в агентство</a>' +
      (item.listing ? '<a class="btn btn-secondary" href="' + escape(item.listing) + '" target="_blank" rel="noopener noreferrer">Авито</a>' : '') +
      (item.map ? '<a class="btn btn-map" href="' + escape(item.map) + '" target="_blank" rel="noopener noreferrer">На карте</a>' : '') + '</div>' +
      '<a class="inline-link" href="uchastok-' + escape(item.id) + '.html">Полная карточка</a>' +
      '<p class="dialog-disclaimer">Статус и условия переуступки уточняйте. Характеристики и ограничения проверяются перед сделкой.</p></div>';
    const select = document.querySelector('#lot-select');
    if (select) select.addEventListener('change', () => {
      const index = select.value;
      showDetails(index === '' ? undefined : item.lots[Number(index)]);
      document.querySelector('#lot-select')?.focus();
    });
  }
  document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {if (event.target === dialog) dialog.close();});
  dialog.addEventListener('close', () => {lastTrigger?.focus();});
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.site-nav');
  function closeMenu() {
    nav.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Открыть меню');
    menu.innerHTML = icon('menu');
  }
  menu.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menu.innerHTML = icon(open ? 'close' : 'menu');
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      closeMenu();
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (nav.classList.contains('open') && !nav.contains(event.target) && !menu.contains(event.target)) closeMenu();
  });
  window.matchMedia('(min-width: 801px)').addEventListener('change', event => {
    if (event.matches) closeMenu();
  });
  document.querySelectorAll('[data-service]').forEach(link => link.addEventListener('click', () => {
    document.querySelector('#contact-context').textContent = 'По вопросу «' + link.dataset.service + '» позвоните или напишите удобным способом.';
  }));
  render();
})();
