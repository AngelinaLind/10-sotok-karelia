(() => {
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Поддерживаются абзацы, заголовки ## и списки со знаком -.
  function bodyHTML(text) {
    const lines = String(text).replace(/\r/g,'').split('\n');
    let html = '', paragraph = [], list = [];
    function flush() {
      if (paragraph.length) {html += '<p>' + escape(paragraph.join(' ')) + '</p>'; paragraph = [];}
      if (list.length) {html += '<ul>' + list.map(x => '<li>' + escape(x) + '</li>').join('') + '</ul>'; list = [];}
    }
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) {flush(); continue;}
      if (/^#{1,3}\s/.test(line)) {flush(); html += '<h2>' + escape(line.replace(/^#{1,3}\s+/,'')) + '</h2>';}
      else if (/^-\s/.test(line)) {if (paragraph.length) flush(); list.push(line.slice(2));}
      else {if (list.length) flush(); paragraph.push(line);}
    }
    flush(); return html;
  }
  const formatDate = date => {
    const d = new Date(date + 'T12:00:00');
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
  };
  window.BlogContent = {escape, bodyHTML, formatDate};
})();
