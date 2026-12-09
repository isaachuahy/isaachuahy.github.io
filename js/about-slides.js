(() => {
  const track = document.querySelector('#about-slides');
  const controls = document.querySelector('.about-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const status = controls.querySelector('[role="status"]');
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
  let current = -1;
  let origin;
  let step;
  const sides = [];
  let drag = null;
  let ignoreClick = false;

  function measure() {
    const first = prints[0].getBoundingClientRect();
    step = prints[1].getBoundingClientRect().left - first.left;
    origin = first.left - track.getBoundingClientRect().left + track.scrollLeft + (first.width - track.clientWidth) / 2;
  }

  function progress() {
    return (track.scrollLeft - origin) / step;
  }

  function nearest(value) {
    return Math.max(0, Math.min(prints.length - 1, Math.round(value)));
  }

  function center(index, animate = false) {
    const left = origin + index * step;
    track.scrollTo({ left, behavior: animate && !reducedMotion.matches ? 'smooth' : 'instant' });
  }

  function update() {
    const location = progress();
    prints.forEach((slide, index) => {
      const side = Math.max(-1, Math.min(1, index - location));
      if (sides[index] === side) return;
      sides[index] = side;
      slide.style.setProperty('--side', side);
      slide.style.setProperty('--distance', Math.abs(side));
    });
    const active = nearest(location);
    if (active === current) return;
    if (current >= 0) prints[current].removeAttribute('data-current');
    current = active;
    prints[current].setAttribute('data-current', '');
    const title = slides[storyIndex()].querySelector('h3').textContent;
    if (status.textContent !== title) status.textContent = title;
  }

  function storyIndex() {
    return (current - leading.length + slides.length) % slides.length;
  }

  function settle() {
    if (drag || Math.abs(progress() - nearest(progress())) * step > 1) return;
    update();
    const index = leading.length + storyIndex();
    const wasPanning = track.hasAttribute('data-panning');
    track.removeAttribute('data-panning');
    if (wasPanning || current !== index) {
      center(index);
      update();
    }
  }

  track.addEventListener('pointerdown', event => {
    ignoreClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const left = track.scrollLeft;
    const at = progress();
    if (Math.abs(at - nearest(at)) * step > 1) {
      track.dataset.panning = '';
      track.scrollTo({ left, behavior: 'instant' });
    }
    drag = { id: event.pointerId, start: event.clientX, left, x: event.clientX, time: event.timeStamp, speed: 0 };
    event.target.setPointerCapture(event.pointerId);
  });

  track.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const delta = drag.start - event.clientX;
    if (!track.hasAttribute('data-dragging') && Math.abs(delta) < 4) return;
    track.dataset.panning = '';
    track.dataset.dragging = '';
    drag.speed = (drag.x - event.clientX) / Math.max(1, event.timeStamp - drag.time);
    drag.x = event.clientX;
    drag.time = event.timeStamp;
    // Keep the pointer attached to the same spot on the photo as the strip wraps.
    const left = drag.left + delta;
    const cycle = step * slides.length;
    const turns = Math.floor((left - origin - (leading.length - .5) * step) / cycle);
    drag.left -= turns * cycle;
    track.scrollLeft = left - turns * cycle;
  });

  function release(event) {
    if (event.pointerId !== drag?.id) return;
    ignoreClick = track.hasAttribute('data-dragging');
    // A flick can tip the snap toward the next slide; pausing before release removes that momentum.
    const speed = event.type === 'pointerup' && event.timeStamp - drag.time < 90 ? drag.speed : 0;
    const coast = Math.max(-.5, Math.min(.5, speed * 140 / step));
    drag = null;
    if (!ignoreClick && !track.hasAttribute('data-panning')) return;
    track.removeAttribute('data-dragging');
    const target = nearest(progress() + coast);
    if (Math.abs(progress() - target) * step <= 1) {
      settle();
    } else {
      center(target, true);
    }
  }

  track.addEventListener('pointerup', release);
  track.addEventListener('lostpointercapture', release);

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
    if (ignoreClick) return;
    const index = prints.indexOf(event.target.closest('.about-slide'));
    if (index >= 0 && index !== current) center(index, true);
  });

  track.addEventListener('scroll', () => {
    update();
    if (current < leading.length || current >= leading.length + slides.length) settle();
  }, { passive: true });
  if ('onscrollend' in track) {
    track.addEventListener('scrollend', settle);
  } else {
    let frame;
    track.addEventListener('scroll', () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(settle); });
    }, { passive: true });
  }
  function linkedSlide() {
    return slides.indexOf(document.getElementById(location.hash.slice(1)));
  }
  window.addEventListener('hashchange', () => {
    const index = linkedSlide();
    if (index >= 0) center(leading.length + index);
  });

  track.dataset.ready = '';
  measure();
  center(leading.length + Math.max(0, linkedSlide()));
  update();
  new ResizeObserver(() => { measure(); update(); }).observe(track);
  controls.hidden = false;
})();
