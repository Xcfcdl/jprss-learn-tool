export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    
    if (request.method === 'OPTIONS') {
      return handleCORS();
    }
    
    if (url.pathname === '/rss-proxy') {
      return handleRSSProxy(request, env);
    }
    
    return new Response('Not Found', { status: 404 });
  }
};

interface Env {
  ALLOWED_ORIGINS: string;
  RATE_LIMIT_PER_MINUTE: string;
}

function handleCORS(): Response {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400'
    }
  });
}

async function handleRSSProxy(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const rssUrl = url.searchParams.get('url');
  
  if (!rssUrl) {
    return new Response('Missing url parameter', { status: 400 });
  }
  
  console.log('Checking URL:', rssUrl);
  const isAllowed = isAllowedRSSUrl(rssUrl);
  console.log('URL allowed:', isAllowed);
  
  if (!isAllowed) {
    return new Response(`RSS URL not allowed: ${rssUrl}`, { status: 403 });
  }
  
  try {
    console.log('Fetching RSS from:', rssUrl);
    const response = await fetch(rssUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; RSS Reader)'
      }
    });
    
    console.log('Response status:', response.status);
    
    if (!response.ok) {
      console.log('Response not ok:', response.status, response.statusText);
      return new Response(`Failed to fetch RSS: ${response.status} ${response.statusText}`, { status: response.status });
    }
    
    const rssContent = await response.text();
    console.log('RSS content length:', rssContent.length);
    
    return new Response(rssContent, {
      headers: {
        'Content-Type': 'application/xml',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=300'
      }
    });
  } catch (error) {
    console.log('Fetch error:', error);
    return new Response(`RSS fetch failed: ${error}`, { status: 500 });
  }
}

function isAllowedRSSUrl(url: string): boolean {
  const allowedDomains = [
    'news.yahoo.co.jp',
    'www3.nhk.or.jp'
  ];
  
  try {
    const urlObj = new URL(url);
    return allowedDomains.includes(urlObj.hostname);
  } catch {
    return false;
  }
}