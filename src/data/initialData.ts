import { CategoryMeta, MemoryItem, PostCategoryId } from '../types/universe';

export const NELLI_AVATAR_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrCmMFB9Q7Zx72lzbw40Ae16XzCiJmgGG5EIeEtFvveg1J47-BA5jA192YIHIqNOqyf60WpP5ixiFdshNI910JmndzLdqeoGRe9310fn3UBBky0zLgjI8r2fHWA7uuQbZmxr0yLYNANz2t02jYd_2NnoooA9ezHuNTD3eAlhqAqlEJcHeNWAc0fA7DoO9P7a7WFh-DmgJzCjJX2T1CcUE-4XYl7xyf7bXJW7XHdvybYCvti_JtUuUA';

export const CATEGORIES: CategoryMeta[] = [
  { id: 'all', label: 'All Posts' },
  { id: 'knowledge', label: 'Knowledge Vault' },
  { id: 'experiments', label: 'Experiments & Skills' },
  { id: 'media', label: 'Movie & Media Thoughts' },
  { id: 'sparks', label: 'Random Sparks' },
];

export const CATEGORY_MAP: Record<PostCategoryId, { label: string; iconAccent: string }> = {
  knowledge: {
    label: 'Knowledge Vault',
    iconAccent: 'text-secondary',
  },
  experiments: {
    label: 'Experiments & Skills',
    iconAccent: 'text-primary-glow',
  },
  media: {
    label: 'Movie & Media Thoughts',
    iconAccent: 'text-primary-glow',
  },
  sparks: {
    label: 'Random Sparks',
    iconAccent: 'text-secondary',
  },
};

export const ARCHIVED_MEMORIES: MemoryItem[] = [
  {
    id: 'mem-1',
    category: 'sparks',
    visibility: 'public',
    tag: 'Random Sparks',
    age: '6 months ago',
    title: 'Analog Morning Pages',
    excerpt:
      'Writing three handwritten pages before touching any screen clears mental static faster than any productivity app.',
    fullText:
      'Writing three handwritten pages before touching any screen clears mental static faster than any productivity app. By the third page, half-formed worries turn into concrete next steps, and my focus lasts noticeably longer through the first work block.',
  },
  {
    id: 'mem-2',
    category: 'knowledge',
    visibility: 'public',
    tag: 'Knowledge Vault',
    age: '8 months ago',
    title: 'Feynman Technique in 5 Minutes',
    excerpt:
      'If you cannot explain a concept to a curious twelve-year-old without jargon, you found the exact gap to study next.',
    fullText:
      'If you cannot explain a concept to a curious twelve-year-old without jargon, you found the exact gap to study next. Keep a blank sheet nearby whenever reading technical papers and rewrite each core mechanism in plain conversational language.',
  },
  {
    id: 'mem-3',
    category: 'experiments',
    visibility: 'public',
    tag: 'Experiments & Skills',
    age: '11 months ago',
    title: '30-Day Pour-Over Calibration',
    excerpt:
      'Dropping brew temperature to 92°C and grinding two clicks coarser removed all bitterness from washed Ethiopian beans.',
    fullText:
      'Dropping brew temperature to 92°C and grinding two clicks coarser removed all bitterness from washed Ethiopian beans. Logging bloom time, total drawdown, and tasting notes for 30 mornings made dialing in new bags effortless.',
  },
  {
    id: 'mem-4',
    category: 'media',
    visibility: 'private',
    tag: 'Movie & Media Thoughts',
    age: '1 year ago',
    title: 'Arrival & Non-Linear Memory',
    excerpt:
      'Villeneuve uses sound design and muted color grading to turn linguistic discovery into an emotional meditation on grief and foresight.',
    fullText:
      'Villeneuve uses sound design and muted color grading to turn linguistic discovery into an emotional meditation on grief and foresight. On a second watch, every opening montage shot feels quietly rewritten by the ending.',
  },
];

export function formatPostTimestamp(createdAt: string | number, fallback?: string): string {
  if (fallback) return fallback;
  const ms = typeof createdAt === 'number' ? createdAt : new Date(createdAt).getTime();
  if (Number.isNaN(ms)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ${diffHr === 1 ? 'hour' : 'hours'} ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 30) return `${diffDay} days ago`;
  return new Date(ms).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
