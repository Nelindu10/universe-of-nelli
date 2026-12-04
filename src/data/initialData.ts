import { CategoryMeta, FeedPost, MemoryItem, PostCategoryId } from '../types/universe';

export const NELLI_AVATAR_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrCmMFB9Q7Zx72lzbw40Ae16XzCiJmgGG5EIeEtFvveg1J47-BA5jA192YIHIqNOqyf60WpP5ixiFdshNI910JmndzLdqeoGRe9310fn3UBBky0zLgjI8r2fHWA7uuQbZmxr0yLYNANz2t02jYd_2NnoooA9ezHuNTD3eAlhqAqlEJcHeNWAc0fA7DoO9P7a7WFh-DmgJzCjJX2T1CcUE-4XYl7xyf7bXJW7XHdvybYCvti_JtUuUA';

export const KNOT_BOWLINE_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrDIapV4daIOuoxXlTVb37Uf9oV0oFpvH-BPgCffXqC5sE3ptmL3QWV6lOY4h6YidY5_6fdWKc8HDB133K-gKBqvihEfx_fxajKy0G8WGVVRApoOBeSvlAzYH908_84MDRMnNeoO76rLprI94ByszzpXWh1j9gwesjLbT2UuvmUu36BFYgo1qD0c7q1QdOHl0GsNr5Gy08GGW__C2TosWubJOKrBJihHdxfUh8Z0NeSQytHSxoIrMQ';

export const KNOT_CLOVE_HITCH_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrBsY3JeuXizXwluSFD1AmRHYvOFpW5hKKQRZQBq3izdhKQv_bOdfhBEz1gXFwRn7-F4w4wNEdjtdXgqdfSEXe5zvlwpMHZq8b_4MknnaPnUocNeiv4xhXbnzSIsWOA2BLGo3QfHqDfFJXS4YRQ-d8gpzCQReX4i_RhZN_V_KMjCLSkXsFeYsGLK-SERL38j6fA6bHobH-Uw3ZP5b-zDi4NRsRlDsvbErhbVaA7KkFndzwE8AaVeB7V3JlI';

export const DEEP_FOCUS_THUMBNAIL_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrCKMSsXhVL-i4HfP4CTkeXjxAeZEVCPEIgTyoqWQpeZ3uDdJjiorPNE6wc9qNB6xM0p6ZUdcWm-EpOGtGM4JUglOI1CeyGh0vlcFvdtkrqiw7SA8zR3MRlFtj9nCuMFgrioKGiwhVUcQqpHoqVLbSOze2i5nph6alwOb27zlWfkIbm_INyhZHMS-fEgqebvZsEaw-2LsQpOuk70C_63zuglDL1muMrEsTJ-B44v6vXQxNe8UWxJ1ap_UMhvBR_I';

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

export const INITIAL_POSTS: FeedPost[] = [
  {
    id: 'post-knots-01',
    category: 'experiments',
    visibility: 'public',
    timestampLabel: '2 hours ago',
    createdAt: Date.now() - 2 * 60 * 60 * 1000,
    title: 'Mastering 25 Essential Knots',
    body: 'Followed a step-by-step maritime & bushcraft knot tutorial this morning and tested each one practically with 550 paracord. The bowline and taut-line hitch finally clicked once I practiced tying them blindfolded under tension.',
    progress: {
      completed: 14,
      total: 25,
      unitLabel: 'Completed',
    },
    photos: [
      {
        id: 'knot-1',
        url: KNOT_BOWLINE_URL,
        alt: 'Close-up of a tied bowline rope knot',
      },
      {
        id: 'knot-2',
        url: KNOT_CLOVE_HITCH_URL,
        alt: 'Close-up of a clove hitch knot on a dowel',
      },
    ],
    bookmarked: false,
  },
  {
    id: 'post-focus-02',
    category: 'knowledge',
    visibility: 'public',
    timestampLabel: 'Yesterday',
    createdAt: Date.now() - 24 * 60 * 60 * 1000,
    title: 'Key Takeaways: Unlocking Deep Focus & Mindset',
    bullets: [
      'Protect the first 90 minutes of the morning for a single cognitively demanding problem before checking any inbox.',
      "Use a physical shutdown ritual—writing tomorrow's first micro-step—to stop attention residue overnight.",
      'Treat boredom during transitions as training for sustained concentration rather than a cue to reach for a feed.',
    ],
    youtube: {
      title: 'Unlocking Deep Focus & The Architecture of Attention',
      channel: 'Mindset Lab',
      duration: '18:42',
      thumbnailUrl: DEEP_FOCUS_THUMBNAIL_URL,
      videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      subtitle: 'Mindset Lab • Saved to Knowledge Vault',
    },
    bookmarked: false,
  },
  {
    id: 'post-interstellar-03',
    category: 'media',
    visibility: 'private',
    timestampLabel: '3 days ago',
    createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
    title: 'Reflections on Interstellar & Time Dilation',
    body: "Rewatched the Miller's Planet sequence last night. What hits hardest isn't the orbital mechanics—it's how relativistic time turns every small hesitation into years of missed life back home. It makes you audit what you're spending your own hours on.",
    tags: ['#SciFi', '#Mindset'],
    bookmarked: false,
  },
];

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
