import React, { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#0b0c10] text-slate-100">
          <div className="max-w-md w-full text-center py-12 px-6 bg-slate-900/40 border border-slate-800 rounded-2xl shadow-2xl space-y-6">
            <div className="w-16 h-16 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle size={30} />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-slate-100">Application Error</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                An unexpected crash has occurred. The UI could not render.
              </p>
              {this.state.error && (
                <div className="text-left mt-4">
                  <pre className="text-[10px] text-rose-300 bg-rose-950/20 border border-rose-900/25 p-3.5 rounded-xl overflow-x-auto font-mono leading-normal">
                    {this.state.error.message || String(this.state.error)}
                  </pre>
                </div>
              )}
            </div>
            <button
              onClick={this.handleReset}
              className="w-full py-3 bg-violet-600 hover:bg-violet-500 active:scale-[0.98] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-violet-600/20 transition-all"
            >
              <RefreshCw size={14} className="animate-pulse" /> Reload RestoManager
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
