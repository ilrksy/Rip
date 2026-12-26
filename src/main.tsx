import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/index.css';
import './styles/story.css';
import './styles/decor.css';

const Root = /^\/preview(?:\/|$)/.test(location.pathname)
  ? React.lazy(() => import('./phone/Phone'))
  : React.lazy(() => import('./App'));

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <React.Suspense fallback={null}>
      <Root />
    </React.Suspense>
  </React.StrictMode>
);
