import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star, Eye } from 'lucide-react';
import { useCartStore, useWishlistStore, useAuthStore } from '../../store/useStore';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { toast } from 'sonner';

const ProductCard = ({ product, showQuickView = false, onQuickView }) => {
  const { addToCart } = useCartStore();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlistStore();
  const { isAuthenticated } = useAuthStore();

  const isWishlisted = isInWishlist(product.id);
  const discountPercent = product.compare_price
    ? Math.round(((product.compare_price - product.price) / product.compare_price) * 100)
    : 0;

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const defaultSize = product.sizes[0];
    const defaultColor = product.colors[0]?.name;
    
    const result = await addToCart(product, 1, defaultSize, defaultColor);
    if (result.success) {
      toast.success(`${product.name} added to cart!`);
    } else {
      toast.error(result.error || 'Failed to add to cart');
    }
  };

  const handleWishlistToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (isWishlisted) {
      await removeFromWishlist(product.id);
      toast.success('Removed from wishlist');
    } else {
      await addToWishlist(product);
      toast.success('Added to wishlist');
    }
  };

  const handleQuickView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onQuickView) onQuickView(product);
  };

  return (
    <Link
      to={`/product/${product.id}`}
      className="group card-product block"
      data-testid={`product-card-${product.id}`}
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-slate-100">
        {/* Product Image */}
        <img
          src={product.images[0]}
          alt={product.name}
          className="w-full h-full object-cover object-center product-image-zoom"
          loading="lazy"
        />
        
        {/* Secondary Image on Hover */}
        {product.images[1] && (
          <img
            src={product.images[1]}
            alt={`${product.name} - alternate`}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            loading="lazy"
          />
        )}

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {discountPercent > 0 && (
            <Badge className="bg-accent text-white font-bold" data-testid={`product-sale-badge-${product.id}`}>
              -{discountPercent}%
            </Badge>
          )}
          {product.is_trending && (
            <Badge className="bg-secondary text-white font-bold" data-testid={`product-trending-badge-${product.id}`}>
              Trending
            </Badge>
          )}
          {product.stock < 10 && product.stock > 0 && (
            <Badge variant="destructive" className="font-bold">
              Low Stock
            </Badge>
          )}
          {product.stock === 0 && (
            <Badge variant="secondary" className="bg-slate-800 text-white font-bold">
              Sold Out
            </Badge>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          onClick={handleWishlistToggle}
          className={`absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center transition-all ${
            isWishlisted
              ? 'bg-red-500 text-white'
              : 'bg-white/90 text-slate-700 hover:bg-white hover:text-red-500'
          }`}
          data-testid={`wishlist-btn-${product.id}`}
        >
          <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {/* Quick Actions */}
        <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
          <div className="flex gap-2">
            <Button
              onClick={handleAddToCart}
              className="flex-1 bg-primary hover:bg-primary-700 text-white font-bold uppercase text-sm"
              disabled={product.stock === 0}
              data-testid={`add-to-cart-btn-${product.id}`}
            >
              <ShoppingBag className="w-4 h-4 mr-2" />
              Add to Cart
            </Button>
            {showQuickView && (
              <Button
                onClick={handleQuickView}
                variant="secondary"
                className="bg-white hover:bg-slate-50"
                data-testid={`quick-view-btn-${product.id}`}
              >
                <Eye className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Product Info */}
      <div className="p-4">
        <h3 className="font-heading font-semibold text-slate-800 text-lg uppercase tracking-tight line-clamp-1 group-hover:text-primary transition-colors">
          {product.name}
        </h3>
        
        {/* Rating */}
        {product.review_count > 0 && (
          <div className="flex items-center gap-1 mt-1">
            <div className="flex items-center">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-3.5 h-3.5 ${
                    i < Math.round(product.average_rating)
                      ? 'text-yellow-400 fill-current'
                      : 'text-slate-300'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs text-slate-500">({product.review_count})</span>
          </div>
        )}

        {/* Price */}
        <div className="flex items-center gap-2 mt-2">
          <span className="text-xl font-bold text-slate-900">₹{product.price.toLocaleString()}</span>
          {product.compare_price && (
            <span className="text-sm text-slate-400 line-through">
              ₹{product.compare_price.toLocaleString()}
            </span>
          )}
        </div>

        {/* Colors */}
        {product.colors && product.colors.length > 1 && (
          <div className="flex items-center gap-1 mt-3">
            {product.colors.slice(0, 4).map((color, idx) => (
              <div
                key={idx}
                className="w-4 h-4 rounded-full border border-slate-200"
                style={{ backgroundColor: color.hex }}
                title={color.name}
              />
            ))}
            {product.colors.length > 4 && (
              <span className="text-xs text-slate-500 ml-1">+{product.colors.length - 4}</span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
};

export default ProductCard;
