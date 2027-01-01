import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface ProxyResponse<T> {
  data: T;
  status: number;
  headers: Record<string, string>;
}

@Injectable()
export class InventoryProxyService {
  private readonly inventoryServiceUrl: string;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('INVENTORY_SERVICE_HOST') || 'localhost';
    const port = this.configService.get<string>('INVENTORY_SERVICE_PORT') || '3001';
    this.inventoryServiceUrl = `http://${host}:${port}`;
  }

  async forwardRequest<T>(
    method: string,
    path: string,
    body?: unknown,
    headers?: Record<string, string>,
  ): Promise<ProxyResponse<T>> {
    const url = `${this.inventoryServiceUrl}/api${path}`;
    
    const fetchHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
    };

    // Remove host header to avoid conflicts
    delete fetchHeaders.host;

    const response = await fetch(url, {
      method,
      headers: fetchHeaders,
      body: body ? JSON.stringify(body) : undefined,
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