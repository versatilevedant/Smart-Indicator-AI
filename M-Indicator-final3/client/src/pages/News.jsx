import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaNewspaper, FaTrain, FaClock, FaFire, FaBookmark, FaRegBookmark, FaSpinner } from 'react-icons/fa6';
import { HiOutlineArrowTopRightOnSquare } from 'react-icons/hi2';

const categoryColor = {
  'Local Trains': 'from-green-500 to-emerald-600',
  'Metro': 'from-pink-500 to-fuchsia-600',
  'Bus': 'from-emerald-500 to-green-600',
  'Ferry': 'from-teal-500 to-emerald-600',
  'Technology': 'from-blue-500 to-cyan-500',
  'Infrastructure': 'from-purple-500 to-violet-600',
  'Policy': 'from-amber-500 to-orange-600',
  'Monorail': 'from-rose-500 to-red-600',
  'Heritage': 'from-yellow-600 to-amber-700',
};

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function News() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState('All');
  const [bookmarks, setBookmarks] = useState([]);
  const [showBookmarked, setShowBookmarked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch('http://localhost:5000/api/news')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        if (!cancelled) {
          setArticles(data.articles || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, []);

  const categories = useMemo(() => {
    const cats = [...new Set(articles.map((a) => a.category))].sort();
    return ['All', ...cats];
  }, [articles]);

  const toggleBookmark = (id) => {
    setBookmarks(prev => prev.includes(id) ? prev.filter(b => b !== id) : [...prev, id]);
  };

  const filtered = useMemo(() => {
    let list = articles;
    if (showBookmarked) list = list.filter(a => bookmarks.includes(a.id));
    if (category !== 'All') list = list.filter(a => a.category === category);
    return list;
  }, [articles, category, showBookmarked, bookmarks]);

  const trending = useMemo(() => articles.filter(a => a.trending), [articles]);

  return (
    <motion.section className="pb-12" variants={pageFade} initial="hidden" animate="show">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-red-500 to-rose-600 shadow-lg">
          <FaNewspaper className="text-2xl text-white" />
        </div>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Transit News</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Latest Mumbai transport updates</p>
        </div>
        <button
          onClick={() => setShowBookmarked(!showBookmarked)}
          className={`p-2.5 rounded-xl transition-all ${
            showBookmarked
              ? 'bg-gradient-to-r from-red-500 to-rose-600 text-white shadow-md'
              : 'glass-light dark:glass text-gray-500'
          }`}
        >
          <FaBookmark />
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <motion.div className="flex items-center justify-center py-16" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <FaSpinner className="text-3xl text-red-500 animate-spin" />
          <span className="ml-3 text-gray-500 dark:text-gray-400 text-sm">Fetching latest news…</span>
        </motion.div>
      )}

      {/* Error State */}
      {!loading && error && (
        <motion.div className="text-center py-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <FaNewspaper className="text-4xl text-gray-400 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400 text-sm">Could not load news: {error}</p>
        </motion.div>
      )}

      {/* Trending Ticker */}
      {!loading && !error && <motion.div
        className="glass-light dark:glass rounded-2xl p-4 shadow-card-light dark:shadow-card-dark mb-6 overflow-hidden"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <div className="flex items-center gap-2 mb-2">
          <FaFire className="text-red-500" />
          <span className="text-xs uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400">Trending</span>
        </div>
        <div className="space-y-2">
          {trending.slice(0, 3).map((article, i) => (
            <div key={article.id} className="flex items-start gap-2">
              <span className="text-xs font-bold text-red-500 mt-0.5">{i + 1}.</span>
              <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-1">{article.title}</p>
            </div>
          ))}
        </div>
      </motion.div>}

      {/* Category Filters */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2 scrollbar-thin">
        {categories.map(c => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
              category === c
                ? 'bg-gradient-to-r from-red-500 to-rose-600 text-white shadow-md'
                : 'glass-light dark:glass text-gray-600 dark:text-gray-300 hover:shadow-md'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* News Articles */}
      <div className="space-y-4">
        <AnimatePresence>
          {filtered.map((article, i) => (
            <motion.div
              key={article.id}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ delay: i * 0.04 }}
              className="glass-light dark:glass rounded-2xl shadow-card-light dark:shadow-card-dark overflow-hidden hover:shadow-glow-red transition-all hover:-translate-y-0.5"
            >
              {/* Category strip */}
              <div className={`h-1 bg-gradient-to-r ${categoryColor[article.category] || 'from-gray-500 to-gray-600'}`} />

              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium text-white bg-gradient-to-r ${categoryColor[article.category] || 'from-gray-500 to-gray-600'}`}>
                        {article.category}
                      </span>
                      {article.trending && (
                        <span className="flex items-center gap-1 text-[10px] text-red-500 font-medium">
                          <FaFire className="text-[8px]" /> Trending
                        </span>
                      )}
                      <span className="text-[10px] text-gray-400 ml-auto flex items-center gap-1">
                        <FaClock className="text-[8px]" /> {article.time}
                      </span>
                    </div>

                    <h3 className="font-bold text-gray-900 dark:text-white text-sm leading-snug mb-2">
                      {article.title}
                    </h3>

                    <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed line-clamp-2">
                      {article.summary}
                    </p>

                    <div className="flex items-center justify-between mt-3">
                      <span className="text-[10px] text-gray-500 dark:text-gray-400">{article.source}</span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleBookmark(article.id); }}
                          className="p-1.5 rounded-lg hover:bg-white/10 transition-all"
                        >
                          {bookmarks.includes(article.id)
                            ? <FaBookmark className="text-red-500 text-xs" />
                            : <FaRegBookmark className="text-gray-400 text-xs" />
                          }
                        </button>
                        <a
                          href={article.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 rounded-lg hover:bg-white/10 transition-all"
                        >
                          <HiOutlineArrowTopRightOnSquare className="text-gray-400 text-xs" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {!loading && !error && filtered.length === 0 && (
        <motion.div className="text-center py-16" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <FaNewspaper className="text-4xl text-gray-400 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">
            {showBookmarked ? 'No bookmarked articles' : 'No news in this category'}
          </p>
        </motion.div>
      )}
    </motion.section>
  );
}

export default News;
