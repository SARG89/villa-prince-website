import { useEffect, useState } from 'react';
import { projectId } from '../../utils/supabase/info';
import { Plus, Edit, Trash2, Package } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  billing_period: string;
  category: string;
  features: string[];
  is_active: boolean;
}

interface AdminProductsProps {
  session: any;
  role: 'admin' | 'staff';
}

export function AdminProducts({ session, role }: AdminProductsProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/admin/products`,
        {
          headers: { Authorization: `Bearer ${session.access_token}` },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setProducts(data.products || []);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (productId: string, isActive: boolean) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/admin/products/${productId}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ is_active: !isActive }),
        }
      );

      if (response.ok) {
        toast.success(isActive ? 'Product deactivated' : 'Product activated');
        fetchProducts();
      } else {
        toast.error('Failed to update product');
      }
    } catch (error) {
      console.error('Error updating product:', error);
      toast.error('Failed to update product');
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading products...</div>;
  }

  const categories = Array.from(new Set(products.map((p) => p.category)));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-gray-900">Products & Services</h2>
        {role === 'admin' && (
          <button className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        )}
      </div>

      {products.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No products found</p>
        </div>
      ) : (
        <div className="space-y-8">
          {categories.map((category) => (
            <div key={category}>
              <h3 className="text-gray-900 mb-4">{category}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {products
                  .filter((p) => p.category === category)
                  .map((product) => (
                    <div
                      key={product.id}
                      className={`bg-white rounded-lg shadow-sm border-2 p-6 ${
                        product.is_active ? 'border-gray-200' : 'border-gray-300 opacity-60'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h4 className="text-gray-900 mb-2">{product.name}</h4>
                          <p className="text-gray-600 text-sm">{product.description}</p>
                        </div>
                        {!product.is_active && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
                            Inactive
                          </span>
                        )}
                      </div>

                      <div className="mb-4">
                        <div className="flex items-baseline gap-1">
                          <span className="text-gray-900">£{product.price}</span>
                          <span className="text-gray-600 text-sm">/{product.billing_period}</span>
                        </div>
                      </div>

                      {product.features && product.features.length > 0 && (
                        <div className="mb-4">
                          <p className="text-gray-700 text-sm mb-2">Features:</p>
                          <ul className="space-y-1">
                            {product.features.slice(0, 3).map((feature, idx) => (
                              <li key={idx} className="text-gray-600 text-sm">
                                • {feature}
                              </li>
                            ))}
                            {product.features.length > 3 && (
                              <li className="text-gray-500 text-sm">
                                +{product.features.length - 3} more
                              </li>
                            )}
                          </ul>
                        </div>
                      )}

                      {role === 'admin' && (
                        <div className="flex items-center gap-2 pt-4 border-t border-gray-200">
                          <button
                            onClick={() => handleToggleActive(product.id, product.is_active)}
                            className={`flex-1 px-3 py-2 rounded-lg text-sm ${
                              product.is_active
                                ? 'bg-orange-100 text-orange-700 hover:bg-orange-200'
                                : 'bg-green-100 text-green-700 hover:bg-green-200'
                            }`}
                          >
                            {product.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}