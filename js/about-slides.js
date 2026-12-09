(() => {
  const track = document.querySelector('#about-slides');
  const controls = document.querySelector('.about-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const position = controls.querySelector('.about-position');
  const slides = Array.from(track.children);

  // Two previews at each end keep both neighbours visible while crossing the seam.
  function preview(slide) {
    const copy = slide.cloneNode(true);
    copy.removeAttribute('id');
    copy.removeAttribute('aria-labelledby');
    copy.querySelector('h3').removeAttribute('id');
    copy.setAttribute('aria-hidden', 'true');
    return copy;
  }

  const leading = slides.slice(-2).map(preview);
  track.prepend(...leading);
  track.append(...slides.slice(0, 2).map(preview));
  const prints = Array.from(track.children);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = leading.length;
  let settleTimer;

  function center(index, animate = false) {
    const slide = prints[index];
    const left = slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;
    track.scrollTo({ left, behavior: animate && !reducedMotion.matches ? 'smooth' : 'instant' });
  }

  function update() {
    const step = prints[1].offsetLeft - prints[0].offsetLeft;
    const midpoint = track.scrollLeft + track.clientWidth / 2;
    const progress = (midpoint - prints[0].offsetLeft - prints[0].offsetWidth / 2) / step;
    current = Math.max(0, Math.min(prints.length - 1, Math.round(progress)));
    prints.forEach((slide, index) => {
      const side = Math.max(-1, Math.min(1, index - progress));
      slide.style.setProperty('--side', side);
      slide.style.setProperty('--distance', Math.abs(side));
      slide.toggleAttribute('data-current', index === current);
    });
    const label = 'Slide ' + (storyIndex() + 1) + ' of ' + slides.length;
    if (position.textContent !== label) position.textContent = label;
  }

  function storyIndex() {
    return (current - leading.length + slides.length) % slides.length;
  }

  function settle() {
    if (current < leading.length || current >= leading.length + slides.length) {
      center(leading.length + storyIndex());
      update();
    }
  }

  function move(direction) {
    // Choose the next centre from the displayed position, even during a reversal.
    const midpoint = track.scrollLeft + track.clientWidth / 2;
    const candidates = direction > 0 ? prints : [...prints].reverse();
    const target = candidates.find(slide =>
      direction * (slide.offsetLeft + slide.offsetWidth / 2 - midpoint) > 1
    );
    if (target) center(prints.indexOf(target), true);
  }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  track.addEventListener('click', event => {
    const index = prints.indexOf(event.target.closest('.about-slide'));
    if (index >= 0 && index !== current) center(index, true);
  });

  track.addEventListener('scroll', () => {
    update();
    clearTimeout(settleTimer);
    settleTimer = setTimeout(settle, 160);
  });
  function linkedSlide() {
    return slides.indexOf(document.getElementById(location.hash.slice(1)));
  }
  window.addEventListener('hashchange', () => {
    const index = linkedSlide();
    if (index >= 0) center(leading.length + index);
  });

  track.dataset.ready = '';
  center(leading.length + Math.max(0, linkedSlide()));
  update();
  new ResizeObserver(update).observe(track);
  controls.hidden = false;
})();
