import React, { useEffect, useState } from 'react';
import { Github, KeyRound, MessagesSquare, X } from 'lucide-react';
import { GithubAuthProvider, signInWithPopup, signInWithCustomToken, type User } from 'firebase/auth';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { auth, getAuthHeaders, signInWithGoogle } from '../firebase';

async function post(url: string, body: unknown = {}) {
  const res = await fetch('/api/identity/' + url, {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok)
    throw Error(
      res.status === 401 ? 'Sign in again to register a passkey.' : 'Unable to confirm this sign-in.'
    );
  return res.json();
}
export function IdentityMenu({
  user,
  ms,
  done,
}: {
  user: User | null;
  ms: boolean;
  done: (user: User | null) => void;
}) {
  const [providers, change] = useState({ passkey: false, discord: false });
  const [message, say] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    fetch('/api/identity/options')
      .then((r) => r.json())
      .then(change)
      .catch(() => {});
  }, []);
  async function run(method: string) {
    setBusy(true);
    say('');
    try {
      if (method === 'google') {
        const result = await signInWithGoogle();
        if (result.user) return done(result.user);
        throw Error(result.errorMessage || 'Open in a browser to sign in.');
      }
      if (method === 'github') return done((await signInWithPopup(auth, new GithubAuthProvider())).user);
      if (method === 'register') {
        const proof = await startRegistration({ optionsJSON: await post('register/options') });
        await post('register/verify', proof);
        say(ms ? 'Kunci laluan didaftarkan.' : 'Passkey registered.');
        return;
      }
      const proof = await startAuthentication({ optionsJSON: await post('login/options') });
      done((await signInWithCustomToken(auth, (await post('login/verify', proof)).token)).user);
    } catch (e) {
      say(e instanceof Error ? e.message : 'Sign-in unavailable');
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      className="identity-box"
      ref={(n) => {
        if (n && !n.open) n.showModal();
      }}
      onCancel={() => done(null)}
    >
      <button aria-label="Close" className="btn" style={{ float: 'right' }} onClick={() => done(null)}>
        <X size={18} />
      </button>
      <h2>{user ? 'Passkey' : ms ? 'Log masuk' : 'Sign in'}</h2>
      {!user && (
        <>
          <button disabled={busy} onClick={() => run('google')} className="btn">
            Google
          </button>
          <button disabled={busy} onClick={() => run('github')} className="btn">
            <Github size={18} /> GitHub
          </button>
          <button
            disabled={!providers.discord || busy}
            onClick={() => location.assign('/api/identity/discord')}
            className="btn"
          >
            <MessagesSquare size={18} /> Discord
          </button>
        </>
      )}
      <button
        disabled={!providers.passkey || busy || !window.PublicKeyCredential}
        onClick={() => run(user ? 'register' : 'login')}
        className="btn"
      >
        <KeyRound size={18} />
        {user ? 'Register passkey' : 'Passkey'}
      </button>
      <small role="status">
        {message ||
          (!providers.passkey || !providers.discord
            ? ms
              ? 'Pilihan kelabu memerlukan konfigurasi pelayan atau peranti yang serasi.'
              : 'Disabled options require server setup or a compatible device.'
            : '')}
      </small>
    </dialog>
  );
}
export async function finishDiscord() {
  if (location.hash !== '#discord-login') return;
  history.replaceState({}, '', location.pathname);
  await signInWithCustomToken(auth, (await post('exchange')).token);
}
