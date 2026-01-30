import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, ShoppingBag, Tag, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { useCartStore, useAuthStore } from '../store/useStore';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CartPage = () => {
  const navigate = useNavigate();
  const { items, fetchCart, updateQuantity, removeFromCart, getCartTotal } = useCartStore();
  const { isAuthenticated, token } = useAuthStore();
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      fetchCart();
    }
  }, [isAuthenticated, fetchCart]);

  const subtotal = getCartTotal();
  const shipping = subtotal >= 999 ? 0 : 49;
  const tax = Math.round((subtotal - discount) * 0.18);
  const total = subtotal + shipping + tax - discount;

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      toast.error('Please enter a coupon code');
      return;
    }

    setIsApplyingCoupon(true);
    try {
      const response = await axios.get(`${API}/coupons/validate/${couponCode}?subtotal=${subtotal}`);
      setDiscount(response.data.discount);
      setAppliedCoupon(response.data.coupon);
      toast.success(`Coupon applied! You save ₹${response.data.discount}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Invalid coupon code');
      setDiscount(0);
      setAppliedCoupon(null);
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setDiscount(0);
    setAppliedCoupon(null);
    setCouponCode('');
    toast.success('Coupon removed');
  };

  const handleCheckout = () => {
    if (!isAuthenticated) {
      toast.error('Please login to proceed to checkout');
      navigate('/login?redirect=/checkout');
      return;
    }
    navigate('/checkout', { state: { couponCode: appliedCoupon?.code, discount } });
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="container-custom py-16">
          <div className="max-w-md mx-auto text-center">
            <div className="w-24 h-24 mx-auto bg-slate-100 rounded-full flex items-center justify-center mb-6">
              <ShoppingBag className="w-12 h-12 text-slate-300" />
            </div>
            <h1 className="font-heading text-2xl font-bold uppercase text-slate-900 mb-4">
              Your Cart is Empty
            </h1>
            <p className="text-slate-500 mb-8">
              Looks like you haven't added anything to your cart yet. Start shopping to fill it up!
            </p>
            <Link to="/shop">
              <Button size="lg" className="btn-primary" data-testid="start-shopping-btn">
                Start Shopping
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="container-custom py-8">
          <h1 className="font-heading text-3xl lg:text-4xl font-bold uppercase tracking-tight text-slate-900">
            Shopping Cart
          </h1>
          <p className="text-slate-500 mt-2">{items.length} item{items.length > 1 ? 's' : ''} in your cart</p>
        </div>
      </div>

      <div className="container-custom py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white p-4 sm:p-6 rounded-sm border border-slate-200"
                data-testid={`cart-item-${item.id}`}
              >
                <div className="flex gap-4 sm:gap-6">
                  {/* Product Image */}
                  <Link
                    to={`/product/${item.product_id}`}
                    className="w-24 sm:w-32 h-32 sm:h-40 flex-shrink-0 overflow-hidden rounded-sm bg-slate-100"
                  >
                    <img
                      src={item.product?.images?.[0]}
                      alt={item.product?.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  {/* Product Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between">
                      <div>
                        <Link to={`/product/${item.product_id}`}>
                          <h3 className="font-heading font-bold text-lg text-slate-900 hover:text-primary transition-colors">
                            {item.product?.name}
                          </h3>
                        </Link>
                        <p className="text-sm text-slate-500 mt-1">
                          Size: {item.size} | Color: {item.color}
                        </p>
                        {item.customization && (
                          <p className="text-sm text-secondary mt-1">
                            Custom Design Applied
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-slate-400 hover:text-red-500 transition-colors p-1"
                        data-testid={`remove-item-${item.id}`}
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="flex items-end justify-between mt-4">
                      {/* Quantity */}
                      <div className="flex items-center border border-slate-200 rounded-sm">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="p-2 hover:bg-slate-50 transition-colors"
                          data-testid={`decrease-qty-${item.id}`}
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-10 text-center font-medium">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="p-2 hover:bg-slate-50 transition-colors"
                          data-testid={`increase-qty-${item.id}`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Price */}
                      <div className="text-right">
                        <p className="text-xl font-bold text-slate-900">
                          ₹{((item.product?.price || 0) * item.quantity).toLocaleString()}
                        </p>
                        {item.quantity > 1 && (
                          <p className="text-sm text-slate-500">
                            ₹{item.product?.price?.toLocaleString()} each
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Continue Shopping */}
            <Link to="/shop" className="inline-flex items-center text-primary hover:underline">
              <ArrowRight className="w-4 h-4 mr-2 rotate-180" />
              Continue Shopping
            </Link>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-sm border border-slate-200 sticky top-32">
              <h2 className="font-heading text-xl font-bold uppercase mb-6">Order Summary</h2>

              {/* Coupon Code */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  <Tag className="w-4 h-4 inline mr-1" />
                  Discount Code
                </label>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-sm p-3">
                    <div>
                      <p className="font-medium text-green-700">{appliedCoupon.code}</p>
                      <p className="text-sm text-green-600">-₹{discount.toLocaleString()} applied</p>
                    </div>
                    <button
                      onClick={handleRemoveCoupon}
                      className="text-green-600 hover:text-green-800"
                      data-testid="remove-coupon-btn"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      type="text"
                      placeholder="Enter code"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      className="flex-1"
                      data-testid="coupon-input"
                    />
                    <Button
                      variant="outline"
                      onClick={handleApplyCoupon}
                      disabled={isApplyingCoupon}
                      data-testid="apply-coupon-btn"
                    >
                      Apply
                    </Button>
                  </div>
                )}
                <p className="text-xs text-slate-500 mt-2">Try: WELCOME10 for 10% off</p>
              </div>

              {/* Price Breakdown */}
              <div className="space-y-3 py-4 border-t border-b">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString()}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>-₹{discount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? <span className="text-green-600">FREE</span> : `₹${shipping}`}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tax (18% GST)</span>
                  <span>₹{tax.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex justify-between py-4 text-xl font-bold">
                <span>Total</span>
                <span>₹{total.toLocaleString()}</span>
              </div>

              {subtotal < 999 && (
                <p className="text-sm text-slate-500 mb-4">
                  Add ₹{(999 - subtotal).toLocaleString()} more for free shipping!
                </p>
              )}

              <Button
                size="lg"
                className="w-full btn-primary text-lg"
                onClick={handleCheckout}
                data-testid="checkout-btn"
              >
                Proceed to Checkout
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>

              {/* Trust Badges */}
              <div className="flex items-center justify-center gap-4 mt-6 text-xs text-slate-500">
                <span>🔒 Secure Checkout</span>
                <span>🚚 Fast Delivery</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
