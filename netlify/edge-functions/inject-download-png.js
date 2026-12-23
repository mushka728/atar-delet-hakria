// Load /download-png.js and /share-file.js on the home page so image
// downloads are converted to a normal PNG/JPG in the browser and every
// file gets a share button. index.html itself is a single very large
// file, so the script tags are added here instead of editing that file.
// Nothing else is changed.
// NOTE: the tags go before the LAST </body> in the file, because
// earlier ones occur inside the page's own print templates.
export default async (request, context) => {
  const response = await context.next();
  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html')) return response;
  let html = await response.text();
  if (html.includes('/share-file.js')) {
    return new Response(html, { status: response.status, headers: response.headers });
  }
  const tag = '<script src="/download-png.js?v=4" defer></script>'  + '<script src="/reading-general.js?v=6" defer></script>' +
    '<script src="/share-file.js?v=4" defer></script>' + '<script src="/contact-admin.js?v=7" defer></script>';
  const at = html.lastIndexOf('</body>');
  html = at === -1 ? html + tag : html.slice(0, at) + tag + html.slice(at);
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(html, { status: response.status, headers });
};

export const config = { path: ['/', '/index.html'] };
