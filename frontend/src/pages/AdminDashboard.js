import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import { getAdminStats, getLowStock, getAllOrders } from '../utils/api';
import { 
  Package, DollarSign, AlertTriangle, Clock, ChefHat, Truck, Check,
  ArrowRight, TrendingUp, Box
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';

const ORDER_STATUSES = {
  order_received: { label: 'Received', icon: Package, color: '#F4A261' },
  in_kitchen: { label: 'In Kitchen', icon: ChefHat, color: '#E63946' },
  sent_to_delivery: { label: 'Delivering', icon: Truck, color: '#2A9D8F' },
  delivered: { label: 'Delivered', icon: Check, color: '#2A9D8F' },
};

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, lowStockRes, ordersRes] = await Promise.all([
          getAdminStats(),
          getLowStock(),
          getAllOrders(),
        ]);
        setStats(statsRes.data);
        setLowStock(lowStockRes.data);
        setRecentOrders(ordersRes.data.slice(0, 5));
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FCFBF7]">
        <Header />
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center">
            <div className="spinner mx-auto" />
            <p className="mt-4 text-[#6D6875]">Loading dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCFBF7]" data-testid="admin-dashboard">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-[#264653] font-['Outfit']">Admin Dashboard</h1>
            <p className="text-[#6D6875] mt-1">Overview of your pizza business</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white border-0 shadow-[0_8px_30px_rgb(0,0,0,0.04)]" data-testid="stat-total-orders">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#6D6875] font-medium">Total Orders</p>
                  <p className="text-3xl font-bold text-[#264653] mt-1">{stats?.total_orders || 0}</p>
                </div>
                <div className="w-12 h-12 bg-[#E63946]/10 rounded-xl flex items-center justify-center">
                  <Package className="w-6 h-6 text-[#E63946]" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-0 shadow-[0_8px_30px_rgb(0,0,0,0.04)]" data-testid="stat-revenue">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#6D6875] font-medium">Total Revenue</p>
                  <p className="text-3xl font-bold text-[#264653] mt-1">₹{stats?.total_revenue || 0}</p>
                </div>
                <div className="w-12 h-12 bg-[#2A9D8F]/10 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-[#2A9D8F]" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-0 shadow-[0_8px_30px_rgb(0,0,0,0.04)]" data-testid="stat-pending-orders">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#6D6875] font-medium">Pending Orders</p>
                  <p className="text-3xl font-bold text-[#264653] mt-1">{stats?.pending_orders || 0}</p>
                </div>
                <div className="w-12 h-12 bg-[#F4A261]/20 rounded-xl flex items-center justify-center">
                  <Clock className="w-6 h-6 text-[#F4A261]" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className={`border-0 shadow-[0_8px_30px_rgb(0,0,0,0.04)] ${stats?.low_stock_count > 0 ? 'bg-[#E63946]/5' : 'bg-white'}`} data-testid="stat-low-stock">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#6D6875] font-medium">Low Stock Items</p>
                  <p className="text-3xl font-bold text-[#264653] mt-1">{stats?.low_stock_count || 0}</p>
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stats?.low_stock_count > 0 ? 'bg-[#E63946]/20' : 'bg-gray-100'}`}>
                  <AlertTriangle className={`w-6 h-6 ${stats?.low_stock_count > 0 ? 'text-[#E63946]' : 'text-gray-400'}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Low Stock Alerts */}
          <Card className="bg-white border-0 shadow-[0_8px_30px_rgb(0,0,0,0.04)]" data-testid="low-stock-section">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-['Outfit'] text-xl">Low Stock Alerts</CardTitle>
              <Link to="/admin/inventory">
                <Button variant="ghost" size="sm" className="text-[#E63946]">
                  View All <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {lowStock.length === 0 ? (
                <div className="text-center py-8">
                  <Box className="w-12 h-12 text-[#2A9D8F] mx-auto mb-3" />
                  <p className="text-[#6D6875]">All items are well-stocked!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {lowStock.slice(0, 5).map((item) => (
                    <div key={item.ingredient_id} className="flex items-center justify-between p-3 bg-[#FCFBF7] rounded-xl" data-testid={`low-stock-item-${item.ingredient_id}`}>
                      <div className="flex items-center gap-3">
                        <img src={item.image_url} alt={item.name} className="w-10 h-10 rounded-lg object-cover" />
                        <div>
                          <p className="font-medium text-[#264653]">{item.name}</p>
                          <p className="text-xs text-[#6D6875] capitalize">{item.category}</p>
                        </div>
                      </div>
                      <Badge className="bg-[#E63946]/10 text-[#E63946]">
                        {item.stock} left
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Orders */}
          <Card className="bg-white border-0 shadow-[0_8px_30px_rgb(0,0,0,0.04)]" data-testid="recent-orders-section">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-['Outfit'] text-xl">Recent Orders</CardTitle>
              <Link to="/admin/orders">
                <Button variant="ghost" size="sm" className="text-[#E63946]">
                  View All <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {recentOrders.length === 0 ? (
                <div className="text-center py-8">
                  <Package className="w-12 h-12 text-[#6D6875] mx-auto mb-3" />
                  <p className="text-[#6D6875]">No orders yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentOrders.map((order) => {
                    const statusInfo = ORDER_STATUSES[order.order_status] || ORDER_STATUSES.order_received;
                    const StatusIcon = statusInfo.icon;

                    return (
                      <Link
                        key={order.order_id}
                        to="/admin/orders"
                        className="flex items-center justify-between p-3 bg-[#FCFBF7] rounded-xl hover:bg-gray-100 transition-colors"
                        data-testid={`recent-order-${order.order_id}`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-10 h-10 rounded-lg flex items-center justify-center"
                            style={{ backgroundColor: `${statusInfo.color}20` }}
                          >
                            <StatusIcon className="w-5 h-5" style={{ color: statusInfo.color }} />
                          </div>
                          <div>
                            <p className="font-medium text-[#264653]">#{order.order_id.slice(0, 8)}</p>
                            <p className="text-xs text-[#6D6875]">{order.user_name}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-[#E63946]">₹{order.amount}</p>
                          <Badge
                            className="text-xs"
                            style={{ backgroundColor: `${statusInfo.color}20`, color: statusInfo.color }}
                          >
                            {statusInfo.label}
                          </Badge>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
