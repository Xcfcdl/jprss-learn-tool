import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { ApiErrorHandler, globalErrorHandler, logError } from '@/lib/error-handler';
import { grammarCache, CacheKeys } from '@/lib/cache';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
});

const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

interface GrammarPoint {
  id: string;
  pattern: string;
  explanation: string;
  example: string;
  translation: string;
  level: string;
  position?: {
    start: number;
    end: number;
  };
}

interface GrammarRequest {
  text: string;
  analysisType?: 'basic' | 'detailed' | 'beginner';
}

export async function POST(request: NextRequest) {
  let requestData: GrammarRequest = {} as GrammarRequest;
  
  try {
    requestData = await request.json();
    const { text, analysisType = 'basic' } = requestData;
    
    if (!text) {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    
    if (apiKey) {
       // 检查缓存
       const cacheKey = CacheKeys.grammar(text, analysisType);
       const cachedResult = grammarCache.get(cacheKey);
       
       if (cachedResult) {
         return NextResponse.json({
           ...cachedResult,
           cached: true
         });
       }

       // 使用断路器和重试机制
       const result = await globalErrorHandler.grammarCircuitBreaker.execute(async () => {
         return await ApiErrorHandler.withRetry(
           async () => {
             const grammarPoints = await analyzeGrammarWithAI(text, analysisType);
             
             const grammarResult = {
               grammarPoints,
               originalText: text,
               analysisType,
               analyzedAt: new Date().toISOString(),
               method: 'ai'
             };

             // 缓存结果（15分钟）
             grammarCache.set(cacheKey, grammarResult, 900000);

             return grammarResult;
           },
           {
             maxAttempts: 3,
             delay: 1000,
             backoffMultiplier: 2
           }
         );
       });
 
       return NextResponse.json(result);
    } else {
      // 降级到备用分析
      const grammarPoints = await fallbackGrammarAnalysis(text);
      
      return NextResponse.json({
        grammarPoints,
        originalText: text,
        analysisType,
        analyzedAt: new Date().toISOString(),
        method: 'fallback'
      });
    }

  } catch (error) {
    logError('Grammar API', error, { requestData });
    
    // 降级到备用分析
    try {
      const grammarPoints = await fallbackGrammarAnalysis(requestData.text || '');
      
      const status = (error as any).code === 'CIRCUIT_BREAKER_OPEN' ? 503 : 500;
      const warning = (error as any).code === 'CIRCUIT_BREAKER_OPEN' 
        ? 'Grammar analysis service temporarily unavailable' 
        : 'AI analysis failed, using fallback method';
      
      return NextResponse.json({
        grammarPoints,
        originalText: requestData.text || '',
        analysisType: requestData.analysisType || 'basic',
        analyzedAt: new Date().toISOString(),
        method: 'fallback',
        warning
      }, { status });
    } catch (fallbackError) {
      return NextResponse.json(
        { error: 'Grammar analysis failed' },
        { status: 500 }
      );
    }
  }
}

async function analyzeGrammarWithAI(text: string, analysisType: string): Promise<GrammarPoint[]> {
  const systemPrompt = `你是一个专业的日语语法分析专家。请分析给定的日语文本，识别其中的语法结构和语法点。

分析要求：
1. 识别文本中的重要语法结构
2. 提供每个语法点的详细解释
3. 给出相应的例句和中文翻译
4. 标注语法点的JLPT等级（N1-N5）
5. 如果可能，标注语法点在原文中的位置

请以JSON格式返回结果：
{
  "grammarPoints": [
    {
      "id": "唯一标识",
      "pattern": "语法模式",
      "explanation": "语法解释",
      "example": "例句",
      "translation": "中文翻译",
      "level": "JLPT等级",
      "position": {"start": 起始位置, "end": 结束位置}
    }
  ]
}`;

  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: 'system',
        content: systemPrompt
      },
      {
        role: 'user',
        content: `请分析以下日语文本的语法结构：\n\n${text}`
      }
    ],
    temperature: 0.2,
    max_tokens: 2000
  });

  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error('Empty grammar analysis response');
  }

  try {
    const parsed = JSON.parse(content);
    return parsed.grammarPoints || [];
  } catch (parseError) {
    console.error('Failed to parse AI grammar response:', parseError);
    return await fallbackGrammarAnalysis(text);
  }
}

async function fallbackGrammarAnalysis(text: string): Promise<GrammarPoint[]> {
  // 基于规则的语法分析
  const grammarPatterns = [
    {
      id: '1',
      pattern: 'ている',
      explanation: '进行时态，表示动作正在进行或状态持续',
      example: '雨が降っている',
      translation: '正在下雨',
      level: 'N4'
    },
    {
      id: '2',
      pattern: 'ことができる',
      explanation: '表示能力或可能性',
      example: '日本語を話すことができる',
      translation: '能够说日语',
      level: 'N4'
    },
    {
      id: '3',
      pattern: 'によって',
      explanation: '表示原因、手段或根据',
      example: '地震によって建物が壊れた',
      translation: '因为地震建筑物被破坏了',
      level: 'N3'
    },
    {
      id: '4',
      pattern: 'について',
      explanation: '表示关于、有关',
      example: '日本の文化について話す',
      translation: '谈论日本的文化',
      level: 'N3'
    },
    {
      id: '5',
      pattern: 'と思う',
      explanation: '表示想法、意见',
      example: '明日は晴れると思う',
      translation: '我觉得明天会晴天',
      level: 'N4'
    },
    {
      id: '6',
      pattern: 'たり...たりする',
      explanation: '表示列举多个动作或状态',
      example: '本を読んだり、音楽を聞いたりする',
      translation: '读书啊，听音乐啊等等',
      level: 'N4'
    },
    {
      id: '7',
      pattern: 'ば...ほど',
      explanation: '表示程度递增',
      example: '勉強すればするほど面白い',
      translation: '越学习越有趣',
      level: 'N3'
    },
    {
      id: '8',
      pattern: 'ながら',
      explanation: '表示同时进行两个动作',
      example: '音楽を聞きながら勉強する',
      translation: '一边听音乐一边学习',
      level: 'N4'
    }
  ];
  
  // 简单的模式匹配，添加位置信息
  const foundPatterns: GrammarPoint[] = [];
  
  grammarPatterns.forEach(pattern => {
    const index = text.indexOf(pattern.pattern);
    if (index !== -1) {
      foundPatterns.push({
        ...pattern,
        position: {
          start: index,
          end: index + pattern.pattern.length
        }
      });
    }
  });
  
  // 如果没有找到匹配的模式，返回一些通用的语法点
  if (foundPatterns.length === 0) {
    return grammarPatterns.slice(0, 3);
  }
  
  return foundPatterns;
}