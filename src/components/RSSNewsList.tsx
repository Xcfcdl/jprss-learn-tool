'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { RSSItem, RSSFeed } from '@/lib/rss';
import { formatDate, truncateText } from '@/lib/rss';
import { frontendCache, generateCacheKey } from '@/lib/cache';

interface RSSNewsListProps {
  source: string;
  category: string;
}

export default function RSSNewsList({ 
  source, 
  category
}: RSSNewsListProps) {
  const router = useRouter();
  const [feed, setFeed] = useState<RSSFeed | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);


  const fetchFeed = async (forceRefresh = false) => {
    const cacheKey = generateCacheKey(source, category);
    
    // 检查缓存
    if (!forceRefresh) {
      const cachedData = frontendCache.get<RSSFeed>(cacheKey);
      if (cachedData) {
        setFeed(cachedData);
        setLoading(false);
        return;
      }
    }
    
    setLoading(true);
    setError(null);
    
    // 创建AbortController来控制请求
    const abortController = new AbortController();
    
    try {
      const response = await fetch(`/api/rss?category=${category}&source=${source}`, {
        signal: abortController.signal,
        headers: {
          'Cache-Control': 'no-cache'
        }
      });
      
      if (!response.ok) {
        throw new Error(`RSS取得に失敗しました (${response.status})`);
      }
      
      const data = await response.json();
      
      // 缓存数据
      frontendCache.set(cacheKey, data);
      setFeed(data);
    } catch (err) {
      // 忽略中止的请求错误
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      setError(err instanceof Error ? err.message : 'エラーが発生しました');
    } finally {
      setLoading(false);
    }
    
    // 清理函数
    return () => {
      abortController.abort();
    };
  };

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    
    const loadFeed = async () => {
      cleanup = await fetchFeed();
    };
    
    loadFeed();
    
    // 清理函数
    return () => {
      if (cleanup) {
        cleanup();
      }
    };
  }, [category, source]);



  return (
    <div className="w-full">
      {/* Refresh Button */}
      <div className="mb-6">
        <button
          onClick={() => fetchFeed(true)}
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
        <div>
          <div className="text-sm text-gray-500 mb-6">
            共 {feed.total} 条新闻 • 最后更新: {formatDate(feed.lastUpdated)}
          </div>
          
          <div className="columns-1 md:columns-2 lg:columns-3 xl:columns-4 gap-6 space-y-6">
             {feed.items.map((item, index) => {
               const handleCardClick = () => {
                 const urlMatch = item.link.match(/articles\/([a-f0-9]+)/);
                 if (urlMatch) {
                   const newsId = urlMatch[1];
                   router.push(`/news/${newsId}`);
                 }
               };
               
               return (
                 <article
                   key={`${item.id}-${index}`}
                   className="break-inside-avoid bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow duration-300 mb-6 cursor-pointer"
                   onClick={handleCardClick}
                 >
                   {/* 文字内容 */}
                   <div className="p-6">
                     <h3 className="text-lg font-semibold text-gray-900 mb-3 line-clamp-2">
                       {item.title}
                     </h3>
                     
                     <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                       {truncateText(item.description.replace(/<[^>]*>/g, ''), 150)}
                     </p>
                     
                     <div className="flex items-center justify-between text-xs text-gray-500">
                       <span>{formatDate(item.pubDate)}</span>
                       <button
                         onClick={(e) => {
                           e.stopPropagation();
                           handleCardClick();
                         }}
                         className="text-blue-500 hover:text-blue-700 transition-colors font-medium"
                       >
                         开始阅读 →
                       </button>
                     </div>
                   </div>
                 </article>
               );
             })}
          </div>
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