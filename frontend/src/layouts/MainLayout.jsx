import React, { useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { ShoppingCart, LogOut, Menu, X, User } from 'lucide-react';

const MainLayout = () => {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const linkClass = (path) => {
    const base = "text-sm font-semibold transition-colors duration-150";
    const isActive = location.pathname === path;
    return isActive
      ? `${base} text-violet-400`
      : `${base} text-slate-300 hover:text-white`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0c10] text-slate-100 font-sans">
      
      {/* Header Navbar */}
      <header className="border-b border-slate-800/80 bg-[#0d0e12]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link
              to="/"
              className="text-xl font-extrabold bg-gradient-to-r from-violet-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent tracking-tight hover:opacity-95"
            >
              RestoManager
            </Link>

            {/* Desktop Nav Links */}
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/" className={linkClass('/')}>Home</Link>
              <Link to="/menu" className={linkClass('/menu')}>Menu</Link>
              {user && <Link to="/booking" className={linkClass('/booking')}>Book Table</Link>}
              {user && <Link to="/dashboard" className={linkClass('/dashboard')}>Dashboard</Link>}
              {user?.role === 'admin' && (
                <Link to="/admin" className="text-sm font-semibold text-amber-400 hover:text-amber-300 transition-colors">
                  Admin Panel
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {/* Cart Link (with Badge) */}
            <Link
              to="/cart"
              className="relative p-2 text-slate-300 hover:text-white transition-colors"
            >
              <ShoppingCart size={20} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-violet-600 text-[10px] font-black text-white border border-[#0b0c10]">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* User Session Buttons */}
            {user ? (
              <div className="hidden md:flex items-center gap-4 border-l border-slate-800 pl-4">
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-violet-600/10 text-violet-400 border border-violet-500/20 flex items-center justify-center">
                    <User size={14} />
                  </div>
                  <span className="max-w-[100px] truncate">{user.name.split(' ')[0]}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-slate-500 hover:text-rose-400 transition-colors"
                  title="Sign Out"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-3">
                <Link to="/login" className="text-sm font-semibold text-slate-300 hover:text-white transition-colors">
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-xs font-bold bg-violet-600 hover:bg-violet-500 active:bg-violet-700 text-white rounded-lg transition-all shadow-md shadow-violet-600/10"
                >
                  Join Now
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-slate-300 hover:text-white transition-colors"
            >
              {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-slate-850 bg-[#0d0e12]/95 px-4 py-4 space-y-3 shadow-xl backdrop-blur-lg">
            <Link
              to="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block py-2 text-sm font-semibold text-slate-300 hover:text-white"
            >
              Home
            </Link>
            <Link
              to="/menu"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block py-2 text-sm font-semibold text-slate-300 hover:text-white"
            >
              Menu
            </Link>
            {user && (
              <Link
                to="/booking"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block py-2 text-sm font-semibold text-slate-300 hover:text-white"
              >
                Book Table
              </Link>
            )}
            {user && (
              <Link
                to="/dashboard"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block py-2 text-sm font-semibold text-slate-300 hover:text-white"
              >
                Dashboard
              </Link>
            )}
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block py-2 text-sm font-semibold text-amber-400 hover:text-amber-300"
              >
                Admin Panel
              </Link>
            )}
            <div className="pt-4 border-t border-slate-800 flex flex-col gap-2">
              {user ? (
                <button
                  onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }}
                  className="w-full py-2.5 text-center text-xs font-bold border border-rose-500/20 text-rose-400 bg-rose-500/5 rounded-lg"
                >
                  Sign Out
                </button>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full py-2.5 text-center text-xs font-bold border border-slate-800 text-slate-300 rounded-lg"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full py-2.5 text-center text-xs font-bold bg-violet-600 text-white rounded-lg"
                  >
                    Join Now
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Page Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col justify-start">
        <Outlet />
      </main>

      {/* Premium Footer */}
      <footer className="border-t border-slate-900 bg-[#07080b] py-8 text-center text-xs text-slate-500 space-y-2">
        <p className="font-semibold text-slate-400">RestoManager Dining Experiences</p>
        <p>&copy; {new Date().getFullYear()} RestoManager. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default MainLayout;
