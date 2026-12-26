import { useEffect, useState } from 'react';
import type { DiscordPresence } from '../types';
export type Listening = {
  song: string;
  artist: string;
  album: string;
  album_art_url: string;
  track_id: string;
  timestamps: { start: number; end: number };
};
type Live = DiscordPresence & {
  avatar?: string;
  decoration?: string;
  since?: number;
  name?: string;
  spotify?: Listening;
};
export function useDiscord(config: DiscordPresence | undefined, entered: boolean) {
  const id = config?.enabled && entered && /^\d{17,20}$/.test(config.username) ? config.username : '';
  const [live, set] = useState<Live>();
  useEffect(() => {
    set(undefined);
    if (!id) return;
    let socket: WebSocket | undefined,
      heartbeat = 0,
      retry = 0,
      closed = false;
    let controller: AbortController | undefined;
    function update(d: {
      discord_user?: {
        id: string;
        avatar?: string;
        username: string;
        global_name?: string;
        avatar_decoration_data?: { asset: string };
      };
      discord_status: DiscordPresence['status'];
      activities?: {
        type: number;
        name?: string;
        state?: string;
        details?: string;
        timestamps?: { start: number };
      }[];
      spotify?: Listening;
    }) {
      if (
        closed ||
        document.hidden ||
        d?.discord_user?.id !== id ||
        !['online', 'idle', 'dnd', 'offline'].includes(d.discord_status)
      )
        return;
      const u = d.discord_user;
      const activity = d.activities?.find((a: { type: number }) => a.type === 0 || a.type === 4);
      const spot = d.spotify;
      set({
        username: id,
        enabled: true,
        status: d.discord_status,
        name: String(u.global_name || u.username).slice(0, 50),
        activity: String(activity?.name || '').slice(0, 60),
        details: String(activity?.details || activity?.state || '').slice(0, 100),
        since: activity?.timestamps?.start,
        avatar: u.avatar
          ? 'https://cdn.discordapp.com/avatars/' +
            id +
            '/' +
            encodeURIComponent(u.avatar) +
            '.png?size=256'
          : undefined,
        decoration: u.avatar_decoration_data?.asset
          ? 'https://cdn.discordapp.com/avatar-decoration-presets/' +
            encodeURIComponent(u.avatar_decoration_data.asset) +
            '.png'
          : undefined,
        spotify:
          spot && spot.timestamps?.end > Date.now() && spot.timestamps.start < spot.timestamps.end
            ? spot
            : undefined,
      });
    }
    async function fallback() {
      if (closed || document.hidden) return;
      set(undefined);
      controller = new AbortController();
      const signal = controller.signal;
      try {
        const r = await fetch('https://api.lanyard.rest/v1/users/' + id, {
          signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
        });
        if (r.ok) {
          const result = await r.json();
          if (!signal.aborted) update(result.data);
        }
      } catch {}
      if (!signal.aborted && !closed) retry = window.setTimeout(start, 60000);
    }
    function stop() {
      clearInterval(heartbeat);
      clearTimeout(retry);
      controller?.abort();
      if (socket) {
        socket.onclose = null;
        socket.onmessage = null;
        socket.close();
        socket = undefined;
      }
    }
    function start() {
      stop();
      if (closed || document.hidden) {
        set(undefined);
        return;
      }
      try {
        const ws = (socket = new WebSocket('wss://api.lanyard.rest/socket'));
        const deadline = window.setTimeout(() => ws.close(), 10000);
        retry = deadline;
        ws.onmessage = (e) => {
          try {
            const { op, d } = JSON.parse(e.data);
            if (op === 1) {
              ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: id } }));
              clearInterval(heartbeat);
              heartbeat = window.setInterval(
                () => {
                  if (ws.readyState === 1) ws.send('{"op":3}');
                },
                Math.max(10000, Number(d.heartbeat_interval) || 30000)
              );
            }
            if (op === 0) {
              clearTimeout(deadline);
              update(d);
            }
          } catch {
            ws.close();
          }
        };
        ws.onclose = () => {
          clearTimeout(deadline);
          clearInterval(heartbeat);
          void fallback();
        };
      } catch {
        void fallback();
      }
    }
    start();
    document.addEventListener('visibilitychange', start);
    return () => {
      closed = true;
      stop();
      document.removeEventListener('visibilitychange', start);
    };
  }, [id]);
  const online = id && live?.username === id ? live : undefined;
  return { presence: (online || config) as Live | undefined, connected: !!online, requested: !!id };
}
