// Load /download-png.js on the home page so image downloads are
// converted to a normal PNG/JPG in the browser. index.html itself
// is a single very large file, so the script tag is added here
// instead of editing that file. Nothing else is changed.
export default async (request, context) => {
  const response = await context.next();
  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html')) return response;
  let html = await response.text();
  if (html.includes('/download-png.js')) {
    return new Response(html, { status: response.status, headers: response.headers });
  }
  const tag = '<script src="/download-png.js" defer></script>';
  html = html.includes('</body>')
    ? html.replace('</body>', tag + '</body>')
    : html + tag;
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(html, { status: response.status, headers });
};

export const config = { path: ['/', '/index.html'] };
