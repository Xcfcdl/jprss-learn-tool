interface RetryOptions {
  maxAttempts?: number;
  delay?: number;
  backoffMultiplier?: number;
  maxDelay?: number;
  retryCondition?: (error: any) => boolean;
}

interface ApiError {
  message: string;
  status?: number;
  code?: string;
  retryable?: boolean;
}

export class ApiErrorHandler {
  static createError(message: string, status?: number, code?: string, retryable = false): ApiError {
    return {
      message,
      status,
      code,
      retryable
    };
  }

  static isRetryableError(error: any): boolean {
    // 网络错误
    if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT') {
      return true;
    }

    // HTTP状态码
    if (error.status) {
      const status = error.status;
      // 5xx服务器错误和429限流错误可重试
      return status >= 500 || status === 429;
    }

    // OpenAI特定错误
    if (error.type) {
      return error.type === 'server_error' || error.type === 'rate_limit_exceeded';
    }

    return false;
  }

  static async withRetry<T>(
    operation: () => Promise<T>,
    options: RetryOptions = {}
  ): Promise<T> {
    const {
      maxAttempts = 3,
      delay = 1000,
      backoffMultiplier = 2,
      maxDelay = 10000,
      retryCondition = ApiErrorHandler.isRetryableError
    } = options;

    let lastError: any;
    let currentDelay = delay;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        
        console.warn(`Attempt ${attempt}/${maxAttempts} failed:`, (error as any).message || error);

        // 如果是最后一次尝试或错误不可重试，直接抛出
        if (attempt === maxAttempts || !retryCondition(error)) {
          throw error;
        }

        // 等待后重试
        await new Promise(resolve => setTimeout(resolve, currentDelay));
        currentDelay = Math.min(currentDelay * backoffMultiplier, maxDelay);
      }
    }

    throw lastError;
  }

  static handleApiResponse(response: Response): void {
    if (!response.ok) {
      const isRetryable = response.status >= 500 || response.status === 429;
      throw this.createError(
        `API request failed: ${response.status} ${response.statusText}`,
        response.status,
        response.status.toString(),
        isRetryable
      );
    }
  }

  static async safeApiCall<T>(
    apiCall: () => Promise<T>,
    fallback?: () => Promise<T>,
    options?: RetryOptions
  ): Promise<T> {
    try {
      return await this.withRetry(apiCall, options);
    } catch (error) {
      console.error('API call failed after retries:', error);
      
      if (fallback) {
        console.log('Attempting fallback...');
        try {
          return await fallback();
        } catch (fallbackError) {
          console.error('Fallback also failed:', fallbackError);
          throw error; // 抛出原始错误
        }
      }
      
      throw error;
    }
  }
}

export class CircuitBreaker {
  private failures = 0;
  private lastFailureTime = 0;
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';

  constructor(
    private threshold = 5,
    private timeout = 60000 // 1分钟
  ) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = 'HALF_OPEN';
      } else {
        throw ApiErrorHandler.createError(
          'Circuit breaker is OPEN',
          503,
          'CIRCUIT_BREAKER_OPEN'
        );
      }
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess(): void {
    this.failures = 0;
    this.state = 'CLOSED';
  }

  private onFailure(): void {
    this.failures++;
    this.lastFailureTime = Date.now();
    
    if (this.failures >= this.threshold) {
      this.state = 'OPEN';
    }
  }

  getState(): string {
    return this.state;
  }
}

// 全局错误处理器实例
export const globalErrorHandler = {
  // TTS服务断路器
  ttsCircuitBreaker: new CircuitBreaker(3, 30000),
  
  // 翻译服务断路器
  translationCircuitBreaker: new CircuitBreaker(5, 60000),
  
  // 语法分析服务断路器
  grammarCircuitBreaker: new CircuitBreaker(3, 45000)
};

// 错误日志记录
export function logError(context: string, error: any, metadata?: any): void {
  const errorLog = {
    timestamp: new Date().toISOString(),
    context,
    error: {
      message: error.message,
      stack: error.stack,
      status: error.status,
      code: error.code
    },
    metadata
  };
  
  console.error('Error logged:', errorLog);
  
  // 在生产环境中，这里可以发送到错误监控服务
  // 如 Sentry, LogRocket 等
}