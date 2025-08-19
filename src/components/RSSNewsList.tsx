'use client';

import { useState, useEffect } from 'react';
import { RSSItem, RSSFeed } from '@/lib/rss';
import { getCategoryIcon, getCategoryColor, getAllCategories } from '@/config/rss';
import { formatDate, truncateText } from '@/lib/rss';

interface RSSNewsListProps {
  source?: 'topics' | 'categories';
  category?: string;
  onItemClick?: (item: RSSItem) => void;
}

export default function RSSNewsList({ 
  source = 'categories', 
  category = 'domestic',
  onItemClick 
}: RSSNewsListProps) {
  const [feed, setFeed] = useState<RSSFeed | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState(category);
  const [selectedSource, setSelectedSource] = useState(source);

  const categories = getAllCategories(selectedSource);

  const fetchFeed = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/rss?category=${selectedCategory}&source=${selectedSource}`);
      
      if (!response.ok) {
        throw new Error('RSS取得に失敗しました');
      }
      
      const data = await response.json();
      setFeed(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeed();
  }, [selectedCategory, selectedSource]);

  const handleCategoryChange = (newCategory: string) => {
    setSelectedCategory(newCategory);
  };

  const handleSourceChange = (newSource: 'topics' | 'categories') => {
    setSelectedSource(newSource);
    setSelectedCategory('domestic');
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-4">
      {/* Source Selector */}
      <div className="mb-4">
        <div className="flex gap-2">
          <button
            onClick={() => handleSourceChange('topics')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              selectedSource === 'topics'
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            トピックス
          </button>
          <button
            onClick={() => handleSourceChange('categories')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              selectedSource === 'categories'
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            カテゴリ
          </button>
        </div>
      </div>

      {/* Category Selector */}
      <div className="mb-6">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => handleCategoryChange(cat.key)}
              className={`px-3 py-2 rounded-full text-sm font-medium transition-colors ${
                selectedCategory === cat.key
                  ? 'bg-blue-500 text-white'
                  : `${cat.color} hover:opacity-80`
              }`}
            >
              <span className="mr-1">{cat.icon}</span>
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Refresh Button */}
      <div className="mb-4">
        <button
          onClick={fetchFeed}
          disabled={loading}
          className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? '読み込み中...' : '更新'}
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-300 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      )}

      {/* News List */}
      {feed && !loading && (
        <div className="space-y-4">
          <div className="text-sm text-gray-500 mb-4">
            {feed.total}件のニュース • 最終更新: {formatDate(feed.lastUpdated)}
          </div>
          
          {feed.items.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => onItemClick?.(item)}
            >
              <div className="flex items-start justify-between mb-2">
                <h3 className="text-lg font-semibold text-gray-900 line-clamp-2 flex-1">
                  {item.title}
                </h3>
                <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(selectedCategory)}`}>
                  {getCategoryIcon(selectedCategory)} {categories.find(c => c.key === selectedCategory)?.name}
                </span>
              </div>
              
              <p className="text-gray-600 text-sm mb-3 line-clamp-3">
                {truncateText(item.description, 150)}
              </p>
              
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>{formatDate(item.pubDate)}</span>
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:text-blue-700 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  元記事を読む →
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Empty State */}
      {feed && feed.items.length === 0 && !loading && (
        <div className="text-center py-8 text-gray-500">
          ニュースが見つかりませんでした
        </div>
      )}
    </div>
  );
}