import React, { useEffect, useState } from 'react';

interface TypewriterBioProps {
  lines: string[];
  className?: string;
}

export const TypewriterBio: React.FC<TypewriterBioProps> = ({ lines, className = '' }) => {
  const validLines = lines.filter((l) => l.trim().length > 0);
  const [reduce,updateReduce]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)');const update=()=>updateReduce(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update)},[]);
  const [lineIndex, setLineIndex] = useState(0);
  const [text, setText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const key = validLines.join('|');

  useEffect(() => {
    setLineIndex(0);
    setText('');
    setDeleting(false);
  }, [key]);

  useEffect(() => {
    if (validLines.length === 0) return;
    if(reduce){setText(validLines[0]);return}
    const current = validLines[lineIndex % validLines.length];

    let delay = deleting ? 28 : 52;
    if (!deleting && text === current) {
      delay = validLines.length === 1 ? 60000 : 2400;
    } else if (deleting && text === '') {
      delay = 360;
    }

    const timer = window.setTimeout(() => {
      if (!deleting) {
        if (text.length < current.length) {
          setText(current.slice(0, text.length + 1));
        } else if (validLines.length > 1) {
          setDeleting(true);
        }
      } else {
        if (text.length > 0) {
          setText(current.slice(0, text.length - 1));
        } else {
          setDeleting(false);
          setLineIndex((i) => (i + 1) % validLines.length);
        }
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [text, deleting, lineIndex, key, reduce]);

  if (validLines.length === 0) return null;

  return (
    <span className={`typewriter-bio ${className}`}>
      {text}
      {!reduce&&<span className="typewriter-caret" aria-hidden="true" />}
    </span>
  );
};
