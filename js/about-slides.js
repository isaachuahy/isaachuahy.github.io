(() => {
  const track = document.querySelector('#about-slides');
  const controls = document.querySelector('.about-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const position = controls.querySelector('.about-position');
  const slides = Array.from(track.children);

  function updateControls() {
    previous.setAttribute('aria-disabled', String(track.scrollLeft <= 1));
    next.setAttribute('aria-disabled', String(track.scrollLeft >= track.scrollWidth - track.clientWidth - 1));
    const center = track.getBoundingClientRect().left + track.clientWidth / 2;
    const index = slides.findIndex(slide => slide.getBoundingClientRect().right > center);
    const label = `Slide ${index + 1} of ${slides.length}`;
    if (position.textContent !== label) position.textContent = label;
  }

  function move(direction) {
    const origin = track.firstElementChild.getBoundingClientRect().left;
    const limit = track.scrollWidth - track.clientWidth;
    const stops = slides.map(slide =>
      Math.min(slide.getBoundingClientRect().left - origin, limit)
    );
    if (direction < 0) stops.reverse();
    const target = stops.find(stop => (stop - track.scrollLeft) * direction > 1);
    if (target !== undefined) track.scrollTo({ left: target });
  }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  window.addEventListener('hashchange', () => {
    const slide = document.getElementById(location.hash.slice(1));
    if (slides.includes(slide)) {
      // A direct link should take precedence over a swipe that is still settling.
      slide.scrollIntoView({ behavior: 'instant', block: 'nearest', inline: 'start' });
    }
  });
  track.addEventListener('scroll', updateControls);
  new ResizeObserver(updateControls).observe(track);
  updateControls();
  controls.hidden = false;
})();
