import { NextRequest, NextResponse } from 'next/server';
import { ApiErrorHandler, globalErrorHandler, logError } from '@/lib/error-handler';
import { ttsCache, CacheKeys } from '@/lib/cache';

interface TTSRequest {
  text: string;
  language?: string;
  voice?: string;
  rate?: number;
  pitch?: number;
}

export async function POST(request: NextRequest) {
  let requestData: TTSRequest = {} as TTSRequest;
  
  try {
    requestData = await request.json();
    const { text, language = 'ja-JP', voice, rate = 1.0, pitch = 1.0 } = requestData;
    
    if (!text) {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      );
    }

    // Azure TTS配置
    const subscriptionKey = process.env.AZURE_TTS_KEY;
    const region = process.env.AZURE_TTS_REGION || 'eastus';
    
    if (!subscriptionKey) {
      return NextResponse.json(
        { error: 'Azure TTS not configured' },
        { status: 500 }
      );
    }

    // 检查缓存
    const cacheKey = CacheKeys.tts(text, language, voice);
    const cachedResult = ttsCache.get(cacheKey);
    
    if (cachedResult) {
      return NextResponse.json({
        ...cachedResult,
        cached: true
      });
    }

    // 使用断路器和重试机制
    const result = await globalErrorHandler.ttsCircuitBreaker.execute(async () => {
      return await ApiErrorHandler.withRetry(
        async () => {
          // 获取访问令牌
          const tokenResponse = await fetch(
            `https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`,
            {
              method: 'POST',
              headers: {
                'Ocp-Apim-Subscription-Key': subscriptionKey,
                'Content-Type': 'application/x-www-form-urlencoded'
              }
            }
          );

          ApiErrorHandler.handleApiResponse(tokenResponse);
          const accessToken = await tokenResponse.text();

          // 根据语言选择合适的语音
          const voiceName = getVoiceName(language, voice);
          
          // 构建SSML
          const ssml = `
            <speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${language}">
              <voice name="${voiceName}">
                <prosody rate="${rate}" pitch="${pitch > 1 ? '+' : ''}${((pitch - 1) * 50).toFixed(0)}%">
                  ${escapeXml(text)}
                </prosody>
              </voice>
            </speak>
          `;

          // 调用Azure TTS API
          const ttsResponse = await fetch(
            `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/ssml+xml',
                'X-Microsoft-OutputFormat': 'audio-16khz-128kbitrate-mono-mp3'
              },
              body: ssml
            }
          );

          ApiErrorHandler.handleApiResponse(ttsResponse);
          const audioBuffer = await ttsResponse.arrayBuffer();
          const audioBase64 = Buffer.from(audioBuffer).toString('base64');

          const ttsResult = {
            audioData: audioBase64,
            format: 'mp3',
            language,
            voice: voiceName,
            generatedAt: new Date().toISOString()
          };

          // 缓存结果（TTS缓存时间较长，30分钟）
          ttsCache.set(cacheKey, ttsResult, 1800000);

          return ttsResult;
        },
        {
          maxAttempts: 3,
          delay: 1000,
          backoffMultiplier: 2
        }
      );
    });

    return NextResponse.json(result);

  } catch (error) {
    logError('TTS API', error, { requestData });
    
    // 根据错误类型返回不同的状态码
    const status = (error as any).status || 500;
    const message = (error as any).code === 'CIRCUIT_BREAKER_OPEN' 
      ? 'TTS service temporarily unavailable' 
      : 'TTS generation failed';
    
    return NextResponse.json(
      { error: message },
      { status }
    );
  }
}

function getVoiceName(language: string, customVoice?: string): string {
  if (customVoice) return customVoice;
  
  const voiceMap: { [key: string]: string } = {
    'ja-JP': 'ja-JP-NanamiNeural',
    'zh-CN': 'zh-CN-XiaoxiaoNeural',
    'en-US': 'en-US-JennyNeural'
  };
  
  return voiceMap[language] || voiceMap['ja-JP'];
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}