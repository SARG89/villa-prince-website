import * as React from "react";

export function VillaAdminPanelMinimal() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
      <div className="bg-white rounded-lg p-8 shadow-xl">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">
          Admin Panel Test
        </h1>
        <p className="text-gray-600">
          If you can see this, the admin route is working!
        </p>
      </div>
    </div>
  );
}