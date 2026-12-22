// Shared by the static build and the download button.
function badge(version = 'datever', square = false) {
  const label = version.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const right = Math.max(60, Array.from(version).length * 8 + 12);
  const width = 80 + right;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="22" role="img" aria-label="versioning: ${label}">
<title>versioning: ${label}</title>
<clipPath id="edge"><rect width="100%" height="22" rx="${square ? 0 : 4}"/></clipPath>
<g clip-path="url(#edge)"><rect width="100%" height="22" fill="#3c3836"/><rect x="80" width="${right}" height="22" fill="#8f3f71"/></g>
<g fill="white" font-family="monospace" font-size="12" text-anchor="middle"><text x="40" y="15">versioning</text><text x="${80 + right / 2}" y="15">${label}</text></g>
</svg>\n`;
}
if (typeof module !== 'undefined') module.exports = badge;
