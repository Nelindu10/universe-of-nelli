import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Globe, RefreshCw, Telescope } from 'lucide-react';
import { FeedCard } from './components/FeedCard';
import { Header } from './components/Header';
import { LeftSidebar } from './components/LeftSidebar';
import { MobileCategoryBar } from './components/MobileCategoryBar';
import {
  AdminPinModal,
  CreateEntryModal,
  EditPostModal,
  LightboxModal,
  MemoryDetailModal,
  ProfileModal,
  VideoPreviewModal,
} from './components/Modals';
import { QuickComposer } from './components/QuickComposer';
import { RightSidebar } from './components/RightSidebar';
import { ARCHIVED_MEMORIES, CATEGORY_MAP, formatPostTimestamp } from './data/initialData';
import {
  CategoryId,
  FeedPost,
  MemoryItem,
  PhotoAttachment,
  YouTubeAttachment,
} from './types/universe';

export default function App() {
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // Public View by default; Admin Mode requires 4-digit PIN
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [pinModalOpen, setPinModalOpen] = useState(false);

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

  const fetchPosts = useCallback(async (pinToUse = '') => {
    setIsLoading(true);
    setApiError(null);
    try {
      const headers: Record<string, string> = {};
      if (pinToUse) {
        headers['x-admin-pin'] = pinToUse;
      }
      const res = await fetch('/api/posts', { headers });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Failed to load posts (${res.status})`);
      }
      const data: FeedPost[] = await res.json();
      setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to load posts.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts('');
  }, [fetchPosts]);

  const handleToggleAdminRequest = () => {
    if (isAdminMode) {
      setIsAdminMode(false);
      setAdminPin('');
      fetchPosts('');
    } else {
      setPinModalOpen(true);
    }
  };

  const handleAdminPinVerified = (pin: string) => {
    setPinModalOpen(false);
    setAdminPin(pin);
    setIsAdminMode(true);
    fetchPosts(pin);
  };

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
        post.content || post.body || '',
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
    const streakDays = visiblePosts.length > 3 ? 15 : 14;
    return {
      entries,
      experiments,
      learnings,
      streakDays,
    };
  }, [visiblePosts]);

  const memoryPool: MemoryItem[] = useMemo(() => {
    const feedAsMemories: MemoryItem[] = visiblePosts.map((p) => {
      const text = p.content ?? p.body;
      return {
        id: `feed-${p.id}`,
        postId: p.id,
        category: p.category,
        visibility: p.visibility,
        tag: (CATEGORY_MAP[p.category] || CATEGORY_MAP.sparks).label,
        age: formatPostTimestamp(p.createdAt, p.timestampLabel),
        title: p.title,
        excerpt:
          text || (p.bullets && p.bullets.length > 0 ? p.bullets[0] : p.youtube?.title || p.title),
        fullText: text || (p.bullets ? p.bullets.map((b) => `• ${b}`).join('\n') : undefined),
      };
    });

    const visibleArchive = ARCHIVED_MEMORIES.filter(
      (m) => isAdminMode || m.visibility === 'public'
    );

    return [...feedAsMemories, ...visibleArchive];
  }, [visiblePosts, isAdminMode]);

  const handlePublishPost = async (
    draft: Omit<FeedPost, 'id' | 'createdAt' | 'timestampLabel' | 'bookmarked'>
  ) => {
    setApiError(null);
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': adminPin,
      },
      body: JSON.stringify(draft),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || 'Failed to publish post.';
      setApiError(msg);
      throw new Error(msg);
    }

    const created: FeedPost = await res.json();
    setPosts((prev) => [created, ...prev]);
    if (bookmarkedOnly) setBookmarkedOnly(false);
    if (activeCategory !== 'all' && activeCategory !== draft.category) {
      setActiveCategory('all');
    }
  };

  const handleToggleBookmark = async (id: string) => {
    const target = posts.find((p) => p.id === id);
    if (!target) return;
    const nextBookmarked = !target.bookmarked;

    // Optimistic update
    setPosts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, bookmarked: nextBookmarked } : p))
    );

    if (isAdminMode && adminPin) {
      try {
        const res = await fetch(`/api/posts/${id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-pin': adminPin,
          },
          body: JSON.stringify({ bookmarked: nextBookmarked }),
        });
        if (res.ok) {
          const updated: FeedPost = await res.json();
          setPosts((prev) => prev.map((p) => (p.id === id ? updated : p)));
        }
      } catch {
        // Keep local optimistic toggle if network fails
      }
    }
  };

  const handleSetProgress = async (id: string, completed: number, total: number) => {
    const target = posts.find((p) => p.id === id);
    if (!target || !target.progress) return;

    const nextProgress = {
      ...target.progress,
      completed: Math.max(0, Math.min(completed, total)),
      total: Math.max(1, total),
    };

    setApiError(null);
    const res = await fetch(`/api/posts/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': adminPin,
      },
      body: JSON.stringify({ progress: nextProgress }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || 'Failed to update progress.';
      setApiError(msg);
      throw new Error(msg);
    }

    const updated: FeedPost = await res.json();
    setPosts((prev) => prev.map((p) => (p.id === id ? updated : p)));
  };

  const handleSaveEdit = async (updatedDraft: FeedPost) => {
    setApiError(null);
    const res = await fetch(`/api/posts/${updatedDraft.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': adminPin,
      },
      body: JSON.stringify({
        title: updatedDraft.title,
        content: updatedDraft.content ?? updatedDraft.body ?? '',
        category: updatedDraft.category,
        visibility: updatedDraft.visibility,
        bullets: updatedDraft.bullets ?? [],
        tags: updatedDraft.tags ?? [],
        progress: updatedDraft.progress ?? null,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || 'Failed to save changes.';
      setApiError(msg);
      throw new Error(msg);
    }

    const saved: FeedPost = await res.json();
    setPosts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
  };

  const handleDeletePost = async (id: string) => {
    setApiError(null);
    const res = await fetch(`/api/posts/${id}`, {
      method: 'DELETE',
      headers: {
        'x-admin-pin': adminPin,
      },
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || 'Failed to delete post.';
      setApiError(msg);
      throw new Error(msg);
    }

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

  const handleBringMemoryToFeed = async (memory: MemoryItem) => {
    await handlePublishPost({
      category: memory.category,
      visibility: 'public',
      title: `Revisited: ${memory.title}`,
      content: `${memory.fullText || memory.excerpt} (Resurfaced from ${memory.age})`,
      body: `${memory.fullText || memory.excerpt} (Resurfaced from ${memory.age})`,
      tags: ['#MemoryDig'],
    });
  };

  const handleNewEntryClick = () => {
    if (!isAdminMode) {
      setPinModalOpen(true);
      return;
    }
    setCreateModalOpen(true);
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
        onToggleAdminMode={handleToggleAdminRequest}
      />

      {/* Main 3-Column Desktop Shell */}
      <div className="flex-1 w-full max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin py-gutter-lg grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_320px] gap-gutter-lg items-start">
        <LeftSidebar
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          isAdminMode={isAdminMode}
          onToggleAdminMode={handleToggleAdminRequest}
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
                <span>Public View — private notes and editing tools are protected.</span>
              </div>
              <button
                type="button"
                onClick={handleToggleAdminRequest}
                className="text-[12px] font-semibold text-primary-glow hover:underline whitespace-nowrap cursor-pointer"
              >
                Admin Login
              </button>
            </div>
          )}

          {apiError && (
            <div
              role="alert"
              className="px-gutter-md py-3 rounded-lg bg-error/10 border border-error/30 flex items-center justify-between gap-3 text-[13px] text-error"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{apiError}</span>
              </div>
              <button
                type="button"
                onClick={() => fetchPosts(isAdminMode ? adminPin : '')}
                className="inline-flex items-center gap-1 text-[12px] font-semibold hover:underline shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retry</span>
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
            {isLoading ? (
              <>
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    aria-label="Loading entries"
                    className="p-gutter-lg rounded-lg bg-surface-container/80 border border-outline-variant flex flex-col gap-4 animate-pulse"
                  >
                    <div className="flex items-center justify-between">
                      <div className="h-6 w-36 rounded-full bg-surface-container-high" />
                      <div className="h-6 w-16 rounded-full bg-surface-container-high" />
                    </div>
                    <div className="h-5 w-2/3 rounded bg-surface-container-high" />
                    <div className="flex flex-col gap-2">
                      <div className="h-4 w-full rounded bg-surface-container-low" />
                      <div className="h-4 w-5/6 rounded bg-surface-container-low" />
                    </div>
                    <div className="h-24 w-full rounded-md bg-surface-container-low" />
                  </div>
                ))}
              </>
            ) : filteredPosts.length > 0 ? (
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
                    {posts.length === 0
                      ? 'Your digital garden is ready for its first entry.'
                      : 'Try another keyword, switch categories, or create a new garden entry.'}
                  </p>
                </div>
                {(activeCategory !== 'all' || bookmarkedOnly || searchQuery) && (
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
                )}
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
      <AdminPinModal
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onVerified={handleAdminPinVerified}
      />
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
        totalPosts={visiblePosts.length}
        bookmarkCount={bookmarkCount}
        isAdminMode={isAdminMode}
        onShowBookmarked={() => setBookmarkedOnly(true)}
        onRefreshFeed={() => fetchPosts(isAdminMode ? adminPin : '')}
      />
    </div>
  );
}
