import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductResponseDto } from './dto/product.response.dto';
import { ProductQueryDto, PaginatedResult, ProductSortBy, SortOrder } from './dto/product-query.dto';
import { Prisma } from '../../../../../generated/prisma/inventory-client';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createProductDto: CreateProductDto): Promise<ProductResponseDto> {
    try {
      const product = await this.prisma.product.create({
        data: {
          name: createProductDto.name,
          sku: createProductDto.sku.toUpperCase(),
          price: createProductDto.price,
        },
      });
      return this.toResponseDto(product);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          const target = error.meta?.target as string[] | undefined;
          if (target?.includes('sku')) {
            throw new ConflictException(
              `Product with SKU "${createProductDto.sku.toUpperCase()}" already exists`,
            );
          }
        }
      }
      throw new InternalServerErrorException('Failed to create product');
    }
  }

  async findAll(query: ProductQueryDto): Promise<PaginatedResult<ProductResponseDto>> {
    const { page = 1, limit = 10, search, minPrice, maxPrice, sortBy = ProductSortBy.CREATED_AT, sortOrder = SortOrder.DESC } = query;

    const where: Prisma.ProductWhereInput = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) where.price.gte = minPrice;
      if (maxPrice !== undefined) where.price.lte = maxPrice;
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data: products.map((product) => this.toResponseDto(product)),
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  async findOne(id: string): Promise<ProductResponseDto> {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID "${id}" not found`);
    }

    return this.toResponseDto(product);
  }

  async findBySku(sku: string): Promise<ProductResponseDto | null> {
    const product = await this.prisma.product.findUnique({
      where: { sku: sku.toUpperCase() },
    });

    return product ? this.toResponseDto(product) : null;
  }

  async update(id: string, updateProductDto: UpdateProductDto): Promise<ProductResponseDto> {
    await this.findOne(id); // Ensure product exists

    try {
      const data: Prisma.ProductUpdateInput = {};
      if (updateProductDto.name !== undefined) data.name = updateProductDto.name;
      if (updateProductDto.sku !== undefined) data.sku = updateProductDto.sku.toUpperCase();
      if (updateProductDto.price !== undefined) data.price = updateProductDto.price;

      const product = await this.prisma.product.update({
        where: { id },
        data,
      });
      return this.toResponseDto(product);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          const target = error.meta?.target as string[] | undefined;
          if (target?.includes('sku')) {
            throw new ConflictException(
              `Product with SKU "${updateProductDto.sku?.toUpperCase()}" already exists`,
            );
          }
        }
        if (error.code === 'P2025') {
          throw new NotFoundException(`Product with ID "${id}" not found`);
        }
      }
      throw new InternalServerErrorException('Failed to update product');
    }
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id); // Ensure product exists

    try {
      await this.prisma.product.delete({
        where: { id },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          throw new NotFoundException(`Product with ID "${id}" not found`);
        }
      }
      throw new InternalServerErrorException('Failed to delete product');
    }
  }

  private toResponseDto(product: {
    id: string;
    name: string;
    sku: string;
    price: Prisma.Decimal;
    createdAt: Date;
    updatedAt: Date;
  }): ProductResponseDto {
    return {
      id: product.id,
      name: product.name,
      sku: product.sku,
      price: Number(product.price),
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }
}
