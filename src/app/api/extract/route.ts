import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();
    
    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }

    // 验证URL是否为允许的域名
    const allowedDomains = ['news.yahoo.co.jp', 'www3.nhk.or.jp'];
    const urlObj = new URL(url);
    if (!allowedDomains.includes(urlObj.hostname)) {
      return NextResponse.json(
        { error: 'Domain not allowed' },
        { status: 403 }
      );
    }

    // 获取网页内容
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; RSS Learning Tool)'
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch content');
    }

    const html = await response.text();
    const $ = cheerio.load(html);
    
    // 使用提供的选择器提取内容
    const selector = '/html/body/div[1]/div/main/div[1]/div[1]/div[1]/article/div[3]/p';
    
    // 转换XPath到CSS选择器
    const cssSelector = 'body > div:first-child > div > main > div:first-child > div:first-child > div:first-child > article > div:nth-child(3) > p';
    
    let content = '';
    
    // 尝试多种选择器策略
    const selectors = [
      cssSelector,
      'article p',
      '.article-body p',
      '.news-body p',
      '[data-cl-params] p',
      'main article p'
    ];
    
    for (const sel of selectors) {
      const elements = $(sel);
      if (elements.length > 0) {
        content = elements.map((_, el) => $(el).text().trim()).get().filter((text): text is string => Boolean(text)).join('\n\n');
        if (content.length > 50) { // 确保提取到足够的内容
          break;
        }
      }
    }
    
    // 如果仍然没有内容，尝试提取所有段落
    if (!content || content.length < 50) {
      const allParagraphs = $('p');
      const paragraphTexts = allParagraphs.map((_, el) => {
        const text = $(el).text().trim();
        return text.length > 20 ? text : null;
      }).get().filter((text): text is string => text !== null);
      
      if (paragraphTexts.length > 0) {
        content = paragraphTexts.slice(0, 5).join('\n\n'); // 取前5段
      }
    }
    
    if (!content) {
      return NextResponse.json(
        { error: 'No content found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      content: content.substring(0, 2000), // 限制内容长度
      url,
      extractedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Content extraction error:', error);
    return NextResponse.json(
      { error: 'Failed to extract content' },
      { status: 500 }
    );
  }
}