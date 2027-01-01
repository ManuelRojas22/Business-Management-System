export interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductInput {
  name: string;
  sku: string;
  price: number;
}

export interface UpdateProductInput {
  name?: string;
  sku?: string;
  price?: number;
}

export interface ApiError {
  statusCode: number;
  message: string | string[];
  error: string;
}