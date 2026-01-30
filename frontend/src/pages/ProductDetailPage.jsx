import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Heart, ShoppingBag, Share2, Minus, Plus, Star, Check, Truck, RotateCcw, Shield } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../components/ui/accordion';
import { Dialog, DialogContent, DialogTrigger } from '../components/ui/dialog';
import ProductCard from '../components/common/ProductCard';
import { useCartStore, useWishlistStore, useAuthStore } from '../store/useStore';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCartStore();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlistStore();
  const { isAuthenticated, token } = useAuthStore();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [isZoomed, setIsZoomed] = useState(false);

  const isWishlisted = product ? isInWishlist(product.id) : false;

  useEffect(() => {
    const fetchProduct = async () => {
      setIsLoading(true);
      try {
        const response = await axios.get(`${API}/products/${id}`);
        setProduct(response.data);
        setSelectedSize(response.data.sizes[0]);
        setSelectedColor(response.data.colors[0]?.name);

        // Fetch related products
        const relatedRes = await axios.get(`${API}/products?category=${response.data.category}&limit=4`);
        setRelatedProducts(relatedRes.data.filter(p => p.id !== id).slice(0, 4));

        // Fetch reviews
        const reviewsRes = await axios.get(`${API}/reviews/${id}`);
        setReviews(reviewsRes.data);
      } catch (error) {
        console.error('Failed to fetch product:', error);
        toast.error('Product not found');
        navigate('/shop');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProduct();
    window.scrollTo(0, 0);
  }, [id, navigate]);

  const handleAddToCart = async () => {
    if (!selectedSize || !selectedColor) {
      toast.error('Please select size and color');
      return;
    }

    const result = await addToCart(product, quantity, selectedSize, selectedColor);
    if (result.success) {
      toast.success(`${product.name} added to cart!`);
    } else {
      toast.error(result.error || 'Failed to add to cart');
    }
  };

  const handleBuyNow = async () => {
    if (!selectedSize || !selectedColor) {
      toast.error('Please select size and color');
      return;
    }

    await addToCart(product, quantity, selectedSize, selectedColor);
    navigate('/cart');
  };

  const handleWishlistToggle = async () => {
    if (isWishlisted) {
      await removeFromWishlist(product.id);
      toast.success('Removed from wishlist');
    } else {
      await addToWishlist(product);
      toast.success('Added to wishlist');
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: product.short_description,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard!');
    }
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % product.images.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + product.images.length) % product.images.length);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <div className="container-custom py-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="animate-pulse">
              <div className="aspect-[3/4] bg-slate-200 rounded" />
              <div className="flex gap-2 mt-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="w-20 h-20 bg-slate-200 rounded" />
                ))}
              </div>
            </div>
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-slate-200 rounded w-3/4" />
              <div className="h-6 bg-slate-200 rounded w-1/4" />
              <div className="h-4 bg-slate-200 rounded w-full" />
              <div className="h-4 bg-slate-200 rounded w-2/3" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const discountPercent = product.compare_price
    ? Math.round(((product.compare_price - product.price) / product.compare_price) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-white">
      {/* Breadcrumb */}
      <div className="bg-slate-50 border-b">
        <div className="container-custom py-4">
          <nav className="flex items-center gap-2 text-sm">
            <Link to="/" className="text-slate-500 hover:text-primary">Home</Link>
            <span className="text-slate-300">/</span>
            <Link to="/shop" className="text-slate-500 hover:text-primary">Shop</Link>
            <span className="text-slate-300">/</span>
            <Link to={`/shop?category=${product.category}`} className="text-slate-500 hover:text-primary">
              {product.category}
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-slate-900">{product.name}</span>
          </nav>
        </div>
      </div>

      <div className="container-custom py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Image Gallery */}
          <div>
            <div className="relative aspect-[3/4] overflow-hidden bg-slate-100 rounded-sm">
              <Dialog>
                <DialogTrigger asChild>
                  <img
                    src={product.images[currentImageIndex]}
                    alt={product.name}
                    className="w-full h-full object-cover cursor-zoom-in"
                    data-testid="product-main-image"
                  />
                </DialogTrigger>
                <DialogContent className="max-w-4xl p-0">
                  <img
                    src={product.images[currentImageIndex]}
                    alt={product.name}
                    className="w-full h-auto"
                  />
                </DialogContent>
              </Dialog>

              {product.images.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-md transition-all"
                    data-testid="prev-image-btn"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-md transition-all"
                    data-testid="next-image-btn"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {/* Badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                {discountPercent > 0 && (
                  <Badge className="bg-accent text-white font-bold text-sm">
                    -{discountPercent}% OFF
                  </Badge>
                )}
                {product.is_trending && (
                  <Badge className="bg-secondary text-white font-bold">
                    Trending
                  </Badge>
                )}
              </div>
            </div>

            {/* Thumbnails */}
            {product.images.length > 1 && (
              <div className="flex gap-3 mt-4 overflow-x-auto scrollbar-hide">
                {product.images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`w-20 h-20 flex-shrink-0 rounded-sm overflow-hidden border-2 transition-all ${
                      index === currentImageIndex ? 'border-primary' : 'border-transparent hover:border-slate-300'
                    }`}
                    data-testid={`thumbnail-${index}`}
                  >
                    <img src={image} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div>
            <h1 className="font-heading text-3xl lg:text-4xl font-bold uppercase tracking-tight text-slate-900" data-testid="product-title">
              {product.name}
            </h1>

            {/* Rating */}
            {product.review_count > 0 && (
              <div className="flex items-center gap-2 mt-3">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.round(product.average_rating)
                          ? 'text-yellow-400 fill-current'
                          : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-slate-500">
                  {product.average_rating} ({product.review_count} reviews)
                </span>
              </div>
            )}

            {/* Price */}
            <div className="flex items-center gap-3 mt-4">
              <span className="text-3xl font-bold text-slate-900" data-testid="product-price">
                ₹{product.price.toLocaleString()}
              </span>
              {product.compare_price && (
                <>
                  <span className="text-xl text-slate-400 line-through">
                    ₹{product.compare_price.toLocaleString()}
                  </span>
                  <Badge className="bg-green-100 text-green-700">
                    Save ₹{(product.compare_price - product.price).toLocaleString()}
                  </Badge>
                </>
              )}
            </div>

            {/* Short Description */}
            <p className="text-slate-600 mt-4 leading-relaxed">
              {product.short_description || product.description.substring(0, 200)}
            </p>

            {/* SKU & Availability */}
            <div className="flex items-center gap-4 mt-4 text-sm">
              <span className="text-slate-500">SKU: {product.sku}</span>
              <span className={product.stock > 0 ? 'text-green-600' : 'text-red-600'}>
                {product.stock > 0 ? (
                  <span className="flex items-center gap-1">
                    <Check className="w-4 h-4" /> In Stock ({product.stock} available)
                  </span>
                ) : (
                  'Out of Stock'
                )}
              </span>
            </div>

            {/* Size Selection */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <label className="font-heading font-bold uppercase text-sm">Size</label>
                <button className="text-sm text-primary hover:underline" data-testid="size-guide-btn">
                  Size Guide
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`px-4 py-2 font-medium border transition-all ${
                      selectedSize === size
                        ? 'bg-primary text-white border-primary'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-primary'
                    }`}
                    data-testid={`size-${size.toLowerCase()}`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Selection */}
            <div className="mt-6">
              <label className="font-heading font-bold uppercase text-sm block mb-3">
                Color: <span className="font-normal text-slate-600">{selectedColor}</span>
              </label>
              <div className="flex flex-wrap gap-3">
                {product.colors.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => setSelectedColor(color.name)}
                    className={`w-10 h-10 rounded-full border-2 transition-all ${
                      selectedColor === color.name
                        ? 'border-primary ring-2 ring-primary/30'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                    style={{ backgroundColor: color.hex }}
                    title={color.name}
                    data-testid={`color-${color.name.toLowerCase().replace(' ', '-')}`}
                  />
                ))}
              </div>
            </div>

            {/* Quantity */}
            <div className="mt-6">
              <label className="font-heading font-bold uppercase text-sm block mb-3">Quantity</label>
              <div className="flex items-center gap-4">
                <div className="flex items-center border border-slate-200 rounded-sm">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-3 hover:bg-slate-50 transition-colors"
                    data-testid="quantity-decrease"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center font-medium" data-testid="quantity-value">{quantity}</span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    className="p-3 hover:bg-slate-50 transition-colors"
                    data-testid="quantity-increase"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 mt-8">
              <Button
                size="lg"
                className="flex-1 btn-primary text-lg"
                onClick={handleAddToCart}
                disabled={product.stock === 0}
                data-testid="add-to-cart-btn"
              >
                <ShoppingBag className="w-5 h-5 mr-2" />
                Add to Cart
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="flex-1 text-lg"
                onClick={handleWishlistToggle}
                data-testid="wishlist-btn"
              >
                <Heart className={`w-5 h-5 mr-2 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
                {isWishlisted ? 'Wishlisted' : 'Add to Wishlist'}
              </Button>
            </div>

            <Button
              size="lg"
              className="w-full mt-3 btn-accent text-lg"
              onClick={handleBuyNow}
              disabled={product.stock === 0}
              data-testid="buy-now-btn"
            >
              Buy Now
            </Button>

            {/* Share */}
            <div className="flex items-center gap-4 mt-6">
              <Button variant="ghost" size="sm" onClick={handleShare} data-testid="share-btn">
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
            </div>

            {/* Benefits */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-8 border-t">
              <div className="flex items-center gap-3">
                <Truck className="w-6 h-6 text-primary" />
                <div className="text-sm">
                  <p className="font-medium">Free Shipping</p>
                  <p className="text-slate-500">On orders over ₹999</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <RotateCcw className="w-6 h-6 text-primary" />
                <div className="text-sm">
                  <p className="font-medium">Easy Returns</p>
                  <p className="text-slate-500">7-day return policy</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Shield className="w-6 h-6 text-primary" />
                <div className="text-sm">
                  <p className="font-medium">Secure Payment</p>
                  <p className="text-slate-500">100% secure checkout</p>
                </div>
              </div>
            </div>

            {/* Product Details Accordion */}
            <Accordion type="single" collapsible className="mt-8">
              <AccordionItem value="description">
                <AccordionTrigger className="font-heading font-bold uppercase">
                  Description
                </AccordionTrigger>
                <AccordionContent>
                  <p className="text-slate-600 leading-relaxed">{product.description}</p>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="material">
                <AccordionTrigger className="font-heading font-bold uppercase">
                  Material & Care
                </AccordionTrigger>
                <AccordionContent>
                  <p className="text-slate-600">
                    <strong>Material:</strong> {product.material || 'Premium quality fabric'}
                  </p>
                  <p className="text-slate-600 mt-2">
                    <strong>Care:</strong> {product.care_instructions || 'Machine wash cold, tumble dry low'}
                  </p>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="shipping">
                <AccordionTrigger className="font-heading font-bold uppercase">
                  Shipping & Returns
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="text-slate-600 space-y-2">
                    <li>• Free shipping on orders above ₹999</li>
                    <li>• Standard delivery: 5-7 business days</li>
                    <li>• Express delivery: 2-3 business days (₹149)</li>
                    <li>• Easy 7-day return and exchange policy</li>
                    <li>• Cash on Delivery available (₹50 extra)</li>
                  </ul>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>

        {/* Reviews Section */}
        <section className="mt-16 pt-16 border-t" data-testid="reviews-section">
          <h2 className="font-heading text-2xl lg:text-3xl font-bold uppercase tracking-tight text-slate-900 mb-8">
            Customer Reviews
          </h2>

          {reviews.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-sm">
              <p className="text-slate-500 mb-4">No reviews yet. Be the first to review!</p>
              {isAuthenticated && (
                <Button variant="outline">Write a Review</Button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {reviews.map((review) => (
                <div key={review.id} className="bg-slate-50 p-6 rounded-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{review.user_name}</span>
                        {review.is_verified && (
                          <Badge variant="secondary" className="text-xs">Verified Purchase</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < review.rating ? 'text-yellow-400 fill-current' : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <span className="text-sm text-slate-500">
                      {new Date(review.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  {review.title && (
                    <h4 className="font-medium mt-3">{review.title}</h4>
                  )}
                  <p className="text-slate-600 mt-2">{review.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-16 border-t" data-testid="related-products">
            <h2 className="font-heading text-2xl lg:text-3xl font-bold uppercase tracking-tight text-slate-900 mb-8">
              You May Also Like
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default ProductDetailPage;
