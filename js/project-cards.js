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

  details.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !details.open) return;
    summary.focus();
    details.open = false;
  });
}
