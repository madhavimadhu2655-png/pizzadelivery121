import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';
import { getPizzas } from '../utils/api';
import { Pizza, ChefHat, Clock, Star, ArrowRight, Leaf, Drumstick } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

const UserDashboard = () => {
  const { user } = useAuth();
  const [pizzas, setPizzas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPizzas = async () => {
      try {
        const response = await getPizzas();
        setPizzas(response.data);
      } catch (error) {
        console.error('Error fetching pizzas:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchPizzas();
  }, []);

  return (
    <div className="min-h-screen bg-[#FCFBF7]" data-testid="user-dashboard">
      <Header />
      
      {/* Hero Section */}
      <section className="relative py-16 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#E63946]/5 to-[#F4A261]/5" />
        <div className="max-w-7xl mx-auto relative">
          <div className="flex flex-col md:flex-row items-center gap-12">
            <div className="flex-1 text-center md:text-left">
              <Badge className="bg-[#2A9D8F]/10 text-[#2A9D8F] mb-4">
                Welcome back, {user?.name?.split(' ')[0] || 'Pizza Lover'}! 
              </Badge>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[#264653] font-['Outfit'] mb-6">
                Craft Your <span className="text-[#E63946]">Perfect</span> Pizza
              </h1>
              <p className="text-lg text-[#6D6875] mb-8 max-w-xl">
                Choose from our signature pizzas or build your own masterpiece with premium ingredients.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
                <Link to="/build">
                  <Button className="bg-[#E63946] hover:bg-[#D62828] text-white rounded-full px-8 py-6 text-lg font-semibold transition-all duration-300 hover:scale-105" data-testid="build-pizza-cta">
                    <ChefHat className="w-5 h-5 mr-2" />
                    Build Your Pizza
                  </Button>
                </Link>
                <Link to="/orders">
                  <Button variant="outline" className="border-[#264653] text-[#264653] rounded-full px-8 py-6 text-lg font-semibold hover:bg-[#264653] hover:text-white" data-testid="view-orders-cta">
                    <Clock className="w-5 h-5 mr-2" />
                    Track Orders
                  </Button>
                </Link>
              </div>
            </div>
            <div className="flex-1">
              <img
                src="https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600"
                alt="Delicious Pizza"
                className="rounded-3xl shadow-2xl transform rotate-3 hover:rotate-0 transition-transform duration-500"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Pizzas */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#264653] font-['Outfit']">
                Signature Pizzas
              </h2>
              <p className="text-[#6D6875] mt-2">Our chef's special creations</p>
            </div>
            <Link to="/build" className="hidden sm:flex items-center text-[#E63946] font-semibold hover:underline">
              Build Custom Pizza <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-2xl p-6 animate-pulse">
                  <div className="w-full h-48 bg-gray-200 rounded-xl mb-4" />
                  <div className="h-6 bg-gray-200 rounded w-2/3 mb-2" />
                  <div className="h-4 bg-gray-200 rounded w-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {pizzas.map((pizza, index) => (
                <div
                  key={pizza.pizza_id}
                  className="bg-white rounded-2xl overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.04)] card-hover animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                  data-testid={`pizza-card-${pizza.pizza_id}`}
                >
                  <div className="relative">
                    <img
                      src={pizza.image_url}
                      alt={pizza.name}
                      className="w-full h-48 object-cover"
                    />
                    <div className="absolute top-4 right-4">
                      {pizza.is_veg ? (
                        <Badge className="bg-[#2A9D8F] text-white">
                          <Leaf className="w-3 h-3 mr-1" /> Veg
                        </Badge>
                      ) : (
                        <Badge className="bg-[#E63946] text-white">
                          <Drumstick className="w-3 h-3 mr-1" /> Non-Veg
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="flex items-center gap-2 mb-2">
                      <Star className="w-4 h-4 text-[#F4A261] fill-[#F4A261]" />
                      <span className="text-sm text-[#6D6875]">4.8 (120+ reviews)</span>
                    </div>
                    <h3 className="text-xl font-bold text-[#264653] font-['Outfit'] mb-2">
                      {pizza.name}
                    </h3>
                    <p className="text-[#6D6875] text-sm mb-4">
                      {pizza.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-bold text-[#E63946]">
                        ₹{pizza.price}
                      </span>
                      <Link to="/build">
                        <Button className="bg-[#E63946] hover:bg-[#D62828] text-white rounded-full" data-testid={`order-pizza-${pizza.pizza_id}`}>
                          Order Now
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-bold text-[#264653] font-['Outfit'] text-center mb-12">
            Why Choose Us?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-8">
              <div className="w-16 h-16 bg-[#E63946]/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <ChefHat className="w-8 h-8 text-[#E63946]" />
              </div>
              <h3 className="text-xl font-bold text-[#264653] font-['Outfit'] mb-3">
                Fresh Ingredients
              </h3>
              <p className="text-[#6D6875]">
                We use only the freshest, highest-quality ingredients in every pizza we make.
              </p>
            </div>
            <div className="text-center p-8">
              <div className="w-16 h-16 bg-[#F4A261]/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Pizza className="w-8 h-8 text-[#F4A261]" />
              </div>
              <h3 className="text-xl font-bold text-[#264653] font-['Outfit'] mb-3">
                Custom Creations
              </h3>
              <p className="text-[#6D6875]">
                Build your perfect pizza with our wide selection of bases, sauces, and toppings.
              </p>
            </div>
            <div className="text-center p-8">
              <div className="w-16 h-16 bg-[#2A9D8F]/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Clock className="w-8 h-8 text-[#2A9D8F]" />
              </div>
              <h3 className="text-xl font-bold text-[#264653] font-['Outfit'] mb-3">
                Fast Delivery
              </h3>
              <p className="text-[#6D6875]">
                Track your order in real-time and get your pizza delivered hot and fresh.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default UserDashboard;
