"use client";

import React from "react";

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class TerminalErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || "Unexpected terminal error.",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-red-500/30 bg-red-950/20 p-6 text-center text-sm text-red-200">
          <p className="font-semibold">ArunX Linux Lab encountered an error</p>
          <p className="mt-1 text-xs opacity-80">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: "" })}
            className="mt-4 rounded-lg border border-red-400/40 px-4 py-1.5 text-xs font-medium hover:bg-red-500/20"
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
