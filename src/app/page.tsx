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
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex flex-col">
              <label htmlFor="source" className="text-sm font-medium text-gray-700 mb-2">
                新闻源
              </label>
              <select
                id="source"
                value={selectedSource}
                onChange={(e) => {
                  setSelectedSource(e.target.value);
                  const newSource = RSS_SOURCES.find(s => s.id === e.target.value);
                  if (newSource && newSource.categories.length > 0) {
                    setSelectedCategory(newSource.categories[0].id);
                  }
                }}
                className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {RSS_SOURCES.map(source => (
                  <option key={source.id} value={source.id}>
                    {source.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col">
              <label htmlFor="category" className="text-sm font-medium text-gray-700 mb-2">
                分类
              </label>
              <select
                id="category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {currentSource?.categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <RSSNewsList source={selectedSource} category={selectedCategory} />
      </main>
    </div>
  );
}
