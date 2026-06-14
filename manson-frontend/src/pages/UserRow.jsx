import React from 'react';
import { Trash2, Key } from 'lucide-react';

const UserRow = ({ user, currentRole, onToggleStatus, onOpenPasswordModal, onDrop }) => {
  // Normalize strings safely to prevent casing mismatches
  const normalizedRole = String(currentRole || '').trim().toLowerCase();
  const isInactive = user.accountStatus === 'inactive';

  const getStatusBadge = () => {
    if (isInactive) {
      return (
        <span className="px-4 py-1.5 text-xs font-medium text-red-700 bg-red-100 rounded-full">
          Inactive
        </span>
      );
    }
    return (
      <span className="px-4 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-100 rounded-full">
        On Duty
      </span>
    );
  };

  return (
    <tr className="transition-colors hover:bg-green-50/70">
      <td className="px-6 py-5 font-medium text-gray-900">{user.name}</td>
      
      {normalizedRole !== 'supervisor' && (
        <td className="px-6 py-5 capitalize text-green-800 font-medium">{user.role}</td>
      )}
      
      <td className="px-6 py-5 text-green-700 font-mono">{user.siteId || '—'}</td>
      <td className="px-6 py-5 text-green-600">{user.shiftStart || '—'}</td>
      <td className="px-6 py-5 text-green-600">{user.shiftEnd || '—'}</td>
      
      {normalizedRole !== 'supervisor' && (
        <td className="px-6 py-5">{getStatusBadge()}</td>
      )}

      {/* Flexible check for director status to display the actions column */}
      {(normalizedRole === 'director' || normalizedRole === 'admin') && (
        <td className="px-6 py-5">
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <button 
              onClick={() => onToggleStatus(user.staff_id || user.id)} 
              className="px-4 py-2 text-xs font-semibold bg-amber-100 hover:bg-amber-200 text-amber-700 rounded-2xl transition-colors whitespace-nowrap"
            >
              Toggle Status
            </button>
            
            <button 
              onClick={() => onOpenPasswordModal(user.staff_id || user.id)} 
              className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-2xl transition-colors border border-emerald-200 whitespace-nowrap"
            >
              <Key size={13} /> Password
            </button>

            <button 
              onClick={() => onDrop(user.staff_id || user.id)} 
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-red-100 hover:bg-red-200 text-red-700 rounded-2xl transition-colors whitespace-nowrap"
            >
              <Trash2 size={14} /> Drop
            </button>
          </div>
        </td>
      )}
    </tr>
  );
};

export default UserRow;