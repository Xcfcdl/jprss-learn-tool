import { NextRequest, NextResponse } from 'next/server';
import { ApiErrorHandler, globalErrorHandler, logError } from '@/lib/error-handler';
import { ttsCache, CacheKeys } from '@/lib/cache';
import { splitIntoHTMLSegments, extractTextSegments } from '@/lib/text-segmentation';

interface TTSRequest {
  text: string;
  language?: string;
  voice?: string;
  rate?: number;
  pitch?: number;
  segmented?: boolean; // 是否使用分段TTS
}

export async function POST(request: NextRequest) {
  let requestData: TTSRequest = {} as TTSRequest;
  
  try {
    requestData = await request.json();
    const { text, language = 'ja-JP', voice, rate = 1.0, pitch = 1.0, segmented = false } = requestData;
    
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
      // 降级到浏览器TTS
      if (segmented) {
        const textSegments = extractTextSegments(text);
        return NextResponse.json({
          useBrowserTTS: true,
          segments: textSegments,
          language,
          voice,
          rate,
          pitch,
          warning: 'Azure TTS not configured, using browser TTS'
        });
      }
      return NextResponse.json({
        useBrowserTTS: true,
        text,
        language,
        voice,
        rate,
        pitch,
        warning: 'Azure TTS not configured, using browser TTS'
      });
    }

    // 处理分段TTS请求
    if (segmented) {
      const textSegments = extractTextSegments(text);
      
      // 检查Azure TTS是否可用
      if (globalErrorHandler.ttsCircuitBreaker.getState() === 'OPEN') {
        // 降级到浏览器TTS
        return NextResponse.json({
          segments: textSegments.filter(s => s.trim()),
          useBrowserTTS: true,
          language,
          voice,
          rate,
          pitch
        });
      }
      
      const segmentResults = await Promise.all(
        textSegments.map(async (segment, index) => {
          const segmentCacheKey = CacheKeys.tts(segment, language, voice);
          const cachedSegment = ttsCache.get(segmentCacheKey);
          
          if (cachedSegment) {
            return {
              index,
              text: segment,
              ...cachedSegment,
              cached: true
            };
          }
          
          try {
            const result = await generateTTSAudio(segment, language, voice, rate, pitch);
            ttsCache.set(segmentCacheKey, result, 1800000);
            return {
              index,
              text: segment,
              ...result
            };
          } catch (error) {
            console.error(`TTS failed for segment ${index}:`, error);
            return {
              index,
              text: segment,
              error: 'TTS generation failed for this segment'
            };
          }
        })
      );
      
      // 检查是否有太多失败的段落，如果是则降级到浏览器TTS
      const failedSegments = segmentResults.filter(result => result.error);
      if (failedSegments.length >= 3) {
        console.log('Too many Azure TTS failures, falling back to browser TTS');
        return NextResponse.json({
          segments: textSegments.filter(s => s.trim()),
          useBrowserTTS: true,
          language,
          voice,
          rate,
          pitch
        });
      }
      
      return NextResponse.json({
        segments: segmentResults,
        totalSegments: textSegments.length
      });
    }

    // 检查缓存（单段模式）
    const cacheKey = CacheKeys.tts(text, language, voice);
    const cachedResult = ttsCache.get(cacheKey);
    
    if (cachedResult) {
      return NextResponse.json({
        ...cachedResult,
        cached: true
      });
    }

    // 使用断路器和重试机制
    const result = await generateTTSAudio(text, language, voice, rate, pitch);

    // 缓存结果（TTS缓存时间较长，30分钟）
    ttsCache.set(cacheKey, result, 1800000);

    return NextResponse.json(result);

  } catch (error) {
    logError('TTS API', error, { requestData });
    
    // 根据错误类型返回不同的状态码或降级到浏览器TTS
    if ((error as any).code === 'CIRCUIT_BREAKER_OPEN' || (error as any).status === 401) {
      // 断路器开启或权限错误时，降级到浏览器TTS
      if (requestData.segmented) {
        const textSegments = extractTextSegments(requestData.text);
        return NextResponse.json({
          segments: textSegments.filter(s => s.trim()),
          useBrowserTTS: true,
          language: requestData.language || 'ja-JP',
          voice: requestData.voice,
          rate: requestData.rate || 1.0,
          pitch: requestData.pitch || 1.0,
          warning: 'Azure TTS unavailable, using browser TTS'
        });
      }
      return NextResponse.json({
        useBrowserTTS: true,
        text: requestData.text,
        language: requestData.language || 'ja-JP',
        voice: requestData.voice,
        rate: requestData.rate || 1.0,
        pitch: requestData.pitch || 1.0,
        warning: 'Azure TTS unavailable, using browser TTS'
      });
    }
    
    const status = (error as any).status || 500;
    const message = 'TTS generation failed';
    
    return NextResponse.json(
      { error: message },
      { status }
    );
  }
}

async function generateTTSAudio(text: string, language: string, voice?: string, rate: number = 1.0, pitch: number = 1.0) {
  const subscriptionKey = process.env.AZURE_TTS_KEY;
  const region = process.env.AZURE_TTS_REGION || 'eastus';
  
  if (!subscriptionKey) {
    throw new Error('Azure TTS subscription key not configured');
  }
  
  return await globalErrorHandler.ttsCircuitBreaker.execute(async () => {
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

        return {
          audioData: audioBase64,
          format: 'mp3',
          language,
          voice: voiceName,
          generatedAt: new Date().toISOString()
        };
      },
      {
        maxAttempts: 3,
        delay: 1000,
        backoffMultiplier: 2
      }
    );
  });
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