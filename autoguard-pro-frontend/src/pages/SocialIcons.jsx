// src/components/SocialIcons.jsx
import React from 'react';
import { FaFacebookF, FaInstagram, FaXTwitter } from 'react-icons/fa6';

const SocialIcons = () => {
  // ←←← UPDATE THESE WITH YOUR ACTUAL LINKS ←←←
  const socialLinks = {
    facebook: "https://www.facebook.com/MansonSurveillanceSystemsltd?__cft__[0]=AZZyNaQtzVJDdO8WzC5GoA1Cig1oyI1HCZq2CtMkswWX3Qgo6pkaN8UgPqU-l8kgq3vQhoKXU1xyfoqxn05qGRC7aCXfDIBM74kNX0urOWrhjJp-ZthUz6a_Pgl_xlRehvR17a8ddq2Twu2O84u7-QdXP2njCnSkms1DN2RqH_7R2mNMIzaNTS8ZfR74cy3q4PfsuJS_NfQ1Kpe7rKpnEyM5&__tn__=-UC%2CP-R",
    instagram: "https://www.instagram.com/mansonsurveillance?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==",
    x: "https://x.com/yourusername",
  };

  return (
    <div className="flex items-center gap-8">
      {/* Facebook */}
      <a
        href={socialLinks.facebook}
        target="_blank"
        rel="noopener noreferrer"
        className="group"
        aria-label="Facebook"
      >
        <div className="w-16 h-16 flex items-center justify-center rounded-2xl 
                      bg-white/10 border border-white/40 
                      hover:bg-[#1877F2] hover:border-[#1877F2] 
                      transition-all duration-300 group-hover:scale-110">
          <FaFacebookF className="text-3xl text-white" />
        </div>
      </a>

      {/* Instagram - Fixed with recommended Tailwind class */}
      <a
        href={socialLinks.instagram}
        target="_blank"
        rel="noopener noreferrer"
        className="group"
        aria-label="Instagram"
      >
        <div className="w-16 h-16 flex items-center justify-center rounded-2xl 
                      bg-white/10 border border-white/40 
                      hover:bg-linear-to-br hover:from-[#f56040] hover:via-[#c13584] hover:to-[#833ab4] 
                      hover:border-pink-500 transition-all duration-300 group-hover:scale-110">
          <FaInstagram className="text-3xl text-white" />
        </div>
      </a>

      {/* X (Twitter) */}
      <a
        href={socialLinks.x}
        target="_blank"
        rel="noopener noreferrer"
        className="group"
        aria-label="X"
      >
        <div className="flex items-center justify-center w-16 h-16 transition-all duration-300 border rounded-2xl bg-white/10 border-white/40 hover:bg-black hover:border-white group-hover:scale-110">
          <FaXTwitter className="text-3xl text-white" />
        </div>
      </a>
    </div>
  );
};

export default SocialIcons;