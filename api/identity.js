import { randomBytes } from 'node:crypto';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server';
import { throttle } from './media.js';

const nonce = () => randomBytes(32).toString('base64url');
const cookie = (req, name) =>
  req.headers.cookie
    ?.split('; ')
    .find((c) => c.startsWith(name + '='))
    ?.split('=')[1];
export function mountIdentity(app, db, auth, requireAuth) {
  const origin = process.env.RIP_ORIGIN;
  const client = process.env.DISCORD_CLIENT_ID;
  const secret = process.env.DISCORD_CLIENT_SECRET;
  const rpID = origin ? new URL(origin).hostname : '';
  const options = {
    sameSite: 'lax',
    secure: origin?.startsWith('https:'),
    httpOnly: true,
    maxAge: 300000,
    path: '/api/identity',
  };
  const guard = throttle(16);
  const route = (fn) => async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!origin) return res.status(503).json({ error: 'RIP_ORIGIN is not configured' });
    try {
      await fn(req, res);
    } catch {
      res.status(400).json({ error: 'Sign-in could not be confirmed' });
    }
  };
  const state = db.collection('identityChallenges'),
    credentials = db.collection('passkeys');
  const callback = origin + '/api/identity/discord/callback';
  app.get('/api/identity/options', (_, res) =>
    res.json({ passkey: !!origin, discord: !!(origin && client && secret) })
  );
  app.get(
    '/api/identity/discord',
    guard,
    route(async (req, res) => {
      if (!client || !secret) return res.sendStatus(503);
      const value = nonce();
      res.cookie('rip_oauth', value, options);
      res.redirect(
        'https://discord.com/oauth2/authorize?' +
          new URLSearchParams({
            client_id: client,
            redirect_uri: callback,
            response_type: 'code',
            scope: 'identify',
            state: value,
          })
      );
    })
  );
  app.get(
    '/api/identity/discord/callback',
    guard,
    route(async (req, res) => {
      if (!req.query.state || req.query.state !== cookie(req, 'rip_oauth') || !req.query.code)
        return res.sendStatus(403);
      res.clearCookie('rip_oauth', { path: options.path });
      const r = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        body: new URLSearchParams({
          client_id: client,
          client_secret: secret,
          code: req.query.code,
          grant_type: 'authorization_code',
          redirect_uri: callback,
        }),
        signal: AbortSignal.timeout(7000),
      });
      if (!r.ok) return res.sendStatus(400);
      const u = await fetch('https://discord.com/api/users/@me', {
        headers: { Authorization: 'Bearer ' + (await r.json()).access_token },
        signal: AbortSignal.timeout(7000),
      });
      const { id } = await u.json();
      if (!u.ok || !/^\d{17,20}$/.test(id)) return res.sendStatus(400);
      const code = nonce();
      await state
        .doc(code)
        .create({ uid: 'discord_' + id, kind: 'discord', expires: new Date(Date.now() + 60000) });
      res.cookie('rip_exchange', code, options);
      res.redirect(303, '/studio#discord-login');
    })
  );
  async function consume(value, kind) {
    if (!/^[\w-]{43}$/.test(value)) throw Error();
    const ref = state.doc(value);
    return db.runTransaction(async (tx) => {
      const data = (await tx.get(ref)).data();
      if (data?.kind !== kind || data.expires.toMillis() < Date.now()) throw Error();
      tx.delete(ref);
      return data;
    });
  }
  app.post(
    '/api/identity/exchange',
    guard,
    route(async (req, res) => {
      if (req.headers.origin !== origin) return res.sendStatus(403);
      const { uid } = await consume(cookie(req, 'rip_exchange'), 'discord');
      res.clearCookie('rip_exchange', { path: options.path });
      res.json({ token: await auth.createCustomToken(uid) });
    })
  );
  for (const register of [true, false]) {
    const kind = register ? 'register' : 'login';
    const base = '/api/identity/' + kind;
    const middleware = register ? [requireAuth, guard] : [guard];
    app.post(
      base + '/options',
      ...middleware,
      route(async (req, res) => {
        if (req.headers.origin !== origin) return res.sendStatus(403);
        const uid = req.user?.uid || '';
        if (register && Date.now() / 1000 - req.user.auth_time > 600)
          return res.status(401).json({ error: 'Sign in again first.' });
        const challengeOptions = register
          ? await generateRegistrationOptions({
              rpID,
              rpName: 'Rip',
              userName: 'Rip ' + uid.slice(-6),
              userID: new TextEncoder().encode(uid),
              attestationType: 'none',
              authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
            })
          : await generateAuthenticationOptions({ rpID, userVerification: 'required' });
        const value = nonce();
        await state
          .doc(value)
          .create({
            kind,
            uid,
            challenge: challengeOptions.challenge,
            expires: new Date(Date.now() + 180000),
          });
        res.cookie('rip_challenge', value, options);
        res.json(challengeOptions);
      })
    );
    app.post(
      base + '/verify',
      ...middleware,
      route(async (req, res) => {
        if (req.headers.origin !== origin) return res.sendStatus(403);
        const data = await consume(cookie(req, 'rip_challenge'), kind);
        res.clearCookie('rip_challenge', { path: options.path });
        const params = {
          response: req.body,
          expectedChallenge: data.challenge,
          expectedOrigin: origin,
          expectedRPID: rpID,
          requireUserVerification: true,
        };
        if (register) {
          if (data.uid !== req.user.uid) return res.sendStatus(403);
          const result = await verifyRegistrationResponse(params);
          if (!result.verified) return res.sendStatus(403);
          const { credential } = result.registrationInfo;
          await credentials
            .doc(credential.id)
            .create({
              uid: data.uid,
              publicKey: Buffer.from(credential.publicKey),
              counter: credential.counter,
            });
          return res.json({ registered: true });
        }
        const id = req.body.id;
        if (!/^[\w-]{1,1400}$/.test(id)) return res.sendStatus(400);
        const ref = credentials.doc(id);
        const uid = await db.runTransaction(async (tx) => {
          const stored = (await tx.get(ref)).data();
          if (!stored) throw Error();
          const result = await verifyAuthenticationResponse({
            ...params,
            credential: { id, counter: stored.counter, publicKey: new Uint8Array(stored.publicKey) },
          });
          if (!result.verified) throw Error();
          tx.update(ref, { counter: result.authenticationInfo.newCounter });
          return stored.uid;
        });
        res.json({ token: await auth.createCustomToken(uid) });
      })
    );
  }
}
