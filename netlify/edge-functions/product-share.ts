/**
 * Prévia social individual de produto para WhatsApp/Facebook.
 * Busca somente dados públicos na view api_product_catalog do Supabase.
 */
const SUPABASE_URL = 'https://knupkactmifimxbemvyh.supabase.co';
const SUPABASE_KEY = 'sb_publishable_9tZaB_KLgTPLhr5q0t7A5g_Dr15NWrV';
const SITE = 'https://auracaps.netlify.app';

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char] as string));
}

export default async (request: Request) => {
  const url = new URL(request.url);
  const slug = decodeURIComponent(url.pathname.replace(/^\/p\//, '').replace(/\/$/, ''));
  if (!slug || slug.length > 180) return new Response('Produto não encontrado', { status: 404 });

  let product: any = null;
  try {
    const endpoint = new URL(`${SUPABASE_URL}/rest/v1/api_product_catalog`);
    endpoint.searchParams.set('select', 'name,slug,description,images');
    endpoint.searchParams.set('slug', `eq.${slug}`);
    endpoint.searchParams.set('limit', '1');
    const result = await fetch(endpoint, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } });
    if (result.ok) product = (await result.json())?.[0] ?? null;
  } catch { /* A página ainda oferece o link da loja como fallback. */ }

  const title = product?.name ? `${product.name} | AuraCaps` : 'Produto AuraCaps';
  const description = product?.description || 'Confira este produto na AuraCaps — sua saúde em boas escolhas.';
  const imageList = Array.isArray(product?.images) ? [...product.images] : [];
  imageList.sort((a: any, b: any) =>
    Number(b?.is_primary === true) - Number(a?.is_primary === true)
    || Number(a?.position ?? 0) - Number(b?.position ?? 0)
  );
  // A prévia social usa a URL pública da imagem cadastrada no Storage do Supabase.
  const image = imageList.find((item: any) =>
    typeof item?.image_url === 'string'
    && /^https:\/\//i.test(item.image_url)
    && item.image_url.includes('.supabase.co/storage/v1/object/public/')
  )?.image_url || `${SITE}/assets/img/og-auracaps.png`;
  const appUrl = `${SITE}/#/produto/${encodeURIComponent(slug)}`;
  const shareUrl = `${SITE}/p/${encodeURIComponent(slug)}`;
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><meta name="description" content="${escapeHtml(description)}"><link rel="canonical" href="${escapeHtml(shareUrl)}"><meta property="og:type" content="product"><meta property="og:site_name" content="AuraCaps"><meta property="og:locale" content="pt_BR"><meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:url" content="${escapeHtml(shareUrl)}"><meta property="og:image" content="${escapeHtml(image)}"><meta property="og:image:secure_url" content="${escapeHtml(image)}"><meta property="og:image:alt" content="${escapeHtml(product?.name || 'Produto AuraCaps')}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(title)}"><meta name="twitter:description" content="${escapeHtml(description)}"><meta name="twitter:image" content="${escapeHtml(image)}"><meta http-equiv="refresh" content="0;url=${escapeHtml(appUrl)}"></head><body><p>Abrindo produto na AuraCaps… <a href="${escapeHtml(appUrl)}">Continuar</a></p></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300, s-maxage=300' } });
};
