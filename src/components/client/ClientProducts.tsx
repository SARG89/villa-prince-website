import { useEffect, useState } from 'react';
import { projectId } from '../../utils/supabase/info';
import { ShoppingCart, CheckCircle, Package } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  billing_period: string;
  features: string[];
  category: string;
}

interface ClientProductsProps {
  session: any;
}

export function ClientProducts({ session }: ClientProductsProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/products`,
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

  const handlePurchase = async (productId: string) => {
    setPurchasing(productId);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/products/${productId}/purchase`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.checkoutUrl) {
          window.location.href = data.checkoutUrl;
        } else {
          toast.success('Product added! Invoice created.');
        }
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to purchase product');
      }
    } catch (error) {
      console.error('Error purchasing product:', error);
      toast.error('Failed to purchase product');
    } finally {
      setPurchasing(null);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading products...</div>;
  }

  const categories = Array.from(new Set(products.map((p) => p.category)));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-gray-900 mb-2">Add Services</h2>
        <p className="text-gray-600">Enhance your hosting with additional services and add-ons</p>
      </div>

      {products.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No products available</p>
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
                      className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 flex flex-col"
                    >
                      <div className="mb-4">
                        <h4 className="text-gray-900 mb-2">{product.name}</h4>
                        <p className="text-gray-600 text-sm">{product.description}</p>
                      </div>

                      <div className="mb-4">
                        <div className="flex items-baseline gap-1">
                          <span className="text-gray-900">£{product.price}</span>
                          <span className="text-gray-600 text-sm">/{product.billing_period}</span>
                        </div>
                      </div>

                      {product.features && product.features.length > 0 && (
                        <div className="mb-6 flex-1">
                          <p className="text-gray-700 text-sm mb-2">Includes:</p>
                          <ul className="space-y-2">
                            {product.features.map((feature, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-gray-600 text-sm">
                                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                                <span>{feature}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <button
                        onClick={() => handlePurchase(product.id)}
                        disabled={purchasing === product.id}
                        className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        {purchasing === product.id ? 'Processing...' : 'Add to Account'}
                      </button>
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