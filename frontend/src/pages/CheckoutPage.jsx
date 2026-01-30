import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Check, CreditCard, Truck, Package, MapPin, ChevronRight, Loader2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { useCartStore, useAuthStore } from '../store/useStore';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const steps = [
  { id: 1, name: 'Shipping', icon: MapPin },
  { id: 2, name: 'Payment', icon: CreditCard },
  { id: 3, name: 'Review', icon: Package },
];

const CheckoutPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { items, getCartTotal, fetchCart, clearCart } = useCartStore();
  const { token, isAuthenticated, user } = useAuthStore();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [shippingMethod, setShippingMethod] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  
  // New address form
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    full_name: '',
    phone: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
    is_default: false,
  });

  const couponCode = location.state?.couponCode || '';
  const passedDiscount = location.state?.discount || 0;
  
  const subtotal = getCartTotal();
  const shippingCost = subtotal >= 999 ? 0 : (shippingMethod === 'express' ? 149 : 49);
  const codCharge = paymentMethod === 'cod' ? 50 : 0;
  const discount = passedDiscount;
  const tax = Math.round((subtotal - discount) * 0.18);
  const total = subtotal + shippingCost + codCharge + tax - discount;

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login?redirect=/checkout');
      return;
    }
    
    if (items.length === 0) {
      navigate('/cart');
      return;
    }

    fetchAddresses();
  }, [isAuthenticated, items.length, navigate]);

  const fetchAddresses = async () => {
    try {
      const response = await axios.get(`${API}/addresses`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAddresses(response.data);
      const defaultAddress = response.data.find(a => a.is_default) || response.data[0];
      if (defaultAddress) {
        setSelectedAddressId(defaultAddress.id);
      } else {
        setShowNewAddressForm(true);
      }
    } catch (error) {
      console.error('Failed to fetch addresses:', error);
    }
  };

  const handleAddAddress = async () => {
    if (!newAddress.full_name || !newAddress.phone || !newAddress.address_line1 || 
        !newAddress.city || !newAddress.state || !newAddress.pincode) {
      toast.error('Please fill all required fields');
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(`${API}/addresses`, newAddress, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAddresses([...addresses, response.data]);
      setSelectedAddressId(response.data.id);
      setShowNewAddressForm(false);
      setNewAddress({
        full_name: '',
        phone: '',
        address_line1: '',
        address_line2: '',
        city: '',
        state: '',
        pincode: '',
        country: 'India',
        is_default: false,
      });
      toast.success('Address added successfully');
    } catch (error) {
      toast.error('Failed to add address');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast.error('Please select a shipping address');
      return;
    }

    setIsLoading(true);
    try {
      const orderData = {
        address_id: selectedAddressId,
        shipping_method: shippingMethod,
        payment_method: paymentMethod,
        coupon_code: couponCode || null,
      };

      const response = await axios.post(`${API}/orders/create`, orderData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (paymentMethod === 'razorpay' && response.data.razorpay_order_id) {
        // Initialize Razorpay
        const options = {
          key: response.data.razorpay_key,
          amount: total * 100,
          currency: 'INR',
          name: 'YourFitWear',
          description: `Order #${response.data.order.order_number}`,
          order_id: response.data.razorpay_order_id,
          handler: async function (razorpayResponse) {
            try {
              await axios.post(
                `${API}/orders/verify-payment`,
                null,
                {
                  params: {
                    razorpay_order_id: razorpayResponse.razorpay_order_id,
                    razorpay_payment_id: razorpayResponse.razorpay_payment_id,
                    razorpay_signature: razorpayResponse.razorpay_signature,
                  },
                  headers: { Authorization: `Bearer ${token}` },
                }
              );
              toast.success('Payment successful!');
              navigate(`/order-success/${response.data.order.id}`);
            } catch (error) {
              toast.error('Payment verification failed');
            }
          },
          prefill: {
            name: user?.name,
            email: user?.email,
            contact: newAddress.phone || '',
          },
          theme: {
            color: '#2563EB',
          },
        };

        // Check if Razorpay is loaded
        if (window.Razorpay) {
          const rzp = new window.Razorpay(options);
          rzp.open();
        } else {
          toast.error('Payment gateway not loaded. Please refresh the page.');
        }
      } else {
        // COD order
        toast.success('Order placed successfully!');
        navigate(`/order-success/${response.data.order.id}`);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to place order');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedAddress = addresses.find(a => a.id === selectedAddressId);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="container-custom py-8">
          <h1 className="font-heading text-3xl lg:text-4xl font-bold uppercase tracking-tight text-slate-900">
            Checkout
          </h1>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="bg-white border-b">
        <div className="container-custom py-4">
          <div className="flex items-center justify-center">
            {steps.map((step, index) => (
              <React.Fragment key={step.id}>
                <div
                  className={`flex items-center gap-2 ${
                    currentStep >= step.id ? 'text-primary' : 'text-slate-400'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      currentStep > step.id
                        ? 'bg-primary text-white'
                        : currentStep === step.id
                        ? 'bg-primary text-white'
                        : 'bg-slate-100'
                    }`}
                  >
                    {currentStep > step.id ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <step.icon className="w-5 h-5" />
                    )}
                  </div>
                  <span className="font-medium hidden sm:block">{step.name}</span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`w-12 sm:w-24 h-1 mx-2 ${
                      currentStep > step.id ? 'bg-primary' : 'bg-slate-200'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      <div className="container-custom py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Step 1: Shipping */}
            {currentStep === 1 && (
              <div className="bg-white p-6 rounded-sm border border-slate-200" data-testid="shipping-step">
                <h2 className="font-heading text-xl font-bold uppercase mb-6">Shipping Address</h2>

                {/* Saved Addresses */}
                {addresses.length > 0 && !showNewAddressForm && (
                  <div className="space-y-4 mb-6">
                    <RadioGroup value={selectedAddressId} onValueChange={setSelectedAddressId}>
                      {addresses.map((address) => (
                        <div
                          key={address.id}
                          className={`flex items-start gap-4 p-4 border rounded-sm cursor-pointer transition-all ${
                            selectedAddressId === address.id
                              ? 'border-primary bg-primary/5'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                          onClick={() => setSelectedAddressId(address.id)}
                        >
                          <RadioGroupItem value={address.id} id={address.id} />
                          <div className="flex-1">
                            <p className="font-medium">{address.full_name}</p>
                            <p className="text-sm text-slate-600">
                              {address.address_line1}
                              {address.address_line2 && `, ${address.address_line2}`}
                            </p>
                            <p className="text-sm text-slate-600">
                              {address.city}, {address.state} - {address.pincode}
                            </p>
                            <p className="text-sm text-slate-500">Phone: {address.phone}</p>
                          </div>
                        </div>
                      ))}
                    </RadioGroup>
                    <Button
                      variant="outline"
                      onClick={() => setShowNewAddressForm(true)}
                      data-testid="add-new-address-btn"
                    >
                      + Add New Address
                    </Button>
                  </div>
                )}

                {/* New Address Form */}
                {showNewAddressForm && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="full_name">Full Name *</Label>
                        <Input
                          id="full_name"
                          value={newAddress.full_name}
                          onChange={(e) => setNewAddress({ ...newAddress, full_name: e.target.value })}
                          data-testid="address-name-input"
                        />
                      </div>
                      <div>
                        <Label htmlFor="phone">Phone Number *</Label>
                        <Input
                          id="phone"
                          value={newAddress.phone}
                          onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                          data-testid="address-phone-input"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="address_line1">Address Line 1 *</Label>
                      <Input
                        id="address_line1"
                        value={newAddress.address_line1}
                        onChange={(e) => setNewAddress({ ...newAddress, address_line1: e.target.value })}
                        placeholder="House/Flat No., Building Name, Street"
                        data-testid="address-line1-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="address_line2">Address Line 2</Label>
                      <Input
                        id="address_line2"
                        value={newAddress.address_line2}
                        onChange={(e) => setNewAddress({ ...newAddress, address_line2: e.target.value })}
                        placeholder="Landmark (optional)"
                        data-testid="address-line2-input"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="city">City *</Label>
                        <Input
                          id="city"
                          value={newAddress.city}
                          onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                          data-testid="address-city-input"
                        />
                      </div>
                      <div>
                        <Label htmlFor="state">State *</Label>
                        <Input
                          id="state"
                          value={newAddress.state}
                          onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                          data-testid="address-state-input"
                        />
                      </div>
                      <div>
                        <Label htmlFor="pincode">Pincode *</Label>
                        <Input
                          id="pincode"
                          value={newAddress.pincode}
                          onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                          data-testid="address-pincode-input"
                        />
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <Button onClick={handleAddAddress} disabled={isLoading} data-testid="save-address-btn">
                        {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                        Save Address
                      </Button>
                      {addresses.length > 0 && (
                        <Button variant="outline" onClick={() => setShowNewAddressForm(false)}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Shipping Method */}
                <div className="mt-8 pt-8 border-t">
                  <h3 className="font-heading font-bold uppercase mb-4">Shipping Method</h3>
                  <RadioGroup value={shippingMethod} onValueChange={setShippingMethod}>
                    <div
                      className={`flex items-center justify-between p-4 border rounded-sm cursor-pointer ${
                        shippingMethod === 'standard' ? 'border-primary bg-primary/5' : 'border-slate-200'
                      }`}
                      onClick={() => setShippingMethod('standard')}
                    >
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value="standard" id="standard" />
                        <div>
                          <p className="font-medium">Standard Delivery</p>
                          <p className="text-sm text-slate-500">5-7 business days</p>
                        </div>
                      </div>
                      <span className="font-medium">
                        {subtotal >= 999 ? <span className="text-green-600">FREE</span> : '₹49'}
                      </span>
                    </div>
                    <div
                      className={`flex items-center justify-between p-4 border rounded-sm cursor-pointer mt-3 ${
                        shippingMethod === 'express' ? 'border-primary bg-primary/5' : 'border-slate-200'
                      }`}
                      onClick={() => setShippingMethod('express')}
                    >
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value="express" id="express" />
                        <div>
                          <p className="font-medium">Express Delivery</p>
                          <p className="text-sm text-slate-500">2-3 business days</p>
                        </div>
                      </div>
                      <span className="font-medium">₹149</span>
                    </div>
                  </RadioGroup>
                </div>

                <Button
                  className="w-full mt-6 btn-primary"
                  onClick={() => setCurrentStep(2)}
                  disabled={!selectedAddressId}
                  data-testid="continue-to-payment-btn"
                >
                  Continue to Payment
                  <ChevronRight className="w-5 h-5 ml-2" />
                </Button>
              </div>
            )}

            {/* Step 2: Payment */}
            {currentStep === 2 && (
              <div className="bg-white p-6 rounded-sm border border-slate-200" data-testid="payment-step">
                <h2 className="font-heading text-xl font-bold uppercase mb-6">Payment Method</h2>

                <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
                  <div
                    className={`flex items-center justify-between p-4 border rounded-sm cursor-pointer ${
                      paymentMethod === 'razorpay' ? 'border-primary bg-primary/5' : 'border-slate-200'
                    }`}
                    onClick={() => setPaymentMethod('razorpay')}
                  >
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="razorpay" id="razorpay" />
                      <div>
                        <p className="font-medium">Credit/Debit Card, UPI, Net Banking</p>
                        <p className="text-sm text-slate-500">Pay securely with Razorpay</p>
                      </div>
                    </div>
                    <div className="flex gap-2 text-xs">
                      <span className="px-2 py-1 bg-slate-100 rounded">VISA</span>
                      <span className="px-2 py-1 bg-slate-100 rounded">UPI</span>
                    </div>
                  </div>

                  <div
                    className={`flex items-center justify-between p-4 border rounded-sm cursor-pointer mt-3 ${
                      paymentMethod === 'cod' ? 'border-primary bg-primary/5' : 'border-slate-200'
                    }`}
                    onClick={() => setPaymentMethod('cod')}
                  >
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="cod" id="cod" />
                      <div>
                        <p className="font-medium">Cash on Delivery</p>
                        <p className="text-sm text-slate-500">Pay when you receive your order</p>
                      </div>
                    </div>
                    <span className="text-sm text-slate-500">+₹50</span>
                  </div>
                </RadioGroup>

                <div className="flex gap-3 mt-6">
                  <Button variant="outline" onClick={() => setCurrentStep(1)}>
                    Back
                  </Button>
                  <Button
                    className="flex-1 btn-primary"
                    onClick={() => setCurrentStep(3)}
                    data-testid="continue-to-review-btn"
                  >
                    Review Order
                    <ChevronRight className="w-5 h-5 ml-2" />
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Review */}
            {currentStep === 3 && (
              <div className="space-y-6" data-testid="review-step">
                {/* Shipping Address */}
                <div className="bg-white p-6 rounded-sm border border-slate-200">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-heading font-bold uppercase">Shipping Address</h3>
                    <Button variant="ghost" size="sm" onClick={() => setCurrentStep(1)}>
                      Edit
                    </Button>
                  </div>
                  {selectedAddress && (
                    <div className="text-slate-600">
                      <p className="font-medium text-slate-900">{selectedAddress.full_name}</p>
                      <p>{selectedAddress.address_line1}</p>
                      {selectedAddress.address_line2 && <p>{selectedAddress.address_line2}</p>}
                      <p>
                        {selectedAddress.city}, {selectedAddress.state} - {selectedAddress.pincode}
                      </p>
                      <p>Phone: {selectedAddress.phone}</p>
                    </div>
                  )}
                </div>

                {/* Payment Method */}
                <div className="bg-white p-6 rounded-sm border border-slate-200">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-heading font-bold uppercase">Payment Method</h3>
                    <Button variant="ghost" size="sm" onClick={() => setCurrentStep(2)}>
                      Edit
                    </Button>
                  </div>
                  <p className="text-slate-600">
                    {paymentMethod === 'razorpay' ? 'Credit/Debit Card, UPI, Net Banking' : 'Cash on Delivery'}
                  </p>
                </div>

                {/* Order Items */}
                <div className="bg-white p-6 rounded-sm border border-slate-200">
                  <h3 className="font-heading font-bold uppercase mb-4">Order Items</h3>
                  <div className="space-y-4">
                    {items.map((item) => (
                      <div key={item.id} className="flex gap-4">
                        <img
                          src={item.product?.images?.[0]}
                          alt={item.product?.name}
                          className="w-16 h-20 object-cover rounded-sm"
                        />
                        <div className="flex-1">
                          <p className="font-medium">{item.product?.name}</p>
                          <p className="text-sm text-slate-500">
                            Size: {item.size} | Color: {item.color} | Qty: {item.quantity}
                          </p>
                        </div>
                        <p className="font-medium">
                          ₹{((item.product?.price || 0) * item.quantity).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setCurrentStep(2)}>
                    Back
                  </Button>
                  <Button
                    className="flex-1 btn-primary text-lg"
                    onClick={handlePlaceOrder}
                    disabled={isLoading}
                    data-testid="place-order-btn"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                        Processing...
                      </>
                    ) : (
                      `Place Order - ₹${total.toLocaleString()}`
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-sm border border-slate-200 sticky top-32">
              <h2 className="font-heading text-xl font-bold uppercase mb-6">Order Summary</h2>

              {/* Items Preview */}
              <div className="space-y-3 mb-6">
                {items.slice(0, 3).map((item) => (
                  <div key={item.id} className="flex gap-3">
                    <img
                      src={item.product?.images?.[0]}
                      alt={item.product?.name}
                      className="w-12 h-16 object-cover rounded-sm"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.product?.name}</p>
                      <p className="text-xs text-slate-500">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium">
                      ₹{((item.product?.price || 0) * item.quantity).toLocaleString()}
                    </p>
                  </div>
                ))}
                {items.length > 3 && (
                  <p className="text-sm text-slate-500">+{items.length - 3} more items</p>
                )}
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
                  <span>
                    {shippingCost === 0 ? (
                      <span className="text-green-600">FREE</span>
                    ) : (
                      `₹${shippingCost}`
                    )}
                  </span>
                </div>
                {codCharge > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>COD Charge</span>
                    <span>₹{codCharge}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Tax (18% GST)</span>
                  <span>₹{tax.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex justify-between py-4 text-xl font-bold">
                <span>Total</span>
                <span>₹{total.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Razorpay Script */}
      <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
    </div>
  );
};

export default CheckoutPage;
