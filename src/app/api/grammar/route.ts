import { NextRequest, NextResponse } from 'next/server';

interface GrammarPoint {
  id: string;
  pattern: string;
  explanation: string;
  example: string;
  translation: string;
  level: string;
}

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();
    
    if (!text) {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      );
    }

    // 模拟语法分析（实际项目中应该调用真实的语法分析服务）
    const grammarPoints = await simulateGrammarAnalysis(text);
    
    return NextResponse.json({
      text,
      grammarPoints,
      analyzedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Grammar analysis error:', error);
    return NextResponse.json(
      { error: 'Grammar analysis failed' },
      { status: 500 }
    );
  }
}

// 模拟语法分析函数
async function simulateGrammarAnalysis(text: string): Promise<GrammarPoint[]> {
  // 在实际项目中，这里应该调用真实的语法分析API
  // 例如 MeCab, Kuromoji 等形态素解析器
  
  // 模拟分析延迟
  await new Promise(resolve => setTimeout(resolve, 500));
  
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
      pattern: 'ば',
      explanation: '假定条件句，如果...的话',
      example: '時間があれば行きます',
      translation: '如果有时间的话就去',
      level: 'N4'
    },
    {
      id: '7',
      pattern: 'ため',
      explanation: '表示目的或原因',
      example: '健康のために運動する',
      translation: '为了健康而运动',
      level: 'N3'
    },
    {
      id: '8',
      pattern: 'そうです',
      explanation: '传闻助动词，听说...',
      example: '明日雨が降るそうです',
      translation: '听说明天要下雨',
      level: 'N4'
    }
  ];
  
  // 简单的模式匹配来找出文本中的语法点
  const foundPatterns: GrammarPoint[] = [];
  
  grammarPatterns.forEach(pattern => {
    if (text.includes(pattern.pattern)) {
      foundPatterns.push(pattern);
    }
  });
  
  // 如果没有找到特定模式，返回一些通用的语法点
  if (foundPatterns.length === 0) {
    return grammarPatterns.slice(0, 3);
  }
  
  return foundPatterns;
}