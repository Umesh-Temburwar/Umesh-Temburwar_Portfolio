import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

interface CreditsModalProps {
  open: boolean;
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({ open, onClose }) => {
  const [content, setContent] = useState<string>('');

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch('/models/CREDITS.md')
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (active) {
          setContent(
            text ||
              '3D device model credits will appear here once public/models/CREDITS.md is populated.'
          );
        }
      })
      .catch(() => {
        if (active) setContent('Unable to load public/models/CREDITS.md.');
      });
    return () => {
      active = false;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[210] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="3D Model Credits and Legal"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-md cursor-pointer"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22 }}
            className="relative w-full max-w-xl rounded-2xl border border-white/15 bg-[#0d0f13] p-6 sm:p-8 shadow-2xl text-zinc-200 max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/10">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#FF6A00] block">
                  Attribution &amp; Legal
                </span>
                <h3 className="font-sans text-lg font-bold text-white mt-0.5">3D Model Credits</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close credits"
                className="w-10 h-10 rounded-full border border-white/15 flex items-center justify-center text-zinc-300 hover:border-[#FF6A00] hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-zinc-300 bg-black/40 border border-white/10 rounded-xl p-4">
              {content}
            </pre>

            <p className="mt-4 text-[11px] font-mono text-zinc-500 leading-relaxed">
              Apple, iPhone and MacBook are trademarks of Apple Inc. This site is not affiliated
              with or endorsed by Apple.
            </p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
