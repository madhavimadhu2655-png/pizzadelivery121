import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import Header from '../components/Header';
import { getMyOrders, getOrder } from '../utils/api';
import { Package, Clock, ChefHat, Truck, Check, ArrowLeft, Pizza } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

const ORDER_STATUSES = [
  { key: 'order_received', label: 'Order Received', icon: Package, color: '#F4A261' },
  { key: 'in_kitchen', label: 'In Kitchen', icon: ChefHat, color: '#E63946' },
  { key: 'sent_to_delivery', label: 'Out for Delivery', icon: Truck, color: '#2A9D8F' },
  { key: 'delivered', label: 'Delivered', icon: Check, color: '#2A9D8F' },
];

const getStatusIndex = (status) => {
  return ORDER_STATUSES.findIndex(s => s.key === status);
};

const OrderTracking = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (orderId) {
          const response = await getOrder(orderId);
          setOrder(response.data);
        } else {
          const response = await getMyOrders();
          setOrders(response.data);
        }
      } catch (error) {
        console.error('Error fetching orders:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    
    // Poll for updates every 10 seconds if viewing single order
    if (orderId) {
      const interval = setInterval(fetchData, 10000);
      return () => clearInterval(interval);
    }
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FCFBF7]">
        <Header />
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center">
            <Pizza className="w-16 h-16 text-[#E63946] mx-auto animate-pulse" />
            <p className="mt-4 text-[#6D6875]">Loading orders...</p>
          </div>
        </div>
      </div>
    );
  }

  // Single Order View
  if (orderId && order) {
    const currentStatusIndex = getStatusIndex(order.order_status);

    return (
      <div className="min-h-screen bg-[#FCFBF7]" data-testid="order-tracking-page">
        <Header />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Link to="/orders" className="inline-flex items-center text-[#E63946] font-semibold hover:underline mb-6" data-testid="back-to-orders">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Orders
          </Link>

          <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#E63946] to-[#D62828] p-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/80 text-sm">Order ID</p>
                  <h2 className="text-2xl font-bold font-['Outfit']">{order.order_id}</h2>
                </div>
                <Badge className="bg-white/20 text-white text-lg px-4 py-2">
                  ₹{order.amount}
                </Badge>
              </div>
            </div>

            {/* Status Stepper */}
            <div className="p-8">
              <h3 className="text-xl font-bold text-[#264653] font-['Outfit'] mb-8">Order Status</h3>
              <div className="relative">
                {/* Progress Line */}
                <div className="absolute top-6 left-6 right-6 h-1 bg-gray-200 rounded">
                  <div
                    className="h-full bg-[#2A9D8F] rounded transition-all duration-500"
                    style={{ width: `${(currentStatusIndex / (ORDER_STATUSES.length - 1)) * 100}%` }}
                  />
                </div>

                {/* Status Steps */}
                <div className="relative flex justify-between">
                  {ORDER_STATUSES.map((status, index) => {
                    const isCompleted = index <= currentStatusIndex;
                    const isCurrent = index === currentStatusIndex;
                    const StatusIcon = status.icon;

                    return (
                      <div key={status.key} className="flex flex-col items-center" data-testid={`status-step-${status.key}`}>
                        <div
                          className={`
                            w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300
                            ${isCompleted ? 'bg-[#2A9D8F] text-white' : 'bg-gray-200 text-[#6D6875]'}
                            ${isCurrent ? 'ring-4 ring-[#2A9D8F]/30 scale-110' : ''}
                          `}
                        >
                          <StatusIcon className="w-6 h-6" />
                        </div>
                        <p className={`mt-3 text-sm font-medium text-center ${isCompleted ? 'text-[#264653]' : 'text-[#6D6875]'}`}>
                          {status.label}
                        </p>
                        {isCurrent && (
                          <span className="mt-1 text-xs text-[#2A9D8F] animate-pulse">Current</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Order Details */}
            <div className="px-8 pb-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-[#FCFBF7] rounded-xl p-6">
                  <h4 className="font-semibold text-[#264653] mb-4">Delivery Details</h4>
                  <p className="text-[#6D6875] text-sm">{order.delivery_address}</p>
                  <p className="text-[#6D6875] text-sm mt-2">Phone: {order.phone}</p>
                </div>
                <div className="bg-[#FCFBF7] rounded-xl p-6">
                  <h4 className="font-semibold text-[#264653] mb-4">Order Time</h4>
                  <p className="text-[#6D6875] text-sm">
                    {new Date(order.created_at).toLocaleString()}
                  </p>
                  {order.status_updated_at && (
                    <p className="text-[#6D6875] text-sm mt-2">
                      Last updated: {new Date(order.status_updated_at).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Orders List View
  return (
    <div className="min-h-screen bg-[#FCFBF7]" data-testid="orders-list-page">
      <Header />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-[#264653] font-['Outfit'] mb-8">My Orders</h1>

        {orders.length === 0 ? (
          <div className="text-center py-16">
            <Package className="w-16 h-16 text-[#6D6875] mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-[#264653] mb-2">No orders yet</h3>
            <p className="text-[#6D6875] mb-6">Start by building your perfect pizza!</p>
            <Link to="/build">
              <Button className="bg-[#E63946] hover:bg-[#D62828] text-white rounded-full" data-testid="build-pizza-button">
                Build Your Pizza
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const statusInfo = ORDER_STATUSES.find(s => s.key === order.order_status);
              const StatusIcon = statusInfo?.icon || Package;

              return (
                <Link
                  key={order.order_id}
                  to={`/orders/${order.order_id}`}
                  className="block"
                  data-testid={`order-card-${order.order_id}`}
                >
                  <div className="bg-white rounded-2xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] card-hover">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div
                          className="w-12 h-12 rounded-full flex items-center justify-center"
                          style={{ backgroundColor: `${statusInfo?.color}20`, color: statusInfo?.color }}
                        >
                          <StatusIcon className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm text-[#6D6875]">Order #{order.order_id.slice(0, 8)}</p>
                          <p className="font-semibold text-[#264653]">
                            {new Date(order.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge
                          className="mb-2"
                          style={{ backgroundColor: `${statusInfo?.color}20`, color: statusInfo?.color }}
                        >
                          {statusInfo?.label || order.order_status}
                        </Badge>
                        <p className="text-xl font-bold text-[#E63946]">₹{order.amount}</p>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderTracking;
