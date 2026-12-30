import { Component, ErrorInfo, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'حدث خطأ غير متوقّع في العرض.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('AMANAR runtime error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-screen bg-[#0b0d10] text-[#e7dfd1] flex flex-col items-center justify-center p-6 text-center">
          <h1 className="text-3xl font-display font-bold text-[#e8b873] mb-3">أمانار</h1>
          <p className="text-sm text-[#c4bbb0] max-w-md mb-5">
            واجه محرّك الرسوميات ثلاثي الأبعاد عطلاً مؤقتاً ({this.state.message}).
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 bg-[#c9954c] text-[#0b0d10] font-bold text-xs cursor-pointer"
          >
            إعادة تحميل اللعبة
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
