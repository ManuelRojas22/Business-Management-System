import type { Request, Response } from 'express';
import { InventoryProxyController } from './inventory-proxy.controller';
import { InventoryProxyService } from './inventory-proxy.service';

describe('InventoryProxyController', () => {
  it('forwards product query parameters to the inventory service', async () => {
    const forwardRequest = jest.fn().mockResolvedValue({
      data: { data: [], meta: { total: 0 } },
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
    const controller = new InventoryProxyController({ forwardRequest } as unknown as InventoryProxyService);
    const request = {
      originalUrl: '/api/inventory/products?page=2&limit=5&search=keyboard&minPrice=50',
      headers: {},
    } as Request;
    const response = {
      status: jest.fn().mockReturnThis(),
      setHeader: jest.fn(),
      json: jest.fn(),
    } as unknown as Response;

    await controller.getProducts(request, response);

    expect(forwardRequest).toHaveBeenCalledWith(
      'GET',
      '/inventory/products?page=2&limit=5&search=keyboard&minPrice=50',
      undefined,
      {},
    );
    expect(response.status).toHaveBeenCalledWith(200);
  });
});
