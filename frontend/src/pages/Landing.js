import React from 'react';
import { Link } from 'react-router-dom';
import { Pizza, ChefHat, Clock, Star, ArrowRight, Shield, Truck, CreditCard } from 'lucide-react';
import { Button } from '../components/ui/button';

const Landing = () => {
  return (
    <div className="min-h-screen bg-[#FCFBF7]" data-testid="landing-page">
      {/* Hero Section */}
      <header className="sticky top-0 z-50 glass-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-[#E63946] rounded-full flex items-center justify-center">
                <Pizza className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-[#264653] font-['Outfit']">
                Pizza Builder <span className="text-[#E63946]">Pro</span>
              </span>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/login">
                <Button variant="ghost" className="text-[#264653]" data-testid="landing-login-button">
                  Login
                </Button>
              </Link>
              <Link to="/register">
                <Button className="bg-[#E63946] hover:bg-[#D62828] text-white rounded-full" data-testid="landing-register-button">
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#E63946]/5 via-transparent to-[#F4A261]/5" />
        <div className="max-w-7xl mx-auto relative">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="flex-1 text-center lg:text-left">
              <span className="inline-block bg-[#2A9D8F]/10 text-[#2A9D8F] px-4 py-2 rounded-full text-sm font-semibold mb-6">
                #1 Custom Pizza Builder
              </span>
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-[#264653] font-['Outfit'] leading-tight mb-6">
                Build Your <br />
                <span className="text-[#E63946]">Dream Pizza</span>
              </h1>
              <p className="text-xl text-[#6D6875] mb-8 max-w-xl mx-auto lg:mx-0">
                Choose from premium bases, sauces, and toppings to create your perfect pizza. Fresh ingredients, endless possibilities.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link to="/register">
                  <Button className="bg-[#E63946] hover:bg-[#D62828] text-white rounded-full px-8 py-6 text-lg font-semibold transition-all duration-300 hover:scale-105" data-testid="hero-cta">
                    Start Building
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" className="border-[#264653] text-[#264653] rounded-full px-8 py-6 text-lg font-semibold hover:bg-[#264653] hover:text-white">
                    Sign In
                  </Button>
                </Link>
              </div>
              
              {/* Trust indicators */}
              <div className="flex items-center gap-8 mt-12 justify-center lg:justify-start">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="w-8 h-8 rounded-full bg-[#F4A261] border-2 border-white flex items-center justify-center text-white text-xs font-bold">
                        {i}
                      </div>
                    ))}
                  </div>
                  <span className="text-sm text-[#6D6875]">10k+ happy customers</span>
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="w-4 h-4 text-[#F4A261] fill-[#F4A261]" />
                  ))}
                  <span className="text-sm text-[#6D6875] ml-1">4.9/5</span>
                </div>
              </div>
            </div>
            
            <div className="flex-1 relative">
              <div className="relative">
                <img
                  src="https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600"
                  alt="Delicious Pizza"
                  className="rounded-3xl shadow-2xl transform rotate-3 hover:rotate-0 transition-transform duration-500"
                />
                <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl p-4 shadow-lg animate-fade-in">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-[#2A9D8F] rounded-full flex items-center justify-center">
                      <Clock className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm text-[#6D6875]">Fast Delivery</p>
                      <p className="font-bold text-[#264653]">30 min or less</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold text-[#264653] font-['Outfit'] mb-4">
              How It Works
            </h2>
            <p className="text-xl text-[#6D6875]">Build your perfect pizza in 4 easy steps</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { step: 1, title: 'Choose Base', desc: 'Select from 5 premium pizza bases', icon: '🍕' },
              { step: 2, title: 'Pick Sauce', desc: 'Classic tomato to creamy alfredo', icon: '🍅' },
              { step: 3, title: 'Add Toppings', desc: 'Load up with cheese & toppings', icon: '🧀' },
              { step: 4, title: 'Checkout', desc: 'Pay securely with Razorpay', icon: '💳' },
            ].map((item) => (
              <div key={item.step} className="text-center p-6">
                <div className="relative inline-block mb-6">
                  <div className="w-20 h-20 bg-[#E63946]/10 rounded-2xl flex items-center justify-center text-4xl">
                    {item.icon}
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-[#E63946] rounded-full flex items-center justify-center text-white font-bold text-sm">
                    {item.step}
                  </div>
                </div>
                <h3 className="text-xl font-bold text-[#264653] font-['Outfit'] mb-2">{item.title}</h3>
                <p className="text-[#6D6875]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] card-hover">
              <div className="w-14 h-14 bg-[#E63946]/10 rounded-xl flex items-center justify-center mb-6">
                <ChefHat className="w-7 h-7 text-[#E63946]" />
              </div>
              <h3 className="text-xl font-bold text-[#264653] font-['Outfit'] mb-3">Premium Ingredients</h3>
              <p className="text-[#6D6875]">
                We source only the finest ingredients from trusted suppliers to ensure every pizza is a masterpiece.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] card-hover">
              <div className="w-14 h-14 bg-[#F4A261]/20 rounded-xl flex items-center justify-center mb-6">
                <Truck className="w-7 h-7 text-[#F4A261]" />
              </div>
              <h3 className="text-xl font-bold text-[#264653] font-['Outfit'] mb-3">Real-time Tracking</h3>
              <p className="text-[#6D6875]">
                Track your order from kitchen to doorstep with our live status updates.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] card-hover">
              <div className="w-14 h-14 bg-[#2A9D8F]/10 rounded-xl flex items-center justify-center mb-6">
                <CreditCard className="w-7 h-7 text-[#2A9D8F]" />
              </div>
              <h3 className="text-xl font-bold text-[#264653] font-['Outfit'] mb-3">Secure Payments</h3>
              <p className="text-[#6D6875]">
                Pay safely with Razorpay. Multiple payment options available including cards and UPI.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-gradient-to-br from-[#E63946] to-[#D62828] rounded-3xl p-12 text-white">
            <h2 className="text-4xl sm:text-5xl font-bold font-['Outfit'] mb-6">
              Ready to Build Your Pizza?
            </h2>
            <p className="text-xl text-white/80 mb-8">
              Join thousands of pizza lovers who create their perfect pizzas every day.
            </p>
            <Link to="/register">
              <Button className="bg-white text-[#E63946] hover:bg-gray-100 rounded-full px-8 py-6 text-lg font-semibold transition-all duration-300 hover:scale-105" data-testid="cta-register">
                Get Started Free
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 sm:px-6 lg:px-8 border-t border-gray-100">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Pizza className="w-6 h-6 text-[#E63946]" />
            <span className="font-bold text-[#264653] font-['Outfit']">Pizza Builder Pro</span>
          </div>
          <p className="text-sm text-[#6D6875]">
            © 2025 Pizza Builder Pro. Made with ❤️ for pizza lovers.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
