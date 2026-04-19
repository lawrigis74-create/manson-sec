// src/components/UserRow.jsx
import React from 'react';

const UserRow = ({ user, role, onDeactivate, onDrop }) => {
  const isInactive = !user.isActive;

  return (
    <tr className={`border-b hover:bg-gray-50 transition-colors ${isInactive ? 'bg-red-50' : ''}`}>
      <td className="px-6 py-4">
        <div className="font-medium text-gray-900">{user.name}</div>
      </td>
      <td className="px-6 py-4">
        <span className="px-3 py-1 text-xs font-medium text-blue-700 capitalize bg-blue-100 rounded-full">
          {user.role}
        </span>
      </td>
      <td className="px-6 py-4 font-mono text-gray-600">{user.siteId || '-'}</td>
      <td className="px-6 py-4 text-gray-600">
        {user.shiftStart ? new Date(user.shiftStart).toLocaleString() : '-'}
      </td>
      <td className="px-6 py-4 text-gray-600">
        {user.shiftEnd ? new Date(user.shiftEnd).toLocaleString() : '-'}
      </td>
      <td className="px-6 py-4 text-center">
        {isInactive ? (
          <span className="px-4 py-1.5 bg-red-100 text-red-700 rounded-full text-sm font-medium">
            Inactive
          </span>
        ) : user.status === 'on_shift' ? (
          <span className="px-4 py-1.5 bg-green-100 text-green-700 rounded-full text-sm font-medium">
            On Shift
          </span>
        ) : (
          <span className="px-4 py-1.5 bg-yellow-100 text-yellow-700 rounded-full text-sm font-medium">
            Off Shift
          </span>
        )}
      </td>

      {/* Actions - Only visible to Director */}
      {role === 'director' && (
        <td className="px-6 py-4 text-center">
          <div className="flex justify-center gap-3">
            <button
              onClick={() => onDeactivate(user.id)}
              className={`px-4 py-1.5 text-xs font-medium rounded-lg transition ${
                isInactive 
                  ? 'bg-green-600 hover:bg-green-700 text-white' 
                  : 'bg-orange-600 hover:bg-orange-700 text-white'
              }`}
            >
              {isInactive ? 'Activate' : 'Deactivate'}
            </button>

            <button
              onClick={() => onDrop(user.id)}
              className="px-4 py-1.5 text-xs font-medium bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
            >
              Drop User
            </button>
          </div>
        </td>
      )}
    </tr>
  );
};

export default UserRow;