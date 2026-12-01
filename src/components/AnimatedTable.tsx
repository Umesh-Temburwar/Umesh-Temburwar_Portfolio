import React, { useRef } from 'react';
import { useTableReveal, type TableRevealVariant } from '@/hooks/useTableReveal';

interface AnimatedTableProps {
  children: React.ReactNode;
  variant?: TableRevealVariant;
  stickyHeader?: boolean;
  className?: string;
}

export const AnimatedTable: React.FC<AnimatedTableProps> = ({
  children,
  variant = 'default',
  stickyHeader = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  useTableReveal(containerRef, { variant });

  return (
    <div
      ref={containerRef}
      data-animate="table"
      data-sticky-header={stickyHeader ? 'true' : undefined}
      className={`animated-table-wrapper relative ${className}`}
    >
      {/* Animated 1px orange top edge border */}
      <div
        data-table-border
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-[#FF7A1A]/80 via-[#FF7A1A]/40 to-transparent z-20"
      />
      {children}
    </div>
  );
};
