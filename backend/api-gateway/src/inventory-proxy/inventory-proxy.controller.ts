import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApiTags, ApiOperation, ApiParam, ApiBody } from '@nestjs/swagger';
import { InventoryProxyService } from './inventory-proxy.service';

@ApiTags('inventory')
@Controller('inventory')
export class InventoryProxyController {
  constructor(private readonly proxyService: InventoryProxyService) {}

  @Post('products')
  @ApiOperation({ summary: 'Create a new product' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Laptop Pro 15' },
        sku: { type: 'string', example: 'LAP-PRO-15' },
        price: { type: 'number', example: 1299.99 },
      },
      required: ['name', 'sku', 'price'],
    },
  })
  async createProduct(
    @Body() body: unknown,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    await this.proxyRequest('POST', '/inventory/products', body, req, res);
  }

  @Get('products')
  @ApiOperation({ summary: 'Get all products' })
  async getProducts(@Req() req: Request, @Res() res: Response): Promise<void> {
    await this.proxyRequest('GET', '/inventory/products', undefined, req, res);
  }

  @Get('products/:id')
  @ApiOperation({ summary: 'Get a product by ID' })
  @ApiParam({ name: 'id', description: 'Product UUID' })
  async getProduct(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    await this.proxyRequest('GET', `/inventory/products/${id}`, undefined, req, res);
  }

  @Put('products/:id')
  @ApiOperation({ summary: 'Update a product' })
  @ApiParam({ name: 'id', description: 'Product UUID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Laptop Pro 15' },
        sku: { type: 'string', example: 'LAP-PRO-15' },
        price: { type: 'number', example: 1299.99 },
      },
    },
  })
  async updateProduct(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    await this.proxyRequest('PUT', `/inventory/products/${id}`, body, req, res);
  }

  @Delete('products/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a product' })
  @ApiParam({ name: 'id', description: 'Product UUID' })
  async deleteProduct(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    await this.proxyRequest('DELETE', `/inventory/products/${id}`, undefined, req, res);
  }

  private async proxyRequest(
    method: string,
    path: string,
    body: unknown,
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      // Forward relevant headers
      const headers: Record<string, string> = {};
      if (req.headers.authorization) {
        headers.authorization = req.headers.authorization;
      }

      const response = await this.proxyService.forwardRequest(method, path, body, headers);

      // Set response status
      res.status(response.status);

      // Forward response headers (excluding some)
      const excludedHeaders = ['content-length', 'transfer-encoding', 'connection'];
      Object.entries(response.headers).forEach(([key, value]) => {
        if (!excludedHeaders.includes(key.toLowerCase())) {
          res.setHeader(key, value);
        }
      });

      // Send response body
      res.json(response.data);
    } catch (error) {
      console.error('Proxy error:', error);
      res.status(HttpStatus.BAD_GATEWAY).json({
        statusCode: HttpStatus.BAD_GATEWAY,
        message: 'Failed to connect to inventory service',
        error: 'Bad Gateway',
      });
    }
  }
}
