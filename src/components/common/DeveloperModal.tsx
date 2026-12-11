import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Code2, ExternalLink, Mail, Sparkles, X } from 'lucide-react';

interface DeveloperModalProps {
  open: boolean;
  onClose: () => void;
}

export function DeveloperModal({ open, onClose }: DeveloperModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="developer-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#081C15]/78 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="developer-modal-heading"
        >
          <motion.div
            key="developer-modal-card"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg rounded-3xl bg-[#F8F5EE] border border-[#DDD4C4] shadow-2xl overflow-hidden text-[#1B1E1D]"
          >
            <div className="relative bg-[#0D2B22] text-[#F8F5EE] px-7 pt-8 pb-7 lalibela-lattice-dark">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close developer profile"
                className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/10 hover:bg-[#C89D46] text-white hover:text-[#081C15] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C89D46] mb-3">
                <Code2 className="w-4 h-4" />
                <span>Developed By</span>
              </div>

              <h2 id="developer-modal-heading" className="font-display text-4xl font-semibold text-white leading-tight">
                Nahom Debebe
              </h2>
              <p className="text-sm font-semibold text-[#C89D46] mt-1 tracking-wide">
                Ramoda Technologies
              </p>
              <p className="text-xs uppercase tracking-[0.14em] text-[#F8F5EE]/75 mt-1">
                Full-Stack Web Developer
              </p>
            </div>

            <div className="p-7 space-y-6">
              <div className="rounded-2xl bg-white border border-[#E7E0D3] p-5">
                <p className="text-sm text-[#4A4F5A] leading-relaxed">
                  Designed and developed with modern web technologies, responsive 3D visualization, and professional full-stack development standards.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <a
                  href="https://nahomdebebe.vercel.app/"
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between gap-3 rounded-2xl bg-[#0D2B22] text-white px-5 py-3.5 hover:bg-[#164234] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Sparkles className="w-4 h-4 text-[#C89D46] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-[#C89D46] font-semibold">
                        Developer Portfolio
                      </p>
                      <p className="text-sm font-medium truncate">https://nahomdebebe.vercel.app/</p>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#C89D46] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>

                <a
                  href="mailto:nahomdebebe2026@gmail.com"
                  className="group flex items-center justify-between gap-3 rounded-2xl bg-white border border-[#DDD4C4] hover:border-[#C89D46] px-5 py-3.5 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Mail className="w-4 h-4 text-[#B65B3A] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-[#646873] font-semibold">
                        Direct Email
                      </p>
                      <p className="text-sm font-medium text-[#0D2B22] truncate">
                        nahomdebebe2026@gmail.com
                      </p>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#646873] group-hover:text-[#0D2B22] shrink-0" />
                </a>
              </div>

              <div className="pt-2 border-t border-[#E7E0D3] flex items-center justify-between gap-4 text-xs text-[#646873]">
                <span>ESTATELY Demonstration Platform</span>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-1.5 rounded-full border border-[#DDD4C4] text-[#0D2B22] font-semibold hover:border-[#0D2B22] transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
