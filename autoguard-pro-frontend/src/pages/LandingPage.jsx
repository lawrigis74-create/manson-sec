// src/pages/LandingPage.jsx
import React, { useState, useRef } from 'react';
import { Shield, Users, Award, Mail, Phone, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './cards.css';
//import AdvancedThemeToggle from '.AdvancedThemeToggle';
import Chat from './Chat';
import SocialIcons from './SocialIcons';
import { Sun, Moon } from 'lucide-react';
import { useEffect } from 'react';
import ThemeToggle from './ThemeToggle';


const LandingPage = () => {
  const navigate = useNavigate();

  const [showServices, setShowServices] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showServicesModal, setShowServicesModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);

  // Inside your component

const [modalPosition, setModalPosition] = useState({ top: 0, left: 0 });

  
  const closeAllModals = () => {
  setShowServicesModal(false);
  setShowInfoModal(false);
  setShowContactModal(false);

};
// Function to open modal below the clicked button
const openModalBelow = (e, setModalState) => {
  closeAllModals();
  
  const rect = e.currentTarget.getBoundingClientRect();
  setModalPosition({
    top: rect.bottom + 8,     // 8px gap below the button
    left: rect.left,
  });
  
  setModalState(true);
};
    const [showMobileMenu, setShowMobileMenu] = useState(false);

  // Your 30 local images
  const galleryImages = Array.from({ length: 30 }, (_, i) => ({
    id: i + 1,
    src: `/images/image${i + 1}.jpg`,
    alt: `Security Installation ${i + 1}`,
  }));
  // === THEME STATE ===
  const [isDark, setIsDark] = useState(true);   // Start with dark mode

  // Load theme from localStorage on first load
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
      setIsDark(false);
      document.documentElement.classList.remove('dark');
    } else {
      setIsDark(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  // Toggle Theme Function
  const toggleTheme = () => {
    const newIsDark = !isDark;
    setIsDark(newIsDark);

    if (newIsDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  return (
    
    <div className="min-h-screen bg-[#0a1f0f] text-white overflow-x-hidden">

{/* ==================== HEADER ==================== */}
  <header 
    className="sticky top-0 z-50 bg-black border-b border-white/10"
    onMouseLeave={closeAllModals}
  >
    <div className="mx-auto max-w-7xl">
      <div className="flex items-center justify-between px-6 py-4">
        
        {/* Logo */}
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="MSSL Logo"
            className="w-auto h-12"
          />
        </div>

        {/* Navigation Buttons - Aligned to the LEFT */}
        <nav className="flex items-center gap-4">
          
          {/* HOME - Refresh Page */}
          <button
            onClick={() => {
              closeAllModals();
              window.location.reload();
            }}
            onMouseEnter={closeAllModals}
            className="flex items-center gap-2 px-6 py-3 text-sm font-medium text-black transition-all duration-200 bg-white rounded cursor-pointer hover:bg-blue-600 hover:text-white"
          >
            HOME
            <span className="text-xl text-blue-600"></span>
          </button>

          {/* OUR SERVICES */}
          <button
            onClick={(e) => openModalBelow(e, setShowServicesModal)}
            onMouseEnter={closeAllModals}
            className="flex items-center gap-2 px-6 py-3 text-sm font-medium text-black transition-all duration-200 bg-white rounded cursor-pointer hover:bg-blue-600 hover:text-white"
          >
            OUR SERVICES
            <span className="text-xl text-blue-600"></span>
          </button>

          {/* INFORMATION */}
          <button
            onClick={(e) => openModalBelow(e, setShowInfoModal)}
            onMouseEnter={closeAllModals}
            className="flex items-center gap-2 px-6 py-3 text-sm font-medium text-black transition-all duration-200 bg-white rounded cursor-pointer hover:bg-blue-600 hover:text-white"
          >
            INFORMATION
            <span className="text-xl text-blue-600"></span>
          </button>

          {/* CONTACT US */}
          <button
            onClick={(e) => openModalBelow(e, setShowContactModal)}
            onMouseEnter={closeAllModals}
            className="flex items-center gap-2 px-6 py-3 text-sm font-medium text-black transition-all duration-200 bg-white rounded cursor-pointer hover:bg-blue-600 hover:text-white"
          >
            CONTACT US
            <span className="text-xl text-blue-600"></span>
          </button>
        </nav>

        {/* Right Side */} 
        
        <div className="flex items-center gap-3">
          {/*
          <button
            onClick={() => navigate('/login')}
            className="hidden md:block px-5 py-2.5 text-sm font-medium border border-white/70 hover:bg-white/10 text-white rounded-xl transition-all"
          >
            Login
          </button>
          <button
            onClick={() => navigate('/register')}
            className="hidden md:block px-5 py-2.5 text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-all"
          >
            Sign Up
          </button>
          */}

          {/* Replace this old button */}
          {/* <button id="theme-toggle" className="p-1 text-3xl text-white hover:text-yellow-400">☾</button> */}

          {/* With this new component */}
          <ThemeToggle />
        </div>
      </div>

      {/* Green Banner */}
      <div className="bg-emerald-600 py-2.5 text-center text-white text-sm font-medium tracking-wider">
        MANSON SURV. SYSTEM LIMITED COMMITTED TO SERVE AND SECURE
      </div>
    </div>

    {/* ==================== MODALS POSITIONED BELOW BUTTONS ==================== */}

    {/* Services Modal */}
    {showServicesModal && (
      <div 
        className="fixed text-left bg-white shadow-2xl z-100 rounded-2xl"
        style={{
          top: `${modalPosition.top}px`,
          left: `${modalPosition.left}px`,
        }}
      >
        <div className="p-8">
          <h3 className="mb-6 text-2xl font-bold text-left underline gray-800 text-l">
            Available Security Solutions
          </h3>
          
          <div className="space-y-3 align-text-left">
            {[
              "Unarmed Guard Services",
              "Armed Guard Services",
              "Surveillance Cameras Installation",
              "CCTV Monitoring & Maintenance",
              "Access Control Systems"
            ].map((service, index) => (
              <div 
                key={index}
                className="px-6 py-4 font-medium text-center text-gray-700 transition-all duration-200 cursor-pointer bg-gray-50 hover:bg-gray-100 rounded-xl"
              >
                {service}
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-center p-6 border-t border-gray-100">
          <button
            onClick={() => setShowServicesModal(false)}
            className="px-10 py-3 font-medium text-white transition-all bg-black rounded-xl hover:bg-gray-800"
          >
            Close
          </button>
        </div>
      </div>
    )}

    {/* Information Modal */}
    {showInfoModal && (
      <div 
        className="fixed bg-white shadow-2xl z-100 rounded-2xl "
        style={{
          top: `${modalPosition.top}px`,
          left: `${modalPosition.left}px`,
        }}
      >
        <div className="p-8">
          <h3 className="mb-6 font-bold text-left text-gray-800 underline text-1xl">
            About manson surveillance systems
          </h3>
          <p className="leading-relaxed text-center text-gray-700">
            manson surveillance systems is a modern, secure, and easy-to-use security management platform designed specifically for the Manson Surveillance Systems.<br /><br />
            We provide comprehensive solutions for guards, staff, management, and clients with real-time tracking, digital reporting, staff advance management, and role-based access control.
          </p>
        </div>

        <div className="flex justify-center p-6 border-t border-gray-100">
          <button
            onClick={() => setShowInfoModal(false)}
            className="px-10 py-3 font-medium text-white transition-all bg-black rounded-xl hover:bg-gray-800"
          >
            Close
          </button>
        </div>
      </div>
    )}

    {/* Contact Modal */}
    {showContactModal && (
      <div 
        className="fixed bg-white shadow-2xl z-100 rounded-2xl "
        style={{
          top: `${modalPosition.top}px`,
          left: `${modalPosition.left}px`,
        }}
      >
        <div className="p-8">
          <h3 className="mb-6 text-2xl font-bold text-center text-gray-800 underline">
            Contact Us
          </h3>
          <div className="space-y-8 text-left">
            <div>
              <p className="mb-1 font-medium text-gray-500 underline">Email</p>
              <a href="mailto:info@autoguardpro.co.ke" className="text-lg text-blue-600 hover:underline">
                info@autoguardpro.co.ke
              </a>
            </div>
            <div>
              <p className="mb-1 font-medium text-gray-500 underline">Phone</p>
              <p className="text-lg text-blue-600 hover:underline">
                +254 22692597 |
                +254 726 269 597
              </p>
            </div>
            <div>
              <p className="mb-1 font-medium text-gray-500 underline text-bold">Office Location</p>
              <p className="text-gray-70">Ndemi Road, Near UDA Headquarters, Nairobi</p>
            </div>
          </div>
        </div>

        <div className="flex justify-center p-6 border-t border-gray-100">
          <button
            onClick={() => setShowContactModal(false)}
            className="px-10 py-3 font-medium text-white transition-all bg-black rounded-xl hover:bg-gray-800"
          >
            Close
          </button>
        </div>
      </div>
    )}
  </header>
   
      {/* ==================== ROLE ZONES ==================== */}
      <section className="py-24">
        <div className="px-8 mx-auto max-w-7xl">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-4xl font-bold text-white">Digital Self Gateway</h2>
            <p className="max-w-2xl mx-auto text-lg text-gray-400">
              Select your designated zone based on your role for secure and tailored access
            </p>
          </div>

          <div className="role-cards">
            <div className="role-card guard-card" onClick={() => navigate('/login')}>
              <div className="card-icon bg-emerald-900/60">
                <Shield className="w-11 h-11 text-emerald-400" />
              </div>
              <h3 className="card-title text-emerald-400">Guard Zone</h3>
            </div>

            <div className="role-card staff-card" onClick={() => navigate('/staff-login')}>
              <div className="card-icon bg-amber-900/60">
                <Users className="w-11 h-11 text-amber-400" />
              </div>
              <h3 className="card-title text-amber-400">Staff Zone</h3>
            </div>

            <div className="role-card management-card" onClick={() => navigate('/management-login')}>
              <div className="card-icon bg-red-900/60">
                <Award className="text-red-400 w-11 h-11" />
              </div>
              <h3 className="text-red-400 card-title">Management Zone</h3>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== AUTO SCROLLING GALLERY (Reduced to ~3cm height) ==================== */}
            {/* ==================== AUTO SCROLLING GALLERY ==================== */}
      <section className="bg-[#02140b] py-4 border-t border-b border-gray-800">
        <div className="px-8 mx-auto max-w-7xl">
          <div className="mb-4 text-center">
            <h2 className="text-2xl font-bold text-white">Our Projects & Installations</h2>
            <p className="mt-1 text-sm text-gray-400">Recent security installations across Kenya</p>
          </div>

          <div 
            className="overflow-hidden" 
            style={{ height: '155px' }}
          >
            <div className="flex h-full gap-5 animate-scroll">

              {/* First set */}
              {galleryImages.map((image) => (
                <div
                  key={image.id}
                  className="h-full overflow-hidden transition-transform duration-500 shadow-2xl shrink-0 w-72 rounded-2xl hover:scale-105"
                >
                  <img
                    src={image.src}
                    alt={image.alt}
                    className="object-cover object-top w-full h-full"
                    loading="lazy"
                  />
                </div>
              ))}

              {/* Duplicate set for seamless infinite scroll */}
              {galleryImages.map((image) => (
                <div
                  key={`dup-${image.id}`}
                  className="h-full overflow-hidden transition-transform duration-500 shadow-2xl shrink-0 w-72 rounded-2xl hover:scale-105"
                >
                  <img
                    src={image.src}
                    alt={image.alt}
                    className="object-cover object-top w-full h-full"
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      {/* ==================== FOOTER ==================== */}
      <footer className="bg-[#02140b] border-t border-gray-800 py-12">
        <div className="px-8 mx-auto max-w-7xl">
          <div className="footer-buttons">
            <div className="relative group">
              <button className="w-full px-8 py-3.5 text-sm font-medium border border-white/20 rounded-xl hover:bg-white/10 transition-all">
                Why Us
              </button>
              <div className="footer-dropdown">
                <h3 className="mb-4 font-semibold text-emerald-400">Why Choose AutoGuard Pro?</h3>
                <p className="mb-6 leading-relaxed text-gray-300">
                  AutoGuard Pro is more than just security software — it's a complete management solution built for Kenyan security companies.
                </p>
                <ul className="space-y-3 text-sm text-gray-400">
                  <li>✅ Real-time GPS tracking of guards</li>
                  <li>✅ Digital daily activity reports (DAR)</li>
                  <li>✅ Staff advance management system</li>
                  <li>✅ Client portal for transparency</li>
                  <li>✅ Secure role-based access control</li>
                  <li>✅ Designed specifically for Kenyan security firms</li>
                </ul>
              </div>
            </div>

            <div className="relative group">
              <button className="w-full px-8 py-3.5 text-sm font-medium border border-white/20 rounded-xl hover:bg-white/10 transition-all">
                Location
              </button>
              <div className="footer-dropdown">
                <h3 className="mb-4 font-semibold text-emerald-400">Our Office Location</h3>
                <p className="text-gray-300">
                  Manson Surveillance Security Limited<br />
                  Ndemi Road, Near UDA Headquarters<br />
                  Karen, Nairobi, Kenya
                </p>
                <div className="mt-6 space-y-1 text-sm text-gray-400">
                  <p>📍 Easily accessible from Ngong Road and Karen Shopping Centre</p>
                  <p>🕒 Office Hours: Monday - Friday, 8:00 AM - 5:00 PM</p>
                </div>
              </div>
            </div>

            <div className="relative group">
              <button className="w-full px-8 py-3.5 text-sm font-medium border border-white/20 rounded-xl hover:bg-white/10 transition-all">
                Our Policy
              </button>
              <div className="footer-dropdown">
                <h3 className="mb-4 font-semibold text-emerald-400">Our Policy</h3>
                <p className="mb-6 text-gray-300">
                  At Manson Surveillance Security Limited, we are committed to providing professional, reliable, and ethical security services.
                </p>
                <div className="space-y-5 text-sm">
                  <div>
                    <strong className="text-white">1. Confidentiality &amp; Data Protection</strong><br />
                    We treat all client information with the highest level of confidentiality.
                  </div>
                  <div>
                    <strong className="text-white">2. Quality &amp; Professionalism</strong><br />
                    Our guards undergo rigorous training and background checks.
                  </div>
                  <div>
                    <strong className="text-white">3. Fair Treatment</strong><br />
                    We ensure fair remuneration and proper working conditions for all staff.
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Social Icons + Copyright */}
          <div className="pt-10 border-t border-gray-800">
            <div className="flex flex-col items-center gap-6">
              <h3 className="text-xl font-semibold text-white">Follow Us</h3>
              
              {/* Social Icons Component */}
              
                 <SocialIcons />
              
             
              
              <p className="mt-2 text-sm text-white/50">
                © {new Date().getFullYear()} Manson Surveillance Security Limited. All Rights Reserved.
              </p>
            </div>
          </div>


        </div>
      </footer>

      {/* <Chat /> */}
    </div>
  );
};

export default LandingPage;