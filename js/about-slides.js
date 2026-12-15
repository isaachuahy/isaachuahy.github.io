(function initialize() {
  const track = document.querySelector('#about-slides');
  const controls = document.querySelector('.about-controls');
  if (!controls || typeof track.scrollTo !== 'function') return;
  if (!getComputedStyle(track).getPropertyValue('--print-width')) {
    document.querySelector('link[rel="stylesheet"]').addEventListener('load', initialize, { once: true });
    return;
  }
  if (!track.clientWidth) {
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(() => {
        if (!track.clientWidth) return;
        observer.disconnect();
        initialize();
      });
      observer.observe(track);
    } else {
      window.addEventListener('resize', initialize, { once: true });
    }
    return;
  }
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
    for (const link of copy.querySelectorAll('a')) link.tabIndex = -1;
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
  let wheelTimer = 0;
  let wheelLeft = 0;
  let arrowTarget = null;
  let arrowFrame = 0;
  let ignoreClick = false;
  let inView = false;

  function retryOriginal(image) {
    if (image instanceof HTMLImageElement && image.hasAttribute('srcset') && image.currentSrc !== image.src) {
      image.removeAttribute('srcset');
    }
  }

  track.addEventListener('error', event => retryOriginal(event.target), true);
  for (const image of track.querySelectorAll('img')) {
    if (image.complete && !image.naturalWidth) retryOriginal(image);
  }

  function loadVisiblePhotos() {
    if (!inView || current < 0) return;
    // Horizontal overflow can keep a lazy image waiting even as it moves into view.
    for (const index of [current, current - 1, current + 1]) {
      const image = prints[index]?.querySelector('img');
      if (image) image.loading = 'eager';
    }
  }

  function measure() {
    const first = prints[0].getBoundingClientRect();
    step = prints[1].getBoundingClientRect().left - first.left;
    origin = first.left - track.getBoundingClientRect().left + track.scrollLeft + (first.width - track.clientWidth) / 2;
    sides.fill(null);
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
      const side = Math.max(-2, Math.min(2, index - location));
      if (sides[index] === side) return;
      sides[index] = side;
      const slot = Math.max(-1, Math.min(1, side));
      const distance = Math.abs(side);
      const t = distance <= 1 ? distance : distance - 1;
      const fade = t * t * (3 - 2 * t);
      const opacity = distance <= 1 ? 1 - .6 * fade : .4 * (1 - fade);
      slide.style.setProperty('--distance', Math.abs(slot));
      slide.style.setProperty('--side', slot);
      slide.style.setProperty('--preview-opacity', opacity);
      slide.toggleAttribute('data-outer', distance > 1.5);
    });
    const active = nearest(location);
    if (active === current) return;
    if (current >= 0) prints[current].removeAttribute('data-current');
    current = active;
    prints[current].setAttribute('data-current', '');
    loadVisiblePhotos();
    const title = slides[storyIndex()].querySelector('h3').textContent;
    if (status.textContent !== title) status.textContent = title;
  }

  function storyIndex() {
    return (current - leading.length + slides.length) % slides.length;
  }

  function settle() {
    if (drag || wheelTimer || arrowTarget !== null || Math.abs(progress() - nearest(progress())) * step > 1) return;
    update();
    const index = leading.length + storyIndex();
    const wasPanning = track.hasAttribute('data-panning');
    track.removeAttribute('data-panning');
    if (wasPanning || current !== index) {
      center(index);
      update();
    }
  }

  function panTo(left) {
    // Rebase by whole laps while input is still moving, preserving the fraction of a slide.
    const cycle = step * slides.length;
    const turns = Math.floor((left - origin - (leading.length - .5) * step) / cycle);
    track.dataset.panning = '';
    track.scrollLeft = left - turns * cycle;
    if (turns) update();
    return turns * cycle;
  }

  function snap(coast = 0) {
    const target = nearest(progress() + coast);
    if (Math.abs(progress() - target) * step <= 1) settle();
    else center(target, true);
  }

  function stopWheel() {
    clearTimeout(wheelTimer);
    wheelTimer = 0;
  }

  function stopArrows() {
    cancelAnimationFrame(arrowFrame);
    arrowTarget = null;
  }

  track.addEventListener('wheel', event => {
    if (drag || event.ctrlKey || !event.cancelable) return;
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    stopArrows();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1;
    wheelLeft = (wheelTimer ? wheelLeft : track.scrollLeft) + event.deltaX * unit;
    stopWheel();
    wheelLeft -= panTo(wheelLeft);
    wheelTimer = setTimeout(() => {
      wheelTimer = 0;
      snap();
    }, 100);
  }, { passive: false });

  track.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    ignoreClick = false;
    stopArrows();
    stopWheel();
    // Touch uses the browser's scrolling and snap so vertical gestures can still scroll the page.
    if (event.pointerType === 'touch') {
      track.removeAttribute('data-panning');
      return;
    }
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
    track.dataset.dragging = '';
    drag.speed = (drag.x - event.clientX) / Math.max(1, event.timeStamp - drag.time);
    drag.x = event.clientX;
    drag.time = event.timeStamp;
    drag.left -= panTo(drag.left + delta);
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
    snap(coast);
  }

  track.addEventListener('pointerup', release);
  track.addEventListener('pointercancel', release);
  track.addEventListener('lostpointercapture', release);

  function move(direction) {
    stopWheel();
    if (arrowTarget !== null) {
      arrowTarget += direction;
      return;
    }

    // Count presses in slide units across laps. Only the rendered scroll position wraps.
    let position = progress();
    arrowTarget = direction > 0 ? Math.floor(position + 1 / step) + 1 : Math.ceil(position - 1 / step) - 1;
    let lastTime = performance.now();
    function advance(time) {
      const remaining = arrowTarget - position;
      if (reducedMotion.matches || Math.abs(remaining) * step < 1) {
        panTo(origin + arrowTarget * step);
        arrowTarget = null;
        settle();
        return;
      }
      position += remaining * (1 - Math.exp(-(time - lastTime) / 90));
      lastTime = time;
      panTo(origin + position * step);
      arrowFrame = requestAnimationFrame(advance);
    }
    advance(lastTime);
  }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  track.addEventListener('click', event => {
    if (ignoreClick && event.detail) {
      event.preventDefault();
      return;
    }
    if (event.target.closest('.about-print')) return;
    const index = prints.indexOf(event.target.closest('.about-slide'));
    if (index >= 0 && index !== current) center(index, true);
  }, { capture: true });

  track.addEventListener('scroll', update, { passive: true });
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
    if (index >= 0) {
      stopArrows();
      stopWheel();
      track.removeAttribute('data-panning');
      center(leading.length + index);
    }
  });

  function layout() {
    if (!track.clientWidth) return;
    const firstLayout = current < 0;
    track.dataset.ready = '';
    measure();
    if (firstLayout) center(leading.length + Math.max(0, linkedSlide()));
    update();
    controls.hidden = false;
  }

  layout();
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(layout).observe(track);
  } else {
    window.addEventListener('resize', layout);
  }
  if (typeof IntersectionObserver === 'function') {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView && current >= 0) {
        const focusedImage = prints[current].querySelector('img');
        if (focusedImage) focusedImage.fetchPriority = 'high';
      }
      loadVisiblePhotos();
    }, { rootMargin: '400px 0px' }).observe(track);
  }
})();

(() => {
  const dialog = document.querySelector('#about-photo');
  if (typeof dialog?.showModal !== 'function') return;

  const track = document.querySelector('#about-slides');
  const heading = dialog.querySelector('h2');
  const description = dialog.querySelector('p');
  const image = new Image();
  dialog.querySelector('.about-photo-media').append(image);
  let opener;

  for (const link of track.querySelectorAll('.about-print')) link.setAttribute('aria-haspopup', 'dialog');

  track.addEventListener('click', event => {
    const link = event.target.closest('.about-print');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();

    const slide = link.closest('.about-slide');
    opener = slide.hasAttribute('aria-hidden') ? track : link;
    heading.textContent = slide.querySelector('h3').textContent;
    description.textContent = slide.querySelector('p').textContent;
    image.alt = link.querySelector('img').alt;
    image.src = link.href;
    dialog.showModal();
  });

  dialog.addEventListener('close', () => opener.focus({ preventScroll: true }));

  if (!('closedBy' in dialog)) {
    let backdropPress = false;
    dialog.addEventListener('pointerdown', event => { backdropPress = event.target === dialog; });
    dialog.addEventListener('click', event => {
      if (backdropPress && event.target === dialog) dialog.close();
    });
  }
})();
