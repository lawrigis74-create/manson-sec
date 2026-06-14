// src/components/SiteSelector.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';

const SiteSelector = ({ onSiteSelect, defaultSiteId = null, required = true }) => {
  const [sites, setSites] = useState([]);
  const [regions, setRegions] = useState([]);
  const [counties, setCounties] = useState([]);

  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedCounty, setSelectedCounty] = useState('');
  const [selectedSiteId, setSelectedSiteId] = useState(defaultSiteId || '');

  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Fetch all sites
  useEffect(() => {
    const fetchSites = async () => {
      try {
        const res = await fetch('/api/ob/sites', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });

        if (!res.ok) throw new Error('Failed to load sites');
        const data = await res.json();

        setSites(data);

        // Extract unique regions
        const uniqueRegions = [...new Set(data.map(site => site.region))].sort();
        setRegions(uniqueRegions);
      } catch (err) {
        toast.error("Could not load sites. Please try again.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchSites();
  }, []);

  // Filter counties based on selected region
  const filteredCounties = useMemo(() => {
    if (!selectedRegion) return [];
    return [...new Set(
      sites
        .filter(site => site.region === selectedRegion)
        .map(site => site.county)
    )].sort();
  }, [selectedRegion, sites]);

  // Filter sites based on region + county + search term
  const filteredSites = useMemo(() => {
    let result = sites;

    if (selectedRegion) {
      result = result.filter(site => site.region === selectedRegion);
    }
    if (selectedCounty) {
      result = result.filter(site => site.county === selectedCounty);
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter(site =>
        site.site_name.toLowerCase().includes(term) ||
        site.site_id.toLowerCase().includes(term) ||
        site.zone?.toLowerCase().includes(term)
      );
    }

    return result.sort((a, b) => a.site_name.localeCompare(b.site_name));
  }, [sites, selectedRegion, selectedCounty, searchTerm]);

  // Auto-select default site
  useEffect(() => {
    if (defaultSiteId && sites.length > 0) {
      const site = sites.find(s => s.site_id === defaultSiteId);
      if (site) {
        setSelectedSiteId(site.site_id);
        setSelectedRegion(site.region);
        setSelectedCounty(site.county);
        onSiteSelect(site);
      }
    }
  }, [defaultSiteId, sites]);

  const handleSiteChange = (e) => {
    const siteId = e.target.value;
    setSelectedSiteId(siteId);

    const selected = sites.find(s => s.site_id === siteId);
    if (selected) {
      onSiteSelect(selected);
    }
  };

  if (loading) {
    return <div className="p-4 text-gray-500">Loading sites...</div>;
  }

  return (
    <div className="space-y-5">
      <label className="block text-sm font-semibold text-gray-700">
        Select Duty Site {required && <span className="text-red-500">*</span>}
      </label>

      {/* Search Bar */}
      <input
        type="text"
        placeholder="Search site, zone or site ID..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      {/* Cascading Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="text-xs text-gray-600 block mb-1">REGION</label>
          <select
            value={selectedRegion}
            onChange={(e) => {
              setSelectedRegion(e.target.value);
              setSelectedCounty('');
              setSelectedSiteId('');
            }}
            className="w-full p-3 border rounded-lg"
          >
            <option value="">All Regions</option>
            {regions.map(region => (
              <option key={region} value={region}>{region}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-gray-600 block mb-1">COUNTY</label>
          <select
            value={selectedCounty}
            onChange={(e) => {
              setSelectedCounty(e.target.value);
              setSelectedSiteId('');
            }}
            disabled={!selectedRegion}
            className="w-full p-3 border rounded-lg disabled:bg-gray-100"
          >
            <option value="">All Counties</option>
            {filteredCounties.map(county => (
              <option key={county} value={county}>{county}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-gray-600 block mb-1">SITE</label>
          <select
            value={selectedSiteId}
            onChange={handleSiteChange}
            disabled={!selectedCounty && !searchTerm}
            className="w-full p-3 border rounded-lg disabled:bg-gray-100"
          >
            <option value="">Choose Site</option>
            {filteredSites.map(site => (
              <option key={site.site_id} value={site.site_id}>
                {site.site_name} — {site.site_id}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Selected Site Info */}
      {selectedSiteId && (
        <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-xl">
          <p className="font-semibold text-green-800">
            {sites.find(s => s.site_id === selectedSiteId)?.site_name}
          </p>
          <p className="text-sm text-green-700">
            {sites.find(s => s.site_id === selectedSiteId)?.county} •{' '}
            {sites.find(s => s.site_id === selectedSiteId)?.region}
          </p>
        </div>
      )}

      <small className="text-gray-500 block">
        📍 Location will be automatically verified against selected site
      </small>
    </div>
  );
};

export default SiteSelector;