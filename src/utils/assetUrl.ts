export function withBaseUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  const metaEnv = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env;
  const base =
    typeof metaEnv?.BASE_URL === 'string' && metaEnv.BASE_URL.length > 0
      ? metaEnv.BASE_URL
      : '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${clean}`;
}
