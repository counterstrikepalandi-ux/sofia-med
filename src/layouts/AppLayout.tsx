
import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import ResponsiveSidebar from '../components/ResponsiveSidebar';
import AuthGuard from '../components/AuthGuard';

const AppLayout = () => {
  const [isRailMode, setIsRailMode] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      // Rail mode entre 768px e 1199px
      const shouldBeRail = window.innerWidth >= 768 && window.innerWidth < 1200;
      setIsRailMode(shouldBeRail);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-gray-50 dark:bg-[#171c28]">
        <ResponsiveSidebar isRail={isRailMode} />
        <main className={`flex-1 p-3 sm:p-4 md:p-6 overflow-y-auto transition-all ${
          isRailMode ? 'md:pl-2' : 'md:pl-4'
        }`}>
          <Outlet />
        </main>
      </div>
    </AuthGuard>
  );
};

export default AppLayout;
