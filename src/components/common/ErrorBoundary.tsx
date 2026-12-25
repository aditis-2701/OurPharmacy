import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { getReadableErrorMessage } from '@/src/lib/firebase';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: getReadableErrorMessage(error),
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FDF2E4] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#114B38]/12 rounded-2xl p-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#F38A70]/20 text-[#8F2D1D] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#114B38] mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#4A6058] mb-6 leading-relaxed">
              {this.state.message || 'An unexpected error interrupted this screen. Refresh to reload live data from the cloud.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#114B38] text-white text-sm font-semibold hover:bg-[#0B3527] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
