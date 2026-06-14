// src/pages/SupervisorObDashboard.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const SupervisorObDashboard = () => {
  const [reports, setReports] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedCounty, setSelectedCounty] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [reportsRes, sitesRes] = await Promise.all([
        fetch('/api/ob/reports', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }),
        fetch('/api/ob/sites', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        })
      ]);

      const reportsData = await reportsRes.json();
      const sitesData = await sitesRes.json();

      setReports(reportsData);
      setSites(sitesData);
    } catch (err) {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  // Filter reports by Region, County & Search
  const filteredReports = useMemo(() => {
    return reports.filter(report => {
      const site = sites.find(s => s.site_id === report.site_id);

      const matchesRegion = !selectedRegion || (site && site.region === selectedRegion);
      const matchesCounty = !selectedCounty || (site && site.county === selectedCounty);
      const matchesSearch = !searchTerm || 
        report.staff_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (site && site.site_name.toLowerCase().includes(searchTerm.toLowerCase()));

      return matchesRegion && matchesCounty && matchesSearch;
    });
  }, [reports, sites, selectedRegion, selectedCounty, searchTerm]);

  // Extract unique regions & counties for filters
  const availableRegions = useMemo(() => {
    const unique = [...new Set(sites.map(s => s.region))].sort();
    return unique;
  }, [sites]);

  const availableCounties = useMemo(() => {
    if (!selectedRegion) return [];
    return [...new Set(
      sites
        .filter(s => s.region === selectedRegion)
        .map(s => s.county)
    )].sort();
  }, [sites, selectedRegion]);

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.addImage('/logo.png', 'PNG', 15, 10, 35, 35);
    doc.setFontSize(16);
    doc.text("Manson Security - Supervisor Shift Report", 65, 28);

    doc.setFontSize(11);
    doc.text(`Supervisor: ${user.name || user.staff_id} (${user.staff_id})`, 20, 50);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 57);

    const tableColumn = ["Site ID", "Staff ID", "Time", "Late", "Description", "Status"];
    const tableRows = filteredReports.map(r => [
      r.site_id,
      r.staff_id,
      new Date(r.report_time).toLocaleString(),
      r.is_late ? "LATE" : "On Time",
      r.description.length > 50 ? r.description.substring(0, 47) + "..." : r.description,
      r.status
    ]);

    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 70,
      styles: { fontSize: 9 }
    });

    doc.save(`Supervisor_OB_Report_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  if (loading) return <div className="p-10 text-center">Loading Supervisor Dashboard...</div>;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Supervisor Dashboard - My Shift Reports</h1>
        <button
          onClick={exportToPDF}
          className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium"
        >
          Export to PDF
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div>
          <label className="text-sm font-medium">Region</label>
          <select
            value={selectedRegion}
            onChange={(e) => { setSelectedRegion(e.target.value); setSelectedCounty(''); }}
            className="w-full p-3 border rounded-lg mt-1"
          >
            <option value="">All Regions</option>
            {availableRegions.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <div>
          <label className="text-sm font-medium">County</label>
          <select
            value={selectedCounty}
            onChange={(e) => setSelectedCounty(e.target.value)}
            disabled={!selectedRegion}
            className="w-full p-3 border rounded-lg mt-1 disabled:bg-gray-100"
          >
            <option value="">All Counties</option>
            {availableCounties.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="text-sm font-medium">Search Staff / Description</label>
          <input
            type="text"
            placeholder="Search by staff ID or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full p-3 border rounded-lg mt-1"
          />
        </div>
      </div>

      {/* Reports Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow">
        <table className="min-w-full">
          <thead className="bg-gray-800 text-white">
            <tr>
              <th className="p-4 text-left">Site ID</th>
              <th className="p-4 text-left">Staff ID</th>
              <th className="p-4 text-left">Time</th>
              <th className="p-4 text-left">Late</th>
              <th className="p-4 text-left">Description</th>
              <th className="p-4 text-left">Status</th>
              <th className="p-4 text-left">Photo</th>
            </tr>
          </thead>
          <tbody>
            {filteredReports.length === 0 ? (
              <tr><td colSpan="7" className="p-8 text-center text-gray-500">No reports found</td></tr>
            ) : (
              filteredReports.map(report => (
                <tr key={report.id} className="border-b hover:bg-gray-50">
                  <td className="p-4">{report.site_id}</td>
                  <td className="p-4 font-medium">{report.staff_id}</td>
                  <td className="p-4">{new Date(report.report_time).toLocaleString()}</td>
                  <td className="p-4">
                    <span className={report.is_late ? "text-red-600 font-bold" : "text-green-600"}>
                      {report.is_late ? "LATE" : "✓ On Time"}
                    </span>
                  </td>
                  <td className="p-4 max-w-md">{report.description}</td>
                  <td className="p-4">
                    <span className="px-3 py-1 text-xs rounded-full bg-yellow-100 text-yellow-800">
                      {report.status}
                    </span>
                  </td>
                  <td className="p-4">
                    {report.image_url && (
                      <a href={report.image_url} target="_blank" className="text-blue-600 underline text-sm">
                        View Photo
                      </a>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SupervisorObDashboard;