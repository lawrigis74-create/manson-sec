// src/pages/Ob.jsx
import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import imageCompression from 'browser-image-compression';

const Ob = () => {
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(null);
  const [timeLeft, setTimeLeft] = useState(30 * 60);
  const [isActive, setIsActive] = useState(false);
  const [location, setLocation] = useState({ lat: null, lng: null });

  // Site Selection States
  const [allSites, setAllSites] = useState([]);
  const [regions, setRegions] = useState([]);
  const [counties, setCounties] = useState([]);
  const [filteredSites, setFilteredSites] = useState([]);

  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedCounty, setSelectedCounty] = useState('');
  const [selectedSite, setSelectedSite] = useState(null);

  const [loadingSites, setLoadingSites] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingObs, setLoadingObs] = useState(false);

  // View OB States
  const [obs, setObs] = useState([]);
  const [activeTab, setActiveTab] = useState('submit'); // 'submit' or 'view'

  // Filters for View
  const [filterShift, setFilterShift] = useState('');
  const [filterSiteId, setFilterSiteId] = useState('');
  const [filterStaffId, setFilterStaffId] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState(new Date().getFullYear().toString());

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const token = localStorage.getItem('token');
  const userRole = user.role?.toLowerCase() || 'guard'; // guard, client, admin, director

  // ==================== SHIFT TIMER ====================
  useEffect(() => {
    const checkShift = () => {
      const now = new Date();
      const hour = now.getHours();
      const isShiftTime = hour === 6 || hour === 18;

      setIsActive(isShiftTime);
      if (isShiftTime) {
        const secondsLeft = (30 - now.getMinutes()) * 60 - now.getSeconds();
        setTimeLeft(Math.max(0, secondsLeft));
      } else {
        setTimeLeft(30 * 60);
      }
    };

    checkShift();
    const interval = setInterval(checkShift, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (timeLeft > 0 && isActive) {
      const timer = setInterval(() => {
        setTimeLeft((t) => Math.max(0, t - 1));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [timeLeft, isActive]);

  // ==================== AUTO LOCATION ====================
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => toast.warning("Location access denied.")
      );
    }
  }, []);

  // ==================== FETCH ALL SITES ====================
  useEffect(() => {
    const fetchSites = async () => {
      if (!token) {
        setLoadingSites(false);
        return;
      }
      try {
        const res = await fetch('/api/ob/sites', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data)) {
          setAllSites(data);
          const uniqueRegions = [...new Set(data.map(s => s.region).filter(Boolean))].sort();
          setRegions(uniqueRegions);
        }
      } catch (err) {
        toast.error("Failed to load sites");
      } finally {
        setLoadingSites(false);
      }
    };
    fetchSites();
  }, [token]);

  // Region → County Filter
  useEffect(() => {
    if (!selectedRegion) {
      setCounties([]);
      setFilteredSites([]);
      return;
    }
    const filteredCounties = [...new Set(
      allSites.filter(s => s.region === selectedRegion).map(s => s.county)
    )].sort();
    setCounties(filteredCounties);
    setSelectedCounty('');
  }, [selectedRegion, allSites]);

  // County → Sites Filter
  useEffect(() => {
    if (!selectedCounty || !selectedRegion) {
      setFilteredSites([]);
      setSelectedSite(null);
      return;
    }
    const result = allSites.filter(
      s => s.region === selectedRegion && s.county === selectedCounty
    );
    setFilteredSites(result);
    setSelectedSite(result.length === 1 ? result[0] : null);
  }, [selectedCounty, selectedRegion, allSites]);

  // ==================== FETCH OBSERVATIONS ====================
  const fetchObservations = async () => {
    setLoadingObs(true);
    try {
      let url = '/api/ob/view?';

      // Role-based filtering
      if (userRole === 'client' && user.site_id) {
        url += `site_id=${user.site_id}`;
      } else if (userRole === 'guard') {
        url += `staff_id=${user.staff_id || user.id}`;
        if (filterDate) url += `&date=${filterDate}`;
        if (filterMonth) url += `&month=${filterMonth}`;
        if (filterYear) url += `&year=${filterYear}`;
      } else {
        // Admin / Director
        if (filterShift) url += `&shift_type=${filterShift}`;
        if (filterSiteId) url += `&site_id=${filterSiteId}`;
        if (filterStaffId) url += `&staff_id=${filterStaffId}`;
        if (filterDate) url += `&date=${filterDate}`;
      }

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      if (res.ok) {
        setObs(Array.isArray(data) ? data : []);
      } else {
        toast.error(data.message || "Failed to load reports");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error while fetching reports");
    } finally {
      setLoadingObs(false);
    }
  };

  // Auto fetch when filters change (for guard/admin)
  useEffect(() => {
    if (activeTab === 'view' && token) {
      fetchObservations();
    }
  }, [activeTab, filterShift, filterSiteId, filterStaffId, filterDate, filterMonth, filterYear, token]);

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 1.2,
        maxWidthOrHeight: 1024,
      });
      setImage(compressed);
    } catch {
      toast.error("Image compression failed");
    }
  };

  const handleSubmit = async () => {
    if (!selectedSite) return toast.error("Please select a site");
    if (description.length < 50 || description.length > 100) {
      return toast.error("Description must be 50-100 characters");
    }
    if (!image) return toast.error("Please upload a photo");

    setLoading(true);
    const formData = new FormData();
    formData.append('staff_id', user.staff_id || user.id);
    formData.append('site_id', selectedSite.site_id);
    formData.append('shift_type', new Date().getHours() < 12 ? 'Day' : 'Night');
    formData.append('latitude', location.lat);
    formData.append('longitude', location.lng);
    formData.append('description', description);
    formData.append('image', image);

    try {
      const res = await fetch('/api/ob/submit', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const result = await res.json();

      if (res.ok) {
        toast.success("✅ OB Submitted Successfully!");
        // Reset form
        setDescription('');
        setImage(null);
        setSelectedRegion('');
        setSelectedCounty('');
        setSelectedSite(null);
        // Refresh view if on view tab
        if (activeTab === 'view') fetchObservations();
      } else {
        toast.error(result.message || "Submission failed");
      }
    } catch (err) {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  const LoadingSpinner = () => (
    <div className="flex items-center justify-center w-full gap-3 p-4 border-2 border-green-300 rounded-xl bg-gray-50">
      <div className="w-5 h-5 border-4 border-green-600 rounded-full border-t-transparent animate-spin"></div>
      <span className="font-medium text-gray-600">Loading...</span>
    </div>
  );

  return (
    <div className="max-w-6xl p-6 mx-auto">
      {/* Timer */}
      <div className="p-6 mb-8 text-center text-white bg-green-600 rounded-2xl">
        <p className="text-lg font-medium">Time Remaining to Report</p>
        <p className="mt-2 font-mono text-5xl font-bold">
          {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
        </p>
      </div>

      {/* TABS */}
      <div className="flex mb-6 border-b">
        {['guard', 'admin', 'director'].includes(userRole) && (
          <button
            onClick={() => setActiveTab('submit')}
            className={`px-8 py-3 font-medium rounded-t-xl ${activeTab === 'submit' ? 'bg-green-600 text-white' : 'bg-gray-100'}`}
          >
            Submit OB
          </button>
        )}
        <button
          onClick={() => setActiveTab('view')}
          className={`px-8 py-3 font-medium rounded-t-xl ${activeTab === 'view' ? 'bg-green-600 text-white' : 'bg-gray-100'}`}
        >
          View Reports
        </button>
      </div>

      {/* ===================== SUBMIT SECTION ===================== */}
      {activeTab === 'submit' && ['guard', 'admin', 'director'].includes(userRole) && (
        <div className="space-y-6 bg-[#f6f8f7] p-8 rounded-2xl shadow">
          {/* Site Selection */}
          <div className="space-y-4 text-green-500">
            <div>
              <label className="block mb-1 text-sm font-medium">Region</label>
              {loadingSites ? <LoadingSpinner /> : (
                <select value={selectedRegion} onChange={e => setSelectedRegion(e.target.value)}
                  className="w-full p-4 border-2 border-green-500 rounded-xl">
                  <option value="">Select Region</option>
                  {regions.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              )}
            </div>

            <div>
              <label className="block mb-1 text-sm font-medium">County</label>
              {loadingSites ? <LoadingSpinner /> : (
                <select value={selectedCounty} onChange={e => setSelectedCounty(e.target.value)}
                  disabled={!selectedRegion} className="w-full p-4 border-2 border-green-500 rounded-xl disabled:bg-gray-100">
                  <option value="">Select County</option>
                  {counties.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              )}
            </div>

            <div>
              <label className="block mb-1 text-sm font-medium">Site</label>
              {loadingSites ? <LoadingSpinner /> : (
                <select value={selectedSite?.site_id || ''} 
                  onChange={e => setSelectedSite(allSites.find(s => s.site_id === e.target.value))}
                  disabled={!selectedCounty} className="w-full p-4 border-2 border-green-300 rounded-xl disabled:bg-gray-100">
                  <option value="">Select Site</option>
                  {filteredSites.map(site => (
                    <option key={site.site_id} value={site.site_id}>
                      {site.site_name} ({site.site_id})
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Observation */}
          <div>
            <label className="block mb-1 text-sm font-medium text-green-500">
              Observation / Report <span className="text-red-500">*</span>
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Write your report here (50 - 100 characters)"
              rows={4}
              maxLength={100}
              className="w-full p-4 border-2 border-green-300 rounded-xl focus:border-green-500"
            />
            <p className="mt-1 text-sm text-right text-gray-500">{description.length} / 100</p>
          </div>

          {/* Image */}
          <div>
            <label className="block mb-1 text-sm font-medium text-green-500">
              Upload Photo <span className="text-red-500">*</span>
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="w-full p-4 border-2 border-green-300 rounded-xl"
            />
          </div>

          <button
            onClick={handleSubmit}
            disabled={loading || !selectedSite || description.length < 50 || !image}
            className="w-full py-4 text-lg font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 rounded-xl"
          >
            {loading ? "Submitting..." : "Submit Occurrence Book"}
          </button>
        </div>
      )}

      {/* ===================== VIEW SECTION ===================== */}
      {activeTab === 'view' && (
        <div className="bg-white rounded-2xl shadow">
          {/* Filters */}
          <div className="p-6 border-b bg-gray-50 rounded-t-2xl">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Admin / Director Filters */}
              {(userRole === 'admin' || userRole === 'director') && (
                <>
                  <div>
                    <label className="block text-sm mb-1">Shift Type</label>
                    <select value={filterShift} onChange={e => setFilterShift(e.target.value)}
                      className="w-full p-3 border rounded-xl">
                      <option value="">All Shifts</option>
                      <option value="Day">Day</option>
                      <option value="Night">Night</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm mb-1">Site</label>
                    <select value={filterSiteId} onChange={e => setFilterSiteId(e.target.value)}
                      className="w-full p-3 border rounded-xl">
                      <option value="">All Sites</option>
                      {allSites.map(s => (
                        <option key={s.site_id} value={s.site_id}>{s.site_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm mb-1">Staff ID</label>
                    <input
                      type="text"
                      value={filterStaffId}
                      onChange={e => setFilterStaffId(e.target.value)}
                      placeholder="Staff ID"
                      className="w-full p-3 border rounded-xl"
                    />
                  </div>
                </>
              )}

              {/* Guard Date Filters */}
              {userRole === 'guard' && (
                <>
                  <div>
                    <label className="block text-sm mb-1">Date</label>
                    <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
                      className="w-full p-3 border rounded-xl" />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">Month</label>
                    <select value={filterMonth} onChange={e => setFilterMonth(e.target.value)}
                      className="w-full p-3 border rounded-xl">
                      <option value="">All Months</option>
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i + 1} value={i + 1}>{new Date(0, i).toLocaleString('default', { month: 'long' })}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {/* Common Date Filter */}
              <div>
                <label className="block text-sm mb-1">Year</label>
                <input type="number" value={filterYear} onChange={e => setFilterYear(e.target.value)}
                  className="w-full p-3 border rounded-xl" />
              </div>
            </div>
          </div>

          {/* Results Table */}
          <div className="overflow-x-auto">
            {loadingObs ? (
              <div className="p-12 text-center"><LoadingSpinner /></div>
            ) : obs.length === 0 ? (
              <div className="p-12 text-center text-gray-500">No reports found</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-4 text-left">Date</th>
                    <th className="p-4 text-left">Time</th>
                    <th className="p-4 text-left">Site</th>
                    <th className="p-4 text-left">Staff</th>
                    <th className="p-4 text-left">Shift</th>
                    <th className="p-4 text-left">Description</th>
                    <th className="p-4 text-left">Photo</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {obs.map((ob, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="p-4">{new Date(ob.created_at).toLocaleDateString()}</td>
                      <td className="p-4">{new Date(ob.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                      <td className="p-4">{ob.site_name || ob.site_id}</td>
                      <td className="p-4">{ob.staff_name || ob.staff_id}</td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-xs ${ob.shift_type === 'Day' ? 'bg-green-100 text-green-700' : 'bg-indigo-100 text-indigo-700'}`}>
                          {ob.shift_type}
                        </span>
                      </td>
                      <td className="p-4 max-w-xs truncate">{ob.description}</td>
                      <td className="p-4">
                        {ob.image_url && (
                          <a href={ob.image_url} target="_blank" rel="noopener noreferrer"
                            className="text-blue-600 hover:underline text-xs">View Photo</a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Ob;