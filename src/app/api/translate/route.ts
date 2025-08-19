import { NextRequest, NextResponse } from 'next/server';
import { ApiErrorHandler, globalErrorHandler, logError } from '@/lib/error-handler';
import { translationCache, CacheKeys } from '@/lib/cache';
import { splitIntoHTMLSegments, cleanText } from '@/lib/text-segmentation';

// GLM-4-Flash API配置
const GLM_API_KEY = process.env.GLM_API_KEY;
const GLM_BASE_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
const MODEL = 'glm-4-flash';

// KV存储模拟（实际项目中应使用Redis或其他KV存储）
class KVStore {
  private static instance: KVStore;
  private store = new Map<string, { value: any; timestamp: number; ttl: number }>();

  static getInstance(): KVStore {
    if (!KVStore.instance) {
      KVStore.instance = new KVStore();
    }
    return KVStore.instance;
  }

  async set(key: string, value: any, ttlSeconds: number = 3600): Promise<void> {
    this.store.set(key, {
      value,
      timestamp: Date.now(),
      ttl: ttlSeconds * 1000
    });
  }

  async get(key: string): Promise<any | null> {
    const item = this.store.get(key);
    if (!item) return null;

    if (Date.now() - item.timestamp > item.ttl) {
      this.store.delete(key);
      return null;
    }

    return item.value;
  }

  async has(key: string): Promise<boolean> {
    const item = this.store.get(key);
    if (!item) return false;

    if (Date.now() - item.timestamp > item.ttl) {
      this.store.delete(key);
      return false;
    }

    return true;
  }
}

const kvStore = KVStore.getInstance();



// 并发翻译HTML段落
async function translateHTMLSegmentsConcurrently(
  segments: Array<{html: string, text: string}>,
  targetLang: string,
  context?: string
): Promise<Array<{originalHtml: string, translatedHtml: string, translatedText: string}>> {
  const translationPromises = segments.map(async (segment, index) => {
    try {
      const translatedText = await translateWithGLM(segment.text, targetLang, context);
      // 保持原始HTML结构，只替换文本内容
      const translatedHtml = segment.html.replace(/>([^<]+)</g, (match, textContent) => {
        const trimmed = textContent.trim();
        return trimmed ? `>${translatedText}<` : match;
      });
      return { 
        index, 
        originalHtml: segment.html,
        translatedHtml: translatedHtml,
        translatedText: translatedText
      };
    } catch (error) {
      console.error(`Translation failed for paragraph ${index}:`, error);
      return { 
        index, 
        originalHtml: segment.html,
        translatedHtml: segment.html,
        translatedText: segment.text
      };
    }
  });

  const results = await Promise.all(translationPromises);
  
  // 按原始顺序排序并返回翻译结果
  return results
    .sort((a, b) => a.index - b.index);
}

interface TranslationRequest {
  text: string;
  targetLang?: string;
  sourceContext?: string;
}

export async function POST(request: NextRequest) {
  let requestData: TranslationRequest = {} as TranslationRequest;
  
  try {
    requestData = await request.json();
    const text = requestData.text;
    const targetLang = requestData.targetLang || 'zh';
    const sourceContext = requestData.sourceContext;
    
    if (!text) {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      );
    }

    if (!GLM_API_KEY) {
      // 直接返回浏览器翻译指令
      return NextResponse.json({
        originalText: text,
        translatedText: null,
        targetLanguage: targetLang,
        translatedAt: new Date().toISOString(),
        method: 'browser_fallback',
        useBrowserTranslation: true,
        warning: 'Translation service not configured, use browser translation'
      });
    }

    // 检查KV缓存（使用原始HTML内容作为缓存键）
    const kvCacheKey = `translation:${Buffer.from(text).toString('base64').slice(0, 50)}:${targetLang}`;
    const kvCachedResult = await kvStore.get(kvCacheKey);
    
    if (kvCachedResult) {
      return NextResponse.json({
        ...kvCachedResult,
        cached: true,
        source: 'kv_cache'
      });
    }

    // 检查本地缓存
    const cacheKey = CacheKeys.translation(text, targetLang);
    const cachedResult = translationCache.get(cacheKey);
    
    if (cachedResult) {
      return NextResponse.json({
        ...cachedResult,
        cached: true
      });
    }

    // 分割HTML段落
    const segments = splitIntoHTMLSegments(text);
    
    // 使用断路器和重试机制
    const result = await globalErrorHandler.translationCircuitBreaker.execute(async () => {
      return await ApiErrorHandler.withRetry(
        async () => {
          let translationResults: Array<{originalHtml: string, translatedHtml: string, translatedText: string}>;
          
          if (segments.length > 1) {
            // 多段落并发翻译
            translationResults = await translateHTMLSegmentsConcurrently(
              segments,
              targetLang,
              sourceContext
            );
          } else if (segments.length === 1) {
            // 单段落翻译
            const segment = segments[0];
            try {
              const translatedText = await translateWithGLM(segment.text, targetLang, sourceContext);
              const translatedHtml = segment.html.replace(/>([^<]+)</g, (match, textContent) => {
                const trimmed = textContent.trim();
                return trimmed ? `>${translatedText}<` : match;
              });
              translationResults = [{
                originalHtml: segment.html,
                translatedHtml: translatedHtml,
                translatedText: translatedText
              }];
            } catch (error) {
              console.error('Translation failed:', error);
              translationResults = [{
                originalHtml: segment.html,
                translatedHtml: segment.html,
                translatedText: segment.text
              }];
            }
          } else {
            // 没有有效段落
            translationResults = [];
          }
          
          const translationResult = {
            originalText: text.replace(/<[^>]*>/g, '').trim(),
            translatedText: translationResults.map(r => r.translatedText).join('\n\n'),
            originalHtml: text,
            translatedHtml: translationResults.map(r => r.translatedHtml).join('\n\n'),
            segments: translationResults,
            targetLanguage: targetLang,
            translatedAt: new Date().toISOString(),
            method: 'glm-4-flash',
            segmentCount: segments.length
          };

          // 缓存到KV存储（1小时）
          await kvStore.set(kvCacheKey, translationResult, 3600);
          
          // 缓存到本地（10分钟）
          translationCache.set(cacheKey, translationResult, 600000);

          return translationResult;
        },
        {
          maxAttempts: 3,
          delay: 1000,
          backoffMultiplier: 2
        }
      );
    });

    return NextResponse.json(result);
    
  } catch (error) {
    logError('Translation API', error, { requestData });
    
    // 降级到简单翻译
    if (requestData.text && requestData.targetLang) {
      try {
        const fallbackResult = await fallbackTranslation(requestData.text, requestData.targetLang);
        
        return NextResponse.json({
          originalText: requestData.text,
          translatedText: fallbackResult,
          targetLanguage: requestData.targetLang,
          translatedAt: new Date().toISOString(),
          method: 'fallback',
          warning: 'Used fallback translation due to API error'
        });
      } catch (fallbackError) {
        logError('Fallback Translation', fallbackError, { requestData });
        
        // 最终降级：返回浏览器翻译指令
        return NextResponse.json({
          originalText: requestData.text,
          translatedText: null,
          targetLanguage: requestData.targetLang,
          translatedAt: new Date().toISOString(),
          method: 'browser_fallback',
          useBrowserTranslation: true,
          warning: 'All translation services failed, use browser translation'
        });
      }
    }
    
    return NextResponse.json(
      { error: 'Translation failed' },
      { status: 500 }
    );
  }
}

async function translateWithGLM(text: string, targetLang: string, context?: string): Promise<string> {
  const targetLanguageMap: { [key: string]: string } = {
    'zh': '中文',
    'zh-CN': '简体中文',
    'zh-TW': '繁体中文',
    'en': '英文',
    'ja': '日文',
    'ko': '韩文'
  };

  const targetLanguageName = targetLanguageMap[targetLang] || '中文';
  
  let systemPrompt = `你是一个专业的翻译专家，擅长日语到${targetLanguageName}的翻译。请遵循以下原则：

1. 准确传达原文含义，保持语境和语调
2. 使用自然流畅的${targetLanguageName}表达
3. 保留专有名词和人名的准确性
4. 对于新闻内容，保持客观性和准确性
5. 如遇到专业术语，优先使用标准译名
6. 保持原文的段落结构和换行

请直接返回翻译结果，不要添加任何解释或标注。`;

  if (context) {
    systemPrompt += `\n\n上下文信息：${context}`;
  }

  const response = await fetch(GLM_BASE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GLM_API_KEY}`
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: text
        }
      ],
      temperature: 0.3,
      max_tokens: Math.min(4000, text.length * 3),
      top_p: 0.9
    })
  });

  if (!response.ok) {
    throw new Error(`GLM API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const translatedText = data.choices?.[0]?.message?.content;
  
  if (!translatedText) {
    throw new Error('Empty translation response from GLM');
  }

  return translatedText.trim();
}

// 降级翻译函数
async function fallbackTranslation(text: string, targetLang: string): Promise<string> {
  // 扩展的字符替换和基础翻译逻辑
  const commonTranslations: { [key: string]: string } = {
    // 基础词汇
    '新聞': '新闻',
    '記事': '文章',
    '政府': '政府',
    '経済': '经济',
    '社会': '社会',
    '国際': '国际',
    '企業': '企业',
    '技術': '技术',
    '開発': '开发',
    '発表': '发表',
    '会社': '公司',
    '市場': '市场',
    '製品': '产品',
    'サービス': '服务',
    'システム': '系统',
    // 新增常用词汇
    '今日': '今天',
    '明日': '明天',
    '昨日': '昨天',
    '時間': '时间',
    '場所': '地点',
    '人々': '人们',
    '問題': '问题',
    '解決': '解决',
    '重要': '重要',
    '必要': '必要',
    '可能': '可能',
    '不可能': '不可能',
    '成功': '成功',
    '失敗': '失败',
    '安全': '安全',
    '危険': '危险',
    '健康': '健康',
    '病気': '疾病',
    '医療': '医疗',
    '教育': '教育',
    '学校': '学校',
    '学生': '学生',
    '先生': '老师',
    '研究': '研究',
    '調査': '调查',
    '報告': '报告',
    '結果': '结果',
    '効果': '效果',
    '影響': '影响',
    '変化': '变化',
    '増加': '增加',
    '減少': '减少',
    '改善': '改善',
    '悪化': '恶化'
  };

  let result = text;
  for (const [japanese, chinese] of Object.entries(commonTranslations)) {
    result = result.replace(new RegExp(japanese, 'g'), chinese);
  }

  return `[基础翻译] ${result}`;
}