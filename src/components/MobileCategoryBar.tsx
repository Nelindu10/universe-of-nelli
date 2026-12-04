import React from 'react';
import { Search, X } from 'lucide-react';
import { CATEGORIES } from '../data/initialData';
import { CategoryId } from '../types/universe';

interface MobileCategoryBarProps {
  activeCategory: CategoryId;
  onSelectCategory: (cat: CategoryId) => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  isAdminMode: boolean;
  onToggleAdminMode: () => void;
}

export const MobileCategoryBar: React.FC<MobileCategoryBarProps> = ({
  activeCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  isAdminMode,
  onToggleAdminMode,
}) => {
  return (
    <div className="lg:hidden border-b border-outline-variant/60 bg-surface-container-lowest/70 px-gutter-md py-gutter-sm flex flex-col gap-gutter-sm">
      <div className="flex items-center gap-2 md:hidden">
        <form
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className="relative flex items-center flex-1 rounded-full bg-surface-container border border-outline-variant focus-within:border-primary"
        >
          <Search
            className="w-4 h-4 text-on-surface-variant ml-gutter-md shrink-0 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search my universe"
            placeholder="Search my universe, notes, or experiments..."
            className="w-full bg-transparent border-0 py-2 pl-gutter-sm pr-gutter-md text-[14px] leading-[21px] text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="pr-3 text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </form>
        <button
          type="button"
          onClick={onToggleAdminMode}
          aria-label="Toggle Public View or Admin Mode"
          className={`shrink-0 px-3 py-2 rounded-full border text-[12px] font-medium transition-colors cursor-pointer ${
            isAdminMode
              ? 'bg-primary/20 border-primary/50 text-on-primary-container'
              : 'bg-surface-container border-outline-variant text-on-surface-variant'
          }`}
        >
          {isAdminMode ? 'Admin' : 'Public'}
        </button>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-gutter-xs overflow-x-auto pb-1 no-scrollbar flex-1">
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`shrink-0 px-gutter-md py-1.5 rounded-full font-label text-[12px] leading-[16px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface-variant border border-outline-variant hover:text-on-surface'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onToggleAdminMode}
          aria-label="Toggle Public View or Admin Mode"
          className={`hidden md:inline-flex lg:hidden shrink-0 px-3 py-1.5 rounded-full border text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            isAdminMode
              ? 'bg-primary/20 border-primary/50 text-on-primary-container'
              : 'bg-surface-container border-outline-variant text-on-surface-variant'
          }`}
        >
          {isAdminMode ? 'Admin Mode' : 'Public View'}
        </button>
      </div>
    </div>
  );
};
