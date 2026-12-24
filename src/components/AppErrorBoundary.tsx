import React from 'react';
import { RefreshCw, ShieldCheck, ArrowLeft } from 'lucide-react';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
  scope?: string;
  onExitScope?: () => void;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * React Error Boundary that protects the entire app and Admin Panel from white-screen crashes.
 * Never logs out the admin or erases saved local data during recovery.
 */
export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: ''
    };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected display error occurred.'
    };
  }

  componentDidCatch(_error: Error, _info: React.ErrorInfo): void {
    // Error is contained cleanly by this boundary so sessions & saved data stay intact.
  }

  private handleRecover = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleSafeReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const scopeLabel = this.props.scope || 'Royal Goat Farm';

    return (
      <div className="min-h-screen w-full bg-gradient-to-b from-[#f0fdf4] via-white to-[#eff6ff] flex items-center justify-center p-4">
        <div className="w-full max-w-[380px] rounded-3xl bg-white border border-[#86efac] border-b-[5px] border-b-[#16a34a] p-5 shadow-xl text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-b from-white via-[#ecfdf5] to-[#bbf7d0] border border-[#4ade80] border-b-[3px] border-b-[#16a34a] flex items-center justify-center text-[#065f46] shadow-xs">
            <ShieldCheck className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <h2 className="text-[16px] font-black text-[#065f46]">
              {scopeLabel} Safe Recovery
            </h2>
            <p className="text-[12px] text-[#3f5949] leading-relaxed font-medium">
              A temporary issue was caught automatically. Your login session, wallet balances, and saved settings are safe.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={this.handleRecover}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-b from-white via-[#dcfce7] to-[#86efac] border border-[#4ade80] border-b-[3.5px] border-b-[#16a34a] text-[#065f46] font-black text-xs inline-flex items-center justify-center gap-1.5 active:translate-y-[1px] transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Recover Instantly</span>
            </button>

            <button
              type="button"
              onClick={this.handleSafeReload}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-b from-white via-[#eff6ff] to-[#bfdbfe] border border-[#60a5fa] border-b-[3.5px] border-b-[#2563eb] text-[#1e3a8a] font-black text-xs active:translate-y-[1px] transition"
            >
              Reload Safely (Keep Session)
            </button>

            {this.props.onExitScope && (
              <button
                type="button"
                onClick={() => {
                  this.handleRecover();
                  this.props.onExitScope?.();
                }}
                className="w-full py-2 px-4 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] text-[#475569] font-bold text-xs inline-flex items-center justify-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Main App</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
