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

// HTML段落提取函数
function extractHTMLSegments(htmlContent: string): Array<{html: string, text: string}> {
  // 按HTML段落标签分割
  const paragraphRegex = /<p[^>]*>[\s\S]*?<\/p>/g;
  const paragraphs = htmlContent.match(paragraphRegex) || [];
  
  if (paragraphs.length > 0) {
    return paragraphs.map(p => ({
      html: p,
      text: p.replace(/<[^>]*>/g, '').trim()
    })).filter(segment => segment.text.length > 0);
  }
  
  // 如果没有p标签，按换行符分割并保留格式
  const lines = htmlContent.split(/\n+/).filter(line => line.trim().length > 0);
  return lines.map(line => ({
    html: line.includes('<') ? line : `<p>${line}</p>`,
    text: line.replace(/<[^>]*>/g, '').trim()
  })).filter(segment => segment.text.length > 0);
}

export default function NewsPage() {
  const params = useParams();
  const newsId = params.id as string;
  const [newsContent, setNewsContent] = useState<NewsContent | null>(null);
  const [translatedContent, setTranslatedContent] = useState<string | null>(null);
  const [originalLines, setOriginalLines] = useState<string[]>([]);
  const [translatedLines, setTranslatedLines] = useState<string[]>([]);
  const [originalSegments, setOriginalSegments] = useState<Array<{html: string, text: string}>>([]);
  const [translatedSegments, setTranslatedSegments] = useState<Array<{originalHtml: string, translatedHtml: string, translatedText: string}>>([]);
  const [loading, setLoading] = useState(true);
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTranslation, setShowTranslation] = useState(false);
  const [browserTranslating, setBrowserTranslating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedWord, setSelectedWord] = useState<VocabularyItem | null>(null);
  const [showGrammar, setShowGrammar] = useState(false);
  const [grammarPoints, setGrammarPoints] = useState<GrammarPoint[]>([]);
  const [loadingGrammar, setLoadingGrammar] = useState(false);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
  const [audioSegments, setAudioSegments] = useState<any[]>([]);
  const [isSegmentedPlayback, setIsSegmentedPlayback] = useState(false);

  useEffect(() => {
    if (newsId) {
      fetchNewsContent();
    }
  }, [newsId]);

  useEffect(() => {
    // 清理音频播放
    return () => {
      if (audioElement) {
        audioElement.pause();
        audioElement.src = '';
      }
    };
  }, [audioElement]);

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
      
      // 处理原文内容，按行分割
      const cleanedContent = data.content.replace(/<[^>]*>/g, '').trim();
      const lines = cleanedContent.split(/\n+/).filter((line: string) => line.trim().length > 0);
      setOriginalLines(lines);
      
      // 处理HTML段落
      const htmlSegments = extractHTMLSegments(data.content);
      setOriginalSegments(htmlSegments);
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

  // 浏览器翻译功能
  const translateWithBrowser = async (text: string): Promise<string> => {
    try {
      // 检查浏览器是否支持翻译API
      if ('translation' in window && 'createTranslator' in (window as any).translation) {
        const translator = await (window as any).translation.createTranslator({
          sourceLanguage: 'ja',
          targetLanguage: 'zh'
        });
        const result = await translator.translate(text);
        return `[浏览器翻译] ${result}`;
      }
      
      // 检查是否支持Chrome的内置翻译
      if ('chrome' in window && 'runtime' in (window as any).chrome) {
        // 尝试触发Chrome的翻译功能
        const translateElement = document.createElement('div');
        translateElement.innerHTML = text;
        translateElement.lang = 'ja';
        document.body.appendChild(translateElement);
        
        // 模拟右键翻译
        const event = new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          view: window
        });
        translateElement.dispatchEvent(event);
        
        setTimeout(() => {
          document.body.removeChild(translateElement);
        }, 100);
        
        return `[浏览器翻译提示] 请右键点击文本选择"翻译为中文"，或使用浏览器的翻译功能`;
      }
      
      // 提供手动翻译指导
      return `[浏览器翻译指导] 请选择文本后右键选择"翻译"，或在浏览器地址栏右侧点击翻译图标将整个页面翻译为中文`;
    } catch (error) {
      console.error('Browser translation error:', error);
      return `[浏览器翻译指导] 请选择文本后右键选择"翻译"，或在浏览器地址栏右侧点击翻译图标将整个页面翻译为中文`;
    }
  };

  // AI翻译功能
  const translateContent = async () => {
    if (!newsContent || translating) return;
    
    try {
      setTranslating(true);
      
      // 确保原文内容已经处理
      if (originalSegments.length === 0 && originalLines.length === 0) {
        // 重新处理原文内容
        const cleanedContent = newsContent.content.replace(/<[^>]*>/g, '').trim();
        const lines = cleanedContent.split(/\n+/).filter((line: string) => line.trim().length > 0);
        setOriginalLines(lines);
        
        const htmlSegments = extractHTMLSegments(newsContent.content);
        setOriginalSegments(htmlSegments);
      }
      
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
      
      const data = await response.json();
      
      if (response.ok) {
        if (data.useBrowserTranslation) {
          // 使用浏览器翻译作为保底
          const browserResult = await translateWithBrowser(newsContent.content);
          setTranslatedContent(browserResult);
          // 简单按行分割浏览器翻译结果
          const browserLinesArray = browserResult.split(/\n+/).filter((line: string) => line.trim().length > 0);
          setTranslatedLines(browserLinesArray);
        } else {
          setTranslatedContent(data.translatedText);
          // 处理结构化翻译结果
          if (data.segments && data.segments.length > 0) {
            setTranslatedSegments(data.segments);
            const translatedLinesArray = data.segments.map((seg: any) => seg.translatedText).filter((text: string) => text.trim().length > 0);
            setTranslatedLines(translatedLinesArray);
          } else {
            // 按行分割翻译结果
            const translatedLinesArray = data.translatedText.split(/\n+/).filter((line: string) => line.trim().length > 0);
            setTranslatedLines(translatedLinesArray);
          }
        }
      } else if (data.translatedText) {
        // 处理降级翻译的情况
        setTranslatedContent(data.translatedText);
        if (data.segments && data.segments.length > 0) {
          setTranslatedSegments(data.segments);
          const translatedLinesArray = data.segments.map((seg: any) => seg.translatedText).filter((text: string) => text.trim().length > 0);
          setTranslatedLines(translatedLinesArray);
        } else {
          const translatedLinesArray = data.translatedText.split(/\n+/).filter((line: string) => line.trim().length > 0);
          setTranslatedLines(translatedLinesArray);
        }
      } else {
        // 最终降级到浏览器翻译
        const browserResult = await translateWithBrowser(newsContent.content);
        setTranslatedContent(browserResult);
        const browserLinesArray = browserResult.split(/\n+/).filter((line: string) => line.trim().length > 0);
        setTranslatedLines(browserLinesArray);
      }
    } catch (err) {
      console.error('Translation error:', err);
      // 尝试浏览器翻译作为最后手段
      try {
        const browserResult = await translateWithBrowser(newsContent.content);
        setTranslatedContent(browserResult);
      } catch (browserErr) {
        setTranslatedContent('翻译服务暂时不可用，请稍后重试。');
      }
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

  // 直接使用浏览器翻译
  const useBrowserTranslation = async () => {
    if (!newsContent || browserTranslating) return;
    
    try {
      setBrowserTranslating(true);
      const browserResult = await translateWithBrowser(newsContent.content);
      setTranslatedContent(browserResult);
      setShowTranslation(true);
    } catch (error) {
      console.error('Browser translation error:', error);
      setTranslatedContent('浏览器翻译失败，请稍后重试。');
    } finally {
      setBrowserTranslating(false);
    }
  };

  const toggleAudio = async () => {
    if (!newsContent) return;

    if (isPlaying) {
      // 停止播放
      if (audioElement) {
        if ('speechSynthesis' in window && speechSynthesis.speaking) {
          speechSynthesis.cancel();
        } else {
          audioElement.pause();
        }
        setIsPlaying(false);
      }
    } else {
      // 开始播放
      await startSegmentedPlayback();
    }
  };

  const startSegmentedPlayback = async () => {
    if (!newsContent) return;
    
    try {
      setIsGeneratingAudio(true);
      setCurrentSegmentIndex(0);
      
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: newsContent.content,
          language: 'ja-JP',
          rate: 0.9,
          pitch: 1.0,
          segmented: true
        }),
      });

      if (!response.ok) {
        throw new Error('TTS generation failed');
      }

      const data = await response.json();
      
      if (data.useBrowserTTS && data.segments) {
        // 使用浏览器TTS分段播放
        setAudioSegments(data.segments);
        setIsSegmentedPlayback(true);
        await playBrowserTTSSegment(data.segments, 0);
      } else if (data.segments) {
        // 使用Azure TTS分段播放
        setAudioSegments(data.segments);
        setIsSegmentedPlayback(true);
        await playAzureTTSSegment(data.segments, 0);
      } else {
        // 降级到单段播放
        await playSingleAudio(newsContent.content, 'ja-JP');
      }
    } catch (error) {
      console.error('TTS error:', error);
      setIsPlaying(false);
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const playBrowserTTSSegment = async (segments: string[], index: number) => {
    if (index >= segments.length) {
      setIsPlaying(false);
      setIsSegmentedPlayback(false);
      return;
    }

    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(segments[index]);
      utterance.lang = 'ja-JP';
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      
      utterance.onstart = () => {
        setIsPlaying(true);
        setCurrentSegmentIndex(index);
      };
      utterance.onend = () => {
        // 播放下一段
        setTimeout(() => playBrowserTTSSegment(segments, index + 1), 500);
      };
      utterance.onerror = () => {
        setIsPlaying(false);
        setIsSegmentedPlayback(false);
        console.error('Browser TTS error');
      };
      
      speechSynthesis.speak(utterance);
      setAudioElement({ pause: () => speechSynthesis.cancel() } as HTMLAudioElement);
    }
  };

  const playAzureTTSSegment = async (segments: any[], index: number) => {
    if (index >= segments.length) {
      setIsPlaying(false);
      setIsSegmentedPlayback(false);
      return;
    }

    const segment = segments[index];
    if (segment.error) {
      // 跳过错误的段落
      setTimeout(() => playAzureTTSSegment(segments, index + 1), 100);
      return;
    }

    try {
      const audioBlob = new Blob(
        [Uint8Array.from(atob(segment.audioData), c => c.charCodeAt(0))],
        { type: 'audio/mpeg' }
      );
      const audioUrl = URL.createObjectURL(audioBlob);
      
      const audio = new Audio(audioUrl);
      audio.onplay = () => {
        setIsPlaying(true);
        setCurrentSegmentIndex(index);
      };
      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        // 播放下一段
        setTimeout(() => playAzureTTSSegment(segments, index + 1), 500);
      };
      audio.onerror = () => {
        setIsPlaying(false);
        setIsSegmentedPlayback(false);
        URL.revokeObjectURL(audioUrl);
        console.error('Audio playback error');
      };
      
      setAudioElement(audio);
      await audio.play();
    } catch (error) {
      console.error('Segment playback error:', error);
      // 跳过错误的段落
      setTimeout(() => playAzureTTSSegment(segments, index + 1), 100);
    }
  };

  const playSingleAudio = async (text: string, language: string) => {
    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        language,
        rate: 0.9,
        pitch: 1.0,
        segmented: false
      }),
    });

    const data = await response.json();
    
    if (data.useBrowserTTS) {
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = language;
        utterance.rate = 0.9;
        utterance.pitch = 1.0;
        
        utterance.onstart = () => setIsPlaying(true);
        utterance.onend = () => setIsPlaying(false);
        utterance.onerror = () => {
          setIsPlaying(false);
          console.error('Browser TTS error');
        };
        
        speechSynthesis.speak(utterance);
        setAudioElement({ pause: () => speechSynthesis.cancel() } as HTMLAudioElement);
      }
    } else {
      const audioBlob = new Blob(
        [Uint8Array.from(atob(data.audioData), c => c.charCodeAt(0))],
        { type: 'audio/mpeg' }
      );
      const audioUrl = URL.createObjectURL(audioBlob);
      
      const audio = new Audio(audioUrl);
      audio.onplay = () => setIsPlaying(true);
      audio.onended = () => {
        setIsPlaying(false);
        URL.revokeObjectURL(audioUrl);
      };
      audio.onerror = () => {
        setIsPlaying(false);
        URL.revokeObjectURL(audioUrl);
        console.error('Audio playback error');
      };
      
      setAudioElement(audio);
      await audio.play();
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
                onClick={useBrowserTranslation}
                disabled={browserTranslating}
                className="px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed bg-orange-200 text-orange-700 hover:bg-orange-300"
              >
                {browserTranslating ? '翻译中...' : '🌐 浏览器翻译'}
              </button>
              <button
                onClick={toggleAudio}
                disabled={isGeneratingAudio}
                className={`px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  isPlaying 
                    ? 'bg-green-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {isGeneratingAudio ? '🔄 生成中...' : isPlaying ? '⏸️ 暂停' : '▶️ 播放'}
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
            {newsContent && (
              <>
                <h1 className="text-3xl font-bold text-gray-900 mb-6">
                  {newsContent.title}
                </h1>
                
                {showTranslation ? (
                  // 左右两栏布局：原文和翻译
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* 原文栏 */}
                    <div className="bg-white rounded-lg shadow-sm p-6">
                      <h2 className="text-lg font-semibold text-gray-900 mb-4 border-b pb-2">原文</h2>
                      <div className="space-y-4">
                        {originalSegments.length > 0 ? (
                          originalSegments.map((segment, index) => (
                            <div 
                              key={`original-segment-${index}`}
                              className={`text-gray-800 leading-relaxed cursor-pointer hover:bg-gray-50 p-2 rounded transition-colors duration-300 ${
                                isSegmentedPlayback && currentSegmentIndex === index 
                                  ? 'bg-blue-100 border-l-4 border-blue-500 pl-4 py-2' 
                                  : ''
                              }`}
                              onClick={(e) => {
                                const selection = window.getSelection();
                                const selectedText = selection?.toString().trim();
                                if (selectedText) {
                                  handleWordClick(selectedText);
                                }
                              }}
                              dangerouslySetInnerHTML={{ __html: segment.html }}
                            />
                          ))
                        ) : (
                          originalLines.map((line, index) => (
                            <div 
                              key={`original-${index}`}
                              className={`text-gray-800 leading-relaxed cursor-pointer hover:bg-gray-50 p-2 rounded transition-colors duration-300 ${
                                isSegmentedPlayback && currentSegmentIndex === index 
                                  ? 'bg-blue-100 border-l-4 border-blue-500 pl-4 py-2' 
                                  : ''
                              }`}
                              onClick={(e) => {
                                const selection = window.getSelection();
                                const selectedText = selection?.toString().trim();
                                if (selectedText) {
                                  handleWordClick(selectedText);
                                }
                              }}
                            >
                              {line}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                    
                    {/* 翻译栏 */}
                    <div className="bg-white rounded-lg shadow-sm p-6">
                      <h2 className="text-lg font-semibold text-gray-900 mb-4 border-b pb-2">中文翻译</h2>
                      <div className="space-y-4">
                        {translatedSegments.length > 0 ? (
                          translatedSegments.map((segment, index) => (
                            <div 
                              key={`translated-segment-${index}`}
                              className="text-gray-800 leading-relaxed p-2 rounded bg-blue-50"
                              dangerouslySetInnerHTML={{ __html: segment.translatedHtml }}
                            />
                          ))
                        ) : translatedLines.length > 0 ? (
                          translatedLines.map((line, index) => (
                            <div 
                              key={`translated-${index}`}
                              className="text-gray-800 leading-relaxed p-2 rounded bg-blue-50"
                            >
                              {line}
                            </div>
                          ))
                        ) : (
                          <div className="text-gray-500 italic">翻译内容加载中...</div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  // 单栏显示原文
                  <article className="bg-white rounded-lg shadow-sm p-8">
                    <div className="prose max-w-none">
                      <div 
                        className={`text-gray-800 leading-relaxed text-lg cursor-pointer whitespace-pre-wrap transition-colors duration-300 ${
                          isSegmentedPlayback && currentSegmentIndex === 0 
                            ? 'bg-blue-100 border-l-4 border-blue-500 pl-4 py-2' 
                            : ''
                        }`}
                        onClick={(e) => {
                          const selection = window.getSelection();
                          const selectedText = selection?.toString().trim();
                          if (selectedText) {
                            handleWordClick(selectedText);
                          }
                        }}
                      >
                        {newsContent.content.replace(/<[^>]*>/g, '')}
                      </div>
                    </div>
                  </article>
                )}
                
                <div className="mt-8 pt-6 border-t border-gray-200 bg-white rounded-lg shadow-sm p-6">
                  <p className="text-sm text-gray-500">
                    原文链接: <a href={newsContent.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">{newsContent.url}</a>
                  </p>
                  <p className="text-sm text-gray-500 mt-2">
                    提取时间: {new Date(newsContent.extractedAt).toLocaleString('zh-CN')}
                  </p>
                </div>
              </>
            )}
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