'use client';

import { useState } from 'react';
import RSSNewsList from '@/components/RSSNewsList';
import AIAnalysis from '@/components/AIAnalysis';
import { RSSItem } from '@/lib/rss';

export default function Home() {
  const [selectedItem, setSelectedItem] = useState<RSSItem | null>(null);

  const handleItemClick = (item: RSSItem) => {
    setSelectedItem(item);
  };

  const handleCloseAnalysis = () => {
    setSelectedItem(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">
                📰 日本語ニュース学習ツール
              </h1>
            </div>
            <div className="text-sm text-gray-500">
              AI powered Japanese learning assistant
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="mb-6">
            <h2 className="text-lg font-medium text-gray-900 mb-2">
              最新の日本語ニュース
            </h2>
            <p className="text-sm text-gray-600">
              ニュース記事をクリックしてAI学習アシスタントを使用できます
            </p>
          </div>
          
          <RSSNewsList onItemClick={handleItemClick} />
        </div>
      </main>

      {/* AI Analysis Modal */}
      {selectedItem && (
        <AIAnalysis 
          item={selectedItem} 
          onClose={handleCloseAnalysis} 
        />
      )}
    </div>
  );
}
