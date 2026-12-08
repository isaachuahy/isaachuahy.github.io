for (const details of document.querySelectorAll('.project-disclosure')) {
  const summary = details.querySelector('summary');
  let hoverTimer;
  let preview = false;

  summary.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse' || details.open) return;
    hoverTimer = setTimeout(() => {
      if (details.open) return;
      preview = true;
      details.open = true;
    }, 180);
  });
  summary.addEventListener('pointerleave', () => clearTimeout(hoverTimer));

  function closePreview() {
    if (!preview) return;
    preview = false;
    details.open = false;
  }

  details.addEventListener('pointerleave', () => {
    if (!details.contains(document.activeElement)) closePreview();
  });
  details.addEventListener('focusout', event => {
    if (!details.contains(event.relatedTarget) && !details.matches(':hover')) closePreview();
  });
  summary.addEventListener('click', () => {
    clearTimeout(hoverTimer);
    preview = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    clearTimeout(hoverTimer);
    if (!details.open || (!preview && !details.contains(document.activeElement))) return;
    if (details.contains(document.activeElement)) summary.focus();
    preview = false;
    details.open = false;
  });
}
