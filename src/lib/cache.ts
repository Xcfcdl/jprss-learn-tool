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

// 定期清理过期缓存
if (typeof window !== 'undefined') {
  setInterval(() => {
    frontendCache.cleanup();
  }, 5 * 60 * 1000); // 每5分钟清理一次
}

// 服务器端缓存类
class ServerCache {
  private cache = new Map<string, CacheItem<any>>();
  private maxSize: number;
  private cleanupInterval: NodeJS.Timeout;

  constructor(maxSize = 1000, cleanupIntervalMs = 300000) {
    this.maxSize = maxSize;
    this.cleanupInterval = setInterval(() => this.cleanup(), cleanupIntervalMs);
  }

  set<T>(key: string, data: T, ttlMs = 600000): void {
    if (this.cache.size >= this.maxSize) {
       const oldestKey = this.cache.keys().next().value;
       if (oldestKey) {
         this.cache.delete(oldestKey);
       }
     }

    const now = Date.now();
    this.cache.set(key, {
      data,
      timestamp: now,
      expiresAt: now + ttlMs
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

  size(): number {
    return this.cache.size;
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (now > item.expiresAt) {
        this.cache.delete(key);
      }
    }
  }

  destroy(): void {
    clearInterval(this.cleanupInterval);
    this.clear();
  }
}

// 创建不同类型的服务器端缓存实例
export const translationCache = new ServerCache(500, 300000);
export const grammarCache = new ServerCache(300, 300000);
export const ttsCache = new ServerCache(200, 600000);
export const vocabularyCache = new ServerCache(1000, 300000);

// 缓存键生成器
export const CacheKeys = {
  translation: (text: string, targetLang: string) => 
    `translation:${Buffer.from(text).toString('base64').slice(0, 50)}:${targetLang}`,
  
  grammar: (text: string, analysisType: string) => 
    `grammar:${Buffer.from(text).toString('base64').slice(0, 50)}:${analysisType}`,
  
  tts: (text: string, language: string, voice?: string) => 
    `tts:${Buffer.from(text).toString('base64').slice(0, 50)}:${language}:${voice || 'default'}`,
  
  vocabulary: (word: string, language: string) => 
    `vocabulary:${word}:${language}`
};

export function generateCacheKey(source: string, category: string): string {
  return `${source}_${category}`;
}

export function generateContentCacheKey(newsId: string): string {
  return `content_${newsId}`;
}

// 缓存统计
export function getCacheStats() {
  return {
    translation: {
      size: translationCache.size(),
      maxSize: 500
    },
    grammar: {
      size: grammarCache.size(),
      maxSize: 300
    },
    tts: {
      size: ttsCache.size(),
      maxSize: 200
    },
    vocabulary: {
      size: vocabularyCache.size(),
      maxSize: 1000
    }
  };
}