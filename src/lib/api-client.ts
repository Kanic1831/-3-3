/**
 * API 客户端工具函数
 * 统一管理 API 调用，支持自定义 API URL 配置
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

/**
 * 生成完整的 API URL
 * @param path API 路径，如 '/api/knowledge-query/hierarchy'
 * @returns 完整的 API URL
 */
function getApiUrl(path: string): string {
  if (API_BASE_URL) {
    // 如果配置了 API URL，使用完整 URL
    return `${API_BASE_URL}${path}`;
  }
  // 否则使用相对路径（默认行为）
  return path;
}

import { ApiError, ApiErrorPayload } from '@/lib/api-error';

/**
 * 发送 API 请求
 * @param path API 路径
 * @param options 请求选项
 * @returns 响应数据
 */
export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = getApiUrl(path);

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorPayload: ApiErrorPayload = await response
      .json()
      .catch(() => ({ error: '请求失败' }));
    const message = errorPayload.error || errorPayload.message || '请求失败';
    throw new ApiError(message, {
      status: response.status,
      code: errorPayload.code,
      details: errorPayload.details,
    });
  }

  return response.json() as Promise<T>;
}

/**
 * 发送流式 API 请求（用于 AI 分析等）
 * @param path API 路径
 * @param options 请求选项
 * @param onChunk 数据块回调
 * @returns 响应数据
 */
export async function streamApiRequest<T>(
  path: string,
  options: RequestInit = {},
  onChunk?: (data: T) => void
): Promise<T> {
  const url = getApiUrl(path);

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorPayload: ApiErrorPayload = await response
      .json()
      .catch(() => ({ error: '请求失败' }));
    const message = errorPayload.error || errorPayload.message || '请求失败';
    throw new ApiError(message, {
      status: response.status,
      code: errorPayload.code,
      details: errorPayload.details,
    });
  }

  if (!response.body) {
    throw new ApiError('No response body', { status: response.status });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let finalResult: T | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    const lines = chunk.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6);
        try {
          const parsed = JSON.parse(data);
          onChunk?.(parsed);
          finalResult = parsed as T;
        } catch (e) {
          // 忽略解析错误
        }
      }
    }
  }

  return finalResult as T;
}

/**
 * POST 请求快捷方法
 */
export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/**
 * GET 请求快捷方法
 */
export function apiGet<T>(path: string): Promise<T> {
  return apiRequest<T>(path, {
    method: 'GET',
  });
}
