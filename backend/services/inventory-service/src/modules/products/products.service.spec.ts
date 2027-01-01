import { Test, TestingModule } from '@nestjs/testing';
import { ProductsService } from './products.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Prisma } from '@prisma/client';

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

  const mockPrismaService = {
    product: {
      create: jest.fn().mockResolvedValue(mockProduct),
      findMany: jest.fn().mockResolvedValue([mockProduct]),
      findUnique: jest.fn().mockResolvedValue(mockProduct),
      update: jest.fn().mockResolvedValue(mockProduct),
      delete: jest.fn().mockResolvedValue(mockProduct),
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
      expect(mockPrismaService.product.create).toHaveBeenCalledWith({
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
      mockPrismaService.product.create.mockRejectedValueOnce(error);

      await expect(service.create(createDto)).rejects.toThrow('already exists');
    });
  });

  describe('findAll', () => {
    it('should return all products', async () => {
      const result = await service.findAll();
      expect(mockPrismaService.product.findMany).toHaveBeenCalledWith({ orderBy: { createdAt: 'desc' } });
      expect(result).toHaveLength(1);
    });
  });

  describe('findOne', () => {
    it('should return a product by id', async () => {
      const result = await service.findOne('test-id');
      expect(mockPrismaService.product.findUnique).toHaveBeenCalledWith({ where: { id: 'test-id' } });
      expect(result.id).toBe('test-id');
    });

    it('should throw NotFoundException if product not found', async () => {
      mockPrismaService.product.findUnique.mockResolvedValueOnce(null);
      await expect(service.findOne('non-existent')).rejects.toThrow('not found');
    });
  });

  describe('update', () => {
    const updateDto: UpdateProductDto = { name: 'Updated Product' };

    it('should update a product', async () => {
      const result = await service.update('test-id', updateDto);
      expect(mockPrismaService.product.update).toHaveBeenCalledWith({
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
      mockPrismaService.product.update.mockRejectedValueOnce(error);
      await expect(service.update('non-existent', updateDto)).rejects.toThrow('not found');
    });
  });

  describe('remove', () => {
    it('should delete a product', async () => {
      await service.remove('test-id');
      expect(mockPrismaService.product.delete).toHaveBeenCalledWith({ where: { id: 'test-id' } });
    });

    it('should throw NotFoundException if product not found', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Record not found', {
        code: 'P2025',
        clientVersion: '5.0.0',
      });
      mockPrismaService.product.delete.mockRejectedValueOnce(error);
      await expect(service.remove('non-existent')).rejects.toThrow('not found');
    });
  });
});
