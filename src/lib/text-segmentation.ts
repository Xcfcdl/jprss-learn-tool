// 共享的文本分割工具

// HTML段落分割函数
export function splitIntoHTMLSegments(htmlContent: string): Array<{html: string, text: string}> {
  // 按HTML段落标签分割
  const paragraphRegex = /<p[^>]*>[\s\S]*?<\/p>/g;
  const paragraphs = htmlContent.match(paragraphRegex) || [];
  
  if (paragraphs.length > 0) {
    return paragraphs.map(p => ({
      html: p,
      text: p.replace(/<[^>]*>/g, '').trim()
    })).filter(segment => segment.text.length > 0);
  }
  
  // 如果没有p标签，按换行符分割并保留格式
  const lines = htmlContent.split(/\n+/).filter(line => line.trim().length > 0);
  return lines.map(line => ({
    html: line.includes('<') ? line : `<p>${line}</p>`,
    text: line.replace(/<[^>]*>/g, '').trim()
  })).filter(segment => segment.text.length > 0);
}

// 文本清洗函数
export function cleanText(text: string): string {
  return text
    .replace(/<[^>]*>/g, '') // 去除HTML标签
    .replace(/\s+/g, ' ') // 合并多个空白字符
    .trim(); // 去除首尾空白
}

// 提取纯文本段落
export function extractTextSegments(htmlContent: string): string[] {
  const segments = splitIntoHTMLSegments(htmlContent);
  return segments.map(segment => segment.text);
}