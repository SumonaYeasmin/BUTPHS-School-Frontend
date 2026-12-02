export function safeWebsiteUrl(value?: string | null): string {
  const url = value?.trim() ?? '';
  if (/\s|\\/.test(url) || Array.from(url).some((character) => character.charCodeAt(0) < 32)) return '';
  if (url.startsWith('/') && !url.startsWith('//')) return url;
  if (!/^https?:\/\/[^/]/i.test(url)) return '';
  try {
    const parsed = new URL(url);
    return parsed.hostname && !parsed.username && !parsed.password ? url : '';
  } catch {
    return '';
  }
}
