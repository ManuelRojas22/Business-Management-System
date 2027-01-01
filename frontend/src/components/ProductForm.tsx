'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Product, CreateProductInput, UpdateProductInput } from '@/types/product';
import { Button } from './Button';
import { Input } from './Input';
import { cn } from '@/lib/utils';

const productSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255, 'Name must be less than 255 characters'),
  sku: z.string().min(1, 'SKU is required').max(100, 'SKU must be less than 100 characters'),
  price: z.coerce.number().positive('Price must be greater than 0').max(999999.99, 'Price is too large'),
});

type ProductFormData = z.infer<typeof productSchema>;

interface ProductFormProps {
  initialData?: Product | null;
  onSubmit: (data: { name: string; sku: string; price: number }) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
  submitLabel?: string;
}

export function ProductForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  submitLabel = 'Save',
}: ProductFormProps) {
  const isEditing = !!initialData;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: initialData?.name || '',
      sku: initialData?.sku || '',
      price: initialData?.price ?? 0,
    },
  });

  const onFormSubmit = async (data: ProductFormData) => {
    await onSubmit({
      name: data.name,
      sku: data.sku.toUpperCase(),
      price: data.price,
    });
  };

  // Reset form when initialData changes
  if (initialData) {
    reset({
      name: initialData.name,
      sku: initialData.sku,
      price: initialData.price,
    });
  }

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4" noValidate>
      <Input
        label="Product Name"
        placeholder="Enter product name"
        error={errors.name?.message}
        {...register('name')}
        autoFocus
      />

      <Input
        label="SKU"
        placeholder="Enter SKU (e.g., LAP-PRO-15)"
        error={errors.sku?.message}
        helperText="Unique identifier for the product"
        {...register('sku')}
      />

      <Input
        label="Price (USD)"
        type="number"
        step="0.01"
        min="0.01"
        placeholder="0.00"
        error={errors.price?.message}
        {...register('price', { valueAsNumber: true })}
      />

      <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={isLoading}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}