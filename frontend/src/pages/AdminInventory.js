import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import { getInventory, updateInventory } from '../utils/api';
import { Package, Search, Edit2, Save, X, AlertTriangle } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

const CATEGORIES = ['all', 'base', 'sauce', 'cheese', 'veggie', 'meat'];
const STOCK_THRESHOLD = 20;

const AdminInventory = () => {
  const [inventory, setInventory] = useState([]);
  const [filteredInventory, setFilteredInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [editItem, setEditItem] = useState(null);
  const [editForm, setEditForm] = useState({ stock: 0, price: 0 });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchInventory();
  }, []);

  useEffect(() => {
    let filtered = inventory;
    
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(item => item.category === categoryFilter);
    }
    
    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    setFilteredInventory(filtered);
  }, [inventory, searchTerm, categoryFilter]);

  const fetchInventory = async () => {
    try {
      const response = await getInventory();
      setInventory(response.data);
    } catch (error) {
      console.error('Error fetching inventory:', error);
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (item) => {
    setEditItem(item);
    setEditForm({ stock: item.stock, price: item.price });
  };

  const handleSave = async () => {
    if (!editItem) return;
    
    setSaving(true);
    try {
      await updateInventory(editItem.ingredient_id, editForm);
      toast.success('Inventory updated successfully');
      setEditItem(null);
      fetchInventory();
    } catch (error) {
      console.error('Error updating inventory:', error);
      toast.error('Failed to update inventory');
    } finally {
      setSaving(false);
    }
  };

  const getLowStockCount = () => {
    return inventory.filter(item => item.stock < STOCK_THRESHOLD).length;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FCFBF7]">
        <Header />
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center">
            <div className="spinner mx-auto" />
            <p className="mt-4 text-[#6D6875]">Loading inventory...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCFBF7]" data-testid="admin-inventory-page">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-[#264653] font-['Outfit']">Inventory Management</h1>
            <p className="text-[#6D6875] mt-1">Manage your ingredient stock levels</p>
          </div>
          {getLowStockCount() > 0 && (
            <Badge className="bg-[#E63946]/10 text-[#E63946] px-4 py-2" data-testid="low-stock-alert">
              <AlertTriangle className="w-4 h-4 mr-2" />
              {getLowStockCount()} items low on stock
            </Badge>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D6875]" />
            <Input
              placeholder="Search ingredients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 h-12 rounded-xl"
              data-testid="search-inventory-input"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-48 h-12 rounded-xl" data-testid="category-filter">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat === 'all' ? 'All Categories' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Inventory Table */}
        <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[#FCFBF7]">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-[#6D6875] uppercase tracking-wider">
                    Ingredient
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-[#6D6875] uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-[#6D6875] uppercase tracking-wider">
                    Price
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-[#6D6875] uppercase tracking-wider">
                    Stock
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-[#6D6875] uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-[#6D6875] uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredInventory.map((item) => (
                  <tr key={item.ingredient_id} className="hover:bg-[#FCFBF7]/50 transition-colors" data-testid={`inventory-row-${item.ingredient_id}`}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                        <span className="font-medium text-[#264653]">{item.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="outline" className="capitalize">
                        {item.category}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 font-medium text-[#264653]">
                      ₹{item.price}
                    </td>
                    <td className="px-6 py-4 font-medium text-[#264653]">
                      {item.stock}
                    </td>
                    <td className="px-6 py-4">
                      {item.stock === 0 ? (
                        <Badge className="bg-[#E63946]/10 text-[#E63946]">Out of Stock</Badge>
                      ) : item.stock < STOCK_THRESHOLD ? (
                        <Badge className="bg-[#E9C46A]/20 text-[#B8860B]">Low Stock</Badge>
                      ) : (
                        <Badge className="bg-[#2A9D8F]/10 text-[#2A9D8F]">In Stock</Badge>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(item)}
                        className="text-[#E63946]"
                        data-testid={`edit-${item.ingredient_id}`}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredInventory.length === 0 && (
            <div className="text-center py-12">
              <Package className="w-12 h-12 text-[#6D6875] mx-auto mb-3" />
              <p className="text-[#6D6875]">No ingredients found</p>
            </div>
          )}
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editItem} onOpenChange={() => setEditItem(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-['Outfit'] text-xl">
              Edit {editItem?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label className="text-[#264653] font-medium">Stock Quantity</Label>
              <Input
                type="number"
                value={editForm.stock}
                onChange={(e) => setEditForm({ ...editForm, stock: parseInt(e.target.value) || 0 })}
                className="mt-2 h-12 rounded-xl"
                data-testid="edit-stock-input"
              />
            </div>
            <div>
              <Label className="text-[#264653] font-medium">Price (₹)</Label>
              <Input
                type="number"
                value={editForm.price}
                onChange={(e) => setEditForm({ ...editForm, price: parseFloat(e.target.value) || 0 })}
                className="mt-2 h-12 rounded-xl"
                data-testid="edit-price-input"
              />
            </div>
            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setEditItem(null)}
                className="flex-1 rounded-full"
              >
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-[#E63946] hover:bg-[#D62828] text-white rounded-full"
                data-testid="save-inventory-button"
              >
                {saving ? (
                  <div className="spinner" />
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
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

export default AdminInventory;
