const projectExpansion = document.querySelector('.project-expansion');
if (projectExpansion) {
  const summary = projectExpansion.querySelector('summary');
  const close = projectExpansion.querySelector('.project-expansion-close');
  close.hidden = false;
  close.addEventListener('click', () => {
    projectExpansion.open = false;
    summary.focus();
  });

  // Preserve project links in browsers that do not reveal closed details on fragment navigation.
  function revealLinkedProject() {
    if (projectExpansion.open) return;
    const project = document.getElementById(location.hash.slice(1));
    if (!projectExpansion.contains(project)) return;
    projectExpansion.open = true;
    project.scrollIntoView();
  }

  window.addEventListener('hashchange', revealLinkedProject);
  revealLinkedProject();
}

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
