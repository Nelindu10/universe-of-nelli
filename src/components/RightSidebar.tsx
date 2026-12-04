import React from 'react';
import { ArrowUpRight, Compass, Dices, Eye } from 'lucide-react';
import { MemoryItem } from '../types/universe';

interface RightSidebarProps {
  currentMemory: MemoryItem;
  onDigMemory: () => void;
  onViewMemory: (memory: MemoryItem) => void;
  stats: {
    entries: number;
    experiments: number;
    learnings: number;
    streakDays: number;
  };
  onStatClick?: (category: 'all' | 'experiments' | 'knowledge') => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  currentMemory,
  onDigMemory,
  onViewMemory,
  stats,
  onStatClick,
}) => {
  return (
    <aside className="flex flex-col gap-gutter-lg lg:sticky lg:top-24">
      {/* Top Widget: Memory Dig (Gradient-Bordered Card) */}
      <section
        aria-label="Memory Dig"
        className="p-gutter-xs rounded-xl bg-gradient-to-br from-primary via-secondary/70 to-primary/40 shadow-lg shadow-primary/15"
      >
        <div className="p-gutter-lg rounded-lg bg-surface-container/95 backdrop-blur-md flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center gap-gutter-xs">
              <Compass className="w-5 h-5 text-secondary" aria-hidden="true" />
              <h2 className="font-headline text-[18px] leading-[25px] tracking-[-0.2px] font-bold text-on-surface">
                Dig a Memory
              </h2>
            </div>
            <p className="font-body text-[14px] leading-[21px] text-on-surface-variant text-pretty">
              Rediscover a past thought or learning from your archive
            </p>
          </div>

          <button
            type="button"
            onClick={onDigMemory}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded-full bg-surface-container-high border border-primary/50 text-on-surface font-label text-[14px] leading-[20px] font-semibold hover:bg-primary hover:text-on-primary hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-150 cursor-pointer group"
          >
            <Dices
              className="w-[18px] h-[18px] text-secondary group-hover:text-on-primary transition-colors"
              aria-hidden="true"
            />
            <span>Dig Random Memory</span>
          </button>

          {/* Mini Preview Snippet */}
          <div className="p-gutter-md rounded-md bg-surface-container-low/90 border border-outline-variant/80 flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-[11px] leading-[14px] font-semibold tracking-[0.2px] text-primary-glow">
                {currentMemory.tag}
              </span>
              <span className="font-label text-[11px] leading-[14px] font-semibold tracking-[0.2px] text-on-surface-variant tabular-nums">
                {currentMemory.age}
              </span>
            </div>
            <h3 className="font-title text-[16px] leading-[22px] tracking-[-0.1px] font-semibold text-on-surface">
              {currentMemory.title}
            </h3>
            <p className="font-body text-[14px] leading-[21px] text-on-surface-variant text-pretty line-clamp-3">
              {currentMemory.excerpt}
            </p>
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => onViewMemory(currentMemory)}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-secondary hover:underline cursor-pointer"
              >
                {currentMemory.postId ? (
                  <>
                    <span>Jump to Post</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View Full Post</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Widget: Universe Stats (2x2 Grid) */}
      <section
        aria-label="Universe Stats"
        className="p-gutter-lg rounded-lg bg-surface-container/80 backdrop-blur-md border border-outline-variant flex flex-col gap-gutter-md"
      >
        <h2 className="font-headline text-[16px] leading-[22px] tracking-[-0.1px] font-semibold text-on-surface">
          Universe Stats
        </h2>
        <div className="grid grid-cols-2 gap-gutter-sm items-stretch">
          <button
            type="button"
            onClick={() => onStatClick?.('all')}
            className="h-full text-left p-gutter-md rounded-md bg-surface-container-low/90 border border-outline-variant/70 hover:border-primary/50 transition-colors duration-150 flex flex-col justify-between gap-1 cursor-pointer"
          >
            <span className="font-headline text-[22px] leading-[28px] tracking-[-0.3px] font-bold text-on-surface tabular-nums">
              {stats.entries}
            </span>
            <span className="font-label text-[12px] leading-[16px] font-medium tracking-[0.1px] text-on-surface-variant">
              Entries
            </span>
          </button>

          <button
            type="button"
            onClick={() => onStatClick?.('experiments')}
            className="h-full text-left p-gutter-md rounded-md bg-surface-container-low/90 border border-outline-variant/70 hover:border-secondary/50 transition-colors duration-150 flex flex-col justify-between gap-1 cursor-pointer"
          >
            <span className="font-headline text-[22px] leading-[28px] tracking-[-0.3px] font-bold text-secondary tabular-nums">
              {stats.experiments}
            </span>
            <span className="font-label text-[12px] leading-[16px] font-medium tracking-[0.1px] text-on-surface-variant">
              Experiments
            </span>
          </button>

          <button
            type="button"
            onClick={() => onStatClick?.('knowledge')}
            className="h-full text-left p-gutter-md rounded-md bg-surface-container-low/90 border border-outline-variant/70 hover:border-primary/50 transition-colors duration-150 flex flex-col justify-between gap-1 cursor-pointer"
          >
            <span className="font-headline text-[22px] leading-[28px] tracking-[-0.3px] font-bold text-primary-glow tabular-nums">
              {stats.learnings}
            </span>
            <span className="font-label text-[12px] leading-[16px] font-medium tracking-[0.1px] text-on-surface-variant">
              Learnings
            </span>
          </button>

          <div className="h-full p-gutter-md rounded-md bg-surface-container-low/90 border border-outline-variant/70 hover:border-success/50 transition-colors duration-150 flex flex-col justify-between gap-1">
            <span className="font-headline text-[22px] leading-[28px] tracking-[-0.3px] font-bold text-success tabular-nums">
              {stats.streakDays}-Day
            </span>
            <span className="font-label text-[12px] leading-[16px] font-medium tracking-[0.1px] text-on-surface-variant">
              Streak
            </span>
          </div>
        </div>
      </section>
    </aside>
  );
};
