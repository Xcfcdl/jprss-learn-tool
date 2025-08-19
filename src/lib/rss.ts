export interface RSSItem {
  id: string;
  title: string;
  link: string;
  description: string;
  pubDate: string;
  category?: string;
  source?: string;
}

export interface RSSFeed {
  items: RSSItem[];
  total: number;
  lastUpdated: string;
}

export interface AIAnalysis {
  translation?: string;
  vocabulary?: VocabularyItem[];
  grammar?: GrammarItem[];
}

export interface VocabularyItem {
  word: string;
  reading: string;
  meaning: string;
  level: string;
}

export interface GrammarItem {
  pattern: string;
  explanation: string;
  example: string;
}

export const RSS_CATEGORIES = {
  domestic: { name: '国内', icon: '🏛️' },
  world: { name: '国際', icon: '🌍' },
  business: { name: '経済', icon: '📈' },
  entertainment: { name: 'エンタメ', icon: '🎭' },
  sports: { name: 'スポーツ', icon: '⚽' },
  it: { name: 'IT', icon: '💻' },
  science: { name: '科学', icon: '🔬' },
  life: { name: 'ライフ', icon: '🏥' },
  local: { name: '地域', icon: '📍' }
} as const;

export const RSS_SOURCES = {
  topics: { name: 'トピックス', baseUrl: 'https://news.yahoo.co.jp/rss/topics' },
  categories: { name: 'カテゴリ', baseUrl: 'https://news.yahoo.co.jp/rss/categories' }
} as const;

export async function fetchRSSFeed(category: string = 'domestic', source: string = 'categories'): Promise<RSSFeed> {
  const response = await fetch(`/api/rss?category=${category}&source=${source}`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch RSS feed');
  }
  
  return response.json();
}

export async function analyzeText(text: string, type: 'translate' | 'vocabulary' | 'grammar'): Promise<any> {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ text, type })
  });
  
  if (!response.ok) {
    throw new Error('Analysis failed');
  }
  
  const data = await response.json();
  return data.result;
}

export async function extractContent(url: string): Promise<string> {
  const response = await fetch('/api/extract', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ url })
  });
  
  if (!response.ok) {
    throw new Error('Content extraction failed');
  }
  
  const data = await response.json();
  return data.content;
}

export function extractTextFromHTML(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  return doc.body.textContent || '';
}

export function truncateText(text: string, maxLength: number = 100): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffMins < 60) {
    return `${diffMins}分前`;
  } else if (diffHours < 24) {
    return `${diffHours}時間前`;
  } else if (diffDays < 7) {
    return `${diffDays}日前`;
  } else {
    return date.toLocaleDateString('ja-JP');
  }
}