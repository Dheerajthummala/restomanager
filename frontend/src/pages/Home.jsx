import React from 'react';
import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <div className="space-y-16 py-8">
      {/* Hero Section */}
      <section className="text-center space-y-6 max-w-3xl mx-auto">
        <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight">
          Savor the Moment, <br />
          <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
            Simplify the Booking.
          </span>
        </h1>
        <p className="text-lg text-slate-400">
          Book your favorite table, explore delicious menus, and order your meals online in just a few clicks. Fast, secure, and hassle-free dining.
        </p>
        <div className="flex justify-center gap-4 pt-4">
          <Link
            to="/booking"
            className="px-6 py-3 font-semibold bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl shadow-lg shadow-violet-600/30 transition-all hover:scale-[1.02] duration-150"
          >
            Book a Table
          </Link>
          <Link
            to="/menu"
            className="px-6 py-3 font-semibold bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 rounded-xl transition-all hover:scale-[1.02] duration-150"
          >
            Explore Menu
          </Link>
        </div>
      </section>

      {/* Features Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="p-6 bg-slate-900/40 border border-slate-800/60 rounded-2xl space-y-4">
          <div className="w-12 h-12 flex items-center justify-center bg-violet-500/10 text-violet-400 rounded-xl text-xl">
            📅
          </div>
          <h3 className="text-xl font-bold">Easy Reservations</h3>
          <p className="text-slate-400 text-sm leading-relaxed">
            Book specific tables, select timeslots, and manage reservation changes instantly.
          </p>
        </div>
        <div className="p-6 bg-slate-900/40 border border-slate-800/60 rounded-2xl space-y-4">
          <div className="w-12 h-12 flex items-center justify-center bg-fuchsia-500/10 text-fuchsia-400 rounded-xl text-xl">
            🍔
          </div>
          <h3 className="text-xl font-bold">Food Ordering</h3>
          <p className="text-slate-400 text-sm leading-relaxed">
            Browse our rich online menu, customize your dishes, and place pre-orders easily.
          </p>
        </div>
        <div className="p-6 bg-slate-900/40 border border-slate-800/60 rounded-2xl space-y-4">
          <div className="w-12 h-12 flex items-center justify-center bg-indigo-500/10 text-indigo-400 rounded-xl text-xl">
            ⚡
          </div>
          <h3 className="text-xl font-bold">Real-time Updates</h3>
          <p className="text-slate-400 text-sm leading-relaxed">
            Get instant notifications about your order status, reservation confirmations, and specials.
          </p>
        </div>
      </section>
    </div>
  );
};

export default Home;
