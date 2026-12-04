import React from 'react';
import { BookOpen, Film, FlaskConical, LayoutGrid, Zap } from 'lucide-react';
import { CategoryId } from '../types/universe';

interface CategoryIconProps {
  category: CategoryId;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ category, className = 'w-5 h-5' }) => {
  switch (category) {
    case 'all':
      return <LayoutGrid className={className} aria-hidden="true" />;
    case 'knowledge':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'experiments':
      return <FlaskConical className={className} aria-hidden="true" />;
    case 'media':
      return <Film className={className} aria-hidden="true" />;
    case 'sparks':
      return <Zap className={className} aria-hidden="true" />;
  }
};
