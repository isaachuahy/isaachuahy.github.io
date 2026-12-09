(() => {
  const track = document.querySelector('#about-slides');
  const controls = document.querySelector('.about-controls');
  const [previous, next] = controls.querySelectorAll('button');

  function updateControls() {
    previous.setAttribute('aria-disabled', String(track.scrollLeft <= 1));
    next.setAttribute('aria-disabled', String(track.scrollLeft >= track.scrollWidth - track.clientWidth - 1));
  }

  function move(direction) {
    const origin = track.firstElementChild.getBoundingClientRect().left;
    const limit = track.scrollWidth - track.clientWidth;
    const stops = Array.from(track.children, slide =>
      Math.min(slide.getBoundingClientRect().left - origin, limit)
    );
    if (direction < 0) stops.reverse();
    const target = stops.find(stop => (stop - track.scrollLeft) * direction > 1);
    if (target !== undefined) track.scrollTo({ left: target });
  }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('scroll', updateControls);
  new ResizeObserver(updateControls).observe(track);
  updateControls();
  controls.hidden = false;
})();
