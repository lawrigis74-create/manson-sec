import React from 'react';
import { FileText, Download } from 'lucide-react';

const Reports = () => {
  const reportTypes = [
    { title: "Stock Summary Report", desc: "Complete inventory overview", date: "Generated Today" },
    { title: "Items Issued This Month", desc: "Monthly issuance details", date: "May 2026" },
    { title: "Low Stock History", desc: "Items frequently running low", date: "Last 30 days" },
    { title: "Goods Received Report", desc: "Supplier delivery summary", date: "May 2026" },
  ];

  return (
    <div className="bg-[#f6f8f7]">
      <h1 className="mb-8 text-3xl font-bold text-green-800">Reports</h1>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {reportTypes.map((report, index) => (
          <div key={index} className="p-6 transition bg-white shadow-sm rounded-2xl hover:shadow-md">
            <div className="flex items-start justify-between">
              <div>
                <FileText className="w-10 h-10 mb-4 text-green-800" />
                <h3 className="text-xl font-semibold text-green-800">{report.title}</h3>
                <p className="mt-2 text-green-700">{report.desc}</p>
              </div>
              <button className="flex items-center gap-2 px-5 py-3 text-white bg-green-800 rounded-xl hover:bg-green-700">
                <Download className="w-5 h-5" />
                Download
              </button>
            </div>
            <p className="mt-6 text-xs text-green-600">{report.date}</p>
          </div>
        ))}
      </div>

      <div className="p-6 mt-10 bg-white rounded-2xl">
        <h2 className="mb-4 text-xl font-semibold text-green-800">Quick Reports</h2>
        <div className="flex flex-wrap gap-4">
          <button className="px-6 py-3 text-green-800 border border-green-800 rounded-xl hover:bg-green-50">
            Today's Transactions
          </button>
          <button className="px-6 py-3 text-green-800 border border-green-800 rounded-xl hover:bg-green-50">
            Stock Valuation
          </button>
          <button className="px-6 py-3 text-green-800 border border-green-800 rounded-xl hover:bg-green-50">
            Expiry Items
          </button>
        </div>
      </div>
    </div>
  );
};

export default Reports;