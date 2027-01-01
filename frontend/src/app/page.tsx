'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, Edit, Trash2, AlertCircle, ChevronLeft, ChevronRight, Filter, X, LogOut, User } from 'lucide-react';
import { Product, ProductQueryParams, PaginatedResponse } from '@/types/product';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Modal } from '@/components/Modal';
import { Table } from '@/components/Table';
import { ProductForm } from '@/components/ProductForm';
import { useAuth } from '@/context/AuthContext';

export default function ProductsPage() {
  const { user, logout } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [queryParams, setQueryParams] = useState<ProductQueryParams>({
    page: 1,
    limit: 10,
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [meta, setMeta] = useState<PaginatedResponse<Product>['meta']>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.getProducts(queryParams);
      setProducts(response.data);
      setMeta(response.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [queryParams]);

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
      throw err;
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

  const handleLogout = async () => {
    await logout();
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setIsModalOpen(true);
  };

  const openDeleteModal = (id: string) => {
    setDeletingProductId(id);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= meta.totalPages) {
      setQueryParams((prev) => ({ ...prev, page: newPage }));
    }
  };

  const handleSearch = (searchTerm: string) => {
    setQueryParams((prev) => ({ ...prev, search: searchTerm, page: 1 }));
  };

  const handleFilterChange = (filters: Partial<ProductQueryParams>) => {
    setQueryParams((prev) => ({ ...prev, ...filters, page: 1 }));
  };

  const clearFilters = () => {
    setQueryParams({
      page: 1,
      limit: 10,
      search: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });
  };

  const hasActiveFilters = useMemo(() => {
    return !!(queryParams.search || queryParams.minPrice !== undefined || queryParams.maxPrice !== undefined);
  }, [queryParams.search, queryParams.minPrice, queryParams.maxPrice]);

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
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 px-3 py-2 bg-gray-50 rounded-lg">
              <User className="w-5 h-5 text-gray-400" />
              <span className="text-sm text-gray-700">{user?.name || user?.email}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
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

        {/* Search, Filters and Table */}
        <div className="card">
          <div className="p-6 border-b border-gray-100">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 max-w-md">
                <Input
                  placeholder="Search products..."
                  value={queryParams.search || ''}
                  onChange={(e) => handleSearch(e.target.value)}
                  label="Search"
                  leftIcon={<Search className="w-4 h-4 text-gray-400" />}
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant={showFilters ? 'primary' : 'secondary'}
                  onClick={() => setShowFilters(!showFilters)}
                  className="whitespace-nowrap"
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Filters
                </Button>
              </div>
            </div>

            {/* Advanced Filters */}
            {showFilters && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Input
                  placeholder="Min Price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={queryParams.minPrice ?? ''}
                  onChange={(e) => handleFilterChange({ minPrice: e.target.value ? parseFloat(e.target.value) : undefined })}
                  label="Min Price"
                />
                <Input
                  placeholder="Max Price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={queryParams.maxPrice ?? ''}
                  onChange={(e) => handleFilterChange({ maxPrice: e.target.value ? parseFloat(e.target.value) : undefined })}
                  label="Max Price"
                />
                <div className="flex items-end">
                  <select
                    value={queryParams.sortBy}
                    onChange={(e) => handleFilterChange({ sortBy: e.target.value as ProductQueryParams['sortBy'] })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                  >
                    <option value="name">Sort by Name</option>
                    <option value="sku">Sort by SKU</option>
                    <option value="price">Sort by Price</option>
                    <option value="createdAt">Sort by Created</option>
                    <option value="updatedAt">Sort by Updated</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <select
                    value={queryParams.sortOrder}
                    onChange={(e) => handleFilterChange({ sortOrder: e.target.value as ProductQueryParams['sortOrder'] })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                  >
                    <option value="asc">Ascending</option>
                    <option value="desc">Descending</option>
                  </select>
                </div>
              </div>
            )}

            {hasActiveFilters && (
              <div className="mt-4 flex items-center gap-2">
                <span className="text-sm text-gray-500">Active filters:</span>
                {queryParams.search && (
                  <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                    Search: {queryParams.search}
                    <Button variant="ghost" size="sm" className="p-0 ml-1" onClick={() => handleFilterChange({ search: '' })}>
                      <X className="w-3 h-3" />
                    </Button>
                  </span>
                )}
                {queryParams.minPrice !== undefined && (
                  <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                    Min: {formatCurrency(queryParams.minPrice)}
                    <Button variant="ghost" size="sm" className="p-0 ml-1" onClick={() => handleFilterChange({ minPrice: undefined })}>
                      <X className="w-3 h-3" />
                    </Button>
                  </span>
                )}
                {queryParams.maxPrice !== undefined && (
                  <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                    Max: {formatCurrency(queryParams.maxPrice)}
                    <Button variant="ghost" size="sm" className="p-0 ml-1" onClick={() => handleFilterChange({ maxPrice: undefined })}>
                      <X className="w-3 h-3" />
                    </Button>
                  </span>
                )}
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Clear all
                </Button>
              </div>
            )}
          </div>

          <div className="p-6">
            <Table
              columns={columns}
              data={products}
              keyExtractor={(product) => product.id}
              loading={loading}
              emptyMessage={queryParams.search ? 'No products match your search' : 'No products yet. Create your first product!'}
            />
          </div>

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing <span className="font-medium">{(meta.page - 1) * meta.limit + 1}</span> to{' '}
                  <span className="font-medium">{Math.min(meta.page * meta.limit, meta.total)}</span> of{' '}
                  <span className="font-medium">{meta.total}</span> results
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handlePageChange(meta.page - 1)}
                    disabled={!meta.hasPreviousPage}
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <span className="px-3 text-sm text-gray-700">
                    Page {meta.page} of {meta.totalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handlePageChange(meta.page + 1)}
                    disabled={!meta.hasNextPage}
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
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