import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface ProxyResponse<T> {
  data: T;
  status: number;
  headers: Record<string, string>;
}

@Injectable()
export class AuthProxyService {
  private readonly authServiceUrl: string;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('IDENTITY_SERVICE_HOST') || 'localhost';
    const port = this.configService.get<string>('IDENTITY_SERVICE_PORT') || '3001';
    this.authServiceUrl = `http://${host}:${port}`;
  }

  async forwardRequest<T>(
    method: string,
    path: string,
    body?: unknown,
    headers?: Record<string, string>,
    cookies?: string[],
  ): Promise<ProxyResponse<T>> {
    const url = `${this.authServiceUrl}/api${path}`;

    const fetchHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
    };

    if (cookies && cookies.length > 0) {
      fetchHeaders.cookie = cookies.join('; ');
    }

    delete fetchHeaders.host;

    const response = await fetch(url, {
      method,
      headers: fetchHeaders,
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'include',
    });

    const responseHeaders: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    let data: T;
    const contentType = response.headers.get('content-type');
    if (contentType?.includes('application/json')) {
      data = await response.json();
    } else {
      data = (await response.text()) as unknown as T;
    }

    return {
      data,
      status: response.status,
      headers: responseHeaders,
    };
  }
}