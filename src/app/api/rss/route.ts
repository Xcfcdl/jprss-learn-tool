import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { buildRSSUrl, getCategoryById, DEFAULT_SOURCE, DEFAULT_CATEGORY } from '@/config/rss-sources';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category') || DEFAULT_CATEGORY;
  const sourceId = searchParams.get('source') || DEFAULT_SOURCE;
  
  // 构建RSS URL
  const rssUrl = buildRSSUrl(sourceId, category);
  if (!rssUrl) {
    return NextResponse.json(
      { error: 'Invalid source or category' },
      { status: 400 }
    );
  }
  
  const proxyUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/rss-proxy?url=${encodeURIComponent(rssUrl)}`;
  
  try {
    const response = await fetch(proxyUrl);
    
    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to fetch RSS' }, { status: response.status });
    }
    
    const rssXml = await response.text();
    const parsedRss = parseRSSXML(rssXml);
    
    return NextResponse.json(parsedRss);
  } catch (error) {
    console.error('RSS fetch error:', error);
    return NextResponse.json({ error: 'RSS fetch failed' }, { status: 500 });
  }
}

function getRSSUrl(source: string, category: string): string {
  const baseUrls = {
    topics: 'https://news.yahoo.co.jp/rss/topics',
    categories: 'https://news.yahoo.co.jp/rss/categories'
  };
  
  const categoryMap: Record<string, string> = {
    domestic: 'domestic',
    world: 'world', 
    business: 'business',
    entertainment: 'entertainment',
    sports: 'sports',
    it: 'it',
    science: 'science',
    life: 'life',
    local: 'local'
  };
  
  const mappedCategory = categoryMap[category] || 'domestic';
  const baseUrl = baseUrls[source as keyof typeof baseUrls] || baseUrls.categories;
  
  return `${baseUrl}/${mappedCategory}.xml`;
}

function parseRSSXML(xml: string) {
  const items: any[] = [];
  
  // 解析RSS item
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match;
  
  while ((match = itemRegex.exec(xml)) !== null) {
    const itemContent = match[1];
    
    const title = extractTag(itemContent, 'title');
    const link = extractTag(itemContent, 'link');
    const description = extractTag(itemContent, 'description');
    const pubDate = extractTag(itemContent, 'pubDate');
    
    if (title && link) {
      items.push({
        title: title.trim(),
        link: link.trim(),
        description: description?.trim() || '',
        pubDate: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
        id: generateId(link)
      });
    }
  }
  
  return {
    items,
    total: items.length,
    lastUpdated: new Date().toISOString()
  };
}

function extractTag(content: string, tagName: string): string | null {
  // 查找开始和结束标签的位置
  const startTag = `<${tagName}`;
  const endTag = `</${tagName}>`;
  
  const startIndex = content.indexOf(startTag);
  if (startIndex === -1) return null;
  
  // 找到开始标签的结束位置
  const tagEndIndex = content.indexOf('>', startIndex);
  if (tagEndIndex === -1) return null;
  
  // 找到结束标签的位置
  const endIndex = content.indexOf(endTag, tagEndIndex + 1);
  if (endIndex === -1) return null;
  
  // 提取内容
  let result = content.substring(tagEndIndex + 1, endIndex);
  
  // 处理CDATA
  result = result.replace(/<\!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  // 移除HTML标签
  result = result.replace(/<[^>]*>/g, '');
  
  return result.trim();
}

function generateId(link: string): string {
  return btoa(link).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16);
}