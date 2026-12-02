import React from 'react';
import { motion } from 'framer-motion';

interface SectionProps {
  id: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Reusable section wrapper with consistent responsive spacing,
 * scroll-margin-top (prevents navbar overlap), and gentle fade-up reveal.
 */
export const Section: React.FC<SectionProps> = ({ id, children, className = '' }) => {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className={`py-16 md:py-28 w-full max-w-6xl mx-auto px-5 md:px-10 scroll-mt-28 border-t border-white/10 ${className}`}
    >
      {children}
    </motion.section>
  );
};
