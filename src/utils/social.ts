const services: Record<string, [string, string]> = {
  'github.com': ['github','GitHub'], 'discord.gg': ['discord','Discord'],
  'discord.com': ['discord','Discord'], 'instagram.com': ['instagram','Instagram'],
  'x.com': ['x','X'], 'twitter.com': ['x','X'], 't.me': ['telegram','Telegram'],
  'open.spotify.com': ['spotify','Spotify'], 'youtube.com': ['youtube','YouTube'],
  'youtu.be': ['youtube','YouTube'], 'twitch.tv': ['twitch','Twitch'],
  'linkedin.com': ['linkedin','LinkedIn'], 'tiktok.com': ['tiktok','TikTok'],
};
export function detectSocial(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return;
    const host = url.hostname.replace(/^www\./, '');
    if (!Object.hasOwn(services, host)) return;
    const [platform,label] = services[host];
    return {platform,label,sublabel:host + url.pathname.replace(/\/$/,'')};
  } catch { return; }
}
