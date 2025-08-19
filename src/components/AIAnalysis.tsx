'use client';

import { useState } from 'react';
import { RSSItem, VocabularyItem, GrammarItem } from '@/lib/rss';
import { analyzeText, extractContent } from '@/lib/rss';

interface AIAnalysisProps {
  item: RSSItem;
  onClose: () => void;
}

export default function AIAnalysis({ item, onClose }: AIAnalysisProps) {
  const [activeTab, setActiveTab] = useState<'translate' | 'vocabulary' | 'grammar'>('translate');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{
    translate?: string;
    vocabulary?: VocabularyItem[];
    grammar?: GrammarItem[];
  }>({});
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async (type: 'translate' | 'vocabulary' | 'grammar') => {
    if (results[type]) {
      setActiveTab(type);
      return;
    }

    setLoading(true);
    setError(null);
    setActiveTab(type);

    try {
      // 首先尝试提取完整内容
      let text = `${item.title}\n\n${item.description}`;
      
      try {
        const fullContent = await extractContent(item.link);
        if (fullContent && fullContent.length > text.length) {
          text = `${item.title}\n\n${fullContent}`;
        }
      } catch (extractError) {
        console.warn('Failed to extract full content, using RSS description:', extractError);
        // 继续使用RSS描述
      }
      
      const result = await analyzeText(text, type);
      setResults(prev => ({ ...prev, [type]: result }));
    } catch (err) {
      setError(err instanceof Error ? err.message : '分析に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const renderTranslation = () => {
    if (loading && activeTab === 'translate') {
      return <div className="animate-pulse bg-gray-200 h-20 rounded"></div>;
    }

    if (results.translate) {
      return (
        <div className="bg-blue-50 p-4 rounded-lg">
          <h4 className="font-semibold text-blue-900 mb-2">日本語翻訳</h4>
          <p className="text-blue-800">{results.translate}</p>
        </div>
      );
    }

    return (
      <div className="text-center py-8 text-gray-500">
        翻訳ボタンをクリックして分析を開始してください
      </div>
    );
  };

  const renderVocabulary = () => {
    if (loading && activeTab === 'vocabulary') {
      return <div className="animate-pulse bg-gray-200 h-40 rounded"></div>;
    }

    if (results.vocabulary && results.vocabulary.length > 0) {
      return (
        <div className="space-y-3">
          {results.vocabulary.map((vocab, index) => (
            <div key={index} className="bg-green-50 p-3 rounded-lg border border-green-200">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-green-900">{vocab.word}</span>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  vocab.level === 'N1' ? 'bg-red-100 text-red-800' :
                  vocab.level === 'N2' ? 'bg-orange-100 text-orange-800' :
                  vocab.level === 'N3' ? 'bg-yellow-100 text-yellow-800' :
                  vocab.level === 'N4' ? 'bg-blue-100 text-blue-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {vocab.level}
                </span>
              </div>
              <div className="text-sm text-green-700 mb-1">{vocab.reading}</div>
              <div className="text-sm text-green-800">{vocab.meaning}</div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="text-center py-8 text-gray-500">
        語彙分析ボタンをクリックして分析を開始してください
      </div>
    );
  };

  const renderGrammar = () => {
    if (loading && activeTab === 'grammar') {
      return <div className="animate-pulse bg-gray-200 h-40 rounded"></div>;
    }

    if (results.grammar && results.grammar.length > 0) {
      return (
        <div className="space-y-4">
          {results.grammar.map((grammar, index) => (
            <div key={index} className="bg-purple-50 p-4 rounded-lg border border-purple-200">
              <div className="font-bold text-purple-900 mb-2">{grammar.pattern}</div>
              <div className="text-sm text-purple-700 mb-2">{grammar.explanation}</div>
              <div className="text-sm text-purple-600 bg-purple-100 p-2 rounded">
                例: {grammar.example}
              </div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="text-center py-8 text-gray-500">
        文法分析ボタンをクリックして分析を開始してください
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">AI学習アシスタント</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              ✕
            </button>
          </div>
          <div className="mt-2">
            <h3 className="font-semibold text-gray-800 line-clamp-2">{item.title}</h3>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => handleAnalyze('translate')}
            className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
              activeTab === 'translate'
                ? 'border-b-2 border-blue-500 text-blue-600 bg-blue-50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            🌐 翻訳
          </button>
          <button
            onClick={() => handleAnalyze('vocabulary')}
            className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
              activeTab === 'vocabulary'
                ? 'border-b-2 border-green-500 text-green-600 bg-green-50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            📚 語彙
          </button>
          <button
            onClick={() => handleAnalyze('grammar')}
            className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
              activeTab === 'grammar'
                ? 'border-b-2 border-purple-500 text-purple-600 bg-purple-50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            📝 文法
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto max-h-[60vh]">
          {/* Original Text */}
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-semibold text-gray-900 mb-2">元のテキスト</h4>
            <div className="text-sm text-gray-700">
              <div className="font-medium mb-1">{item.title}</div>
              <div>{item.description}</div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-4 bg-red-100 border border-red-300 text-red-700 rounded-lg">
              {error}
            </div>
          )}

          {/* Analysis Results */}
          {activeTab === 'translate' && renderTranslation()}
          {activeTab === 'vocabulary' && renderVocabulary()}
          {activeTab === 'grammar' && renderGrammar()}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-500">
              AI分析により生成された学習コンテンツです
            </div>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              閉じる
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}