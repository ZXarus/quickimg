"use client";

import { Component, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";

interface Props { children: ReactNode; }
interface State { crashed: boolean; }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { crashed: false };

  static getDerivedStateFromError(): State {
    return { crashed: true };
  }

  render() {
    if (this.state.crashed) {
      return (
        <main className="flex flex-1 items-center justify-center bg-gray-50 px-4 py-12">
          <div className="w-full max-w-2xl rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
              <AlertTriangle className="h-7 w-7 text-gray-400" />
            </div>
            <h1 className="text-xl font-semibold text-gray-900">Something went wrong</h1>
            <p className="mt-2 text-sm text-gray-500">An unexpected error occurred while loading this page.</p>
            <Link href="/" className="mt-6 inline-block text-sm text-blue-600 hover:underline">
              Go home →
            </Link>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
