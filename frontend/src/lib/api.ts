import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { Product, CreateProductInput, UpdateProductInput, ProductQueryParams, PaginatedResponse, ApiError } from '@/types/product';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: `${API_URL}/api`,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        // Add auth token if needed in the future
        return config;
      },
      (error) => Promise.reject(error),
    );

    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError<ApiError>) => {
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