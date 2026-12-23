// Preserve links to the former single-page tools. Only follow directory entries.
function followOldLink() {
  const link = document.getElementById(location.hash.slice(1));
  if (link?.matches('.tool-list a')) location.replace(link.href);
}
followOldLink();
window.addEventListener('hashchange', followOldLink);
