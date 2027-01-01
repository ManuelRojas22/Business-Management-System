import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

export class ProductResponseDto {
  @ApiProperty({ example: 'uuid-string', description: 'Unique product identifier' })
  @Expose()
  id!: string;

  @ApiProperty({ example: 'Laptop Pro 15', description: 'Product name' })
  @Expose()
  name!: string;

  @ApiProperty({ example: 'LAP-PRO-15', description: 'Unique SKU code' })
  @Expose()
  sku!: string;

  @ApiProperty({ example: 1299.99, description: 'Product price' })
  @Expose()
  @Type(() => Number)
  price!: number;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z', description: 'Creation timestamp' })
  @Expose()
  createdAt!: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z', description: 'Last update timestamp' })
  @Expose()
  updatedAt!: Date;
}