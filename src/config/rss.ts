export const RSS_CONFIG = {
  topics: {
    name: 'トピックス',
    baseUrl: 'https://news.yahoo.co.jp/rss/topics',
    categories: {
      'top-picks': { name: '主要', url: 'https://news.yahoo.co.jp/rss/topics/top-picks.xml' },
      domestic: { name: '国内', url: 'https://news.yahoo.co.jp/rss/topics/domestic.xml' },
      world: { name: '国際', url: 'https://news.yahoo.co.jp/rss/topics/world.xml' },
      business: { name: '経済', url: 'https://news.yahoo.co.jp/rss/topics/business.xml' },
      entertainment: { name: 'エンタメ', url: 'https://news.yahoo.co.jp/rss/topics/entertainment.xml' },
      sports: { name: 'スポーツ', url: 'https://news.yahoo.co.jp/rss/topics/sports.xml' },
      it: { name: 'IT', url: 'https://news.yahoo.co.jp/rss/topics/it.xml' },
      science: { name: '科学', url: 'https://news.yahoo.co.jp/rss/topics/science.xml' },
      local: { name: '地域', url: 'https://news.yahoo.co.jp/rss/topics/local.xml' }
    }
  },
  categories: {
    name: 'カテゴリごとのニュース',
    baseUrl: 'https://news.yahoo.co.jp/rss/categories',
    categories: {
      domestic: { name: '国内', url: 'https://news.yahoo.co.jp/rss/categories/domestic.xml' },
      world: { name: '国際', url: 'https://news.yahoo.co.jp/rss/categories/world.xml' },
      business: { name: '経済', url: 'https://news.yahoo.co.jp/rss/categories/business.xml' },
      entertainment: { name: 'エンタメ', url: 'https://news.yahoo.co.jp/rss/categories/entertainment.xml' },
      sports: { name: 'スポーツ', url: 'https://news.yahoo.co.jp/rss/categories/sports.xml' },
      it: { name: 'IT', url: 'https://news.yahoo.co.jp/rss/categories/it.xml' },
      science: { name: '科学', url: 'https://news.yahoo.co.jp/rss/categories/science.xml' },
      life: { name: 'ライフ', url: 'https://news.yahoo.co.jp/rss/categories/life.xml' },
      local: { name: '地域', url: 'https://news.yahoo.co.jp/rss/categories/local.xml' }
    }
  }
} as const;

export const CATEGORY_ICONS = {
  'top-picks': '⭐',
  domestic: '🏛️',
  world: '🌍',
  business: '📈',
  entertainment: '🎭',
  sports: '⚽',
  it: '💻',
  science: '🔬',
  life: '🏥',
  local: '📍'
} as const;

export const CATEGORY_COLORS = {
  'top-picks': 'bg-yellow-100 text-yellow-800',
  domestic: 'bg-blue-100 text-blue-800',
  world: 'bg-green-100 text-green-800',
  business: 'bg-purple-100 text-purple-800',
  entertainment: 'bg-pink-100 text-pink-800',
  sports: 'bg-orange-100 text-orange-800',
  it: 'bg-indigo-100 text-indigo-800',
  science: 'bg-teal-100 text-teal-800',
  life: 'bg-red-100 text-red-800',
  local: 'bg-gray-100 text-gray-800'
} as const;

export function getRSSUrl(source: keyof typeof RSS_CONFIG, category: string): string {
  const config = RSS_CONFIG[source];
  if (!config) return '';
  
  const categoryConfig = config.categories[category as keyof typeof config.categories];
  return categoryConfig?.url || '';
}

export function getCategoryName(source: keyof typeof RSS_CONFIG, category: string): string {
  const config = RSS_CONFIG[source];
  if (!config) return category;
  
  const categoryConfig = config.categories[category as keyof typeof config.categories];
  return categoryConfig?.name || category;
}

export function getCategoryIcon(category: string): string {
  return CATEGORY_ICONS[category as keyof typeof CATEGORY_ICONS] || '📰';
}

export function getCategoryColor(category: string): string {
  return CATEGORY_COLORS[category as keyof typeof CATEGORY_COLORS] || 'bg-gray-100 text-gray-800';
}

export function getAllCategories(source: keyof typeof RSS_CONFIG) {
  const config = RSS_CONFIG[source];
  if (!config) return [];
  
  return Object.entries(config.categories).map(([key, value]) => ({
    key,
    name: value.name,
    icon: getCategoryIcon(key),
    color: getCategoryColor(key),
    url: value.url
  }));
}