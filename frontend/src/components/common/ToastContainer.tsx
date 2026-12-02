import { AnimatePresence, motion } from 'motion/react';
import { useAppContext } from '../../hooks/useAppContext';

export function ToastContainer() {
  const { toasts } = useAppContext();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 flex flex-col gap-2 max-w-sm"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto rounded-lg bg-[#242424] border border-white/10 px-4 py-2.5 text-sm text-[#F5F5F5] shadow-xl"
          >
            {toast.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
