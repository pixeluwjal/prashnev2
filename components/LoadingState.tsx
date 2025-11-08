"use client";

import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

interface ErrorStateProps {
  error: string;
  interviewId: string;
  router: AppRouterInstance;
  isNotFound?: boolean;
}

export default function ErrorState({ error, interviewId, router, isNotFound = false }: ErrorStateProps) {
  if (isNotFound) {
    return (
      <div className="min-h-screen bg-[#111113] flex items-center justify-center">
        <div className="text-center">
          <div className="text-purple-400 text-6xl mb-4">🔍</div>
          <h1 className="text-2xl font-bold text-white mb-2">Interview Not Found</h1>
          <p className="text-gray-300 mb-6">{error}</p>
          <p className="text-sm text-gray-500 mb-6">ID: {interviewId}</p>
          <button
            onClick={() => router.push("/")}
            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg transition-colors"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#111113] flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="text-red-400 text-6xl mb-4">⚠️</div>
        <h1 className="text-2xl font-bold text-white mb-2">Error</h1>
        <p className="text-gray-300 mb-6">{error}</p>
        <p className="text-sm text-gray-500 mb-6">Interview ID: {interviewId}</p>
        <div className="space-y-3">
          <button
            onClick={() => router.push("/")}
            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg transition-colors block w-full"
          >
            Go Home
          </button>
          <button
            onClick={() => window.location.reload()}
            className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg transition-colors block w-full"
          >
            Try Again
          </button>
        </div>
      </div>
    </div>
  );
}