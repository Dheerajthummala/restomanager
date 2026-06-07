import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import API from '../services/api';
import { RowSkeleton, StatsSkeleton } from '../components/LoadingSkeleton';
import {
  ShoppingBag,
  Calendar,
  ListCollapse,
  Utensils,
  Plus,
  Trash2,
  Edit,
  CheckCircle2,
  XCircle,
  Loader2,
  Search,
  ChevronLeft,
  ChevronRight,
  Info,
  TrendingUp,
  Layers,
  Activity,
  Eye,
  AlertTriangle
} from 'lucide-react';

const AdminDashboard = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState('orders');

  // Resource lists
  const [categories, setCategories] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);

  // Loading States
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingDishes, setLoadingDishes] = useState(true);

  // Search & Pagination States
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Sorting States
  const [sortField, setSortField] = useState('');
  const [sortOrder, setSortOrder] = useState('asc'); // 'asc' or 'desc'

  // Modals States
  const [isAddCatOpen, setIsAddCatOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null); // category object or null
  const [isAddDishOpen, setIsAddDishOpen] = useState(false);
  const [editingDish, setEditingDish] = useState(null); // dish object or null
  const [viewingOrder, setViewingOrder] = useState(null); // order object or null

  // Action Pending States
  const [submittingCategory, setSubmittingCategory] = useState(false);
  const [submittingDish, setSubmittingDish] = useState(false);
  const [updatingBookingId, setUpdatingBookingId] = useState(null);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  // Form states
  const [catForm, setCatForm] = useState({ name: '', description: '', image_url: '' });
  const [dishForm, setDishForm] = useState({ name: '', category_id: '', price: '', description: '', image_url: '', is_available: true });
  const [tableInputs, setTableInputs] = useState({});

  // Reset pagination on tab switches or search query modifications
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery]);

  // Fetch functions
  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await API.get('/orders');
      if (res.data && res.data.success) {
        setOrders(res.data.orders);
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
      addToast('Failed to load system orders.', 'error');
    } finally {
      setLoadingOrders(false);
    }
  };

  const fetchBookings = async () => {
    setLoadingBookings(true);
    try {
      const res = await API.get('/bookings');
      if (res.data && res.data.success) {
        setBookings(res.data.bookings);
      }
    } catch (err) {
      console.error('Error fetching bookings:', err);
      addToast('Failed to load table reservations.', 'error');
    } finally {
      setLoadingBookings(false);
    }
  };

  const fetchCategories = async () => {
    setLoadingCategories(true);
    try {
      const res = await API.get('/categories');
      if (res.data && res.data.success) {
        setCategories(res.data.categories);
        // Default select the first category for dish addition form if available
        if (res.data.categories.length > 0 && !dishForm.category_id) {
          setDishForm(prev => ({ ...prev, category_id: res.data.categories[0].id }));
        }
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
      addToast('Failed to load categories.', 'error');
    } finally {
      setLoadingCategories(false);
    }
  };

  const fetchDishes = async () => {
    setLoadingDishes(true);
    try {
      const res = await API.get('/dishes');
      if (res.data && res.data.success) {
        setDishes(res.data.dishes);
      }
    } catch (err) {
      console.error('Error fetching dishes:', err);
      addToast('Failed to load menu dishes.', 'error');
    } finally {
      setLoadingDishes(false);
    }
  };

  // Load resources on mount to populate dashboard analytics and list states
  useEffect(() => {
    fetchOrders();
    fetchBookings();
    fetchCategories();
    fetchDishes();
  }, []);

  // -- Category CRUD --
  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    setSubmittingCategory(true);
    try {
      const res = await API.post('/categories', {
        name: catForm.name.trim(),
        description: catForm.description.trim(),
        image_url: catForm.image_url.trim() || null
      });
      addToast('Category created successfully!', 'success');
      setCategories(prev => [...prev, res.data.category]);
      setCatForm({ name: '', description: '', image_url: '' });
      setIsAddCatOpen(false);
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data?.errors?.[0]?.message || err.message;
      addToast(errMsg, 'error');
    } finally {
      setSubmittingCategory(false);
    }
  };

  const handleUpdateCategory = async (e) => {
    e.preventDefault();
    if (!editingCategory || !editingCategory.name.trim()) return;
    setSubmittingCategory(true);
    try {
      const res = await API.put(`/categories/${editingCategory.id}`, {
        name: editingCategory.name.trim(),
        description: editingCategory.description?.trim() || null,
        image_url: editingCategory.image_url?.trim() || null
      });
      addToast('Category updated successfully!', 'success');
      setCategories(prev => prev.map(c => c.id === editingCategory.id ? res.data.category : c));
      setEditingCategory(null);
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data?.errors?.[0]?.message || err.message;
      addToast(errMsg, 'error');
    } finally {
      setSubmittingCategory(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Are you sure you want to delete this category? This will soft delete the category.')) return;
    try {
      await API.delete(`/categories/${id}`);
      addToast('Category deleted successfully!', 'success');
      setCategories(prev => prev.filter(c => c.id !== id));
      // Refresh dishes list in case dishes are deleted or affected
      fetchDishes();
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message;
      addToast(errMsg, 'error');
    }
  };

  // -- Dish CRUD --
  const handleAddDish = async (e) => {
    e.preventDefault();
    if (!dishForm.name.trim() || !dishForm.category_id || !dishForm.price) {
      addToast('Please fill all required dish details.', 'error');
      return;
    }
    setSubmittingDish(true);
    try {
      await API.post('/dishes', {
        name: dishForm.name.trim(),
        category_id: Number(dishForm.category_id),
        price: Number(dishForm.price),
        description: dishForm.description.trim() || null,
        image_url: dishForm.image_url.trim() || null,
        is_available: dishForm.is_available ? 1 : 0
      });
      addToast('Dish created successfully!', 'success');
      fetchDishes(); // Refresh list to fetch category relation details
      setDishForm({ name: '', category_id: categories[0]?.id || '', price: '', description: '', image_url: '', is_available: true });
      setIsAddDishOpen(false);
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data?.errors?.[0]?.message || err.message;
      addToast(errMsg, 'error');
    } finally {
      setSubmittingDish(false);
    }
  };

  const handleUpdateDish = async (e) => {
    e.preventDefault();
    if (!editingDish || !editingDish.name.trim() || !editingDish.category_id || !editingDish.price) return;
    setSubmittingDish(true);
    try {
      const res = await API.put(`/dishes/${editingDish.id}`, {
        name: editingDish.name.trim(),
        category_id: Number(editingDish.category_id),
        price: Number(editingDish.price),
        description: editingDish.description?.trim() || null,
        image_url: editingDish.image_url?.trim() || null,
        is_available: editingDish.is_available ? 1 : 0
      });
      addToast('Dish updated successfully!', 'success');
      
      // Refresh dishes list to catch populated category relation details
      fetchDishes();
      setEditingDish(null);
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data?.errors?.[0]?.message || err.message;
      addToast(errMsg, 'error');
    } finally {
      setSubmittingDish(false);
    }
  };

  const handleDeleteDish = async (id) => {
    if (!window.confirm('Are you sure you want to delete this dish item?')) return;
    try {
      await API.delete(`/dishes/${id}`);
      addToast('Dish deleted successfully!', 'success');
      setDishes(prev => prev.filter(d => d.id !== id));
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message;
      addToast(errMsg, 'error');
    }
  };

  // -- Booking Approval --
  const handleApproveBooking = async (id) => {
    const tableNum = tableInputs[id];
    if (!tableNum || isNaN(Number(tableNum)) || Number(tableNum) <= 0) {
      addToast('Please input a valid table number.', 'error');
      return;
    }

    setUpdatingBookingId(id);
    try {
      await API.patch(`/bookings/${id}/status`, {
        status: 'confirmed',
        table_number: Number(tableNum)
      });
      addToast('Reservation approved successfully!', 'success');
      setBookings(prev => prev.map(b =>
        b.id === id ? { ...b, status: 'confirmed', table_number: Number(tableNum) } : b
      ));
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message;
      addToast(errMsg, 'error');
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const handleRejectBooking = async (id) => {
    if (!window.confirm('Are you sure you want to cancel/reject this reservation?')) return;
    setUpdatingBookingId(id);
    try {
      await API.patch(`/bookings/${id}/status`, {
        status: 'cancelled'
      });
      addToast('Reservation rejected.', 'info');
      setBookings(prev => prev.map(b =>
        b.id === id ? { ...b, status: 'cancelled' } : b
      ));
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message;
      addToast(errMsg, 'error');
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const handleTableInputChange = (id, val) => {
    setTableInputs(prev => ({ ...prev, [id]: val }));
  };

  // -- Order Status Update --
  const handleOrderStatusChange = async (id, newStatus) => {
    setUpdatingOrderId(id);
    try {
      await API.patch(`/orders/${id}/status`, {
        status: newStatus
      });
      addToast(`Order #${id} updated to '${newStatus}'!`, 'success');
      setOrders(prev => prev.map(o =>
        o.id === id ? { ...o, status: newStatus } : o
      ));
      // Refresh orders in details view if open
      if (viewingOrder && viewingOrder.id === id) {
        setViewingOrder(prev => ({ ...prev, status: newStatus }));
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message;
      addToast(errMsg, 'error');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // -- Dashboard Statistics Calculations --
  const totalRevenue = orders
    .filter(o => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.total_amount), 0);

  const pendingOrders = orders.filter(o => o.status === 'pending').length;
  const activeBookings = bookings.filter(b => b.status === 'pending' || b.status === 'confirmed').length;

  // -- Date formatting --
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleString(undefined, { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  // -- Sorting & Filtering Logic --
  const handleSort = (field) => {
    const isAsc = sortField === field && sortOrder === 'asc';
    setSortOrder(isAsc ? 'desc' : 'asc');
    setSortField(field);
  };

  const applySort = (arr) => {
    if (!sortField) return arr;
    return [...arr].sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      // Safe checks for numeric conversion
      if (sortField === 'price' || sortField === 'total_amount' || sortField === 'number_of_guests' || sortField === 'table_number') {
        aVal = Number(aVal) || 0;
        bVal = Number(bVal) || 0;
      } else {
        aVal = String(aVal || '').toLowerCase();
        bVal = String(bVal || '').toLowerCase();
      }

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  };

  // Filter datasets based on active tab search query
  const getFilteredCategories = () => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return categories;
    return categories.filter(c =>
      c.name.toLowerCase().includes(query) ||
      (c.description || '').toLowerCase().includes(query)
    );
  };

  const getFilteredDishes = () => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return dishes;
    return dishes.filter(d =>
      d.name.toLowerCase().includes(query) ||
      (d.category_name || '').toLowerCase().includes(query) ||
      String(d.price).includes(query)
    );
  };

  const getFilteredOrders = () => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter(o =>
      String(o.id).includes(query) ||
      o.user_name.toLowerCase().includes(query) ||
      o.user_email.toLowerCase().includes(query) ||
      o.status.toLowerCase().includes(query) ||
      o.order_type.toLowerCase().includes(query)
    );
  };

  const getFilteredBookings = () => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return bookings;
    return bookings.filter(b =>
      String(b.id).includes(query) ||
      (b.user_name || '').toLowerCase().includes(query) ||
      (b.user_email || '').toLowerCase().includes(query) ||
      b.status.toLowerCase().includes(query) ||
      String(b.table_number || '').includes(query)
    );
  };

  // Paginate filtered and sorted list
  const getPaginatedList = (list) => {
    const sorted = applySort(list);
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sorted.slice(startIndex, startIndex + itemsPerPage);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-800 pb-6 gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Admin Control Panel</h2>
          <p className="text-sm text-slate-400">System overview, CRUD modules, table booking confirmations, and order flows</p>
        </div>
        <span className="px-3.5 py-1.5 text-xs font-bold text-violet-400 bg-violet-500/10 border border-violet-500/20 rounded-xl">
          Authorized: {user?.name || 'Administrator'}
        </span>
      </div>

      {/* DASHBOARD STATISTICS */}
      {loadingOrders || loadingBookings || loadingCategories || loadingDishes ? (
        <StatsSkeleton />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: Revenue */}
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between shadow-lg hover:border-violet-500/30 transition-all hover:scale-[1.01] duration-150 group">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Revenue</p>
              <h3 className="text-2xl font-black text-slate-100">${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
              <p className="text-[10px] text-emerald-400 flex items-center gap-0.5">
                <TrendingUp size={10} /> Active Completed Orders
              </p>
            </div>
            <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
              <TrendingUp size={22} />
            </div>
          </div>

          {/* Card 2: Orders count */}
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between shadow-lg hover:border-violet-500/30 transition-all hover:scale-[1.01] duration-150 group">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Food Orders</p>
              <h3 className="text-2xl font-black text-slate-100">{orders.length} Total</h3>
              <p className="text-[10px] text-amber-400 font-semibold">{pendingOrders} Pending Fulfillment</p>
            </div>
            <div className="w-12 h-12 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
              <ShoppingBag size={22} />
            </div>
          </div>

          {/* Card 3: Table Reservations */}
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between shadow-lg hover:border-violet-500/30 transition-all hover:scale-[1.01] duration-150 group">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Reservations</p>
              <h3 className="text-2xl font-black text-slate-100">{bookings.length} Bookings</h3>
              <p className="text-[10px] text-violet-400 font-semibold">{activeBookings} Active Reservations</p>
            </div>
            <div className="w-12 h-12 bg-violet-500/10 text-violet-400 border border-violet-500/20 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
              <Calendar size={22} />
            </div>
          </div>

          {/* Card 4: Menu Items */}
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between shadow-lg hover:border-violet-500/30 transition-all hover:scale-[1.01] duration-150 group">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Menu Catalog</p>
              <h3 className="text-2xl font-black text-slate-100">{dishes.length} Dishes</h3>
              <p className="text-[10px] text-slate-400">{categories.length} Categories Created</p>
            </div>
            <div className="w-12 h-12 bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
              <Utensils size={22} />
            </div>
          </div>
        </div>
      )}

      {/* TABS SELECTOR & SEARCH BAR */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center border-b border-slate-900 pb-4">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'orders', label: 'Orders', icon: <ShoppingBag size={14} /> },
            { id: 'bookings', label: 'Reservations', icon: <Calendar size={14} /> },
            { id: 'categories', label: 'Categories', icon: <ListCollapse size={14} /> },
            { id: 'dishes', label: 'Dishes / Menu', icon: <Utensils size={14} /> }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSearchQuery('');
                setSortField('');
              }}
              className={`flex items-center gap-2 px-4.5 py-2.5 text-xs font-bold rounded-xl transition-all ${
                activeTab === tab.id
                  ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/25'
                  : 'bg-slate-950 text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input and CRUD additions buttons */}
        <div className="w-full md:w-auto flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
            <input
              type="text"
              placeholder={`Search ${activeTab}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9.5 pr-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-200 text-xs transition-colors"
            />
          </div>

          {activeTab === 'categories' && (
            <button
              onClick={() => setIsAddCatOpen(true)}
              className="px-4 py-2.5 bg-violet-600 hover:bg-violet-500 active:scale-[0.98] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-md"
            >
              <Plus size={14} /> Add Category
            </button>
          )}

          {activeTab === 'dishes' && (
            <button
              onClick={() => {
                if (categories.length === 0) {
                  addToast('Create at least one category before adding dishes.', 'info');
                  return;
                }
                setDishForm(prev => ({ ...prev, category_id: categories[0].id }));
                setIsAddDishOpen(true);
              }}
              className="px-4 py-2.5 bg-violet-600 hover:bg-violet-500 active:scale-[0.98] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-md"
            >
              <Plus size={14} /> Add Dish Item
            </button>
          )}
        </div>
      </div>

      {/* CORE TABLES MODULES */}
      <div className="min-h-[400px]">
        
        {/* TAB 1: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {loadingOrders ? (
              <RowSkeleton rows={5} cols={7} />
            ) : getFilteredOrders().length === 0 ? (
              <div className="text-center py-16 text-slate-500 border border-dashed border-slate-800 rounded-2xl">
                <p className="text-sm">No food orders match your query.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-900/10">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-950/45 text-xs text-slate-400 font-bold uppercase tracking-wider">
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('id')}>Order ID</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('user_name')}>Customer</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('order_type')}>Type</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('total_amount')}>Total</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('created_at')}>Placed At</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-sm">
                      {getPaginatedList(getFilteredOrders()).map(order => (
                        <tr key={order.id} className="hover:bg-slate-900/10 transition-colors">
                          <td className="p-4 font-bold text-slate-300">#{order.id}</td>
                          <td className="p-4 text-slate-450">
                            <div className="font-semibold text-slate-200">{order.user_name}</div>
                            <div className="text-xs text-slate-500">{order.user_email}</div>
                          </td>
                          <td className="p-4 capitalize">
                            <span className="text-slate-300 font-medium">{order.order_type.replace('_', ' ')}</span>
                          </td>
                          <td className="p-4 font-bold text-slate-100">${Number(order.total_amount).toFixed(2)}</td>
                          <td className="p-4 text-slate-450">{formatDateTime(order.created_at)}</td>
                          <td className="p-4">
                            <select
                              value={order.status}
                              disabled={updatingOrderId === order.id}
                              onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                              className="bg-slate-950 border border-slate-800 text-slate-300 text-xs px-2.5 py-1.5 rounded-lg outline-none focus:border-violet-500 disabled:opacity-50 font-semibold"
                            >
                              <option value="pending">Pending</option>
                              <option value="preparing">Preparing</option>
                              <option value="ready">Ready</option>
                              <option value="delivered">Delivered</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => setViewingOrder(order)}
                              className="p-1.5 text-violet-400 hover:text-violet-300 bg-violet-600/5 hover:bg-violet-600/10 rounded-lg transition-colors border border-violet-500/10"
                              title="View Order Details"
                            >
                              <Eye size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* PAGINATION CONTROLS */}
                {renderPagination(getFilteredOrders().length)}
              </>
            )}
          </div>
        )}

        {/* TAB 2: RESERVATIONS */}
        {activeTab === 'bookings' && (
          <div className="space-y-4">
            {loadingBookings ? (
              <RowSkeleton rows={5} cols={7} />
            ) : getFilteredBookings().length === 0 ? (
              <div className="text-center py-16 text-slate-500 border border-dashed border-slate-800 rounded-2xl">
                <p className="text-sm">No reservations match your query.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-900/10">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-950/45 text-xs text-slate-400 font-bold uppercase tracking-wider">
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('id')}>Booking ID</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('user_name')}>Customer</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('booking_date')}>Date / Time</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('number_of_guests')}>Guests</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('table_number')}>Table Assigned</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('status')}>Status</th>
                        <th className="p-4 text-right">Approval Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-sm">
                      {getPaginatedList(getFilteredBookings()).map(booking => (
                        <tr key={booking.id} className="hover:bg-slate-900/10 transition-colors">
                          <td className="p-4 font-bold text-slate-300">#{booking.id}</td>
                          <td className="p-4 text-slate-450">
                            <div className="font-semibold text-slate-200">{booking.user_name || 'Customer'}</div>
                            <div className="text-xs text-slate-500">{booking.user_email}</div>
                          </td>
                          <td className="p-4">
                            <div className="text-slate-200 font-medium">{formatDate(booking.booking_date)}</div>
                            <div className="text-xs text-slate-500">at {booking.booking_time.slice(0, 5)}</div>
                          </td>
                          <td className="p-4 text-slate-300 font-semibold">{booking.number_of_guests} Guests</td>
                          <td className="p-4 text-slate-200">
                            {booking.table_number ? (
                              <span className="px-2 py-1 rounded bg-slate-950 font-bold border border-slate-800">
                                Table {booking.table_number}
                              </span>
                            ) : (
                              <span className="text-slate-500 italic">Not Assigned</span>
                            )}
                          </td>
                          <td className="p-4">
                            <span className={`inline-block text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                              booking.status === 'confirmed' ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20' :
                              booking.status === 'cancelled' ? 'text-rose-400 bg-rose-500/10 border border-rose-500/20' : 
                              'text-amber-400 bg-amber-500/10 border border-amber-500/20'
                            }`}>
                              {booking.status}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            {booking.status === 'pending' ? (
                              <div className="flex gap-1.5 justify-end items-center">
                                <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 w-24">
                                  <input
                                    type="number"
                                    min="1"
                                    placeholder="Tbl #"
                                    disabled={updatingBookingId === booking.id}
                                    value={tableInputs[booking.id] || ''}
                                    onChange={(e) => handleTableInputChange(booking.id, e.target.value)}
                                    className="bg-transparent border-none outline-none text-slate-100 text-xs w-full font-bold"
                                  />
                                </div>
                                <button
                                  onClick={() => handleApproveBooking(booking.id)}
                                  disabled={updatingBookingId === booking.id}
                                  className="p-1.5 bg-emerald-600/15 hover:bg-emerald-600/30 text-emerald-400 rounded-lg transition-colors border border-emerald-500/10"
                                  title="Approve & Assign"
                                >
                                  {updatingBookingId === booking.id ? (
                                    <Loader2 size={13} className="animate-spin" />
                                  ) : (
                                    <CheckCircle2 size={13} />
                                  )}
                                </button>
                                <button
                                  onClick={() => handleRejectBooking(booking.id)}
                                  disabled={updatingBookingId === booking.id}
                                  className="p-1.5 bg-rose-600/15 hover:bg-rose-600/30 text-rose-400 rounded-lg transition-colors border border-rose-500/10"
                                  title="Cancel Booking"
                                >
                                  <XCircle size={13} />
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-500 font-semibold uppercase">Fulfill Complete</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {renderPagination(getFilteredBookings().length)}
              </>
            )}
          </div>
        )}

        {/* TAB 3: CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="space-y-4">
            {loadingCategories ? (
              <RowSkeleton rows={5} cols={4} />
            ) : getFilteredCategories().length === 0 ? (
              <div className="text-center py-16 text-slate-500 border border-dashed border-slate-800 rounded-2xl">
                <p className="text-sm">No food categories match your query.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-900/10">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-950/45 text-xs text-slate-400 font-bold uppercase tracking-wider">
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('id')}>ID</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('name')}>Category Name</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('description')}>Description</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-sm">
                      {getPaginatedList(getFilteredCategories()).map(cat => (
                        <tr key={cat.id} className="hover:bg-slate-900/10 transition-colors">
                          <td className="p-4 font-bold text-slate-400">#{cat.id}</td>
                          <td className="p-4 font-semibold text-slate-200">{cat.name}</td>
                          <td className="p-4 text-slate-400 leading-relaxed max-w-sm truncate">{cat.description || 'No description provided.'}</td>
                          <td className="p-4 text-right space-x-2">
                            <button
                              onClick={() => setEditingCategory(cat)}
                              className="p-1.5 text-violet-400 hover:text-violet-350 bg-violet-600/5 hover:bg-violet-600/10 rounded-lg transition-colors border border-violet-500/10"
                              title="Edit Category"
                            >
                              <Edit size={13} />
                            </button>
                            <button
                              onClick={() => handleDeleteCategory(cat.id)}
                              className="p-1.5 text-rose-400 hover:text-rose-350 bg-rose-600/5 hover:bg-rose-600/10 rounded-lg transition-colors border border-rose-500/10"
                              title="Delete Category"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {renderPagination(getFilteredCategories().length)}
              </>
            )}
          </div>
        )}

        {/* TAB 4: DISHES */}
        {activeTab === 'dishes' && (
          <div className="space-y-4">
            {loadingDishes ? (
              <RowSkeleton rows={5} cols={6} />
            ) : getFilteredDishes().length === 0 ? (
              <div className="text-center py-16 text-slate-500 border border-dashed border-slate-800 rounded-2xl">
                <p className="text-sm">No dishes match your query.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-900/10">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-950/45 text-xs text-slate-400 font-bold uppercase tracking-wider">
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('id')}>ID</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('name')}>Dish Name</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('category_name')}>Category</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('price')}>Price</th>
                        <th className="p-4 cursor-pointer hover:text-white" onClick={() => handleSort('is_available')}>Availability</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-sm">
                      {getPaginatedList(getFilteredDishes()).map(dish => (
                        <tr key={dish.id} className="hover:bg-slate-900/10 transition-colors">
                          <td className="p-4 font-bold text-slate-450">#{dish.id}</td>
                          <td className="p-4 font-semibold text-slate-200">{dish.name}</td>
                          <td className="p-4">
                            <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-400">
                              {dish.category_name || 'Uncategorized'}
                            </span>
                          </td>
                          <td className="p-4 font-bold text-slate-100">${Number(dish.price).toFixed(2)}</td>
                          <td className="p-4">
                            <span className={`inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                              dish.is_available ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20' : 'text-rose-400 bg-rose-500/10 border border-rose-500/20'
                            }`}>
                              {dish.is_available ? 'In Stock' : 'Out of Stock'}
                            </span>
                          </td>
                          <td className="p-4 text-right space-x-2">
                            <button
                              onClick={() => setEditingDish(dish)}
                              className="p-1.5 text-violet-400 hover:text-violet-350 bg-violet-600/5 hover:bg-violet-600/10 rounded-lg transition-colors border border-violet-500/10"
                              title="Edit Dish"
                            >
                              <Edit size={13} />
                            </button>
                            <button
                              onClick={() => handleDeleteDish(dish.id)}
                              className="p-1.5 text-rose-400 hover:text-rose-350 bg-rose-600/5 hover:bg-rose-600/10 rounded-lg transition-colors border border-rose-500/10"
                              title="Delete Dish"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {renderPagination(getFilteredDishes().length)}
              </>
            )}
          </div>
        )}
      </div>

      {/* CRUD DIALOG MODALS OVERLAYS */}

      {/* modal: Add Category */}
      {isAddCatOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h4 className="font-bold text-slate-100 flex items-center gap-1.5">
                <Plus size={16} className="text-violet-400" /> Create Category
              </h4>
              <button onClick={() => setIsAddCatOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleAddCategory} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Category Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pasta Specialities"
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Description</label>
                <textarea
                  placeholder="Provide description of this segment..."
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs h-20 resize-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Image URL (Optional)</label>
                <input
                  type="text"
                  placeholder="https://example.com/image.jpg"
                  value={catForm.image_url}
                  onChange={(e) => setCatForm({ ...catForm, image_url: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={submittingCategory}
                className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {submittingCategory ? <Loader2 size={13} className="animate-spin" /> : 'Confirm Creation'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* modal: Edit Category */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h4 className="font-bold text-slate-100 flex items-center gap-1.5">
                <Edit size={15} className="text-violet-400" /> Modify Category
              </h4>
              <button onClick={() => setEditingCategory(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleUpdateCategory} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Category Name</label>
                <input
                  type="text"
                  required
                  value={editingCategory.name}
                  onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Description</label>
                <textarea
                  value={editingCategory.description || ''}
                  onChange={(e) => setEditingCategory({ ...editingCategory, description: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs h-20 resize-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Image URL (Optional)</label>
                <input
                  type="text"
                  value={editingCategory.image_url || ''}
                  onChange={(e) => setEditingCategory({ ...editingCategory, image_url: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={submittingCategory}
                className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {submittingCategory ? <Loader2 size={13} className="animate-spin" /> : 'Confirm Modifications'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* modal: Add Dish */}
      {isAddDishOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h4 className="font-bold text-slate-100 flex items-center gap-1.5">
                <Plus size={16} className="text-violet-400" /> Create Menu Item
              </h4>
              <button onClick={() => setIsAddDishOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleAddDish} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Dish Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lasagne"
                    value={dishForm.name}
                    onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="14.99"
                    value={dishForm.price}
                    onChange={(e) => setDishForm({ ...dishForm, price: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Category</label>
                <select
                  value={dishForm.category_id}
                  required
                  onChange={(e) => setDishForm({ ...dishForm, category_id: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-350 text-xs"
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Description</label>
                <textarea
                  placeholder="Ingredients list, description..."
                  value={dishForm.description}
                  onChange={(e) => setDishForm({ ...dishForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs h-16 resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Image URL (Optional)</label>
                <input
                  type="text"
                  placeholder="https://images.unsplash.com/..."
                  value={dishForm.image_url}
                  onChange={(e) => setDishForm({ ...dishForm, image_url: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="dishAvailable"
                  checked={dishForm.is_available}
                  onChange={(e) => setDishForm({ ...dishForm, is_available: e.target.checked })}
                  className="w-4 h-4 bg-slate-950 border-slate-850 rounded focus:ring-violet-500 text-violet-600"
                />
                <label htmlFor="dishAvailable" className="text-xs text-slate-300 font-semibold cursor-pointer">Mark Available (In Stock)</label>
              </div>

              <button
                type="submit"
                disabled={submittingDish}
                className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {submittingDish ? <Loader2 size={13} className="animate-spin" /> : 'Confirm Creation'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* modal: Edit Dish */}
      {editingDish && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h4 className="font-bold text-slate-100 flex items-center gap-1.5">
                <Edit size={15} className="text-violet-400" /> Modify Menu Item
              </h4>
              <button onClick={() => setEditingDish(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleUpdateDish} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Dish Name</label>
                  <input
                    type="text"
                    required
                    value={editingDish.name}
                    onChange={(e) => setEditingDish({ ...editingDish, name: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={editingDish.price}
                    onChange={(e) => setEditingDish({ ...editingDish, price: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Category</label>
                <select
                  value={editingDish.category_id}
                  required
                  onChange={(e) => setEditingDish({ ...editingDish, category_id: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-350 text-xs"
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Description</label>
                <textarea
                  value={editingDish.description || ''}
                  onChange={(e) => setEditingDish({ ...editingDish, description: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs h-16 resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Image URL (Optional)</label>
                <input
                  type="text"
                  value={editingDish.image_url || ''}
                  onChange={(e) => setEditingDish({ ...editingDish, image_url: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none text-slate-100 text-xs"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="editDishAvailable"
                  checked={editingDish.is_available === true || editingDish.is_available === 1}
                  onChange={(e) => setEditingDish({ ...editingDish, is_available: e.target.checked })}
                  className="w-4 h-4 bg-slate-950 border-slate-850 rounded focus:ring-violet-500 text-violet-600"
                />
                <label htmlFor="editDishAvailable" className="text-xs text-slate-300 font-semibold cursor-pointer">Mark Available (In Stock)</label>
              </div>

              <button
                type="submit"
                disabled={submittingDish}
                className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {submittingDish ? <Loader2 size={13} className="animate-spin" /> : 'Confirm Modifications'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* modal: View Order Details */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-2xl w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div>
                <h4 className="font-bold text-slate-100 text-md">Order #{viewingOrder.id}</h4>
                <p className="text-xs text-slate-500">Placed at {formatDateTime(viewingOrder.created_at)}</p>
              </div>
              <button onClick={() => setViewingOrder(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            {/* Customer & Order details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2 bg-slate-950/50 p-3 rounded-xl border border-slate-850">
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Customer Details</p>
                <div className="space-y-0.5">
                  <p className="font-semibold text-slate-200">{viewingOrder.user_name}</p>
                  <p className="text-slate-450">{viewingOrder.user_email}</p>
                </div>
              </div>

              <div className="space-y-2 bg-slate-950/50 p-3 rounded-xl border border-slate-850">
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Order Meta</p>
                <div className="space-y-0.5">
                  <p className="text-slate-350">Type: <span className="text-slate-200 capitalize">{viewingOrder.order_type.replace('_', ' ')}</span></p>
                  <p className="text-slate-350">Payment: <span className="text-slate-200 capitalize">{viewingOrder.payment_method} ({viewingOrder.payment_status})</span></p>
                </div>
              </div>
            </div>

            {viewingOrder.order_type === 'delivery' && (
              <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-850 text-xs space-y-1">
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Delivery Address</p>
                <p className="text-slate-300 leading-relaxed">{viewingOrder.delivery_address}</p>
              </div>
            )}

            {viewingOrder.notes && (
              <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-850 text-xs space-y-1">
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Order Note</p>
                <p className="text-slate-300 italic">"{viewingOrder.notes}"</p>
              </div>
            )}

            {/* Ordered Items Table */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-400">Ordered Items</p>
              <div className="border border-slate-850 rounded-xl overflow-hidden bg-slate-950/20 text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950/65 font-semibold text-slate-400 uppercase tracking-wider text-[10px]">
                      <th className="p-3">Dish Name</th>
                      <th className="p-3 text-center">Qty</th>
                      <th className="p-3 text-right">Unit Price</th>
                      <th className="p-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 text-slate-300">
                    {viewingOrder.items && viewingOrder.items.map((item, index) => (
                      <tr key={index} className="hover:bg-slate-900/10">
                        <td className="p-3">
                          <div className="font-semibold text-slate-200">{item.dish_name || item.name}</div>
                          {item.notes && <div className="text-[10px] text-violet-400 italic">Note: {item.notes}</div>}
                        </td>
                        <td className="p-3 text-center font-bold">x{item.quantity}</td>
                        <td className="p-3 text-right font-medium">${Number(item.unit_price || item.price).toFixed(2)}</td>
                        <td className="p-3 text-right font-bold text-slate-100">${(Number(item.unit_price || item.price) * item.quantity).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bottom Status dropdown and Total price summary */}
            <div className="flex justify-between items-center border-t border-slate-800 pt-4">
              <div className="flex items-center gap-2.5">
                <span className="text-xs text-slate-450 font-semibold">Change Status:</span>
                <select
                  value={viewingOrder.status}
                  disabled={updatingOrderId === viewingOrder.id}
                  onChange={(e) => handleOrderStatusChange(viewingOrder.id, e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-slate-200 text-xs px-2.5 py-1.5 rounded-lg outline-none focus:border-violet-500 font-bold disabled:opacity-50"
                >
                  <option value="pending">Pending</option>
                  <option value="preparing">Preparing</option>
                  <option value="ready">Ready</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500">Order Total Amount</span>
                <h4 className="text-2xl font-black text-slate-100">${Number(viewingOrder.total_amount).toFixed(2)}</h4>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );

  // -- Pagination UI helper --
  function renderPagination(totalCount) {
    const totalPages = Math.ceil(totalCount / itemsPerPage) || 1;
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, totalCount);

    return (
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-semibold pt-4">
        <span className="text-slate-500">
          Showing <strong className="text-slate-300">{totalCount > 0 ? startIndex + 1 : 0}</strong> to{' '}
          <strong className="text-slate-300">{endIndex}</strong> of <strong className="text-slate-300">{totalCount}</strong> entries
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="p-2 bg-slate-950 border border-slate-800 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={14} />
          </button>
          
          {Array.from({ length: totalPages }).map((_, i) => {
            const pageNum = i + 1;
            return (
              <button
                key={pageNum}
                onClick={() => setCurrentPage(pageNum)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all ${
                  currentPage === pageNum
                    ? 'bg-violet-600 border-violet-500 text-white font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                {pageNum}
              </button>
            );
          })}

          <button
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="p-2 bg-slate-950 border border-slate-800 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    );
  }
};

export default AdminDashboard;
