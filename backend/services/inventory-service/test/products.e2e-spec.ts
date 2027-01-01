import { HttpStatus } from '@nestjs/common';
import request from 'supertest';
import { app, authToken, prisma } from './setup';
import { CreateProductDto } from '../src/modules/products/dto/create-product.dto';

describe('ProductsController (e2e)', () => {
  const createProductDto: CreateProductDto = {
    name: 'Test Product',
    sku: 'TEST-001',
    price: 99.99,
  };

  describe('/api/inventory/products (POST)', () => {
    it('should create a product', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/inventory/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createProductDto)
        .expect(HttpStatus.CREATED);

      expect(response.body).toMatchObject({
        name: createProductDto.name,
        sku: createProductDto.sku.toUpperCase(),
        price: createProductDto.price,
      });
      expect(response.body.id).toBeDefined();
      expect(response.body.createdAt).toBeDefined();
      expect(response.body.updatedAt).toBeDefined();
    });

    it('should return 400 for invalid data', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/inventory/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: '', sku: '', price: -1 })
        .expect(HttpStatus.BAD_REQUEST);

      expect(response.body.statusCode).toBe(HttpStatus.BAD_REQUEST);
      expect(response.body.message).toBeDefined();
    });

    it('should return 409 for duplicate SKU', async () => {
      await request(app.getHttpServer())
        .post('/api/inventory/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createProductDto)
        .expect(HttpStatus.CREATED);

      const response = await request(app.getHttpServer())
        .post('/api/inventory/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ ...createProductDto, name: 'Another Product' })
        .expect(HttpStatus.CONFLICT);

      expect(response.body.statusCode).toBe(HttpStatus.CONFLICT);
      expect(response.body.message).toContain('already exists');
    });
  });

  describe('/api/inventory/products (GET)', () => {
    beforeEach(async () => {
      await prisma.product.createMany({
        data: [
          { name: 'Laptop Pro', sku: 'LAP-001', price: 1299.99 },
          { name: 'Mouse Wireless', sku: 'MOU-001', price: 29.99 },
          { name: 'Keyboard Mechanical', sku: 'KEY-001', price: 89.99 },
          { name: 'Monitor 27"', sku: 'MON-001', price: 349.99 },
          { name: 'Headphones', sku: 'HEA-001', price: 149.99 },
        ],
      });
    });

    it('should return paginated products', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/inventory/products')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 3 })
        .expect(HttpStatus.OK);

      expect(response.body.data).toHaveLength(3);
      expect(response.body.meta.total).toBe(5);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(3);
      expect(response.body.meta.totalPages).toBe(2);
      expect(response.body.meta.hasNextPage).toBe(true);
      expect(response.body.meta.hasPreviousPage).toBe(false);
    });

    it('should search products by name', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/inventory/products')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ search: 'Laptop' })
        .expect(HttpStatus.OK);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].name).toBe('Laptop Pro');
    });

    it('should search products by SKU', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/inventory/products')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ search: 'MOU' })
        .expect(HttpStatus.OK);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].sku).toBe('MOU-001');
    });

    it('should filter products by price range', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/inventory/products')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ minPrice: 50, maxPrice: 200 })
        .expect(HttpStatus.OK);

      expect(response.body.data).toHaveLength(2);
      response.body.data.forEach((product: { price: number }) => {
        expect(product.price).toBeGreaterThanOrEqual(50);
        expect(product.price).toBeLessThanOrEqual(200);
      });
    });

    it('should sort products by price ascending', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/inventory/products')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ sortBy: 'price', sortOrder: 'asc' })
        .expect(HttpStatus.OK);

      const prices = response.body.data.map((p: { price: number }) => p.price);
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
    });

    it('should sort products by name descending', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/inventory/products')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ sortBy: 'name', sortOrder: 'desc' })
        .expect(HttpStatus.OK);

      const names = response.body.data.map((p: { name: string }) => p.name);
      expect(names).toEqual([...names].sort().reverse());
    });
  });

  describe('/api/inventory/products/:id (GET)', () => {
    let productId: string;

    beforeEach(async () => {
      const product = await prisma.product.create({
        data: createProductDto,
      });
      productId = product.id;
    });

    it('should return a product by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/inventory/products/${productId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.OK);

      expect(response.body).toMatchObject({
        id: productId,
        name: createProductDto.name,
        sku: createProductDto.sku.toUpperCase(),
        price: createProductDto.price,
      });
    });

    it('should return 404 for non-existent product', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/inventory/products/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.statusCode).toBe(HttpStatus.NOT_FOUND);
      expect(response.body.message).toContain('not found');
    });

    it('should return 400 for invalid UUID', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/inventory/products/invalid-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.BAD_REQUEST);

      expect(response.body.statusCode).toBe(HttpStatus.BAD_REQUEST);
    });
  });

  describe('/api/inventory/products/:id (PUT)', () => {
    let productId: string;

    beforeEach(async () => {
      const product = await prisma.product.create({
        data: createProductDto,
      });
      productId = product.id;
    });

    it('should update a product', async () => {
      const updateDto = { name: 'Updated Product', price: 199.99 };

      const response = await request(app.getHttpServer())
        .put(`/api/inventory/products/${productId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateDto)
        .expect(HttpStatus.OK);

      expect(response.body.name).toBe(updateDto.name);
      expect(response.body.price).toBe(updateDto.price);
      expect(response.body.sku).toBe(createProductDto.sku.toUpperCase());
    });

    it('should return 404 for non-existent product', async () => {
      const response = await request(app.getHttpServer())
        .put('/api/inventory/products/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Updated' })
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.statusCode).toBe(HttpStatus.NOT_FOUND);
    });

    it('should return 409 for duplicate SKU on update', async () => {
      // Create another product
      await request(app.getHttpServer())
        .post('/api/inventory/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Another', sku: 'ANOTHER-001', price: 50 })
        .expect(HttpStatus.CREATED);

      // Try to update first product with duplicate SKU
      const response = await request(app.getHttpServer())
        .put(`/api/inventory/products/${productId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ sku: 'ANOTHER-001' })
        .expect(HttpStatus.CONFLICT);

      expect(response.body.statusCode).toBe(HttpStatus.CONFLICT);
      expect(response.body.message).toContain('already exists');
    });
  });

  describe('/api/inventory/products/:id (DELETE)', () => {
    let productId: string;

    beforeEach(async () => {
      const product = await prisma.product.create({
        data: createProductDto,
      });
      productId = product.id;
    });

    it('should delete a product', async () => {
      await request(app.getHttpServer())
        .delete(`/api/inventory/products/${productId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.NO_CONTENT);

      const product = await prisma.product.findUnique({ where: { id: productId } });
      expect(product).toBeNull();
    });

    it('should return 404 for non-existent product', async () => {
      await request(app.getHttpServer())
        .delete('/api/inventory/products/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });
  });
});
