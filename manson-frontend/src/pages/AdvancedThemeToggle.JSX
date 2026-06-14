import React, { useState, useEffect } from 'react';

const AdvancedThemeToggle = () => {
  const [isDark, setIsDark] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    const shouldBeDark = savedTheme === 'dark' || (!savedTheme && prefersDark);

    setIsDark(shouldBeDark);
    if (shouldBeDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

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
    <div className="relative flex items-center justify-center">
      {/* Glassmorphic Container */}
      <button
        onClick={toggleTheme}
        onMouseDown={() => setIsPressed(true)}
        onMouseUp={() => setIsPressed(false)}
        onMouseLeave={() => setIsPressed(false)}
        className={`
          relative w-20 h-11 rounded-3xl 
          bg-white/10 dark:bg-black/30 
          backdrop-blur-xl border border-white/20 dark:border-white/10
          shadow-2xl shadow-black/10 dark:shadow-black/50
          transition-all duration-500 ease-out
          hover:scale-110 active:scale-95
          ${isPressed ? 'scale-95' : ''}
        `}
        aria-label="Toggle dark and light mode"
      >
        {/* Inner glowing track */}
        <div className="absolute inset-1 bg-linear-to-r from-white/20 to-white/5 dark:from-white/5 dark:to-transparent rounded-[22px] overflow-hidden">
          
          {/* Moving Glow Orb (3D Knob) */}
          <div
            className={`
              absolute top-1/2 -translate-y-1/2 w-9 h-9 rounded-2xl 
              transition-all duration-700 ease-out
              shadow-[0_10px_30px_-5px] 
              ${isDark 
                ? 'translate-x-9 bg-linear-to-br from-amber-200 via-yellow-300 to-orange-300 shadow-amber-400/60' 
                : 'translate-x-0 bg-linear-to-br from-white via-zinc-100 to-white shadow-zinc-400/60'
              }
            `}
          >
            {/* Inner shine for 3D effect */}
            <div className="absolute inset-1 rounded-[14px] bg-linear-to-br from-white/70 to-transparent"></div>
            
            {/* Sun / Moon Core */}
            <div className="absolute inset-0 flex items-center justify-center">
              {!isDark ? (
                /* Sun */
                <div className="relative w-5 h-5">
                  <div className="absolute inset-0 bg-yellow-400 rounded-full"></div>
                  <div className="absolute bg-orange-300 rounded-full inset-2px"></div>
                  {/* Rays using Tailwind only */}
                  <div className="absolute -inset-2 border-[1.5px] border-yellow-400/40 rounded-full animate-[spin_12s_linear_infinite]"></div>
                </div>
              ) : (
                /* Moon with craters */
                <div className="relative w-5 h-5 overflow-hidden rounded-full bg-linear-to-br from-slate-200 to-white">
                  <div className="absolute w-2 h-2 rounded-full bg-slate-400/30 top-1 left-1"></div>
                  <div className="absolute w-1.5 h-1.5 bg-slate-400/20 rounded-full bottom-1.5 right-1"></div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Subtle labels */}
        <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 flex justify-between text-[10px] font-light pointer-events-none">
          <span className={`transition-all duration-500 ${isDark ? 'opacity-40' : 'opacity-0 text-yellow-300'}`}>☀︎</span>
          <span className={`transition-all duration-500 ${isDark ? 'opacity-0' : 'opacity-40 text-slate-400'}`}>☽</span>
        </div>
      </button>

      {/* Extra outer glow ring */}
      <div className="absolute inset-0 w-20 transition-all h-11 rounded-3xl bg-linear-to-r from-purple-500/20 to-pink-500/20 dark:from-purple-400/10 dark:to-pink-400/10 -z-10 blur-xl"></div>
    </div>
  );
};

export default AdvancedThemeToggle;