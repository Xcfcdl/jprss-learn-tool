import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category') || 'domestic';
  const source = searchParams.get('source') || 'categories';
  
  const rssUrl = getRSSUrl(source, category);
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
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'text/xml');
  
  const items = Array.from(doc.querySelectorAll('item')).map(item => {
    const title = item.querySelector('title')?.textContent || '';
    const link = item.querySelector('link')?.textContent || '';
    const description = item.querySelector('description')?.textContent || '';
    const pubDate = item.querySelector('pubDate')?.textContent || '';
    
    return {
      title: title.trim(),
      link: link.trim(),
      description: description.trim(),
      pubDate: new Date(pubDate).toISOString(),
      id: generateId(link)
    };
  });
  
  return {
    items,
    total: items.length,
    lastUpdated: new Date().toISOString()
  };
}

function generateId(link: string): string {
  return btoa(link).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16);
}