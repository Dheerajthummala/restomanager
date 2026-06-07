import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div className="text-center space-y-6 py-16">
      <h1 className="text-9xl font-extrabold tracking-widest text-slate-800">404</h1>
      <div className="bg-violet-600 text-white px-2 py-1 text-sm rounded rotate-12 inline-block absolute translate-y-[-2rem]">
        Page Not Found
      </div>
      <p className="text-slate-400 max-w-md mx-auto">
        Sorry, we couldn't find the page you are looking for. It might have been moved or deleted.
      </p>
      <Link
        to="/"
        className="inline-block px-6 py-3 font-semibold bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl shadow-lg shadow-violet-600/20 hover:from-violet-500 hover:to-indigo-500 transition-all"
      >
        Go Home
      </Link>
    </div>
  );
};

export default NotFound;
