import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import API from '../services/api';
import { ShoppingBag, Eye, RefreshCw, AlertTriangle } from 'lucide-react';
import { CardSkeleton } from '../components/LoadingSkeleton';

const Menu = () => {
  const [categories, setCategories] = useState(['All']);
  const [dishes, setDishes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { addToCart } = useCart();
  const { addToast } = useToast();

  // 1. Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await API.get('/categories');
        if (res.data && res.data.success) {
          // Flatten categories array to names
          const catNames = ['All', ...res.data.categories.map(c => c.name)];
          setCategories(catNames);
        }
      } catch (err) {
        console.error('Failed to fetch categories:', err.message);
      }
    };
    fetchCategories();
  }, []);

  // 2. Fetch dishes based on filters
  useEffect(() => {
    const fetchDishes = async () => {
      setLoading(true);
      setError('');
      try {
        // If 'All' is selected, don't pass category filter, otherwise resolve category ID dynamically
        let url = '/dishes';
        if (selectedCategory !== 'All') {
          // First fetch all categories to match ID
          const catRes = await API.get('/categories');
          const matched = catRes.data.categories.find(c => c.name === selectedCategory);
          if (matched) {
            url += `?category_id=${matched.id}`;
          }
        }

        const res = await API.get(url);
        if (res.data && res.data.success) {
          setDishes(res.data.dishes);
        }
      } catch (err) {
        setError('Failed to load menu items. Please try again.');
        addToast('Failed to load menu.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchDishes();
  }, [selectedCategory, addToast]);

  const handleAddToCart = (dish) => {
    // Cast price to float
    const normalizedDish = {
      ...dish,
      price: parseFloat(dish.price)
    };
    addToCart(normalizedDish, 1);
    addToast(`Added "${dish.name}" to cart!`, 'success');
  };

  return (
    <div className="space-y-8">
      {/* Category Navigation */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center border-b border-slate-800 pb-6 gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Our Delicious Menu</h2>
          <p className="text-sm text-slate-400">Explore and order our curated culinary selections</p>
        </div>
        <div className="w-full lg:w-auto overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 flex gap-2">
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 text-sm font-semibold rounded-xl transition-all whitespace-nowrap snap-start ${
                selectedCategory === category
                  ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/20'
                  : 'bg-slate-900 text-slate-400 border border-slate-800/80 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Loading State */}
      {loading && <CardSkeleton count={8} />}

      {/* Error State */}
      {!loading && error && (
        <div className="flex flex-col items-center justify-center py-16 space-y-4 border border-dashed border-slate-850 rounded-2xl bg-slate-900/10">
          <AlertTriangle className="text-amber-500" size={36} />
          <p className="text-sm text-slate-350">{error}</p>
          <button
            onClick={() => setSelectedCategory(selectedCategory)}
            className="px-4 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && dishes.length === 0 && (
        <div className="text-center py-20 text-slate-500 space-y-2">
          <p className="text-lg font-bold">No Dishes Available</p>
          <p className="text-xs">There are no dishes matching the selected category at this time.</p>
        </div>
      )}

      {/* Dishes Grid */}
      {!loading && !error && dishes.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {dishes.map(dish => (
            <div
              key={dish.id}
              className={`flex flex-col bg-slate-900/40 border rounded-2xl overflow-hidden hover:border-slate-700/80 transition-all hover:-translate-y-1 duration-200 group ${
                dish.is_available ? 'border-slate-800/60' : 'border-slate-900 opacity-60'
              }`}
            >
              {/* Dish Image */}
              <div className="relative aspect-video bg-slate-950 overflow-hidden">
                <img
                  src={dish.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'}
                  alt={dish.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {!dish.is_available && (
                  <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center backdrop-blur-[2px]">
                    <span className="text-xs font-bold uppercase tracking-widest text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-1 rounded-full">
                      Out of Stock
                    </span>
                  </div>
                )}
                <span className="absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 bg-slate-900/90 text-slate-300 backdrop-blur border border-slate-800 rounded-lg">
                  {dish.category_name}
                </span>
              </div>

              {/* Content */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1">
                  <h3 className="font-bold text-slate-200 text-md group-hover:text-violet-400 transition-colors">{dish.name}</h3>
                  <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed">{dish.description}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-900">
                  <span className="text-lg font-black text-slate-100">${parseFloat(dish.price).toFixed(2)}</span>
                  {dish.is_available ? (
                    <button
                      onClick={() => handleAddToCart(dish)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-violet-600 hover:bg-violet-500 active:bg-violet-700 rounded-lg transition-colors shadow-md shadow-violet-600/10"
                    >
                      <ShoppingBag size={12} />
                      Add
                    </button>
                  ) : (
                    <button
                      disabled
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-500 bg-slate-950 rounded-lg border border-slate-900 cursor-not-allowed"
                    >
                      Unavailable
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Menu;
