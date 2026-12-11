import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Une erreur inattendue est survenue.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      let displayMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          displayMessage = `${parsed.operationType ?? 'opération'} (${parsed.path ?? 'racine'}) : ${parsed.error}`;
        }
      } catch {
        // Keep raw error message
      }

      return (
        <div className="min-h-screen bg-[#070D0B] text-[#F1F7F4] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#111C18] border border-[#1F322B] rounded-2xl p-6 space-y-4">
            <h1 className="text-lg font-bold text-[#F1F7F4]">
              Interruption de l’application
            </h1>
            <p className="text-sm text-[#9BB3AA]">{displayMessage}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 text-xs font-semibold text-[#031912] bg-[#16B384] rounded-xl hover:bg-[#1CC994] transition-colors cursor-pointer"
            >
              Réessayer
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
