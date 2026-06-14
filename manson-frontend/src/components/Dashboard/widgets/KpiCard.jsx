// src/components/Dashboard/widgets/KpiCard.jsx
import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

const KpiCard = ({ 
  title, 
  value, 
  trend,           
  icon: Icon,      
  color = "emerald",
  subtitle,
  className = ""
}) => {
  
  const colorMap = {
    emerald: "text-emerald-600",
    blue: "text-blue-600",
    purple: "text-purple-600",
    amber: "text-amber-600",
    red: "text-red-600",
  };

  const bgMap = {
    emerald: "bg-emerald-100",
    blue: "bg-blue-100",
    purple: "bg-purple-100",
    amber: "bg-amber-100",
    red: "bg-red-100",
  };

  const isPositive = trend && trend > 0;
  const isNegative = trend && trend < 0;

  return (
    <div className={`p-6 transition-all bg-white border border-gray-100 shadow-sm rounded-3xl hover:shadow-md group ${className}`}>
      
      <div className="flex items-start justify-between">
        {/* Icon Container */}
        <div className={`p-4 rounded-2xl ${bgMap[color] || bgMap.emerald}`}>
          {Icon ? (
            <Icon size={32} className={colorMap[color] || colorMap.emerald} />
          ) : (
            <span className="text-4xl">👤</span>
          )}
        </div>

        {/* Trend Indicator */}
        {trend !== undefined && (
          <div className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium transition-all
            ${isPositive 
              ? 'bg-emerald-100 text-emerald-700' 
              : isNegative 
                ? 'bg-red-100 text-red-700' 
                : 'bg-gray-100 text-gray-500'
            }`}>
            {isPositive ? <TrendingUp size={16} /> : isNegative ? <TrendingDown size={16} /> : null}
            <span>{isPositive ? '+' : ''}{trend}%</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="mt-8">
        <p className="text-sm font-medium tracking-wide text-gray-500">{title}</p>
        <p className="mt-2 text-4xl font-bold tracking-tight text-green-900">
          {value}
        </p>
        {subtitle && (
          <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
        )}
      </div>

      {/* Bottom Accent Bar */}
      <div className="w-12 h-1 mt-6 transition-all rounded-full bg-gradient-to-r from-emerald-500 to-transparent opacity-60 group-hover:opacity-100" />
    </div>
  );
};

export default KpiCard;