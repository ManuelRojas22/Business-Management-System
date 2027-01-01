import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { Product, CreateProductInput, UpdateProductInput, ProductQueryParams, PaginatedResponse, ApiError } from '@/types/product';
import { AuthTokens, User, RegisterInput, LoginInput } from '@/types/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

class ApiClient {
  private client: AxiosInstance;
  private accessToken: string | null = null;
  private refreshTokenPromise: Promise<AuthTokens> | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: `${API_URL}/api`,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 10000,
      withCredentials: true,
    });

    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        if (this.accessToken) {
          config.headers.Authorization = `Bearer ${this.accessToken}`;
        }
        return config;
      },
      (error) => Promise.reject(error),
    );

    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError<ApiError>) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

        if (error.response?.status === 401 && !originalRequest._retry && this.accessToken) {
          originalRequest._retry = true;
          try {
            const tokens = await this.refreshTokens();
            this.setTokens(tokens);
            originalRequest.headers.Authorization = `Bearer ${tokens.accessToken}`;
            return this.client.request(originalRequest);
          } catch {
            this.clearTokens();
            if (typeof window !== 'undefined') {
              window.location.href = '/login';
            }
            return Promise.reject(error);
          }
        }

        if (error.response?.data) {
          return Promise.reject(error.response.data);
        }
        return Promise.reject({
          statusCode: error.response?.status || 500,
          message: error.message || 'Network error',
          error: 'Error',
        } as ApiError);
      },
    );
  }

  setTokens(tokens: AuthTokens): void {
    this.accessToken = tokens.accessToken;
  }

  clearTokens(): void {
    this.accessToken = null;
  }

  async register(data: RegisterInput): Promise<{ user: User; accessToken: string; refreshToken: string }> {
    const response = await this.client.post<{ user: User; accessToken: string; refreshToken: string }>('/auth/register', data);
    return response.data;
  }

  async login(data: LoginInput): Promise<{ user: User; accessToken: string; refreshToken: string }> {
    const response = await this.client.post<{ user: User; accessToken: string; refreshToken: string }>('/auth/login', data);
    return response.data;
  }

  async refreshTokens(): Promise<AuthTokens> {
    if (this.refreshTokenPromise) {
      return this.refreshTokenPromise;
    }

    this.refreshTokenPromise = (async () => {
      const response = await this.client.post<AuthTokens>('/auth/refresh', {});
      return response.data;
    })();

    try {
      return await this.refreshTokenPromise;
    } finally {
      this.refreshTokenPromise = null;
    }
  }

  async logout(): Promise<void> {
    await this.client.post('/auth/logout', {});
    this.clearTokens();
  }

  async getMe(): Promise<User> {
    const response = await this.client.get<User>('/auth/me');
    return response.data;
  }

  // Product methods
  async getProducts(params?: ProductQueryParams): Promise<PaginatedResponse<Product>> {
    const response = await this.client.get<PaginatedResponse<Product>>('/inventory/products', { params });
    return response.data;
  }

  async getProduct(id: string): Promise<Product> {
    const response = await this.client.get<Product>(`/inventory/products/${id}`);
    return response.data;
  }

  async createProduct(data: CreateProductInput): Promise<Product> {
    const response = await this.client.post<Product>('/inventory/products', data);
    return response.data;
  }

  async updateProduct(id: string, data: UpdateProductInput): Promise<Product> {
    const response = await this.client.put<Product>(`/inventory/products/${id}`, data);
    return response.data;
  }

  async deleteProduct(id: string): Promise<void> {
    await this.client.delete(`/inventory/products/${id}`);
  }
}

export const api = new ApiClient();