import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import API from '../services/api';
import { useNavigate, Link } from 'react-router-dom';
import { Trash2, Plus, Minus, CheckCircle, RefreshCw } from 'lucide-react';

const Cart = () => {
  const { cart, updateQuantity, removeFromCart, clearCart, cartTotal } = useCart();
  const { addToast } = useToast();

  const [orderType, setOrderType] = useState('dine_in');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const navigate = useNavigate();

  const handleCheckout = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Format items matching validateCreateOrder requirements
    const items = cart.map(item => ({
      dish_id: item.dish.id,
      quantity: item.quantity,
      notes: ''
    }));

    try {
      const res = await API.post('/orders', {
        order_type: orderType,
        payment_method: paymentMethod,
        delivery_address: orderType === 'delivery' ? deliveryAddress : null,
        notes: notes.trim() || null,
        items
      });

      if (res.data && res.data.success) {
        addToast('Order placed successfully!', 'success');
        setIsSuccess(true);
        setTimeout(() => {
          clearCart();
          navigate('/dashboard');
        }, 2200);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || 'Failed to place order. Please try again.';
      addToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-6">
        <div className="w-20 h-20 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-500/20">
          <CheckCircle size={40} />
        </div>
        <div className="space-y-2">
          <h2 className="text-3xl font-extrabold text-slate-100">Order Placed!</h2>
          <p className="text-sm text-slate-400">Your order has been received and is pending chef confirmation.</p>
        </div>
        <p className="text-xs text-slate-500">Redirecting to your dashboard...</p>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-6">
        <div className="text-6xl">🛒</div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold">Your Cart is Empty</h2>
          <p className="text-slate-400 text-sm">Add delicious dishes from our menu to start ordering.</p>
        </div>
        <Link
          to="/menu"
          className="inline-block px-6 py-3 font-semibold bg-violet-600 hover:bg-violet-500 text-white rounded-xl shadow-lg transition-colors"
        >
          Explore Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Items Section */}
      <div className="lg:col-span-2 space-y-6">
        <h2 className="text-2xl font-extrabold tracking-tight">Your Food Basket</h2>
        <div className="divide-y divide-slate-800 border-t border-b border-slate-800">
          {cart.map((item) => (
            <div key={item.dish.id} className="flex gap-4 py-4 items-center">
              {/* Product Thumbnail */}
              <img
                src={item.dish.image_url}
                alt={item.dish.name}
                className="w-20 h-20 object-cover rounded-xl bg-slate-900 border border-slate-800"
              />

              {/* Product Info */}
              <div className="flex-1 space-y-1">
                <h3 className="font-bold text-slate-200">{item.dish.name}</h3>
                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">{item.dish.category_name}</p>
                <p className="text-sm font-extrabold text-violet-400">${parseFloat(item.dish.price).toFixed(2)}</p>
              </div>

              {/* Quantity Controls */}
              <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-1">
                <button
                  onClick={() => updateQuantity(item.dish.id, item.quantity - 1)}
                  disabled={loading}
                  className="p-1.5 text-slate-400 hover:text-white rounded disabled:opacity-50"
                >
                  <Minus size={14} />
                </button>
                <span className="px-3 text-sm font-bold w-8 text-center">{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item.dish.id, item.quantity + 1)}
                  disabled={loading}
                  className="p-1.5 text-slate-400 hover:text-white rounded disabled:opacity-50"
                >
                  <Plus size={14} />
                </button>
              </div>

              {/* Total & Action */}
              <div className="text-right space-y-2 min-w-[70px]">
                <p className="font-extrabold text-slate-200">${(parseFloat(item.dish.price) * item.quantity).toFixed(2)}</p>
                <button
                  onClick={() => removeFromCart(item.dish.id)}
                  disabled={loading}
                  className="text-slate-500 hover:text-rose-400 p-1 transition-colors disabled:opacity-50"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Checkout Sidebar */}
      <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 h-fit space-y-6 shadow-xl">
        <h3 className="text-lg font-bold border-b border-slate-800 pb-3">Checkout Details</h3>

        <form onSubmit={handleCheckout} className="space-y-4">
          {/* Order Type */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Order Type</label>
            <div className="grid grid-cols-3 gap-2">
              {['dine_in', 'takeaway', 'delivery'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setOrderType(type)}
                  disabled={loading}
                  className={`py-2 text-xs font-semibold rounded-lg capitalize border transition-all ${
                    orderType === type
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {type.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Conditional Delivery Address */}
          {orderType === 'delivery' && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Delivery Address</label>
              <textarea
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                disabled={loading}
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none transition-colors text-slate-100 text-sm h-20 resize-none"
                placeholder="Enter full address details..."
                required
              />
            </div>
          )}

          {/* Payment Method */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Payment Method</label>
            <div className="grid grid-cols-3 gap-2">
              {['cash', 'card', 'online'].map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  disabled={loading}
                  className={`py-2 text-xs font-semibold rounded-lg capitalize border transition-all ${
                    paymentMethod === method
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>

          {/* Cooking Instructions */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Instructions (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={loading}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none transition-colors text-slate-100 text-sm"
              placeholder="e.g. no onions, extra spicy..."
            />
          </div>

          {/* Summary */}
          <div className="pt-4 border-t border-slate-800 space-y-2">
            <div className="flex justify-between text-sm text-slate-400">
              <span>Subtotal</span>
              <span>${cartTotal.toFixed(2)}</span>
            </div>
            {orderType === 'delivery' && (
              <div className="flex justify-between text-sm text-slate-400">
                <span>Delivery Charge</span>
                <span>$2.99</span>
              </div>
            )}
            <div className="flex justify-between font-extrabold text-lg pt-2 border-t border-slate-800/50 text-slate-100">
              <span>Total Price</span>
              <span>${(cartTotal + (orderType === 'delivery' ? 2.99 : 0)).toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mt-4 font-semibold bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <RefreshCw className="animate-spin" size={14} />
                Placing Order...
              </>
            ) : (
              'Confirm Order'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Cart;
