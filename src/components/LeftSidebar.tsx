import React from 'react';
import { Bookmark } from 'lucide-react';
import { CATEGORIES } from '../data/initialData';
import { CategoryId } from '../types/universe';
import { CategoryIcon } from './CategoryIcon';

interface LeftSidebarProps {
  activeCategory: CategoryId;
  onSelectCategory: (cat: CategoryId) => void;
  isAdminMode: boolean;
  onToggleAdminMode: () => void;
  bookmarkedOnly: boolean;
  onToggleBookmarkedOnly: () => void;
  bookmarkCount: number;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  activeCategory,
  onSelectCategory,
  isAdminMode,
  onToggleAdminMode,
  bookmarkedOnly,
  onToggleBookmarkedOnly,
  bookmarkCount,
}) => {
  return (
    <aside className="hidden lg:flex flex-col justify-between sticky top-24 min-h-[calc(100vh-8rem)]">
      <div className="flex flex-col gap-4">
        <nav aria-label="Categories" className="flex flex-col gap-gutter-xs">
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id && !bookmarkedOnly;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  if (bookmarkedOnly) onToggleBookmarkedOnly();
                  onSelectCategory(cat.id);
                }}
                className={`w-full flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-lg border font-label text-[14px] leading-[20px] font-semibold transition-colors duration-150 cursor-pointer text-left ${
                  isActive
                    ? 'bg-primary/15 border-primary/40 text-on-surface'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container/60'
                }`}
              >
                <CategoryIcon
                  category={cat.id}
                  className={`w-5 h-5 shrink-0 ${isActive ? 'text-primary-glow' : ''}`}
                />
                <span className="truncate">{cat.label}</span>
              </button>
            );
          })}
        </nav>

        {bookmarkCount > 0 && (
          <div className="pt-2 border-t border-outline-variant/40">
            <button
              type="button"
              onClick={onToggleBookmarkedOnly}
              className={`w-full flex items-center justify-between gap-gutter-sm px-gutter-md py-2 rounded-lg border font-label text-[13px] font-medium transition-colors duration-150 cursor-pointer text-left ${
                bookmarkedOnly
                  ? 'bg-secondary-container/40 border-secondary/40 text-secondary'
                  : 'border-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container/60'
              }`}
            >
              <span className="flex items-center gap-gutter-sm">
                <Bookmark
                  className={`w-[18px] h-[18px] ${bookmarkedOnly ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span>Pinned &amp; Saved</span>
              </span>
              <span className="text-[12px] tabular-nums opacity-80">{bookmarkCount}</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Left Sidebar: Public View / Admin Mode Toggle */}
      <div className="pt-gutter-lg border-t border-outline-variant/60">
        <div className="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-lg bg-surface-container/70 border border-outline-variant">
          <div className="flex flex-col">
            <span className="font-label text-[12px] leading-[16px] font-medium tracking-[0.1px] text-on-surface">
              {isAdminMode ? 'Admin Mode' : 'Public View'}
            </span>
            <span className="font-label text-[11px] leading-[14px] font-semibold tracking-[0.2px] text-on-surface-variant">
              Public View / Admin Mode
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isAdminMode}
            aria-label="Toggle Public View or Admin Mode"
            onClick={onToggleAdminMode}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
              isAdminMode ? 'bg-primary' : 'bg-surface-container-high'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-on-primary shadow transition duration-150 ${
                isAdminMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>
    </aside>
  );
};
