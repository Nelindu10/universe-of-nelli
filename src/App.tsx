import { useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Telescope } from 'lucide-react';
import { FeedCard } from './components/FeedCard';
import { Header } from './components/Header';
import { LeftSidebar } from './components/LeftSidebar';
import { MobileCategoryBar } from './components/MobileCategoryBar';
import {
  CreateEntryModal,
  EditPostModal,
  LightboxModal,
  MemoryDetailModal,
  ProfileModal,
  VideoPreviewModal,
} from './components/Modals';
import { QuickComposer } from './components/QuickComposer';
import { RightSidebar } from './components/RightSidebar';
import { ARCHIVED_MEMORIES, CATEGORY_MAP, INITIAL_POSTS } from './data/initialData';
import {
  CategoryId,
  FeedPost,
  MemoryItem,
  PhotoAttachment,
  YouTubeAttachment,
} from './types/universe';

const STORAGE_KEY_POSTS = 'universe_of_nelli_posts_v1';
const STORAGE_KEY_ADMIN = 'universe_of_nelli_admin_v1';

export default function App() {
  const [posts, setPosts] = useState<FeedPost[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_POSTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to initial posts
    }
    return INITIAL_POSTS;
  });

  const [isAdminMode, setIsAdminMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ADMIN);
      if (saved !== null) return JSON.parse(saved);
    } catch {
      // Default to Admin Mode
    }
    return true;
  });

  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentMemory, setCurrentMemory] = useState<MemoryItem>(ARCHIVED_MEMORIES[0]);
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(null);

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<FeedPost | null>(null);
  const [viewingMemory, setViewingMemory] = useState<MemoryItem | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    photo: PhotoAttachment;
    postTitle: string;
  } | null>(null);
  const [videoPreview, setVideoPreview] = useState<{
    video: YouTubeAttachment;
    postTitle: string;
  } | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);

  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_POSTS, JSON.stringify(posts));
    } catch {
      // Ignore storage quota errors
    }
  }, [posts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ADMIN, JSON.stringify(isAdminMode));
    } catch {
      // Ignore storage errors
    }
  }, [isAdminMode]);

  const visiblePosts = useMemo(
    () => (isAdminMode ? posts : posts.filter((p) => p.visibility === 'public')),
    [posts, isAdminMode]
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visiblePosts.filter((post) => {
      if (bookmarkedOnly && !post.bookmarked) return false;
      if (!bookmarkedOnly && activeCategory !== 'all' && post.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        post.title,
        post.body || '',
        ...(post.bullets || []),
        ...(post.tags || []),
        post.youtube?.title || '',
        post.youtube?.channel || '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [visiblePosts, bookmarkedOnly, activeCategory, searchQuery]);

  const bookmarkCount = useMemo(
    () => visiblePosts.filter((p) => p.bookmarked).length,
    [visiblePosts]
  );

  const stats = useMemo(() => {
    const entries = visiblePosts.length;
    const experiments = visiblePosts.filter(
      (p) => p.category === 'experiments' || Boolean(p.progress)
    ).length;
    const learnings = visiblePosts.filter(
      (p) => p.category === 'knowledge' || p.category === 'sparks'
    ).length;
    const streakDays = posts.length > INITIAL_POSTS.length ? 15 : 14;
    return {
      entries,
      experiments,
      learnings,
      streakDays,
    };
  }, [visiblePosts, posts.length]);

  const memoryPool: MemoryItem[] = useMemo(() => {
    const feedAsMemories: MemoryItem[] = visiblePosts.map((p) => ({
      id: `feed-${p.id}`,
      postId: p.id,
      category: p.category,
      visibility: p.visibility,
      tag: CATEGORY_MAP[p.category].label,
      age: p.timestampLabel,
      title: p.title,
      excerpt:
        p.body ||
        (p.bullets && p.bullets.length > 0 ? p.bullets[0] : p.youtube?.title || p.title),
      fullText: p.body || (p.bullets ? p.bullets.map((b) => `• ${b}`).join('\n') : undefined),
    }));

    const visibleArchive = ARCHIVED_MEMORIES.filter(
      (m) => isAdminMode || m.visibility === 'public'
    );

    return [...feedAsMemories, ...visibleArchive];
  }, [visiblePosts, isAdminMode]);

  const handlePublishPost = (
    draft: Omit<FeedPost, 'id' | 'createdAt' | 'timestampLabel' | 'bookmarked'>
  ) => {
    const newPost: FeedPost = {
      ...draft,
      id: `post-${Date.now()}`,
      createdAt: Date.now(),
      timestampLabel: 'Just now',
      bookmarked: false,
    };
    setPosts((prev) => [newPost, ...prev]);
    if (bookmarkedOnly) setBookmarkedOnly(false);
    if (activeCategory !== 'all' && activeCategory !== draft.category) {
      setActiveCategory('all');
    }
  };

  const handleToggleBookmark = (id: string) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, bookmarked: !p.bookmarked } : p))
    );
  };

  const handleSetProgress = (id: string, completed: number, total: number) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== id || !p.progress) return p;
        return {
          ...p,
          progress: {
            ...p.progress,
            completed: Math.max(0, Math.min(completed, total)),
            total: Math.max(1, total),
          },
        };
      })
    );
  };

  const handleSaveEdit = (updated: FeedPost) => {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDeletePost = (id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleDigMemory = () => {
    if (memoryPool.length === 0) return;
    const candidates =
      memoryPool.length > 1
        ? memoryPool.filter((m) => m.id !== currentMemory.id)
        : memoryPool;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    setCurrentMemory(pick);
  };

  const handleViewMemory = (memory: MemoryItem) => {
    if (memory.postId) {
      setBookmarkedOnly(false);
      setActiveCategory('all');
      setSearchQuery('');
      setHighlightedPostId(memory.postId);
      setTimeout(() => {
        const el = document.getElementById(`feed-post-${memory.postId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
      setTimeout(() => {
        setHighlightedPostId((curr) => (curr === memory.postId ? null : curr));
      }, 2200);
    } else {
      setViewingMemory(memory);
    }
  };

  const handleBringMemoryToFeed = (memory: MemoryItem) => {
    handlePublishPost({
      category: memory.category,
      visibility: 'public',
      title: `Revisited: ${memory.title}`,
      body: `${memory.fullText || memory.excerpt} (Resurfaced from ${memory.age})`,
      tags: ['#MemoryDig'],
    });
  };

  const handleNewEntryClick = () => {
    if (!isAdminMode) setIsAdminMode(true);
    setCreateModalOpen(true);
  };

  const handleResetDemo = () => {
    setPosts(INITIAL_POSTS);
    setIsAdminMode(true);
    setActiveCategory('all');
    setBookmarkedOnly(false);
    setSearchQuery('');
    setCurrentMemory(ARCHIVED_MEMORIES[0]);
    localStorage.removeItem(STORAGE_KEY_POSTS);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onLogoClick={() => {
          setActiveCategory('all');
          setBookmarkedOnly(false);
          setSearchQuery('');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNewEntryClick={handleNewEntryClick}
        onProfileClick={() => setProfileOpen(true)}
        isAdminMode={isAdminMode}
      />

      <MobileCategoryBar
        activeCategory={activeCategory}
        onSelectCategory={(cat) => {
          setBookmarkedOnly(false);
          setActiveCategory(cat);
        }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isAdminMode={isAdminMode}
        onToggleAdminMode={() => setIsAdminMode((v) => !v)}
      />

      {/* Main 3-Column Desktop Shell */}
      <div className="flex-1 w-full max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin py-gutter-lg grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_320px] gap-gutter-lg items-start">
        <LeftSidebar
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          isAdminMode={isAdminMode}
          onToggleAdminMode={() => setIsAdminMode((v) => !v)}
          bookmarkedOnly={bookmarkedOnly}
          onToggleBookmarkedOnly={() => setBookmarkedOnly((v) => !v)}
          bookmarkCount={bookmarkCount}
        />

        {/* Center Column: Main Activity Feed */}
        <main className="flex flex-col gap-gutter-lg min-w-0">
          {isAdminMode && (
            <QuickComposer
              inputRef={composerRef}
              onPublish={handlePublishPost}
              defaultCategory={activeCategory === 'all' ? 'sparks' : activeCategory}
            />
          )}

          {!isAdminMode && (
            <div className="px-gutter-md py-3 rounded-lg bg-surface-container/60 border border-outline-variant/70 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[13px] text-on-surface-variant">
                <Globe className="w-[18px] h-[18px] text-secondary shrink-0" aria-hidden="true" />
                <span>Viewing Public Garden — private notes and editing tools are hidden.</span>
              </div>
              <button
                type="button"
                onClick={() => setIsAdminMode(true)}
                className="text-[12px] font-semibold text-primary-glow hover:underline whitespace-nowrap cursor-pointer"
              >
                Switch to Admin
              </button>
            </div>
          )}

          {(bookmarkedOnly || searchQuery.trim() !== '') && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[13px] text-on-surface-variant">
              <span>
                Showing <strong className="text-on-surface tabular-nums">{filteredPosts.length}</strong>{' '}
                {bookmarkedOnly ? 'bookmarked' : 'matching'}{' '}
                {filteredPosts.length === 1 ? 'entry' : 'entries'}
                {searchQuery.trim() ? ` for "${searchQuery.trim()}"` : ''}
              </span>
              <button
                type="button"
                onClick={() => {
                  setBookmarkedOnly(false);
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="text-[12px] font-medium text-secondary hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            </div>
          )}

          {/* Feed Stream */}
          <div className="flex flex-col gap-gutter-lg">
            {filteredPosts.length > 0 ? (
              filteredPosts.map((post) => (
                <FeedCard
                  key={post.id}
                  post={post}
                  isAdminMode={isAdminMode}
                  isHighlighted={highlightedPostId === post.id}
                  onToggleBookmark={handleToggleBookmark}
                  onSetProgress={handleSetProgress}
                  onEdit={setEditingPost}
                  onOpenPhoto={(photo, postTitle) => setLightboxPhoto({ photo, postTitle })}
                  onOpenVideo={(video, postTitle) => setVideoPreview({ video, postTitle })}
                  onTagClick={(tag) => setSearchQuery(tag)}
                />
              ))
            ) : (
              <div className="p-8 rounded-lg bg-surface-container/60 border border-outline-variant text-center flex flex-col items-center gap-3">
                <Telescope className="w-8 h-8 text-on-surface-variant" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-[16px] font-bold text-on-surface">
                    No matching entries found
                  </h2>
                  <p className="text-[14px] text-on-surface-variant">
                    Try another keyword, switch categories, or create a new garden entry.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('all');
                    setBookmarkedOnly(false);
                    setSearchQuery('');
                  }}
                  className="mt-1 px-4 py-2 rounded-full bg-surface-container-high border border-outline-variant text-[13px] font-medium text-on-surface hover:border-secondary cursor-pointer"
                >
                  Show All Posts
                </button>
              </div>
            )}
          </div>
        </main>

        <RightSidebar
          currentMemory={currentMemory}
          onDigMemory={handleDigMemory}
          onViewMemory={handleViewMemory}
          stats={stats}
          onStatClick={(cat) => {
            setBookmarkedOnly(false);
            setActiveCategory(cat);
          }}
        />
      </div>

      {/* Interactive Modals */}
      <CreateEntryModal
        open={createModalOpen}
        defaultCategory={activeCategory === 'all' ? 'sparks' : activeCategory}
        onClose={() => setCreateModalOpen(false)}
        onPublish={handlePublishPost}
      />
      <EditPostModal
        post={editingPost}
        onClose={() => setEditingPost(null)}
        onSave={handleSaveEdit}
        onDelete={handleDeletePost}
      />
      <MemoryDetailModal
        memory={viewingMemory}
        isAdminMode={isAdminMode}
        onClose={() => setViewingMemory(null)}
        onBringToFeed={handleBringMemoryToFeed}
      />
      <LightboxModal photo={lightboxPhoto} onClose={() => setLightboxPhoto(null)} />
      <VideoPreviewModal video={videoPreview} onClose={() => setVideoPreview(null)} />
      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        totalPosts={posts.length}
        bookmarkCount={bookmarkCount}
        isAdminMode={isAdminMode}
        onShowBookmarked={() => setBookmarkedOnly(true)}
        onResetDemo={handleResetDemo}
      />
    </div>
  );
}
