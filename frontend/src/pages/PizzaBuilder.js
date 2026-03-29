import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { getIngredients, calculatePizzaPrice, createRazorpayOrder, verifyPayment } from '../utils/api';
import { Pizza, Check, ChevronRight, MapPin, Phone, CreditCard, Loader, ShoppingBag } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';
import { toast } from 'sonner';

const STEPS = ['Base', 'Sauce', 'Cheese', 'Veggies', 'Meat', 'Checkout'];

const PizzaBuilder = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [ingredients, setIngredients] = useState({
    base: [],
    sauce: [],
    cheese: [],
    veggie: [],
    meat: [],
  });
  const [selection, setSelection] = useState({
    base_id: null,
    sauce_id: null,
    cheese_id: null,
    veggie_ids: [],
    meat_ids: [],
  });
  const [totalPrice, setTotalPrice] = useState(0);
  const [loading, setLoading] = useState(true);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const fetchIngredients = async () => {
      try {
        const response = await getIngredients();
        const grouped = {
          base: response.data.filter(i => i.category === 'base'),
          sauce: response.data.filter(i => i.category === 'sauce'),
          cheese: response.data.filter(i => i.category === 'cheese'),
          veggie: response.data.filter(i => i.category === 'veggie'),
          meat: response.data.filter(i => i.category === 'meat'),
        };
        setIngredients(grouped);
      } catch (error) {
        console.error('Error fetching ingredients:', error);
        toast.error('Failed to load ingredients');
      } finally {
        setLoading(false);
      }
    };
    fetchIngredients();
  }, []);

  useEffect(() => {
    const updatePrice = async () => {
      if (selection.base_id && selection.sauce_id && selection.cheese_id) {
        try {
          const response = await calculatePizzaPrice(selection);
          setTotalPrice(response.data.total);
        } catch (error) {
          console.error('Error calculating price:', error);
        }
      }
    };
    updatePrice();
  }, [selection]);

  const handleSingleSelect = (category, ingredientId) => {
    setSelection(prev => ({
      ...prev,
      [`${category}_id`]: ingredientId,
    }));
  };

  const handleMultiSelect = (category, ingredientId) => {
    const key = `${category}_ids`;
    setSelection(prev => {
      const current = prev[key] || [];
      if (current.includes(ingredientId)) {
        return { ...prev, [key]: current.filter(id => id !== ingredientId) };
      } else {
        return { ...prev, [key]: [...current, ingredientId] };
      }
    });
  };

  const canProceed = () => {
    switch (currentStep) {
      case 0: return !!selection.base_id;
      case 1: return !!selection.sauce_id;
      case 2: return !!selection.cheese_id;
      case 3: return true; // Veggies optional
      case 4: return true; // Meat optional
      default: return true;
    }
  };

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayment = async () => {
    if (!deliveryAddress || !phone) {
      toast.error('Please fill in all delivery details');
      return;
    }

    setProcessing(true);

    try {
      // Load Razorpay script
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        toast.error('Failed to load payment gateway');
        setProcessing(false);
        return;
      }

      // Create Razorpay order
      const orderResponse = await createRazorpayOrder({
        pizza: selection,
        delivery_address: deliveryAddress,
        phone: phone,
      });

      const { razorpay_order_id, razorpay_key_id, amount, order_id } = orderResponse.data;

      const options = {
        key: razorpay_key_id,
        amount: amount,
        currency: 'INR',
        name: 'Pizza Builder Pro',
        description: 'Custom Pizza Order',
        order_id: razorpay_order_id,
        handler: async function (response) {
          try {
            await verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success('Payment successful! Your pizza is being prepared.');
            navigate(`/orders/${order_id}`);
          } catch (error) {
            toast.error('Payment verification failed');
          }
        },
        prefill: {
          contact: phone,
        },
        theme: {
          color: '#E63946',
        },
        modal: {
          ondismiss: function () {
            setProcessing(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      console.error('Payment error:', error);
      toast.error('Failed to initiate payment');
    } finally {
      setProcessing(false);
    }
  };

  const renderIngredientGrid = (items, category, isMulti = false) => (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {items.map((item) => {
        const isSelected = isMulti
          ? selection[`${category}_ids`]?.includes(item.ingredient_id)
          : selection[`${category}_id`] === item.ingredient_id;

        return (
          <div
            key={item.ingredient_id}
            onClick={() => item.stock > 0 && (isMulti ? handleMultiSelect(category, item.ingredient_id) : handleSingleSelect(category, item.ingredient_id))}
            className={`
              relative bg-white rounded-2xl p-4 cursor-pointer transition-all duration-300
              border-2 ${isSelected ? 'border-[#2A9D8F] bg-[#2A9D8F]/5 shadow-[0_0_0_2px_#2A9D8F]' : 'border-transparent shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}
              ${item.stock > 0 ? 'hover:scale-105 hover:shadow-lg' : 'opacity-50 cursor-not-allowed'}
            `}
            data-testid={`ingredient-${item.ingredient_id}`}
          >
            {isSelected && (
              <div className="absolute top-2 right-2 w-6 h-6 bg-[#2A9D8F] rounded-full flex items-center justify-center animate-checkmark">
                <Check className="w-4 h-4 text-white" />
              </div>
            )}
            <img
              src={item.image_url}
              alt={item.name}
              className="w-full h-24 object-cover rounded-xl mb-3"
            />
            <h4 className="font-semibold text-[#264653] text-sm mb-1">{item.name}</h4>
            <div className="flex items-center justify-between">
              <span className="text-[#E63946] font-bold">₹{item.price}</span>
              {item.stock <= 10 && item.stock > 0 && (
                <span className="text-xs text-[#E9C46A]">Low stock</span>
              )}
              {item.stock === 0 && (
                <span className="text-xs text-[#E63946]">Out of stock</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div>
            <h2 className="text-2xl font-bold text-[#264653] font-['Outfit'] mb-2">Choose Your Base</h2>
            <p className="text-[#6D6875] mb-6">Select the perfect foundation for your pizza</p>
            {renderIngredientGrid(ingredients.base, 'base')}
          </div>
        );
      case 1:
        return (
          <div>
            <h2 className="text-2xl font-bold text-[#264653] font-['Outfit'] mb-2">Pick Your Sauce</h2>
            <p className="text-[#6D6875] mb-6">Add the flavor base that ties it all together</p>
            {renderIngredientGrid(ingredients.sauce, 'sauce')}
          </div>
        );
      case 2:
        return (
          <div>
            <h2 className="text-2xl font-bold text-[#264653] font-['Outfit'] mb-2">Select Cheese</h2>
            <p className="text-[#6D6875] mb-6">Choose the cheese that makes it melt-worthy</p>
            {renderIngredientGrid(ingredients.cheese, 'cheese')}
          </div>
        );
      case 3:
        return (
          <div>
            <h2 className="text-2xl font-bold text-[#264653] font-['Outfit'] mb-2">Add Veggies</h2>
            <p className="text-[#6D6875] mb-6">Load up on fresh vegetables (optional)</p>
            {renderIngredientGrid(ingredients.veggie, 'veggie', true)}
          </div>
        );
      case 4:
        return (
          <div>
            <h2 className="text-2xl font-bold text-[#264653] font-['Outfit'] mb-2">Add Meat</h2>
            <p className="text-[#6D6875] mb-6">Choose your protein toppings (optional)</p>
            {renderIngredientGrid(ingredients.meat, 'meat', true)}
          </div>
        );
      case 5:
        return (
          <div>
            <h2 className="text-2xl font-bold text-[#264653] font-['Outfit'] mb-2">Your Pizza Summary</h2>
            <p className="text-[#6D6875] mb-6">Review your creation and proceed to checkout</p>
            
            <div className="bg-white rounded-2xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-4 border-b border-gray-100">
                  <span className="text-[#6D6875]">Base</span>
                  <span className="font-semibold text-[#264653]">
                    {ingredients.base.find(i => i.ingredient_id === selection.base_id)?.name || '-'}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-4 border-b border-gray-100">
                  <span className="text-[#6D6875]">Sauce</span>
                  <span className="font-semibold text-[#264653]">
                    {ingredients.sauce.find(i => i.ingredient_id === selection.sauce_id)?.name || '-'}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-4 border-b border-gray-100">
                  <span className="text-[#6D6875]">Cheese</span>
                  <span className="font-semibold text-[#264653]">
                    {ingredients.cheese.find(i => i.ingredient_id === selection.cheese_id)?.name || '-'}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-4 border-b border-gray-100">
                  <span className="text-[#6D6875]">Veggies</span>
                  <span className="font-semibold text-[#264653]">
                    {selection.veggie_ids.length > 0
                      ? selection.veggie_ids.map(id => ingredients.veggie.find(i => i.ingredient_id === id)?.name).join(', ')
                      : 'None'}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-4 border-b border-gray-100">
                  <span className="text-[#6D6875]">Meat</span>
                  <span className="font-semibold text-[#264653]">
                    {selection.meat_ids.length > 0
                      ? selection.meat_ids.map(id => ingredients.meat.find(i => i.ingredient_id === id)?.name).join(', ')
                      : 'None'}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <span className="text-xl font-bold text-[#264653]">Total</span>
                  <span className="text-3xl font-bold text-[#E63946]">₹{totalPrice}</span>
                </div>
              </div>
            </div>

            <Button
              onClick={() => setCheckoutOpen(true)}
              className="w-full mt-6 h-14 bg-[#E63946] hover:bg-[#D62828] text-white rounded-full font-semibold text-lg transition-all duration-300 hover:scale-[1.02]"
              data-testid="checkout-button"
            >
              <CreditCard className="w-5 h-5 mr-2" />
              Proceed to Payment
            </Button>
          </div>
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FCFBF7]">
        <Header />
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center">
            <Pizza className="w-16 h-16 text-[#E63946] mx-auto animate-pulse" />
            <p className="mt-4 text-[#6D6875]">Loading ingredients...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCFBF7]" data-testid="pizza-builder-page">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="mb-10">
          <div className="flex items-center justify-between max-w-3xl mx-auto">
            {STEPS.map((step, index) => (
              <div key={step} className="flex items-center">
                <div
                  className={`
                    flex items-center justify-center w-10 h-10 rounded-full font-semibold transition-all duration-300
                    ${index < currentStep
                      ? 'bg-[#2A9D8F] text-white'
                      : index === currentStep
                      ? 'bg-[#E63946] text-white'
                      : 'bg-gray-200 text-[#6D6875]'}
                  `}
                  data-testid={`step-${index}`}
                >
                  {index < currentStep ? <Check className="w-5 h-5" /> : index + 1}
                </div>
                {index < STEPS.length - 1 && (
                  <div
                    className={`hidden sm:block w-16 h-1 mx-2 rounded ${
                      index < currentStep ? 'bg-[#2A9D8F]' : 'bg-gray-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between max-w-3xl mx-auto mt-2">
            {STEPS.map((step, index) => (
              <span
                key={step}
                className={`text-xs font-medium ${
                  index === currentStep ? 'text-[#E63946]' : 'text-[#6D6875]'
                }`}
              >
                {step}
              </span>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <div className="min-h-[400px]">
          {renderStepContent()}
        </div>

        {/* Navigation */}
        {currentStep < 5 && (
          <div className="flex justify-between mt-10">
            <Button
              onClick={handleBack}
              disabled={currentStep === 0}
              variant="outline"
              className="rounded-full px-8"
              data-testid="back-button"
            >
              Back
            </Button>
            <Button
              onClick={handleNext}
              disabled={!canProceed()}
              className="bg-[#E63946] hover:bg-[#D62828] text-white rounded-full px-8"
              data-testid="next-button"
            >
              {currentStep === 4 ? 'Review Order' : 'Next'}
              <ChevronRight className="w-5 h-5 ml-1" />
            </Button>
          </div>
        )}
      </div>

      {/* Checkout Dialog */}
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-['Outfit'] text-2xl">Delivery Details</DialogTitle>
            <DialogDescription>Enter your delivery information to complete the order.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label htmlFor="address" className="text-[#264653] font-medium">
                Delivery Address
              </Label>
              <div className="relative mt-2">
                <MapPin className="absolute left-4 top-3 w-5 h-5 text-[#6D6875]" />
                <Input
                  id="address"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Enter your full address"
                  className="pl-12 h-12 rounded-xl"
                  data-testid="delivery-address-input"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="phone" className="text-[#264653] font-medium">
                Phone Number
              </Label>
              <div className="relative mt-2">
                <Phone className="absolute left-4 top-3 w-5 h-5 text-[#6D6875]" />
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 XXXXX XXXXX"
                  className="pl-12 h-12 rounded-xl"
                  data-testid="phone-input"
                />
              </div>
            </div>
            <div className="pt-4 border-t border-gray-100">
              <div className="flex justify-between items-center mb-4">
                <span className="font-medium text-[#264653]">Total Amount</span>
                <span className="text-2xl font-bold text-[#E63946]">₹{totalPrice}</span>
              </div>
              <Button
                onClick={handlePayment}
                disabled={processing}
                className="w-full h-12 bg-[#E63946] hover:bg-[#D62828] text-white rounded-full font-semibold"
                data-testid="pay-now-button"
              >
                {processing ? (
                  <Loader className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <ShoppingBag className="w-5 h-5 mr-2" />
                    Pay with Razorpay
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PizzaBuilder;
