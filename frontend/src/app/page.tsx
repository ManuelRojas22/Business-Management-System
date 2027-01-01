'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit, Trash2, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { Product } from '@/types/product';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Modal } from '@/components/Modal';
import { Table } from '@/components/Table';
import { ProductForm } from '@/components/ProductForm';

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getProducts();
      setProducts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleCreate = async (data: { name: string; sku: string; price: number }) => {
    setSubmitLoading(true);
    try {
      await api.createProduct(data);
      setIsModalOpen(false);
      await fetchProducts();
    } catch (err) {
      throw err; // Let the form handle the error
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleUpdate = async (data: { name?: string; sku?: string; price?: number }) => {
    if (!editingProduct) return;
    setSubmitLoading(true);
    try {
      await api.updateProduct(editingProduct.id, data);
      setIsModalOpen(false);
      setEditingProduct(null);
      await fetchProducts();
    } catch (err) {
      throw err;
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingProductId) return;
    try {
      await api.deleteProduct(deletingProductId);
      setDeletingProductId(null);
      await fetchProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product');
    }
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setIsModalOpen(true);
  };

  const openDeleteModal = (id: string) => {
    setDeletingProductId(id);
  };

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (product: Product) => (
        <div className="font-medium text-gray-900">{product.name}</div>
      ),
    },
    {
      key: 'sku',
      header: 'SKU',
      render: (product: Product) => (
        <span className="font-mono text-sm text-gray-600 bg-gray-50 px-2 py-0.5 rounded">{product.sku}</span>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      render: (product: Product) => (
        <div className="font-medium text-gray-900">{formatCurrency(product.price)}</div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (product: Product) => (
        <div className="text-sm text-gray-500">{formatDate(product.createdAt)}</div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (product: Product) => (
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openEditModal(product)}
            aria-label={`Edit ${product.name}`}
          >
            <Edit className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openDeleteModal(product.id)}
            aria-label={`Delete ${product.name}`}
          >
            <Trash2 className="w-4 h-4 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Products</h1>
            <p className="mt-1 text-sm text-gray-500">Manage your product inventory</p>
          </div>
          <Button onClick={openCreateModal}>
            <Plus className="w-4 h-4 mr-2" />
            Add Product
          </Button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3" role="alert">
            <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-red-800">{error}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={fetchProducts}>
              Retry
            </Button>
          </div>
        )}

        {/* Search and Table */}
        <div className="card">
          <div className="p-6 border-b border-gray-100">
            <div className="max-w-md">
              <Input
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                label="Search"
              />
            </div>
          </div>
          <div className="p-6">
            <Table
              columns={columns}
              data={filteredProducts}
              keyExtractor={(product) => product.id}
              loading={loading}
              emptyMessage={searchTerm ? 'No products match your search' : 'No products yet. Create your first product!'}
            />
          </div>
        </div>

        {/* Create/Edit Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingProduct(null);
          }}
          title={editingProduct ? 'Edit Product' : 'Create Product'}
          size="md"
        >
          <ProductForm
            initialData={editingProduct}
            onSubmit={editingProduct ? handleUpdate : handleCreate}
            onCancel={() => {
              setIsModalOpen(false);
              setEditingProduct(null);
            }}
            isLoading={submitLoading}
            submitLabel={editingProduct ? 'Update' : 'Create'}
          />
        </Modal>

        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={!!deletingProductId}
          onClose={() => setDeletingProductId(null)}
          title="Delete Product"
          size="sm"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <AlertCircle className="w-6 h-6 text-yellow-500 flex-shrink-0" />
              <p className="text-sm text-yellow-800">
                Are you sure you want to delete this product? This action cannot be undone.
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setDeletingProductId(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleDelete} loading={submitLoading}>
                Delete
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </div>
  );
}