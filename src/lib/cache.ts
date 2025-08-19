interface CacheItem<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

class FrontendCache {
  private cache = new Map<string, CacheItem<any>>();
  private readonly defaultTTL = 10 * 60 * 1000; // 10分钟

  set<T>(key: string, data: T, ttl: number = this.defaultTTL): void {
    const now = Date.now();
    this.cache.set(key, {
      data,
      timestamp: now,
      expiresAt: now + ttl
    });
  }

  get<T>(key: string): T | null {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return item.data;
  }

  has(key: string): boolean {
    const item = this.cache.get(key);
    if (!item) return false;

    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  cleanup(): void {
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (now > item.expiresAt) {
        this.cache.delete(key);
      }
    }
  }

  getCacheInfo(key: string): { exists: boolean; expiresIn?: number; timestamp?: number } {
    const item = this.cache.get(key);
    if (!item) return { exists: false };

    const now = Date.now();
    if (now > item.expiresAt) {
      this.cache.delete(key);
      return { exists: false };
    }

    return {
      exists: true,
      expiresIn: item.expiresAt - now,
      timestamp: item.timestamp
    };
  }
}

export const frontendCache = new FrontendCache();

// 定时清理过期缓存
if (typeof window !== 'undefined') {
  setInterval(() => {
    frontendCache.cleanup();
  }, 5 * 60 * 1000); // 每5分钟清理一次
}

export function generateCacheKey(source: string, category: string): string {
  return `rss_${source}_${category}`;
}

export function generateContentCacheKey(newsId: string): string {
  return `content_${newsId}`;
}