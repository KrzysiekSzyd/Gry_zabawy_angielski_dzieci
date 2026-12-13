import React from 'react';
import { ArrowLeft, AlertTriangle } from 'lucide-react';

interface MiniGameErrorBoundaryProps {
  locationName?: string;
  onExit: () => void;
  children: React.ReactNode;
}

interface MiniGameErrorBoundaryState {
  hasError: boolean;
}

export class MiniGameErrorBoundary extends React.Component<
  MiniGameErrorBoundaryProps,
  MiniGameErrorBoundaryState
> {
  state: MiniGameErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): MiniGameErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Błąd mini-gry:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl border-2 border-amber-300 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-black text-slate-800">
                Ups! Mini-gra potrzebuje ponownego otwarcia
              </h2>
              <p className="text-sm font-medium text-slate-600">
                {this.props.locationName
                  ? `Wystąpił chwilowy problem w zadaniu „${this.props.locationName}”. Twój postęp na planszy jest bezpieczny.`
                  : 'Wystąpił chwilowy problem w tej scenie. Twój postęp na planszy jest bezpieczny.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onExit();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-base shadow-md"
            >
              <ArrowLeft className="w-4 h-4" />
              Wróć na Planszę
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
