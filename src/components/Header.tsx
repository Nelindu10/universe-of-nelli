import React from 'react';
import { Search, X } from 'lucide-react';
import { NELLI_AVATAR_URL } from '../data/initialData';
import { SafeImage } from './SafeImage';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onLogoClick: () => void;
  onNewEntryClick: () => void;
  onProfileClick: () => void;
  isAdminMode: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  onLogoClick,
  onNewEntryClick,
  onProfileClick,
  isAdminMode,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant/80 bg-surface/85 backdrop-blur-md">
      <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin h-16 flex items-center justify-between gap-gutter-md">
        {/* Left: Galaxy/Orbit Logo + Brand Title */}
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center gap-gutter-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded-md cursor-pointer text-left"
        >
          <span className="w-9 h-9 rounded-full bg-primary-container/80 border border-primary/50 flex items-center justify-center shadow-md shadow-primary/25">
            <svg
              className="w-5 h-5 text-secondary"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" />
              <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-28 12 12)" />
              <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(28 12 12)" opacity="0.55" />
              <circle cx="19.2" cy="8.4" r="1.3" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <span className="font-headline text-[18px] leading-[25px] font-bold text-on-surface tracking-[-0.2px] whitespace-nowrap">
            Universe of Nelli
          </span>
        </button>

        {/* Center: Pill-Shaped Search Bar */}
        <div className="hidden md:flex flex-1 justify-center max-w-lg">
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="relative flex items-center w-full rounded-full bg-surface-container/90 border border-outline-variant focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 transition-colors duration-150"
          >
            <Search
              className="w-[18px] h-[18px] text-on-surface-variant ml-gutter-md shrink-0 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search my universe, notes, or experiments"
              placeholder="Search my universe, notes, or experiments..."
              className="w-full bg-transparent border-0 py-2 pl-gutter-sm pr-gutter-md text-[14px] leading-[21px] text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="pr-3 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </form>
        </div>

        {/* Right: + New Entry Button + Profile Avatar */}
        <div className="flex items-center gap-gutter-md shrink-0">
          {isAdminMode && (
            <button
              type="button"
              onClick={onNewEntryClick}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md sm:px-gutter-lg py-2 rounded-full bg-primary text-on-primary font-label text-[14px] leading-[20px] font-semibold shadow-lg shadow-primary/35 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>+ New Entry</span>
            </button>
          )}

          <button
            type="button"
            onClick={onProfileClick}
            aria-label="Nelli profile and saved entries"
            title="Profile & Saved Entries"
            className="w-9 h-9 rounded-full overflow-hidden border-2 border-outline-variant hover:border-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-150 cursor-pointer shrink-0"
          >
            <SafeImage
              src={NELLI_AVATAR_URL}
              alt="Nelli profile avatar"
              fallbackType="person"
              className="w-full h-full object-cover"
            />
          </button>
        </div>
      </div>
    </header>
  );
};
