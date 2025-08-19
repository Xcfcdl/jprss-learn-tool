import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
});

const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

export async function POST(request: NextRequest) {
  try {
    const { text, type } = await request.json();
    
    if (!text || !type) {
      return NextResponse.json({ error: 'Missing text or type' }, { status: 400 });
    }
    
    let result;
    
    switch (type) {
      case 'translate':
        result = await translateText(text);
        break;
      case 'vocabulary':
        result = await analyzeVocabulary(text);
        break;
      case 'grammar':
        result = await analyzeGrammar(text);
        break;
      default:
        return NextResponse.json({ error: 'Invalid analysis type' }, { status: 400 });
    }
    
    return NextResponse.json({ result });
  } catch (error) {
    console.error('AI analysis error:', error);
    return NextResponse.json({ error: 'Analysis failed' }, { status: 500 });
  }
}

async function translateText(text: string) {
  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: 'system',
        content: '你是一个专业的日语翻译，请将日语文本翻译成中文，保持原意和语境。'
      },
      {
        role: 'user',
        content: text
      }
    ],
    temperature: 0.3
  });
  
  return response.choices[0].message.content;
}

async function analyzeVocabulary(text: string) {
  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: 'system',
        content: '分析日语文本中的重要词汇，返回JSON格式：{"words": [{"word": "単語", "reading": "たんご", "meaning": "词汇", "level": "N3"}]}'
      },
      {
        role: 'user',
        content: text
      }
    ],
    temperature: 0.1
  });
  
  return JSON.parse(response.choices[0].message.content || '{}');
}

async function analyzeGrammar(text: string) {
  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: 'system',
        content: '分析日语文本中的语法点，返回JSON格式：{"grammar": [{"pattern": "文法パターン", "explanation": "语法解释", "example": "例句"}]}'
      },
      {
        role: 'user',
        content: text
      }
    ],
    temperature: 0.1
  });
  
  return JSON.parse(response.choices[0].message.content || '{}');
}