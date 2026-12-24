(() => {
  const target = document.querySelector('#local-posts');
  if (!target) return;
  const posts = [...(window.BRAND_BLOG_POSTS || [])].sort((a,b) => b.date.localeCompare(a.date));
  for (const post of posts) {
    if (!/^post-[a-z0-9-]+$/.test(post.id)) continue;
    const card = document.createElement('a');
    card.className = 'preview-card blog-post-card';
    card.href = post.id + '.html';
    const meta = document.createElement('span');
    meta.className = 'preview-meta';
    meta.textContent = post.category + ' · ' + BlogContent.formatDate(post.date);
    const title = document.createElement('h3');
    title.textContent = post.title;
    const read = document.createElement('span');
    read.className = 'preview-arrow';
    read.textContent = 'Читать статью →';
    card.append(meta,title,read);
    target.append(card);
  }
  if (posts.length) target.hidden = false;
})();
