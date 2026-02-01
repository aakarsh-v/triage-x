
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Standard React Error Boundary component.
 */
// Fix: Use 'Component' directly from 'react' to ensure 'this.props' and 'this.state' are correctly typed and visible to the TypeScript compiler.
class ErrorBoundary extends Component<Props, State> {
  // Fix: Explicitly declare the 'props' property to resolve inheritance visibility issues in strict TypeScript environments.
  public props: Props;

  // Fix: Explicitly declare the 'state' property on the class instance to resolve property access errors in strict TypeScript environments.
  public state: State = {
    hasError: false
  };

  constructor(props: Props) {
    super(props);
    // Fix: State is already initialized above as a class property, adhering to modern React TypeScript patterns.
  }

  public static getDerivedStateFromError(_: Error): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render(): ReactNode {
    // Fix: Access 'state' via this.state which is now explicitly declared and inherited correctly from Component.
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full bg-white rounded-[2rem] p-10 shadow-2xl">
            <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            </div>
            <h1 className="text-2xl font-black text-slate-900 mb-2">System Interrupted</h1>
            <p className="text-slate-500 mb-8">An unexpected error occurred. This is usually due to corrupted cache data.</p>
            <button 
              onClick={() => { localStorage.clear(); window.location.reload(); }}
              className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
            >
              Reset Application Cache
            </button>
          </div>
        </div>
      );
    }

    // Fix: Access 'children' from this.props which is now correctly inherited and typed from Component<Props, State>.
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error("Could not find root element");

const root = createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);