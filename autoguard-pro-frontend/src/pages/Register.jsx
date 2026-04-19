// src/pages/Register.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from '../context/AuthContext';
import { 
  UserPlus, Loader2, AlertCircle, Users, ShieldCheck, 
  FileText, MapPin, UserCog 
} from 'lucide-react';

const kenyanCounties = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa",
  "Homa Bay", "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi",
  "Kirinyaga", "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu",
  "Machakos", "Makueni", "Mandera", "Marsabit", "Meru", "Migori", "Mombasa",
  "Murang'a", "Nairobi", "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua",
  "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River", "Tharaka-Nithi",
  "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot"
];

const staffRoles = [
  "Client", "Supervisor", "General_Manager", "Sales_Manager", "HR",
  "Accountant", "Receptionist", "Director", "Admin", "Guard", 
];

export default function Register() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    first_name: "",
    surname: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    national_id: "",
    dob: "",
    age: "",
    school_level: "",
    native_language: "",
    resident_county: "",
    home_county: "",
    referee_name: "",
    referee_national_id: "",
    referee_phone: "",
    role: "",
    gender: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Show loading while auth is being verified
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-950 to-black">
        <div className="text-center">
          <Loader2 className="w-12 h-12 mx-auto mb-4 text-emerald-500 animate-spin" />
          <p className="text-gray-400">Verifying access...</p>
        </div>
      </div>
    );
  }

  // Not logged in
  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gradient-to-br from-gray-950 to-black">
        <div className="max-w-md p-10 text-center border border-red-800 bg-gray-900/80 rounded-2xl">
          <AlertCircle className="w-16 h-16 mx-auto mb-6 text-red-500" />
          <h2 className="mb-4 text-2xl font-bold">Not Logged In</h2>
          <p className="mb-6 text-gray-300">Please log in first to access registration.</p>
          <button
            onClick={() => navigate('/login')}
            className="px-8 py-4 font-bold text-white transition-all bg-emerald-600 hover:bg-emerald-700 rounded-xl"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  // Only HR can access
  if (user.role?.toLowerCase() !== "hr") {
    return (
      <div className="flex items-center justify-center min-h-screen text-white bg-gradient-to-br from-gray-950 to-black">
        <div className="max-w-lg p-10 text-center border border-yellow-800 bg-gray-900/80 rounded-2xl">
          <AlertCircle className="w-16 h-16 mx-auto mb-6 text-yellow-500" />
          <h2 className="mb-4 text-2xl font-bold">Access Restricted</h2>
          <p className="mb-2 text-gray-300">This page is only available to HR users.</p>
          <p className="mb-6 text-gray-400">
            Your current role: <strong>{user.role || "Unknown"}</strong>
          </p>
          <button
            onClick={() => navigate('/hr-dashboard')}
            className="px-8 py-4 font-bold text-white transition-all bg-emerald-600 hover:bg-emerald-700 rounded-xl"
          >
            Back to HR Dashboard
          </button>
        </div>
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (!formData.role) {
      setError("Please assign a role to the new staff member");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        first_name: formData.first_name.trim(),
        surname: formData.surname.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        phone: formData.phone || null,
        national_id: formData.national_id || null,
        dob: formData.dob || null,
        age: formData.age ? parseInt(formData.age) : null,
        school_level: formData.school_level || null,
        native_language: formData.native_language || null,
        resident_county: formData.resident_county || null,
        home_county: formData.home_county || null,
        referee_name: formData.referee_name || null,
        referee_national_id: formData.referee_national_id || null,
        referee_phone: formData.referee_phone || null,
        role: formData.role,
        gender: formData.gender || null,
      };

      const res = await axios.post(
        "http://localhost:5001/api/auth/register", 
        payload,
        {
          headers: { 
            Authorization: `Bearer ${localStorage.getItem('token')}` 
          }
        }
      );

      setSuccess(true);
      console.log("Registration success:", res.data);

      // Redirect after success
      setTimeout(() => {
        navigate("/hr-dashboard");
      }, 2500);

    } catch (err) {
      console.error("Registration error:", err);
      const errorMsg = err.response?.data?.error || 
                      err.response?.data?.message || 
                      "Registration failed. Please check your input.";
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen px-4 py-12 text-white bg-gradient-to-br from-gray-950 via-gray-900 to-black sm:px-6">
      <div className="max-w-5xl mx-auto">
        
        {/* Header */}
        <div className="mb-12 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 mb-6 rounded-full shadow-lg bg-emerald-900/40">
            <UserPlus className="w-10 h-10 text-emerald-400" />
          </div>
          <h1 className="mb-4 text-4xl font-bold text-transparent md:text-5xl bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text">
            Register New Staff Member
          </h1>
          <p className="max-w-3xl mx-auto text-lg text-gray-400">
            Fill in the details below. New registrations will be pending Director approval.
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-start gap-4 p-6 mb-10 text-red-200 border bg-red-950/70 border-red-800/70 rounded-2xl">
            <AlertCircle className="w-8 h-8 mt-1 shrink-0" />
            <div>
              <p className="text-lg font-medium">Error</p>
              <p>{error}</p>
            </div>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="p-6 mb-10 text-lg text-center border bg-emerald-950/70 border-emerald-800/70 rounded-2xl text-emerald-200">
            ✓ Registration submitted successfully!<br />
            Redirecting back to HR dashboard...
          </div>
        )}

        {/* Back Button */}
        <div className="flex justify-start mb-8">
          <button
            type="button"
            onClick={() => navigate('/hr-dashboard')}
            className="inline-flex items-center gap-2 px-6 py-3 font-medium text-white transition-all bg-gray-700 border border-gray-600 rounded-xl hover:bg-gray-600 active:scale-95"
          >
            ← Back to HR Dashboard
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-10">

          {/* Personal Information */}
          <section className="p-8 border shadow-xl bg-gray-900/60 backdrop-blur-sm border-gray-800/70 rounded-2xl">
            <h2 className="flex items-center gap-3 mb-6 text-2xl font-bold text-emerald-400">
              <Users size={28} /> Personal Information
            </h2>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">First Name *</label>
                <input
                  type="text"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  required
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Surname *</label>
                <input
                  type="text"
                  name="surname"
                  value={formData.surname}
                  onChange={handleChange}
                  required
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Email *</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  maxLength={13}
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all"
                />
              </div>
            </div>
          </section>

          {/* Account Security */}
          <section className="p-8 border shadow-xl bg-gray-900/60 backdrop-blur-sm border-gray-800/70 rounded-2xl">
            <h2 className="flex items-center gap-3 mb-6 text-2xl font-bold text-emerald-400">
              <ShieldCheck size={28} /> Account Security
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Password * (min 8 characters)</label>
                <input 
                  type="password" 
                  name="password" 
                  value={formData.password} 
                  onChange={handleChange} 
                  required 
                  minLength={8}
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all" 
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Confirm Password *</label>
                <input 
                  type="password" 
                  name="confirmPassword" 
                  value={formData.confirmPassword} 
                  onChange={handleChange} 
                  required 
                  minLength={8}
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all" 
                />
              </div>
            </div>
          </section>

          {/* Identification & DOB */}
          <section className="p-8 border shadow-xl bg-gray-900/60 backdrop-blur-sm border-gray-800/70 rounded-2xl">
            <h2 className="flex items-center gap-3 mb-6 text-2xl font-bold text-emerald-400">
              <FileText size={28} /> Identification & Date of Birth
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">National ID</label>
                <input 
                  type="text" 
                  name="national_id" 
                  placeholder="12345678" 
                  value={formData.national_id} 
                  onChange={handleChange} 
                  maxLength={8}
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all" 
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Date of Birth</label>
                <input 
                  type="date" 
                  name="dob" 
                  value={formData.dob} 
                  onChange={handleChange} 
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all" 
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Age</label>
                <input 
                  type="number" 
                  name="age" 
                  placeholder="25" 
                  value={formData.age} 
                  onChange={handleChange} 
                  min="18" 
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all" 
                />
              </div>
            </div>
          </section>

          {/* Education & Language */}
          <section className="p-8 border shadow-xl bg-gray-900/60 backdrop-blur-sm border-gray-800/70 rounded-2xl">
            <h2 className="flex items-center gap-3 mb-6 text-2xl font-bold text-emerald-400">
              <Users size={28} /> Education & Language
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Highest School Level</label>
                <select 
                  name="school_level" 
                  value={formData.school_level} 
                  onChange={handleChange} 
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all"
                >
                  <option value="">Select level</option>
                  <option value="Primary">Primary</option>
                  <option value="Secondary">Secondary</option>
                  <option value="Certificate">Certificate</option>
                  <option value="Diploma">Diploma</option>
                  <option value="Bachelor's Degree">Bachelor's Degree</option>
                  <option value="Master's Degree">Master's Degree</option>
                  <option value="PhD">PhD</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Native Language</label>
                <input 
                  type="text" 
                  name="native_language" 
                  placeholder="e.g., Kikuyu, Swahili, English" 
                  value={formData.native_language} 
                  onChange={handleChange} 
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all" 
                />
              </div>
            </div>
          </section>

          {/* Residential Information */}
          <section className="p-8 border shadow-xl bg-gray-900/60 backdrop-blur-sm border-gray-800/70 rounded-2xl">
            <h2 className="flex items-center gap-3 mb-6 text-2xl font-bold text-emerald-400">
              <MapPin size={28} /> Residential Information
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Resident County</label>
                <select 
                  name="resident_county" 
                  value={formData.resident_county} 
                  onChange={handleChange} 
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all"
                >
                  <option value="">Select county</option>
                  {kenyanCounties.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Home County</label>
                <select 
                  name="home_county" 
                  value={formData.home_county} 
                  onChange={handleChange} 
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all"
                >
                  <option value="">Select county</option>
                  {kenyanCounties.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Referee Information */}
          <section className="p-8 border shadow-xl bg-gray-900/60 backdrop-blur-sm border-gray-800/70 rounded-2xl">
            <h2 className="flex items-center gap-3 mb-6 text-2xl font-bold text-emerald-400">
              <Users size={28} /> Referee / Guarantor Information
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Referee Name</label>
                <input 
                  type="text" 
                  name="referee_name" 
                  placeholder="Gisore Lawring" 
                  value={formData.referee_name} 
                  onChange={handleChange} 
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all" 
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Referee National ID</label>
                <input 
                  type="text" 
                  name="referee_national_id" 
                  placeholder="20000009" 
                  value={formData.referee_national_id} 
                  onChange={handleChange} 
                  maxLength={8}
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all" 
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-300">Referee Phone</label>
                <input 
                  type="tel" 
                  name="referee_phone" 
                  placeholder="0720327721" 
                  value={formData.referee_phone} 
                  onChange={handleChange} 
                  maxLength={13}
                  className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all" 
                />
              </div>
            </div>
          </section>

          {/* Role Assignment */}
          <section className="p-8 border shadow-xl bg-gray-900/60 backdrop-blur-sm border-gray-800/70 rounded-2xl">
            <h2 className="flex items-center gap-3 mb-6 text-2xl font-bold text-emerald-400">
              <UserCog size={28} /> Account Role
            </h2>
            <div>
              <label className="block mb-2 text-sm font-medium text-gray-300">
                Assign Role * <span className="text-xs text-red-400">(required)</span>
              </label>
              <select 
                name="role" 
                value={formData.role} 
                onChange={handleChange} 
                required 
                className="w-full px-5 py-3.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition-all"
              >
                <option value="">Select role</option>
                {staffRoles.map(role => (
                  <option key={role} value={role.toLowerCase()}>{role.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
          </section>

          {/* Submit Button */}
          <div className="flex justify-center mt-16">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-4 px-16 py-6 text-2xl font-bold text-white transition-all duration-300 shadow-2xl bg-gradient-to-r from-emerald-600 to-teal-600 rounded-3xl shadow-emerald-900/60 hover:shadow-emerald-700/80 hover:brightness-110 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-8 h-8 animate-spin" />
                  Submitting Registration...
                </>
              ) : (
                <>
                  <UserPlus className="w-8 h-8" />
                  Submit Registration
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}