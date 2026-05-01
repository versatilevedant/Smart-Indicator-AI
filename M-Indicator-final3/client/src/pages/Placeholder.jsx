import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiArrowLeft, HiSparkles } from 'react-icons/hi';

function Placeholder({ title }) {
  const navigate = useNavigate();

  return (
    <motion.div
      className="flex flex-col items-center justify-center gap-6 py-32"
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      {/* Premium icon */}
      <motion.div
        className="glass-light dark:glass p-8 rounded-full shadow-premium"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
      >
        <motion.div
          animate={{
            rotate: [0, 10, -10, 0],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <HiSparkles className="text-5xl text-gradient" />
        </motion.div>
      </motion.div>

      {/* Title with gradient */}
      <h2 className="text-4xl font-bold text-gradient">{title}</h2>
      
      {/* Description */}
      <p className="text-gray-600 dark:text-gray-400 text-lg font-light text-center max-w-md">
        This premium feature is under development.
        <br />
        <span className="text-sm">Stay tuned for something amazing!</span>
      </p>

      {/* Premium back button */}
      <motion.button
        onClick={() => navigate('/')}
        className="mt-6 flex items-center gap-2 rounded-full bg-gradient-to-r from-gradient-start to-gradient-end 
                   px-8 py-3 text-white font-semibold shadow-premium hover:shadow-glow transition-all"
        whileHover={{ scale: 1.05, boxShadow: '0 0 30px rgba(255,59,48,0.5)' }}
        whileTap={{ scale: 0.95 }}
      >
        <HiArrowLeft className="text-xl" />
        Back to Home
      </motion.button>

      {/* Decorative elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-gradient-to-r from-gradient-start to-gradient-end rounded-full"
            style={{
              left: `${20 + i * 30}%`,
              top: `${30 + i * 20}%`,
            }}
            animate={{
              y: [0, -20, 0],
              opacity: [0.3, 1, 0.3],
            }}
            transition={{
              duration: 3 + i,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>
    </motion.div>
  );
}

export default Placeholder;
