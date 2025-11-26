import React, { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved as Theme;
    
    // Detecção automática do sistema
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    
    const applyTheme = () => {
      // NUNCA aplica dark mode na página de login
      const isLoginPage = window.location.pathname === '/login';
      
      if (isLoginPage) {
        // Força tema light quando estiver no login
        root.classList.remove('dark');
        // Atualiza o estado do tema para light se estiver no login
        if (theme === 'dark') {
          setTheme('light');
        }
      } else if (theme === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };
    
    // Aplica tema inicial
    applyTheme();
    
    // Monitora mudanças de rota (para quando navegar para /login)
    window.addEventListener('popstate', applyTheme);
    
    localStorage.setItem('theme', theme);
    
    return () => {
      window.removeEventListener('popstate', applyTheme);
    };
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};
