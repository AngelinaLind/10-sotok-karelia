(() => {
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const chevron = direction => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (direction < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>';
  function render(item, extra = '') {
    const photos = [...new Set([item.image, ...(item.photos || [])].filter(Boolean))];
    const labels = photos.map((photo, i) => item.photoLabels?.[i] || 'Фото ' + (i + 1));
    const frames = photos.map((src, i) => ({src, alt: item.title + ' — ' + labels[i]}));
    return '<div class="land-carousel ' + escape(extra) + '" data-frames="' + escape(JSON.stringify(frames)) + '" data-index="0">' +
      '<img src="' + escape(photos[0]) + '" alt="' + escape(frames[0].alt) + '" loading="lazy" decoding="async" width="960" height="640">' +
      (photos.length > 1 ? '<div class="carousel-controls"><button type="button" data-step="-1" aria-label="Предыдущее фото">' + chevron(-1) + '</button>' +
        '<span class="carousel-count" aria-live="polite">1 / ' + photos.length + '</span><button type="button" data-step="1" aria-label="Следующее фото">' + chevron(1) + '</button></div>' : '') + '</div>';
  }
  function move(carousel, step) {
    const frames = JSON.parse(carousel.dataset.frames);
    if (frames.length < 2) return;
    const index = (Number(carousel.dataset.index) + step + frames.length) % frames.length;
    carousel.dataset.index = String(index);
    const image = carousel.querySelector('img');
    image.src = frames[index].src;
    image.alt = frames[index].alt;
    carousel.querySelector('.carousel-count').textContent = (index + 1) + ' / ' + frames.length;
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    if (!button) return;
    const carousel = button.closest('.land-carousel');
    if (carousel) { event.preventDefault(); move(carousel, Number(button.dataset.step)); }
  });
  let touch = null;
  document.addEventListener('touchstart', event => {
    const carousel = event.target.closest('.land-carousel');
    touch = carousel && event.touches.length === 1 ? {carousel, x: event.touches[0].clientX, y: event.touches[0].clientY} : null;
  }, {passive:true});
  document.addEventListener('touchend', event => {
    if (!touch || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - touch.x;
    const dy = event.changedTouches[0].clientY - touch.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) move(touch.carousel, dx < 0 ? 1 : -1);
    touch = null;
  }, {passive:true});
  document.addEventListener('touchcancel', () => { touch = null; }, {passive:true});
  window.LandCarousel = {render, chevron};
})();
