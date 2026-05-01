import { motion, AnimatePresence } from 'framer-motion';
import { HiCheckCircle, HiXCircle, HiInformationCircle, HiExclamation } from 'react-icons/hi';

const iconMap = {
  success: { icon: HiCheckCircle, color: 'text-green-500' },
  error: { icon: HiXCircle, color: 'text-red-500' },
  info: { icon: HiInformationCircle, color: 'text-blue-500' },
  warning: { icon: HiExclamation, color: 'text-yellow-500' },
};

function Toast({ message, type = 'info', visible, onClose }) {
  const { icon: Icon, color } = iconMap[type] || iconMap.info;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed top-20 right-4 z-[100] max-w-sm"
          initial={{ y: -100, opacity: 0, scale: 0.8 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -100, opacity: 0, scale: 0.8 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        >
          <div className="glass-light dark:glass rounded-2xl shadow-premium-lg p-4 flex items-center gap-3">
            <Icon className={`text-2xl ${color}`} />
            <p className="text-sm font-medium text-gray-800 dark:text-white flex-1">
              {message}
            </p>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            >
              <HiXCircle className="text-xl" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default Toast;
