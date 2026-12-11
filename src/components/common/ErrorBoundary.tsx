import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && parsed.error) {
        readable = `Database access notice (${parsed.operationType || 'operation'} on ${parsed.path || 'record'}): ${parsed.error}`;
      }
    } catch {
      // keep standard message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F5EE] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E7E0D3] rounded-2xl p-8 shadow-sm">
            <div className="flex items-center gap-3 text-[#0D2B22] mb-4">
              <AlertTriangle className="w-6 h-6 text-[#C89D46] shrink-0" />
              <h1 className="font-display text-2xl font-semibold">Application Notice</h1>
            </div>
            <p className="text-sm text-[#4A4F5A] leading-relaxed mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0D2B22] text-[#F8F5EE] rounded-full text-sm font-medium hover:bg-[#143D30] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Platform
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
