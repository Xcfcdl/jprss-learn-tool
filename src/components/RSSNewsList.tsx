'use client';

import { useState, useEffect } from 'react';
import { RSSItem, RSSFeed } from '@/lib/rss';
import { formatDate, truncateText } from '@/lib/rss';

interface RSSNewsListProps {
  source: string;
  category: string;
}

export default function RSSNewsList({ 
  source, 
  category
}: RSSNewsListProps) {
  const [feed, setFeed] = useState<RSSFeed | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);


  const fetchFeed = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/rss?category=${category}&source=${source}`);
      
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
  }, [category, source]);



  return (
    <div className="w-full">
      {/* Refresh Button */}
      <div className="mb-6">
        <button
          onClick={fetchFeed}
          disabled={loading}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? '加载中...' : '刷新'}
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
            共 {feed.total} 条新闻 • 最后更新: {formatDate(feed.lastUpdated)}
          </div>
          
          {feed.items.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
            >
              <div className="mb-3">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {item.title}
                </h3>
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
                >
                  阅读原文 →
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Empty State */}
      {feed && feed.items.length === 0 && !loading && (
        <div className="text-center py-8 text-gray-500">
          未找到新闻
        </div>
      )}
    </div>
  );
}