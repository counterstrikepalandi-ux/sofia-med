import { useState, useEffect } from 'react';

const BREAKPOINT = '(max-width: 1279.98px)';

export function useCalendarCollapsed() {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(BREAKPOINT);
    const update = () => setCollapsed(mql.matches);
    
    update();
    mql.addEventListener('change', update);
    
    return () => mql.removeEventListener('change', update);
  }, []);

  return collapsed;
}
