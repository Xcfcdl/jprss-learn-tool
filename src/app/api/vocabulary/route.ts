import { NextRequest, NextResponse } from 'next/server';

interface VocabularyItem {
  word: string;
  reading: string;
  meaning: string;
  partOfSpeech: string;
  examples: string[];
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const word = searchParams.get('word');
    
    if (!word) {
      return NextResponse.json(
        { error: 'Word is required' },
        { status: 400 }
      );
    }

    // 模拟词汇查询（实际项目中应该调用真实的词典API）
    const vocabularyData = await simulateVocabularyLookup(word);
    
    return NextResponse.json(vocabularyData);
    
  } catch (error) {
    console.error('Vocabulary lookup error:', error);
    return NextResponse.json(
      { error: 'Vocabulary lookup failed' },
      { status: 500 }
    );
  }
}

// 模拟词汇查询函数
async function simulateVocabularyLookup(word: string): Promise<VocabularyItem> {
  // 在实际项目中，这里应该调用真实的词典API
  // 例如 JMdict API, Weblio API 等
  
  // 模拟查询延迟
  await new Promise(resolve => setTimeout(resolve, 300));
  
  // 简单的词汇数据模拟
  const mockData: { [key: string]: VocabularyItem } = {
    '新聞': {
      word: '新聞',
      reading: 'しんぶん',
      meaning: '报纸，新闻',
      partOfSpeech: '名词',
      examples: ['新聞を読む (读报纸)', '新聞記者 (新闻记者)']
    },
    '記事': {
      word: '記事',
      reading: 'きじ',
      meaning: '文章，报道',
      partOfSpeech: '名词',
      examples: ['記事を書く (写文章)', 'ニュース記事 (新闻报道)']
    },
    '政府': {
      word: '政府',
      reading: 'せいふ',
      meaning: '政府',
      partOfSpeech: '名词',
      examples: ['政府の発表 (政府的发表)', '政府関係者 (政府相关人员)']
    },
    '経済': {
      word: '経済',
      reading: 'けいざい',
      meaning: '经济',
      partOfSpeech: '名词',
      examples: ['経済成長 (经济增长)', '経済問題 (经济问题)']
    },
    '社会': {
      word: '社会',
      reading: 'しゃかい',
      meaning: '社会',
      partOfSpeech: '名词',
      examples: ['社会問題 (社会问题)', '社会保障 (社会保障)']
    }
  };
  
  // 如果找到匹配的词汇，返回数据
  if (mockData[word]) {
    return mockData[word];
  }
  
  // 如果没有找到，返回通用数据
  return {
    word: word,
    reading: `[${word}の読み]`,
    meaning: `${word}的含义解释`,
    partOfSpeech: '未知',
    examples: [`${word}を使った例文`]
  };
}