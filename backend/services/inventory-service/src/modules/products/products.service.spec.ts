import { Test, TestingModule } from '@nestjs/testing';
import { ProductsService } from './products.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductQueryDto, ProductSortBy, SortOrder } from './dto/product-query.dto';
import { Prisma } from '../../../../../generated/prisma/inventory-client';

describe('ProductsService', () => {
  let service: ProductsService;

  const mockProduct = {
    id: 'test-id',
    name: 'Test Product',
    sku: 'TEST-001',
    price: new Prisma.Decimal(99.99),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockProduct2 = {
    id: 'test-id-2',
    name: 'Another Product',
    sku: 'ANOTHER-001',
    price: new Prisma.Decimal(149.99),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const createMock = jest.fn().mockResolvedValue(mockProduct);
  const findManyMock = jest.fn().mockResolvedValue([mockProduct, mockProduct2]);
  const findUniqueMock = jest.fn().mockResolvedValue(mockProduct);
  const updateMock = jest.fn().mockResolvedValue(mockProduct);
  const deleteMock = jest.fn().mockResolvedValue(mockProduct);
  const countMock = jest.fn().mockResolvedValue(2);

  const mockPrismaService = {
    product: {
      create: createMock,
      findMany: findManyMock,
      findUnique: findUniqueMock,
      update: updateMock,
      delete: deleteMock,
      count: countMock,
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDto: CreateProductDto = {
      name: 'Test Product',
      sku: 'TEST-001',
      price: 99.99,
    };

    it('should create a product', async () => {
      const result = await service.create(createDto);
      expect(createMock).toHaveBeenCalledWith({
        data: { name: 'Test Product', sku: 'TEST-001', price: 99.99 },
      });
      expect(result).toEqual({
        id: 'test-id',
        name: 'Test Product',
        sku: 'TEST-001',
        price: 99.99,
        createdAt: mockProduct.createdAt,
        updatedAt: mockProduct.updatedAt,
      });
    });

    it('should throw ConflictException on duplicate SKU', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '5.0.0',
        meta: { target: ['sku'] },
      });
      createMock.mockRejectedValueOnce(error);

      await expect(service.create(createDto)).rejects.toThrow('already exists');
    });
  });

  describe('findAll', () => {
    it('should return paginated products with default params', async () => {
      const query: ProductQueryDto = { page: 1, limit: 10 };
      const result = await service.findAll(query);

      expect(findManyMock).toHaveBeenCalledWith({
        where: {},
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      });
      expect(countMock).toHaveBeenCalledWith({ where: {} });
      expect(result.data).toHaveLength(2);
      expect(result.meta).toEqual({
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      });
    });

    it('should search products by name', async () => {
      const query: ProductQueryDto = { page: 1, limit: 10, search: 'Test' };
      await service.findAll(query);

      expect(findManyMock).toHaveBeenCalledWith({
        where: {
          OR: [
            { name: { contains: 'Test', mode: 'insensitive' } },
            { sku: { contains: 'Test', mode: 'insensitive' } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      });
    });

    it('should filter products by price range', async () => {
      const query: ProductQueryDto = { page: 1, limit: 10, minPrice: 50, maxPrice: 200 };
      await service.findAll(query);

      expect(findManyMock).toHaveBeenCalledWith({
        where: { price: { gte: 50, lte: 200 } },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      });
    });

    it('should sort products by price ascending', async () => {
      const query: ProductQueryDto = { page: 1, limit: 10, sortBy: ProductSortBy.PRICE, sortOrder: SortOrder.ASC };
      await service.findAll(query);

      expect(findManyMock).toHaveBeenCalledWith({
        where: {},
        orderBy: { price: 'asc' },
        skip: 0,
        take: 10,
      });
    });

    it('should handle pagination correctly', async () => {
      const query: ProductQueryDto = { page: 2, limit: 5 };
      countMock.mockResolvedValueOnce(12);

      const result = await service.findAll(query);

      expect(findManyMock).toHaveBeenCalledWith({
        where: {},
        orderBy: { createdAt: 'desc' },
        skip: 5,
        take: 5,
      });
      expect(result.meta).toEqual({
        total: 12,
        page: 2,
        limit: 5,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: true,
      });
    });
  });

  describe('findOne', () => {
    it('should return a product by id', async () => {
      const result = await service.findOne('test-id');
      expect(findUniqueMock).toHaveBeenCalledWith({ where: { id: 'test-id' } });
      expect(result.id).toBe('test-id');
    });

    it('should throw NotFoundException if product not found', async () => {
      findUniqueMock.mockResolvedValueOnce(null);
      await expect(service.findOne('non-existent')).rejects.toThrow('not found');
    });
  });

  describe('update', () => {
    const updateDto: UpdateProductDto = { name: 'Updated Product' };

    it('should update a product', async () => {
      const result = await service.update('test-id', updateDto);
      expect(updateMock).toHaveBeenCalledWith({
        where: { id: 'test-id' },
        data: { name: 'Updated Product' },
      });
      expect(result.name).toBe('Test Product');
    });

    it('should throw NotFoundException if product not found', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Record not found', {
        code: 'P2025',
        clientVersion: '5.0.0',
      });
      updateMock.mockRejectedValueOnce(error);
      await expect(service.update('non-existent', updateDto)).rejects.toThrow('not found');
    });

    it('should throw ConflictException on duplicate SKU', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '5.0.0',
        meta: { target: ['sku'] },
      });
      updateMock.mockRejectedValueOnce(error);

      await expect(service.update('test-id', { sku: 'DUPLICATE' })).rejects.toThrow('already exists');
    });
  });

  describe('remove', () => {
    it('should delete a product', async () => {
      await service.remove('test-id');
      expect(deleteMock).toHaveBeenCalledWith({ where: { id: 'test-id' } });
    });

    it('should throw NotFoundException if product not found', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Record not found', {
        code: 'P2025',
        clientVersion: '5.0.0',
      });
      deleteMock.mockRejectedValueOnce(error);
      await expect(service.remove('non-existent')).rejects.toThrow('not found');
    });
  });
});
