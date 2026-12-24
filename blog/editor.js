(() => {
  const {escape, bodyHTML, formatDate} = BlogContent;
  const $ = id => document.getElementById(id);
  const title = $('post-title'), category = $('post-category'), date = $('post-date'), body = $('post-body');
  const selector = $('existing-post'), status = $('editor-status');
  const storageKey = '10sotok-blog-draft-v1';
  let posts = [...(window.BRAND_BLOG_POSTS || [])], editingId = '', newId = '';
  const today = () => {
    const d = new Date();
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  const id = () => 'post-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,8);
  const message = text => {status.textContent = text;};
  function preview() {
    $('preview-title').textContent = title.value.trim() || 'Заголовок статьи';
    $('preview-meta').textContent = category.value + ' · ' + formatDate(date.value);
    $('preview-body').innerHTML = bodyHTML(body.value);
  }
  function options() {
    selector.replaceChildren(new Option('Новая статья',''));
    posts.forEach(p => selector.add(new Option(p.title,p.id)));
    selector.value = editingId;
  }
  function fill(p) {
    editingId = p?.id || ''; newId = '';
    title.value = p?.title || ''; category.value = p?.category || 'Выбор участка';
    date.value = p?.date || today(); body.value = p?.body || '';
    options(); preview();
  }
  function draft() {
    try {
      localStorage.setItem(storageKey,JSON.stringify({id:editingId, title:title.value, category:category.value, date:date.value, body:body.value}));
      message('Черновик сохранён в этом браузере.');
    } catch {message('Браузер не разрешил хранить черновик. Используйте скачивание статьи.');}
  }
  function article() {
    if (!$('editor-form').reportValidity() || !title.value.trim() || !body.value.trim()) return null;
    if (!newId) newId = id();
    return {id:editingId || newId, title:title.value.trim(), category:category.value, date:date.value, body:body.value.trim()};
  }
  const merge = (list,p) => [p,...list.filter(x => x.id !== p.id)];
  const indexJS = list => 'window.BRAND_BLOG_POSTS = ' + JSON.stringify(list,null,2).replace(/</g,'\\u003c') + ';\n';
  function articleHTML(p) {
    return '<!doctype html>\n<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>' + escape(p.title) + ' — 10 соток</title><meta name="description" content="' + escape(p.body.slice(0,155)) + '">' +
      '<link rel="canonical" href="' + escape(new URL(p.id + '.html', location.href).href) + '"><link rel="icon" type="image/png" href="../assets/brand/10-sotok-icon.png">' +
      '<link rel="stylesheet" href="../fonts.css"><link rel="stylesheet" href="../styles.css"></head><body>' +
      '<header class="site-header"><div class="wrap header-inner"><a class="wordmark" href="../index.html" aria-label="10 соток, главная"><img src="../assets/brand/10-sotok-logo.jpg" alt="10 соток" width="80" height="80"></a><nav class="blog-nav" aria-label="Навигация"><a href="../index.html">Главная</a><a href="index.html">Блог</a><a href="../index.html#contacts">Контакты</a></nav></div></header>' +
      '<main class="article"><a class="article-back" href="index.html">← Все статьи</a><p class="article-meta">' + escape(p.category + ' · ' + formatDate(p.date)) + '</p>' +
      '<h1>' + escape(p.title) + '</h1><div class="article-body">' + bodyHTML(p.body) + '</div>' +
      '<div class="article-cta"><a class="btn btn-primary" href="../index.html#contacts">Связаться с агентством</a></div></main></body></html>';
  }
  function download(name,content,type) {
    const url = URL.createObjectURL(new Blob([content],{type}));
    const a = document.createElement('a'); a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  async function readFile(dir,name) {
    try {return await (await (await dir.getFileHandle(name)).getFile()).text();}
    catch (e) {if (e.name === 'NotFoundError') return null; throw e;}
  }
  async function writeFile(dir,name,content) {
    const handle = await dir.getFileHandle(name,{create:true});
    const stream = await handle.createWritable(); await stream.write(content); await stream.close();
  }
  function parseIndex(raw) {
    if (raw === null) return [];
    const match = raw.match(/^\s*window\.BRAND_BLOG_POSTS\s*=\s*([\s\S]*?);\s*$/);
    if (!match) throw new Error('Формат posts.js не распознан. Файлы не изменены.');
    const data = JSON.parse(match[1]);
    if (!Array.isArray(data)) throw new Error('Некорректный список публикаций.');
    return data;
  }
  selector.addEventListener('change', () => fill(posts.find(p => p.id === selector.value)));
  $('editor-form').addEventListener('input',preview);
  $('save-draft').addEventListener('click',draft);
  $('editor-form').addEventListener('submit',async e => {
    e.preventDefault();
    const p = article(); if (!p) return;
    if (!window.showDirectoryPicker) {message('Выбор папки недоступен. Скачайте файлы ниже.'); return;}
    try {
      const dir = await window.showDirectoryPicker({mode:'readwrite'});
      if (dir.name !== 'blog' || await readFile(dir,'index.html') === null) throw new Error('Выберите папку blog внутри сайта.');
      const oldIndex = await readFile(dir,'posts.js');
      const current = parseIndex(oldIndex);
      if (editingId && !current.some(x => x.id === editingId)) throw new Error('Редактируемая статья отсутствует в выбранной папке.');
      const filename = p.id + '.html';
      const oldArticle = await readFile(dir,filename);
      if (!editingId && oldArticle !== null) throw new Error('Файл с таким именем уже существует.');
      if (oldIndex !== null || oldArticle !== null) {
        const history = await dir.getDirectoryHandle('.history',{create:true});
        const stamp = new Date().toISOString().replace(/[:.]/g,'-');
        if (oldIndex !== null) await writeFile(history,'posts-' + stamp + '.js',oldIndex);
        if (oldArticle !== null) await writeFile(history,p.id + '-' + stamp + '.html',oldArticle);
      }
      const updated = merge(current,p);
      await writeFile(dir,filename,articleHTML(p));
      await writeFile(dir,'posts.js',indexJS(updated));
      posts = updated; editingId = p.id; options(); draft();
      message('Статья и список публикаций сохранены в папке blog. Для размещения на сайте загрузите изменённые файлы на хостинг.');
    } catch (err) {
      message(err.name === 'AbortError' ? 'Выбор папки отменён.' : 'Не удалось сохранить: ' + err.message + ' Можно скачать файлы ниже.');
    }
  });
  $('download-article').addEventListener('click',() => {
    const p = article(); if (p) {download(p.id + '.html',articleHTML(p),'text/html;charset=utf-8'); message('Статья подготовлена к скачиванию.');}
  });
  $('download-index').addEventListener('click',() => {
    const p = article(); if (p) {download('posts.js',indexJS(merge(posts,p)),'text/javascript;charset=utf-8'); message('Список публикаций подготовлен к скачиванию.');}
  });
  fill();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved) {
      fill(saved); message('Восстановлен черновик из этого браузера.');
    }
  } catch {}
})();
