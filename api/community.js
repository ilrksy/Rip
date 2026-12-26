import { throttle } from './media.js';
import { FieldValue } from 'firebase-admin/firestore';
export function mountCommunity(app, db, requireAuth) {
  const path = '/api/profiles/:handle';
  const profile = async (req) => {
    if (!/^[a-z0-9_-]{2,24}$/.test(req.params.handle)) return;
    const ref = db.collection('profiles').doc(req.params.handle);
    if ((await ref.get()).data()?.isPublic) return ref;
  };
  app.post(path + '/comments', requireAuth, throttle(5), async (req, res) => {
    try {
      const p = await profile(req);
      if (!p) return res.sendStatus(404);
      const clean = (x) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f<>]/g, ' ').trim() : '');
      const message = clean(req.body.message),
        authorName = clean(req.body.alias) || 'Guest';
      if (!message || message.length > 240 || authorName.length > 32 || authorName.includes('@'))
        return res.sendStatus(400);
      const rate = db.collection('commentLimits').doc(req.user.uid);
      const entry = p.collection('guestbook').doc();
      const ok = await db.runTransaction(async (tx) => {
        const last = (await tx.get(rate)).data()?.last || 0;
        if (Date.now() - last < 10000) return false;
        tx.set(rate, { last: Date.now() });
        tx.create(entry, {
          authorId: req.user.uid,
          authorName,
          authorAvatar: '/assets/avatar-ilrksy.jpg',
          message,
          handle: p.id,
          createdAt: FieldValue.serverTimestamp(),
        });
        return true;
      });
      res.sendStatus(ok ? 201 : 429);
    } catch {
      res.sendStatus(503);
    }
  });
  app.post(path + '/comments/:id/report', requireAuth, throttle(8), async (req, res) => {
    try {
      const p = await profile(req);
      if (!p || !/^[\w-]{1,100}$/.test(req.params.id)) return res.sendStatus(404);
      const ref = p.collection('guestbook').doc(req.params.id);
      if (!(await ref.get()).exists) return res.sendStatus(404);
      await ref
        .collection('reports')
        .doc(req.user.uid)
        .set({ createdAt: FieldValue.serverTimestamp(), profile: p.id, entry: ref.id });
      res.sendStatus(201);
    } catch {
      res.sendStatus(503);
    }
  });
  app.post(path + '/dislike', throttle(10), async (req, res) => {
    try {
      const p = await profile(req);
      if (!p) return res.sendStatus(404);
      const ref = db.collection('dislikes').doc(p.id);
      await ref.set({ count: FieldValue.increment(1) }, { merge: true });
      res.json({ count: (await ref.get()).data().count });
    } catch {
      res.sendStatus(503);
    }
  });
  app.get(path + '/dislike', throttle(60), async (req, res) => {
    try {
      const p = await profile(req);
      if (!p) return res.sendStatus(404);
      res.json({ count: (await db.collection('dislikes').doc(p.id).get()).data()?.count || 0 });
    } catch {
      res.sendStatus(503);
    }
  });
  app.post('/api/trial', requireAuth, throttle(3), async (req, res) => {
    try {
      const ref = db.collection('entitlements').doc(req.user.uid);
      const until = await db.runTransaction(async (tx) => {
        const ent = (await tx.get(ref)).data();
        if (!ent || ent.trialUntil) return 0;
        const end = Date.now() + 3 * 86400000;
        tx.update(ref, { trialUntil: end });
        return end;
      });
      if (!until) return res.sendStatus(409);
      res.json({ until });
    } catch {
      res.sendStatus(503);
    }
  });
}
