'use client';

import { useState } from 'react';
import RSSNewsList from '@/components/RSSNewsList';
import { RSS_SOURCES } from '@/config/rss-sources';

export default function Home() {
  const [selectedSource, setSelectedSource] = useState('yahoo-news');
  const [selectedCategory, setSelectedCategory] = useState('domestic');

  const currentSource = RSS_SOURCES.find(s => s.id === selectedSource);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <h1 className="text-3xl font-bold text-gray-900">日本RSS新闻学习工具</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* RSS来源筛选器 */}
        <div className="bg-white rounded-3xl p-8 mb-8 shadow-lg">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">📡 新闻来源筛选</h2>
          <div className="flex flex-wrap gap-3 justify-center">
            {RSS_SOURCES.map(source => (
              <button
                key={source.id}
                onClick={() => {
                  setSelectedSource(source.id);
                  if (source.categories.length > 0) {
                    setSelectedCategory(source.categories[0].id);
                  }
                }}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${
                  selectedSource === source.id
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg transform -translate-y-1'
                    : 'bg-white text-gray-700 border border-gray-200 hover:shadow-md hover:-translate-y-1'
                }`}
              >
                {source.name}
              </button>
            ))}
          </div>
        </div>

        {/* 分类导航 */}
        <div className="bg-white rounded-3xl p-8 mb-8 shadow-lg">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">📋 新闻分类</h2>
          <div className="flex flex-wrap gap-3 justify-center">
            {currentSource?.categories.map(category => {
              const categoryIcons: { [key: string]: string } = {
                'domestic': '🏛️',
                'world': '🌍',
                'business': '📈',
                'entertainment': '🎭',
                'sports': '⚽',
                'it': '💻',
                'science': '🔬',
                'local': '🏘️'
              };
              
              return (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold transition-all duration-300 ${
                    selectedCategory === category.id
                      ? 'bg-gradient-to-r from-green-400 to-blue-500 text-white shadow-lg transform -translate-y-1'
                      : 'bg-white text-gray-700 border border-gray-200 hover:shadow-md hover:-translate-y-1'
                  }`}
                >
                  <span className="text-lg">{categoryIcons[category.id] || '📰'}</span>
                  <span>{category.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <RSSNewsList source={selectedSource} category={selectedCategory} />
      </main>
    </div>
  );
}
