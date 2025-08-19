// RSS源配置和分类映射

export interface RSSSource {
  id: string;
  name: string;
  baseUrl: string;
  categories: RSSCategory[];
}

export interface RSSCategory {
  id: string;
  name: string;
  path: string;
  description?: string;
}

// Yahoo News Japan RSS源配置
export const YAHOO_NEWS_RSS: RSSSource = {
  id: 'yahoo-news',
  name: 'Yahoo News Japan',
  baseUrl: 'https://news.yahoo.co.jp/rss',
  categories: [
    {
      id: 'domestic',
      name: '国内',
      path: '/categories/domestic.xml',
      description: '日本国内のニュース'
    },
    {
      id: 'world',
      name: '国際',
      path: '/categories/world.xml',
      description: '国際ニュース'
    },
    {
      id: 'business',
      name: '経済',
      path: '/categories/business.xml',
      description: '経済・ビジネスニュース'
    },
    {
      id: 'entertainment',
      name: 'エンタメ',
      path: '/categories/entertainment.xml',
      description: 'エンターテイメントニュース'
    },
    {
      id: 'sports',
      name: 'スポーツ',
      path: '/categories/sports.xml',
      description: 'スポーツニュース'
    },
    {
      id: 'it',
      name: 'IT',
      path: '/categories/it.xml',
      description: 'IT・テクノロジーニュース'
    },
    {
      id: 'science',
      name: '科学',
      path: '/categories/science.xml',
      description: '科学ニュース'
    },
    {
      id: 'local',
      name: '地域',
      path: '/categories/local.xml',
      description: '地域ニュース'
    }
  ]
};

// 全てのRSS源
export const RSS_SOURCES: RSSSource[] = [
  YAHOO_NEWS_RSS
];

// カテゴリーIDからカテゴリー情報を取得
export function getCategoryById(sourceId: string, categoryId: string): RSSCategory | undefined {
  const source = RSS_SOURCES.find(s => s.id === sourceId);
  return source?.categories.find(c => c.id === categoryId);
}

// RSS URLを構築
export function buildRSSUrl(sourceId: string, categoryId: string): string | null {
  const source = RSS_SOURCES.find(s => s.id === sourceId);
  const category = source?.categories.find(c => c.id === categoryId);
  
  if (!source || !category) {
    return null;
  }
  
  return source.baseUrl + category.path;
}

// デフォルトのソースとカテゴリー
export const DEFAULT_SOURCE = 'yahoo-news';
export const DEFAULT_CATEGORY = 'domestic';