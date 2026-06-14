// src/components/Dashboard/widgets/RecentActivity.jsx
import React from 'react';

const RecentActivity = ({ activities }) => (
  <div className="p-6 bg-white shadow-sm rounded-2xl">
    <h3 className="mb-4 text-lg font-semibold">Recent Activity</h3>
    <div className="space-y-4">
      {activities.map((item, i) => (
        <div key={i} className="flex gap-4 text-sm">
          <div className="w-2 h-2 mt-2 bg-blue-500 rounded-full"></div>
          <div>
            <p>{item.action}</p>
            <p className="text-xs text-gray-500">{item.time}</p>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default RecentActivity;