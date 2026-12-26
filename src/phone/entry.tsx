import { createRoot } from 'react-dom/client';
import '../styles/index.css';
import '../styles/story.css';
import '../styles/decor.css';
import Phone from './Phone';
createRoot(document.getElementById('root')!).render(<Phone />);
