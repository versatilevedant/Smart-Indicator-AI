import Parser from 'rss-parser';

const parser = new Parser({
  customFields: {
    item: ['media:content', 'media:thumbnail', 'description'],
  },
  timeout: 8000,
  headers: { 'User-Agent': 'Mozilla/5.0 (compatible; mIndicator/1.0)' },
});

// Cache: { articles, fetchedAt }
let cache = null;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

// Google News RSS queries focused on Mumbai transport
const RSS_FEEDS = [
  {
    url: 'https://news.google.com/rss/search?q=Mumbai+railway+local+train&hl=en-IN&gl=IN&ceid=IN:en',
    defaultCat: 'Local Trains',
  },
  {
    url: 'https://news.google.com/rss/search?q=Mumbai+Metro&hl=en-IN&gl=IN&ceid=IN:en',
    defaultCat: 'Metro',
  },
  {
    url: 'https://news.google.com/rss/search?q=Mumbai+BEST+bus+transport&hl=en-IN&gl=IN&ceid=IN:en',
    defaultCat: 'Bus',
  },
  {
    url: 'https://news.google.com/rss/search?q=Mumbai+transit+infrastructure+Western+Central+Railway&hl=en-IN&gl=IN&ceid=IN:en',
    defaultCat: 'Infrastructure',
  },
];

function categorise(title, summary, defaultCat) {
  const text = (title + ' ' + summary).toLowerCase();
  if (/monorail/.test(text)) return 'Monorail';
  if (/\bferry\b|ship|jetty|water.*transport/.test(text)) return 'Ferry';
  if (/metro/.test(text)) return 'Metro';
  if (/\bbus\b|best bus/.test(text)) return 'Bus';
  if (/local train|suburban|central railway|western railway|harbour line|csmt|dadar|thane|borivali|virar|churchgate/.test(text)) return 'Local Trains';
  if (/heritage|unesco/.test(text)) return 'Heritage';
  if (/artificial intel|ai-based|technology|digital|app|sensor/.test(text)) return 'Technology';
  if (/budget|policy|minister|government|parliament/.test(text)) return 'Policy';
  if (/infrastructure|bridge|construction|tunnel|bandra|atal setu|highway/.test(text)) return 'Infrastructure';
  return defaultCat;
}

function relativeTime(dateStr) {
  if (!dateStr) return 'Recently';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins} minutes ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs > 1 ? 's' : ''} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

function extractSource(item, feedUrl) {
  // Google News wraps the real source in the title as " - Source Name"
  const titleMatch = item.title?.match(/ - ([^-]+)$/);
  if (titleMatch) return titleMatch[1].trim();
  return item['dc:creator'] || item.creator || 'News';
}

function cleanTitle(title) {
  // Remove " - Source Name" suffix added by Google News
  return title?.replace(/ - [^-]+$/, '').trim() || title;
}

async function fetchFeed(feedDef) {
  try {
    const feed = await parser.parseURL(feedDef.url);
    return (feed.items || []).slice(0, 8).map((item, idx) => ({
      id: `${feedDef.defaultCat}-${idx}-${Date.now()}`,
      title: cleanTitle(item.title || ''),
      summary: item.contentSnippet || item.description?.replace(/<[^>]+>/g, '') || item.summary || '',
      category: categorise(item.title || '', item.contentSnippet || '', feedDef.defaultCat),
      time: relativeTime(item.pubDate || item.isoDate),
      pubDate: new Date(item.pubDate || item.isoDate || Date.now()).getTime(),
      source: extractSource(item, feedDef.url),
      url: item.link || item.guid || '#',
      trending: false, // will be set after aggregation
    }));
  } catch (err) {
    console.warn(`[newsService] Failed to fetch ${feedDef.url}:`, err.message);
    return [];
  }
}

export async function getNewsArticles() {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.articles;
  }

  // Fetch all feeds in parallel
  const results = await Promise.all(RSS_FEEDS.map(fetchFeed));
  let articles = results.flat();

  // Deduplicate by title similarity (same first 60 chars)
  const seen = new Set();
  articles = articles.filter((a) => {
    const key = a.title.slice(0, 60).toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Sort newest first
  articles.sort((a, b) => b.pubDate - a.pubDate);

  // Mark top-3 most recent as trending
  articles.slice(0, 3).forEach((a) => { a.trending = true; });

  // Assign stable numeric ids after dedup
  articles = articles.map((a, i) => ({ ...a, id: i + 1 }));

  cache = { articles, fetchedAt: Date.now() };
  return articles;
}
