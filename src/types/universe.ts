export type CategoryId = 'all' | 'knowledge' | 'experiments' | 'media' | 'sparks';

export type PostCategoryId = Exclude<CategoryId, 'all'>;

export type Visibility = 'public' | 'private';

export interface ProgressData {
  completed: number;
  total: number;
  unitLabel?: string;
}

export interface PhotoAttachment {
  id: string;
  url: string;
  alt: string;
}

export interface YouTubeAttachment {
  title: string;
  channel: string;
  duration: string;
  thumbnailUrl: string;
  videoUrl: string;
  subtitle?: string;
}

export interface FeedPost {
  id: string;
  category: PostCategoryId;
  visibility: Visibility;
  timestampLabel?: string;
  createdAt: string | number;
  title: string;
  content?: string;
  body?: string;
  bullets?: string[];
  progress?: ProgressData | null;
  photos?: PhotoAttachment[];
  youtube?: YouTubeAttachment | null;
  tags?: string[];
  bookmarked: boolean;
}

export interface MemoryItem {
  id: string;
  postId?: string;
  category: PostCategoryId;
  visibility: Visibility;
  tag: string;
  age: string;
  title: string;
  excerpt: string;
  fullText?: string;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
}
