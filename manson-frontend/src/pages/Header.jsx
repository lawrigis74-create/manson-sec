// src/components/Header.jsx
import React, { useState } from 'react';
import { Shield, Mail, Phone, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Header = () => {
  const navigate = useNavigate();

  const [showServices, setShowServices] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-8 py-5 flex items-center justify-between">
        
        {/* Logo */}
        <div className="flex items-center gap-3">
          <Shield className="w-9 h-9 text-emerald-500" />
          <span className="text-2xl font-bold tracking-tight">AutoGuard Pro</span>
        </div>

        {/* Navigation */}
        <nav className="hidden md:flex items-center gap-10 text-sm font-medium">
          
          <a href="#home" className="hover:text-emerald-400 transition-colors">Home</a>

          {/* Our Security Services Dropdown */}
          <div 
            className="relative"
            onMouseEnter={() => setShowServices(true)}
            onMouseLeave={() => setShowServices(false)}
          >
            <span className="cursor-pointer hover:text-emerald-400 transition-colors">
              Our security services
            </span>
            {showServices && (
              <div className="absolute left-0 z-50 mt-3 w-80 p-6 bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl">
                <div className="mb-4 font-medium text-emerald-400">Available Security Solutions</div>
                <ul className="space-y-4 text-sm">
                  <li className="flex items-center gap-3 hover:text-emerald-400 cursor-pointer">
                    <Shield className="w-5 h-5" /> Unarmed Guard Services
                  </li>
                  <li className="flex items-center gap-3 hover:text-emerald-400 cursor-pointer">
                    <Shield className="w-5 h-5" /> Armed Guard Services
                  </li>
                  <li className="flex items-center gap-3 hover:text-emerald-400 cursor-pointer">
                    <Shield className="w-5 h-5" /> Surveillance Cameras Installation
                  </li>
                  <li className="flex items-center gap-3 hover:text-emerald-400 cursor-pointer">
                    <Shield className="w-5 h-5" /> CCTV Monitoring & Maintenance
                  </li>
                  <li className="flex items-center gap-3 hover:text-emerald-400 cursor-pointer">
                    <Shield className="w-5 h-5" /> Access Control Systems
                  </li>
                </ul>
              </div>
            )}
          </div>

          {/* Contact Us Dropdown */}
          <div 
            className="relative"
            onMouseEnter={() => setShowContact(true)}
            onMouseLeave={() => setShowContact(false)}
          >
            <span className="cursor-pointer hover:text-emerald-400 transition-colors">Contact us</span>
            {showContact && (
              <div className="absolute left-0 z-50 mt-3 w-80 p-6 bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl">
                <div className="space-y-5 text-sm">
                  <div className="flex items-start gap-3">
                    <Mail className="w-5 h-5 mt-0.5 text-emerald-400" />
                    <div>
                      <div className="font-medium">Email</div>
                      <div>info@autoguardpro.co.ke</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Phone className="w-5 h-5 mt-0.5 text-emerald-400" />
                    <div>
                      <div className="font-medium">Phone</div>
                      <div>+254 700 000 000</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 mt-0.5 text-emerald-400" />
                    <div>
                      <div className="font-medium">Office Location</div>
                      <div>Ndemi Road, Near UDA Headquarters, Nairobi</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Information Dropdown */}
          <div 
            className="relative"
            onMouseEnter={() => setShowInfo(true)}
            onMouseLeave={() => setShowInfo(false)}
          >
            <span className="cursor-pointer hover:text-emerald-400 transition-colors">information</span>
            {showInfo && (
              <div className="absolute left-0 z-50 mt-3 w-96 p-6 bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl text-sm leading-relaxed">
                <p className="mb-4">
                  AutoGuard Pro is a modern, secure, and easy-to-use security management platform 
                  designed specifically for the Kenyan market.
                </p>
                <p>
                  We provide comprehensive solutions for guards, staff, management, and clients 
                  with real-time tracking, digital reporting, staff advance management, and role-based access control.
                </p>
              </div>
            )}
          </div>
        </nav>

        {/* Auth Buttons */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/login')}
            className="px-6 py-2 text-sm font-medium border border-white/70 hover:bg-white/10 rounded-xl transition-all"
          >
            login
          </button>
          <button 
            onClick={() => navigate('/register')}
            className="px-6 py-2 text-sm font-medium bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all"
          >
            Sign up
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;