'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { frontendCache, generateContentCacheKey } from '@/lib/cache';

interface NewsContent {
  title: string;
  content: string;
  url: string;
  extractedAt: string;
}

interface TranslationResult {
  originalText: string;
  translatedText: string;
  targetLanguage: string;
  translatedAt: string;
}

interface VocabularyItem {
  word: string;
  reading: string;
  meaning: string;
  partOfSpeech: string;
  examples: string[];
}

interface GrammarPoint {
  id: string;
  pattern: string;
  explanation: string;
  example: string;
  translation: string;
  level: string;
}

export default function NewsPage() {
  const params = useParams();
  const newsId = params.id as string;
  const [newsContent, setNewsContent] = useState<NewsContent | null>(null);
  const [translatedContent, setTranslatedContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTranslation, setShowTranslation] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedWord, setSelectedWord] = useState<VocabularyItem | null>(null);
  const [showGrammar, setShowGrammar] = useState(false);
  const [grammarPoints, setGrammarPoints] = useState<GrammarPoint[]>([]);
  const [loadingGrammar, setLoadingGrammar] = useState(false);
  const [speechSynthesis, setSpeechSynthesis] = useState<SpeechSynthesis | null>(null);
  const [currentUtterance, setCurrentUtterance] = useState<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (newsId) {
      fetchNewsContent();
    }
    // 初始化语音合成
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setSpeechSynthesis(window.speechSynthesis);
    }
  }, [newsId]);

  useEffect(() => {
    // 清理语音播放
    return () => {
      if (speechSynthesis && currentUtterance) {
        speechSynthesis.cancel();
      }
    };
  }, [speechSynthesis, currentUtterance]);

  const fetchNewsContent = async () => {
    const cacheKey = generateContentCacheKey(newsId);
    
    // 检查缓存
    const cachedContent = frontendCache.get<NewsContent>(cacheKey);
    if (cachedContent) {
      setNewsContent(cachedContent);
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      const originalUrl = `https://news.yahoo.co.jp/articles/${newsId}`;
      const response = await fetch(`/api/extract?url=${encodeURIComponent(originalUrl)}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch news content');
      }
      
      const data = await response.json();
      
      // 缓存内容
      frontendCache.set(cacheKey, data);
      setNewsContent(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  // 语法分析功能
  const analyzeGrammar = async () => {
    if (!newsContent || loadingGrammar) return;
    
    try {
      setLoadingGrammar(true);
      const response = await fetch('/api/grammar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: newsContent.content }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setGrammarPoints(data.grammarPoints);
      }
    } catch (error) {
      console.error('Grammar analysis error:', error);
    } finally {
      setLoadingGrammar(false);
    }
  };

  // 切换语法注解显示
  const toggleGrammar = async () => {
    if (!showGrammar && grammarPoints.length === 0 && newsContent) {
      await analyzeGrammar();
    }
    setShowGrammar(!showGrammar);
  };

  // AI翻译功能
  const translateContent = async () => {
    if (!newsContent || translating) return;
    
    try {
      setTranslating(true);
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          text: newsContent.content,
          targetLang: 'zh'
        }),
      });
      
      if (!response.ok) {
        throw new Error('Translation failed');
      }
      
      const data: TranslationResult = await response.json();
      setTranslatedContent(data.translatedText);
    } catch (err) {
      console.error('Translation error:', err);
    } finally {
      setTranslating(false);
    }
  };

  const handleWordClick = async (word: string) => {
    try {
      const response = await fetch(`/api/vocabulary?word=${encodeURIComponent(word)}`);
      if (response.ok) {
        const vocabularyData = await response.json();
        setSelectedWord(vocabularyData);
      } else {
        // 如果API调用失败，使用默认数据
        setSelectedWord({
          word: word,
          reading: `[${word}の読み]`,
          meaning: `${word}的含义解释`,
          partOfSpeech: '未知',
          examples: [`${word}を使った例文`]
        });
      }
    } catch (error) {
      console.error('Vocabulary lookup error:', error);
      setSelectedWord({
        word: word,
        reading: `[${word}の読み]`,
        meaning: `${word}的含义解释`,
        partOfSpeech: '未知',
        examples: [`${word}を使った例文`]
      });
    }
  };

  const toggleTranslation = async () => {
    if (!showTranslation && !translatedContent && newsContent) {
      await translateContent();
    }
    setShowTranslation(!showTranslation);
  };

  const toggleAudio = () => {
    if (!speechSynthesis || !newsContent) return;

    if (isPlaying) {
      // 停止播放
      speechSynthesis.cancel();
      setIsPlaying(false);
      setCurrentUtterance(null);
    } else {
      // 开始播放
      const textToSpeak = showTranslation ? translatedContent || newsContent.content : newsContent.content;
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      
      // 设置语音参数
      utterance.lang = showTranslation ? 'zh-CN' : 'ja-JP';
      utterance.rate = 0.8;
      utterance.pitch = 1;
      utterance.volume = 1;
      
      // 设置事件监听器
      utterance.onstart = () => {
        setIsPlaying(true);
      };
      
      utterance.onend = () => {
        setIsPlaying(false);
        setCurrentUtterance(null);
      };
      
      utterance.onerror = () => {
        setIsPlaying(false);
        setCurrentUtterance(null);
        console.error('Speech synthesis error');
      };
      
      setCurrentUtterance(utterance);
      speechSynthesis.speak(utterance);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">正在加载新闻内容...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">加载失败: {error}</p>
          <button 
            onClick={fetchNewsContent}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            重试
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <h1 className="text-2xl font-bold text-gray-900">新闻阅读</h1>
            <div className="flex gap-4">
              <button
                onClick={toggleTranslation}
                disabled={translating}
                className={`px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  showTranslation 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {translating ? '翻译中...' : showTranslation ? '显示原文' : 'AI翻译'}
              </button>
              <button
                onClick={toggleAudio}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  isPlaying 
                    ? 'bg-green-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {isPlaying ? '⏸️ 暂停' : '▶️ 播放'}
              </button>
              <button
                onClick={toggleGrammar}
                disabled={loadingGrammar}
                className={`px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  showGrammar
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {loadingGrammar ? '分析中...' : '📝 语法注解'}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3">
            <article className="bg-white rounded-lg shadow-sm p-8">
              {newsContent && (
                <>
                  <h1 className="text-3xl font-bold text-gray-900 mb-6">
                    {newsContent.title}
                  </h1>
                  <div className="prose max-w-none">
                    {showTranslation ? (
                      <div className="text-gray-800 leading-relaxed text-lg">
                        <p className="text-sm text-gray-500 mb-4">AI翻译内容：</p>
                        <div className="whitespace-pre-wrap">
                          {translatedContent || '翻译内容加载中...'}
                        </div>
                      </div>
                    ) : (
                      <div 
                        className="text-gray-800 leading-relaxed text-lg cursor-pointer"
                        onClick={(e) => {
                          const selection = window.getSelection();
                          const selectedText = selection?.toString().trim();
                          if (selectedText) {
                            handleWordClick(selectedText);
                          }
                        }}
                        dangerouslySetInnerHTML={{ __html: newsContent.content }}
                      />
                    )}
                  </div>
                  <div className="mt-8 pt-6 border-t border-gray-200">
                    <p className="text-sm text-gray-500">
                      原文链接: <a href={newsContent.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">{newsContent.url}</a>
                    </p>
                    <p className="text-sm text-gray-500 mt-2">
                      提取时间: {new Date(newsContent.extractedAt).toLocaleString('zh-CN')}
                    </p>
                  </div>
                </>
              )}
            </article>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">语法注解</h3>
              {selectedWord ? (
                <div>
                  <p className="text-sm text-gray-600 mb-2">选中词汇:</p>
                  <p className="font-medium text-blue-600 mb-4">{selectedWord.word}</p>
                  <div className="text-sm text-gray-700 space-y-2">
                    <div>
                      <span className="font-medium">读音：</span>
                      <span className="text-blue-600">{selectedWord.reading}</span>
                    </div>
                    <div>
                      <span className="font-medium">词性：</span>
                      <span className="text-green-600">{selectedWord.partOfSpeech}</span>
                    </div>
                    <div>
                      <span className="font-medium">含义：</span>
                      <span>{selectedWord.meaning}</span>
                    </div>
                    {selectedWord.examples && selectedWord.examples.length > 0 && (
                      <div>
                        <span className="font-medium">例句：</span>
                        <ul className="mt-1 space-y-1">
                          {selectedWord.examples.map((example, index) => (
                            <li key={index} className="text-xs text-gray-600">
                              • {example}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500">点击文章中的词汇查看语法注解</p>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* 语法注解侧边栏 */}
      {showGrammar && (
        <div className="fixed right-0 top-0 h-full w-80 bg-white shadow-lg z-40 overflow-y-auto">
          <div className="p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">语法注解</h3>
              <button
                onClick={() => setShowGrammar(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <div className="space-y-4">
              {grammarPoints.length > 0 ? (
                grammarPoints.map((point) => (
                  <div key={point.id} className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-800">{point.pattern}</h4>
                      <span className={`px-2 py-1 text-xs rounded ${
                        point.level === 'N5' ? 'bg-green-100 text-green-800' :
                        point.level === 'N4' ? 'bg-blue-100 text-blue-800' :
                        point.level === 'N3' ? 'bg-yellow-100 text-yellow-800' :
                        point.level === 'N2' ? 'bg-orange-100 text-orange-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {point.level}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{point.explanation}</p>
                    <div className="text-xs text-gray-500">
                      <p className="mb-1"><strong>例句：</strong>{point.example}</p>
                      <p><strong>翻译：</strong>{point.translation}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">
                    {loadingGrammar ? '正在分析语法点...' : '暂无语法点分析'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}