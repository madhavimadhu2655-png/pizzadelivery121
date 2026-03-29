import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import { getAllOrders, updateOrderStatus } from '../utils/api';
import { Package, ChefHat, Truck, Check, Search, RefreshCw } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { toast } from 'sonner';

const ORDER_STATUSES = [
  { key: 'order_received', label: 'Order Received', icon: Package, color: '#F4A261' },
  { key: 'in_kitchen', label: 'In Kitchen', icon: ChefHat, color: '#E63946' },
  { key: 'sent_to_delivery', label: 'Out for Delivery', icon: Truck, color: '#2A9D8F' },
  { key: 'delivered', label: 'Delivered', icon: Check, color: '#2A9D8F' },
];

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [updatingOrder, setUpdatingOrder] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    let filtered = orders;
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(order => order.order_status === statusFilter);
    }
    
    if (searchTerm) {
      filtered = filtered.filter(order =>
        order.order_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.user_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.user_email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    setFilteredOrders(filtered);
  }, [orders, searchTerm, statusFilter]);

  const fetchOrders = async () => {
    try {
      const response = await getAllOrders();
      setOrders(response.data);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingOrder(orderId);
    try {
      await updateOrderStatus(orderId, newStatus);
      toast.success(`Order status updated to "${ORDER_STATUSES.find(s => s.key === newStatus)?.label}"`);
      fetchOrders();
    } catch (error) {
      console.error('Error updating order status:', error);
      toast.error('Failed to update order status');
    } finally {
      setUpdatingOrder(null);
    }
  };

  const getNextStatus = (currentStatus) => {
    const currentIndex = ORDER_STATUSES.findIndex(s => s.key === currentStatus);
    if (currentIndex < ORDER_STATUSES.length - 1) {
      return ORDER_STATUSES[currentIndex + 1].key;
    }
    return null;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FCFBF7]">
        <Header />
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center">
            <div className="spinner mx-auto" />
            <p className="mt-4 text-[#6D6875]">Loading orders...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCFBF7]" data-testid="admin-orders-page">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-[#264653] font-['Outfit']">Order Management</h1>
            <p className="text-[#6D6875] mt-1">Manage and update order statuses</p>
          </div>
          <Button
            variant="outline"
            onClick={fetchOrders}
            className="rounded-full"
            data-testid="refresh-orders-button"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D6875]" />
            <Input
              placeholder="Search by order ID or customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 h-12 rounded-xl"
              data-testid="search-orders-input"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-56 h-12 rounded-xl" data-testid="status-filter">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {ORDER_STATUSES.map((status) => (
                <SelectItem key={status.key} value={status.key}>
                  {status.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Orders List */}
        <div className="space-y-4">
          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <Package className="w-12 h-12 text-[#6D6875] mx-auto mb-3" />
              <p className="text-[#6D6875]">No orders found</p>
            </div>
          ) : (
            filteredOrders.map((order) => {
              const statusInfo = ORDER_STATUSES.find(s => s.key === order.order_status) || ORDER_STATUSES[0];
              const StatusIcon = statusInfo.icon;
              const nextStatus = getNextStatus(order.order_status);

              return (
                <div
                  key={order.order_id}
                  className="bg-white rounded-2xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
                  data-testid={`order-card-${order.order_id}`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    {/* Order Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-3">
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center"
                          style={{ backgroundColor: `${statusInfo.color}20` }}
                        >
                          <StatusIcon className="w-6 h-6" style={{ color: statusInfo.color }} />
                        </div>
                        <div>
                          <p className="font-bold text-[#264653] text-lg">#{order.order_id.slice(0, 8)}</p>
                          <p className="text-sm text-[#6D6875]">{order.user_name} • {order.user_email}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-[#6D6875]">Amount</p>
                          <p className="font-bold text-[#E63946]">₹{order.amount}</p>
                        </div>
                        <div>
                          <p className="text-[#6D6875]">Phone</p>
                          <p className="font-medium text-[#264653]">{order.phone}</p>
                        </div>
                        <div>
                          <p className="text-[#6D6875]">Address</p>
                          <p className="font-medium text-[#264653] truncate max-w-[200px]">{order.delivery_address}</p>
                        </div>
                        <div>
                          <p className="text-[#6D6875]">Ordered At</p>
                          <p className="font-medium text-[#264653]">{new Date(order.created_at).toLocaleString()}</p>
                        </div>
                      </div>
                    </div>

                    {/* Status Update */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-4 lg:pt-0 lg:pl-6 lg:border-l border-gray-100">
                      <Badge
                        className="px-4 py-2 text-sm font-medium justify-center"
                        style={{ backgroundColor: `${statusInfo.color}20`, color: statusInfo.color }}
                      >
                        {statusInfo.label}
                      </Badge>
                      
                      {nextStatus && (
                        <Button
                          onClick={() => handleStatusChange(order.order_id, nextStatus)}
                          disabled={updatingOrder === order.order_id}
                          className="bg-[#E63946] hover:bg-[#D62828] text-white rounded-full"
                          data-testid={`update-status-${order.order_id}`}
                        >
                          {updatingOrder === order.order_id ? (
                            <div className="spinner" />
                          ) : (
                            <>
                              Move to {ORDER_STATUSES.find(s => s.key === nextStatus)?.label}
                            </>
                          )}
                        </Button>
                      )}
                      
                      {!nextStatus && (
                        <Badge className="bg-[#2A9D8F]/10 text-[#2A9D8F] px-4 py-2">
                          <Check className="w-4 h-4 mr-1" />
                          Completed
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminOrders;
