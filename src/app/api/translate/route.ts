import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { text, targetLang = 'zh' } = await request.json();
    
    if (!text) {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      );
    }

    // 模拟翻译API调用（实际项目中应该调用真实的翻译服务）
    // 这里使用简单的模拟翻译
    const translatedText = await simulateTranslation(text, targetLang);
    
    return NextResponse.json({
      originalText: text,
      translatedText,
      targetLanguage: targetLang,
      translatedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Translation error:', error);
    return NextResponse.json(
      { error: 'Translation failed' },
      { status: 500 }
    );
  }
}

// 模拟翻译函数
async function simulateTranslation(text: string, targetLang: string): Promise<string> {
  // 在实际项目中，这里应该调用真实的翻译API
  // 例如 Google Translate API, DeepL API 等
  
  // 模拟翻译延迟
  await new Promise(resolve => setTimeout(resolve, 500));
  
  if (targetLang === 'zh') {
    // 简单的日文到中文翻译模拟
    return `[翻译] ${text}`;
  } else {
    // 返回原文
    return text;
  }
}