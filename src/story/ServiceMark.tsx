import { Github, Globe, Instagram, Linkedin, Send, Twitch, Youtube } from 'lucide-react';

const other: Record<string, typeof Globe> = {
  github: Github,
  instagram: Instagram,
  telegram: Send,
  twitch: Twitch,
  linkedin: Linkedin,
  youtube: Youtube,
};
// Match the mark to the link destination. No external icon fonts or per-icon image requests.
export function ServiceMark({ platform }: { platform: string }) {
  const key = platform.toLowerCase();
  const Icon = other[key] || Globe;
  let mark;
  switch (key) {
    case 'discord':
      mark = (
        <path
          fillRule="evenodd"
          d="M5.1 4.8Q7 3.9 9 3.5l.9 1.6a17 17 0 0 1 4.2 0l.9-1.6q2 .4 3.9 1.3C21 8 22.6 12 22 17.1q-2.2 1.9-5.6 2.9l-1.3-2.2 2.1-1.1-.5-.4a12.1 12.1 0 0 1-9.4 0l-.5.4 2.1 1.1L7.6 20Q4.2 19 2 17.1C1.5 12 3 8 5.1 4.8Zm3.5 5.3a1.8 2.2 0 1 0 .01 4.4 1.8 2.2 0 1 0 0-4.4Zm6.8 0a1.8 2.2 0 1 0 .01 4.4 1.8 2.2 0 1 0 0-4.4Z"
        />
      );
      break;
    case 'x':
    case 'twitter':
      mark = (
        <path
          fillRule="evenodd"
          d="M2 3h6.4l5 6.6L19.1 3h2.3l-7 8 7.6 10h-6.4l-5.2-6.9-6 6.9H2l7.3-8.3L2 3Zm3.3 1.6 11.2 14.8h2.2L7.5 4.6Z"
        />
      );
      break;
    case 'spotify':
      mark = (
        <path
          fillRule="evenodd"
          d="M12 1a11 11 0 1 0 0 22 11 11 0 1 0 0-22ZM5 8.8Q12 6.6 19 10l.9-1.9Q12 4.5 4.4 6.8ZM6 13Q12 11 17.8 14l.8-1.7Q12 9 5.5 11.2ZM7 16.7Q12 15 16.6 17.5l.7-1.4Q12 13.5 6.6 15.2Z"
        />
      );
      break;
    case 'tiktok':
      mark = <path d="M13 2h4q.3 4.5 5 5v4a10 10 0 0 1-5-1.6V16a7 7 0 1 1-8-7v4a3 3 0 1 0 4 3Z" />;
      break;
    case 'roblox':
      mark = <path fillRule="evenodd" d="M6 1l17 5-5 17-17-5Zm5 8-1 5 5 1 1-5Z" />;
      break;
    default:
      return <Icon aria-hidden />;
  }
  return (
    <svg data-mark={key} aria-hidden viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      {mark}
    </svg>
  );
}
