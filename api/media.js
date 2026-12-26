// Only public metadata is returned. Never proxy arbitrary URLs or expose provider keys.
const cache = new Map();
function failure(status, message) {
  return Object.assign(new Error(message), { status });
}
const key = (name) => {
  if (!process.env[name]) throw failure(503, 'Service not configured');
  return process.env[name];
};
const encode = encodeURIComponent;
async function json(url, options = {}) {
  const response = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw failure(response.status === 429 ? 429 : 502, 'Provider unavailable');
  return response.json();
}
export function throttle(limit, period = 60000) {
  const clients = new Map();
  const sweep = setInterval(() => {
    for (const [k, v] of clients) if (v.until < Date.now()) clients.delete(k);
  }, period);
  sweep.unref();
  return (req, res, next) => {
    const id = req.user?.uid || req.ip;
    let state = clients.get(id);
    if (!state || state.until <= Date.now()) {
      state = { until: Date.now() + period, count: 0 };
      clients.set(id, state);
    }
    if (++state.count > limit) return res.status(429).json({ error: 'Please wait and retry.' });
    next();
  };
}
async function lookup(service, q, page) {
  const id = encode(q);
  if (service === 'anime') {
    const result = await json('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query:
          'query($u:String,$p:Int){Page(page:$p,perPage:24){pageInfo{hasNextPage}mediaList(userName:$u,type:ANIME,status_in:[CURRENT,COMPLETED],sort:SCORE_DESC){score(format:POINT_10_DECIMAL) media{id title{romaji}coverImage{large}format seasonYear}}}}',
        variables: { u: q, p: page },
      }),
    });
    const data = result.data.Page;
    return {
      more: data.pageInfo.hasNextPage,
      items: data.mediaList.map(({ score, media: m }) => ({
        title: m.title.romaji,
        image: m.coverImage.large,
        detail: [m.seasonYear, m.format].filter(Boolean).join(' · '),
        score: String(score || ''),
        url: 'https://anilist.co/anime/' + m.id,
      })),
    };
  }
  if (service === 'trakt') {
    const [name, slug] = q.split('/');
    if (!name || !slug) return Promise.reject(failure(400, 'Expected user/list'));
    const r = await fetch(
      'https://api.trakt.tv/users/' +
        encode(name) +
        '/lists/' +
        encode(slug) +
        '/items/movies,shows?limit=24&page=' +
        page,
      {
        headers: {
          'Content-Type': 'application/json',
          'trakt-api-version': '2',
          'trakt-api-key': key('TRAKT_CLIENT_ID'),
        },
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!r.ok) throw failure(502, 'Trakt unavailable');
    const data = await r.json();
    return {
      more: page < Number(r.headers.get('x-pagination-page-count')),
      items: data.map((row) => {
        const m = row.movie || row.show;
        return {
          title: m.title,
          detail: String(m.year || ''),
          url: 'https://trakt.tv/' + (row.movie ? 'movies/' : 'shows/') + m.ids.slug,
        };
      }),
    };
  }
  if (service === 'movies') {
    if (!/^\d+$/.test(q)) throw failure(400, 'Invalid list');
    const data = await json('https://api.themoviedb.org/4/list/' + id + '?page=' + page, {
      headers: { Authorization: 'Bearer ' + key('TMDB_TOKEN') },
    });
    return {
      more: page < data.total_pages,
      items: data.results.map((x) => ({
        title: x.title || x.name,
        image: x.poster_path ? 'https://image.tmdb.org/t/p/w342' + x.poster_path : '',
        score: x.vote_average?.toFixed(1),
        url: 'https://www.themoviedb.org/' + x.media_type + '/' + x.id,
        detail: (x.release_date || x.first_air_date || '').slice(0, 4),
      })),
    };
  }
  if (service === 'lastfm') {
    const { toptracks } = await json(
      'https://ws.audioscrobbler.com/2.0/?method=user.gettoptracks&limit=24&format=json&user=' +
        id +
        '&page=' +
        page +
        '&api_key=' +
        encode(key('LASTFM_KEY'))
    );
    return {
      more: page < Number(toptracks['@attr'].totalPages),
      items: toptracks.track.map((x) => ({
        title: x.name,
        detail: x.artist.name,
        url: x.url,
        image: x.image?.at(-1)?.['#text'],
      })),
    };
  }
  if (service === 'roblox') {
    if (!/^\d+$/.test(q)) throw failure(400, 'Invalid Roblox ID');
    const data = await json('https://users.roblox.com/v1/users/' + id);
    const icon = await json(
      'https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=' +
        id +
        '&size=150x150&format=Png&isCircular=false'
    ).catch(() => null);
    return {
      items: [
        {
          title: data.displayName,
          detail: 'Roblox · @' + data.name,
          url: 'https://www.roblox.com/users/' + id + '/profile',
          image: icon?.data?.[0]?.imageUrl,
        },
      ],
    };
  }
  if (service === 'valorant') {
    const [region, player, tag] = q.split('#');
    if (!/^(na|eu|ap|kr|latam|br)$/.test(region) || !player || !tag) throw failure(400, 'Invalid Riot ID');
    const path = encode(player) + '/' + encode(tag);
    const options = { headers: { Authorization: key('HENRIK_KEY') } };
    const base = 'https://api.henrikdev.xyz/valorant/';
    const [mmr, account] = await Promise.all([
      json(base + 'v2/mmr/' + region + '/' + path, options),
      json(base + 'v1/account/' + path, options),
    ]);
    const rank = mmr.data.current_data;
    return {
      items: [
        {
          title: 'Valorant · ' + rank.currenttierpatched,
          detail: rank.ranking_in_tier + ' RR · Lv. ' + account.data.account_level,
          image: rank.images.small,
          url: 'https://tracker.gg/valorant/profile/riot/' + encode(player + '#' + tag) + '/overview',
        },
      ],
    };
  }
  if (service === 'search' || service === 'album') {
    const url =
      service === 'album'
        ? 'lookup?entity=song&id=' + id
        : 'search?media=music&entity=song&limit=12&term=' + id;
    const data = await json('https://itunes.apple.com/' + url);
    return {
      items: data.results
        .filter((r) => r.trackName)
        .map((r) => ({
          title: r.trackName,
          detail: r.artistName,
          url: r.trackViewUrl,
          image: r.artworkUrl100?.replace('100x100', '300x300'),
        })),
    };
  }
  if (service === 'lyrics') {
    const [track, artist, album, duration] = q.split('|');
    if (!track || !artist || !album || !Number(duration)) throw failure(400, 'Missing metadata');
    const data = await json(
      'https://lrclib.net/api/get?' +
        new URLSearchParams({
          track_name: track,
          artist_name: artist,
          album_name: album,
          duration: String(Math.round(+duration)),
        })
    );
    return {
      syncedLyrics: Math.abs(Number(data.duration) - Number(duration)) < 3 ? data.syncedLyrics || '' : '',
    };
  }
  throw failure(404, 'Unknown source');
}
export function mountMedia(app) {
  app.get('/api/media/:service', throttle(48), async (req, res) => {
    const q = String(req.query.q || '').trim(),
      page = Math.max(1, Math.min(1000, parseInt(req.query.page) || 1));
    if (!q || q.length > 300) return res.status(400).json({ error: 'Invalid query' });
    const k = JSON.stringify([req.params.service, q, page]);
    const prev = cache.get(k);
    if (prev?.expires > Date.now()) return res.json(prev.data);
    try {
      const data = await lookup(req.params.service, q, page);
      if (cache.size >= 200) cache.delete(cache.keys().next().value);
      cache.set(k, { data, expires: Date.now() + 120000 });
      res.json(data);
    } catch (e) {
      res.status(e.status || 502).json({ error: e.status ? e.message : 'Provider unavailable' });
    }
  });
}
