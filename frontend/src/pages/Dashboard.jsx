import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Calendar, ShoppingBag, User, CheckCircle2, Clock, XCircle, ArrowRight, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import API from '../services/api';
import { useToast } from '../context/ToastContext';
import { RowSkeleton } from '../components/LoadingSkeleton';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const { addToast } = useToast();
  
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const response = await API.get('/bookings');
        if (response.data && response.data.bookings) {
          setBookings(response.data.bookings);
        }
      } catch (err) {
        console.error('Failed to fetch bookings:', err);
        addToast('Failed to load table reservations.', 'error');
      } finally {
        setLoadingBookings(false);
      }
    };

    const fetchOrders = async () => {
      try {
        const response = await API.get('/orders');
        if (response.data && response.data.orders) {
          setOrders(response.data.orders);
        }
      } catch (err) {
        console.error('Failed to fetch orders:', err);
        addToast('Failed to load food orders.', 'error');
      } finally {
        setLoadingOrders(false);
      }
    };

    fetchBookings();
    fetchOrders();
  }, [addToast]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
      case 'delivered':
        return (
          <span className="flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full w-fit">
            <CheckCircle2 size={12} />
            <span className="capitalize">{status}</span>
          </span>
        );
      case 'pending':
      case 'preparing':
      case 'ready':
        return (
          <span className="flex items-center gap-1 text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full w-fit">
            <Clock size={12} />
            <span className="capitalize">{status}</span>
          </span>
        );
      case 'cancelled':
      default:
        return (
          <span className="flex items-center gap-1 text-xs font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 rounded-full w-fit">
            <XCircle size={12} />
            <span className="capitalize">{status}</span>
          </span>
        );
    }
  };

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

  return (
    <div className="space-y-10">
      {/* Profile Overview */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 gap-4 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-violet-600/10 text-violet-400 border border-violet-500/20 rounded-xl flex items-center justify-center">
            <User size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-slate-100">{user?.name || 'Customer'}</h2>
            <p className="text-sm text-slate-400">{user?.email}</p>
            <span className="inline-block mt-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-slate-800 text-slate-300 rounded-md">
              {user?.role} Account
            </span>
          </div>
        </div>
        <button
          onClick={logout}
          className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-950 border border-slate-800 hover:bg-slate-800 rounded-lg transition-colors"
        >
          Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Bookings History */}
        <div className="space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Calendar size={18} className="text-violet-400" />
              Table Bookings
            </h3>
            <Link to="/booking" className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1">
              New Booking <ArrowRight size={12} />
            </Link>
          </div>

          <div className="space-y-4">
            {loadingBookings ? (
              <RowSkeleton rows={3} cols={4} />
            ) : bookings.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-3 bg-slate-900/10 border border-slate-800/40 rounded-xl text-center px-4">
                <p className="text-sm text-slate-400">You don't have any bookings yet.</p>
                <Link to="/booking" className="text-xs font-semibold text-violet-400 hover:text-violet-300 underline underline-offset-4">
                  Book your first table now
                </Link>
              </div>
            ) : (
              bookings.map((booking) => (
                <div key={booking.id} className="bg-slate-900/30 border border-slate-800/60 rounded-xl p-5 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-200">Table Reservation</h4>
                      <p className="text-xs text-slate-400">{formatDate(booking.booking_date)} @ {booking.booking_time.slice(0, 5)}</p>
                    </div>
                    {getStatusBadge(booking.status)}
                  </div>
                  <div className="flex justify-between text-xs border-t border-slate-950 pt-2 text-slate-400">
                    <span>Guests: <strong className="text-slate-200">{booking.number_of_guests}</strong></span>
                    <span>Table Number: <strong className="text-slate-200">{booking.table_number || 'Pending Assignment'}</strong></span>
                  </div>
                  {booking.special_requests && (
                    <p className="text-xs italic bg-slate-950/60 px-3 py-2 rounded-lg text-slate-400 border border-slate-900">
                      "{booking.special_requests}"
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Orders History */}
        <div className="space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <ShoppingBag size={18} className="text-indigo-400" />
              Food Orders
            </h3>
            <Link to="/menu" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              Order Food <ArrowRight size={12} />
            </Link>
          </div>

          <div className="space-y-4">
            {loadingOrders ? (
              <RowSkeleton rows={3} cols={4} />
            ) : orders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-3 bg-slate-900/10 border border-slate-800/40 rounded-xl text-center px-4">
                <p className="text-sm text-slate-400">You haven't placed any orders yet.</p>
                <Link to="/menu" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 underline underline-offset-4">
                  Browse the menu and order
                </Link>
              </div>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="bg-slate-900/30 border border-slate-800/60 rounded-xl p-5 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-200">Order #{order.id}</h4>
                      <p className="text-xs text-slate-400">{formatDateTime(order.created_at)}</p>
                    </div>
                    {getStatusBadge(order.status)}
                  </div>
                  {/* Items Summary */}
                  <div className="space-y-1">
                    {order.items && order.items.map((item, index) => (
                      <div key={index} className="flex justify-between text-xs text-slate-400">
                        <span>{item.dish_name || item.name} <strong className="text-slate-300">x{item.quantity}</strong></span>
                        <span>${((item.unit_price || item.price) * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between items-center border-t border-slate-950 pt-2 text-xs">
                    <span className="text-slate-400 capitalize">Type: <strong className="text-slate-200">{order.order_type.replace('_', ' ')}</strong></span>
                    <span className="font-extrabold text-slate-100 text-sm">Total: ${Number(order.total_amount).toFixed(2)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
