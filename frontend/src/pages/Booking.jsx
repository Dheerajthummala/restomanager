import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Users, Clock, AlignLeft, CheckCircle } from 'lucide-react';
import API from '../services/api';
import { useToast } from '../context/ToastContext';

const Booking = () => {
  const todayStr = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(todayStr);
  const [time, setTime] = useState('18:00');
  const [guests, setGuests] = useState(2);
  const [notes, setNotes] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { addToast } = useToast();

  const handleBooking = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await API.post('/bookings', {
        booking_date: date,
        booking_time: time,
        number_of_guests: parseInt(guests, 10),
        special_requests: notes
      });

      addToast(response.data.message || 'Table booked successfully!', 'success');
      setIsSuccess(true);
      setTimeout(() => {
        navigate('/dashboard');
      }, 2500);
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.response?.data?.errors?.[0]?.message || err.message || 'Could not complete booking.';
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
          <h2 className="text-3xl font-extrabold text-slate-100">Booking Requested!</h2>
          <p className="text-sm text-slate-400">Your reservation has been received. You can monitor the confirmation status in your dashboard.</p>
        </div>
        <p className="text-xs text-slate-500">Redirecting to your dashboard...</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto bg-slate-900/60 border border-slate-800/80 rounded-2xl p-8 space-y-6 shadow-xl">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-extrabold tracking-tight">Book a Table</h2>
        <p className="text-sm text-slate-400">Reserve your table ahead for a premium fine dining experience</p>
      </div>

      <form onSubmit={handleBooking} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Booking Date */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar size={13} />
              Booking Date
            </label>
            <input
              type="date"
              min={todayStr}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none transition-colors text-slate-100 text-sm disabled:opacity-50"
              required
              disabled={loading}
            />
          </div>

          {/* Booking Time */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Clock size={13} />
              Preferred Time
            </label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none transition-colors text-slate-100 text-sm disabled:opacity-50"
              required
              disabled={loading}
            />
          </div>
        </div>

        {/* Guests Count */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Users size={13} />
            Number of Guests
          </label>
          <input
            type="number"
            min="1"
            max="20"
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            className="w-full px-4 py-3 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none transition-colors text-slate-100 text-sm disabled:opacity-50"
            required
            disabled={loading}
          />
        </div>

        {/* Special Requests */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <AlignLeft size={13} />
            Special Requests / Notes
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-4 py-3 bg-slate-950 border border-slate-800 focus:border-violet-500 rounded-xl outline-none transition-colors text-slate-100 text-sm h-28 resize-none disabled:opacity-50"
            placeholder="e.g. wheelchair accessibility, high chair for baby, window table, anniversary dinner..."
            disabled={loading}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 font-semibold bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Confirming...
            </>
          ) : (
            'Confirm Reservation'
          )}
        </button>
      </form>
    </div>
  );
};

export default Booking;
