'use client';

export default function TestPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Test Page</h1>
          <p className="mt-4 text-gray-600">
            This is a simple test page at /test
          </p>
          <p className="mt-2 text-gray-600">
            If this page loads without redirecting, the issue is specific to auth routes.
          </p>
        </div>
      </div>
    </div>
  );
}
