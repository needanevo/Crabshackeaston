import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

// Products
export const getProducts = () => api.get("/products").then(r => r.data);
export const createProduct = (payload) => api.post("/products", payload).then(r => r.data);
export const updateProduct = (id, payload) => api.patch(`/products/${id}`, payload).then(r => r.data);
export const deleteProduct = (id) => api.delete(`/products/${id}`).then(r => r.data);

// Categories
export const getCategories = () => api.get("/categories").then(r => r.data);
export const createCategory = (payload) => api.post("/categories", payload).then(r => r.data);

// Orders
export const getOrders = (status) =>
  api.get("/orders", { params: status ? { status } : {} }).then(r => r.data);
export const getActiveOrders = () => api.get("/orders/active").then(r => r.data);
export const getOrder = (id) => api.get(`/orders/${id}`).then(r => r.data);
export const createOrder = (payload) => api.post("/orders", payload).then(r => r.data);
export const updateOrderStatus = (id, status) =>
  api.patch(`/orders/${id}/status`, { status }).then(r => r.data);

// Payments (stub)
export const chargePayment = (order_id, method = "card") =>
  api.post("/payments/charge", { order_id, method }).then(r => r.data);

// Analytics
export const getSummary = () => api.get("/analytics/summary").then(r => r.data);
export const getTrends = (days = 14) =>
  api.get("/analytics/trends", { params: { days } }).then(r => r.data);
export const getTopSellers = (limit = 8) =>
  api.get("/analytics/top-sellers", { params: { limit } }).then(r => r.data);
export const getHourly = () => api.get("/analytics/hourly").then(r => r.data);
export const getPriceHistory = () => api.get("/price-history").then(r => r.data);

// Reports
export const quickbooksCsvUrl = (days = 30) =>
  `${API}/reports/quickbooks-csv?days=${days}`;
