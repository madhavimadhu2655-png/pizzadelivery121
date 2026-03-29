import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true,
});

// Pizza & Ingredients
export const getPizzas = () => api.get('/pizzas');
export const getIngredients = () => api.get('/ingredients');
export const getIngredientsByCategory = (category) => api.get(`/ingredients/${category}`);

// Orders
export const calculatePizzaPrice = (pizza) => api.post('/orders/calculate-price', pizza);
export const createRazorpayOrder = (orderData) => api.post('/orders/create-razorpay-order', orderData);
export const verifyPayment = (paymentData) => api.post('/orders/verify-payment', paymentData);
export const getMyOrders = () => api.get('/orders/my-orders');
export const getOrder = (orderId) => api.get(`/orders/${orderId}`);

// Admin - Inventory
export const getInventory = () => api.get('/admin/inventory');
export const updateInventory = (ingredientId, data) => api.put(`/admin/inventory/${ingredientId}`, data);
export const getLowStock = () => api.get('/admin/low-stock');

// Admin - Orders
export const getAllOrders = () => api.get('/admin/orders');
export const updateOrderStatus = (orderId, status) => api.put(`/admin/orders/${orderId}/status`, { status });
export const getAdminStats = () => api.get('/admin/stats');

export default api;
