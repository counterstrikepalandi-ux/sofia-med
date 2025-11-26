import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useTheme } from '../contexts/ThemeContext';
import {
  CalendarDays,
  Users,
  MessageSquare,
  UserPlus,
  LogOut,
  LayoutDashboard,
  Settings,
  MessageCircle,
  SquareMenu,
  ClipboardList,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun
} from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

interface MenuItemProps {
  icon: React.ElementType;
  text: string;
  to: string;
  isActive: boolean;
  isRail?: boolean;
  onClick?: () => void;
}

const MenuItem = ({ icon: Icon, text, to, isActive, isRail = false, onClick }: MenuItemProps) => {
  const content = (
    <Link to={to} className="w-full" onClick={onClick}>
      <div
        className={`flex items-center ${isRail ? 'justify-center px-2' : 'px-4'} py-3 mb-2 rounded-md transition-all duration-200 group min-h-[var(--touch-target)] ${
          isActive
            ? 'bg-sofia-600 text-white dark:bg-sofia-700'
            : 'hover:bg-sofia-50 text-gray-700 hover:text-sofia-600 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-sofia-400'
        }`}
      >
        <Icon className={`h-5 w-5 ${isRail ? '' : 'mr-3'} ${isActive ? 'text-white' : 'text-gray-500 group-hover:text-sofia-600 dark:text-gray-400 dark:group-hover:text-sofia-400'}`} />
        {!isRail && <span className="font-medium">{text}</span>}
      </div>
    </Link>
  );

  if (isRail) {
    return (
      <TooltipProvider>
        <Tooltip delayDuration={0}>
          <TooltipTrigger asChild>
            {content}
          </TooltipTrigger>
          <TooltipContent side="right">
            <p>{text}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return content;
};

interface ResponsiveSidebarProps {
  isRail?: boolean;
}

const ResponsiveSidebar = ({ isRail = false }: ResponsiveSidebarProps) => {
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useTheme();
  const currentRoute = location.pathname;
  const userIsAdmin = user?.tipo === 'admin';
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isManuallyCollapsed, setIsManuallyCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebarCollapsed');
    return saved === 'true';
  });

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part.charAt(0))
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const handleLogout = async () => {
    await logout();
  };

  const closeMobileMenu = () => {
    setIsMobileOpen(false);
  };

  const toggleSidebar = () => {
    const newState = !isManuallyCollapsed;
    setIsManuallyCollapsed(newState);
    localStorage.setItem('sidebarCollapsed', String(newState));
  };

  // Determina se deve mostrar em modo rail (manual ou automático)
  const shouldShowRail = isManuallyCollapsed || isRail;

  const SidebarContent = ({ isMobile = false, isRailMode = false }: { isMobile?: boolean; isRailMode?: boolean }) => (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className={`p-4 border-b border-gray-200 dark:border-gray-700 ${isMobile ? '' : 'hidden md:block'}`}>
        <div className="flex items-center justify-between mb-4">
          {/* Avatar - escondido quando colapsado */}
          {!isRailMode && (
            <div className="flex items-center space-x-3 sidebar__profile">
              <Avatar className="h-10 w-10">
                <AvatarImage src="" />
                <AvatarFallback className="bg-sofia-100 text-sofia-800 dark:bg-sofia-900 dark:text-sofia-200">
                  {user?.nome ? getInitials(user.nome) : 'MD'}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-medium text-gray-900 dark:text-gray-100">{user?.nome || 'Médico'}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">{user?.tipo === 'medico' ? 'Médico' : 'Administrador'}</p>
              </div>
            </div>
          )}
          {!isMobile && !isRailMode && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    id="sidebarToggleBtn"
                    variant="ghost"
                    size="icon"
                    onClick={toggleSidebar}
                    className="h-8 w-8 text-gray-500 hover:text-sofia-600 hover:bg-sofia-50"
                    aria-label="Ocultar barra lateral"
                    aria-expanded="true"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Ocultar barra lateral</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          {!isMobile && isRailMode && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    id="sidebarToggleBtn"
                    variant="ghost"
                    size="icon"
                    onClick={toggleSidebar}
                    className="h-8 w-8 text-gray-500 hover:text-sofia-600 hover:bg-sofia-50 sidebar__toggle mx-auto"
                    aria-label="Mostrar barra lateral"
                    aria-expanded="false"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  <p>Mostrar barra lateral</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto flex flex-col justify-between">
        <div>
          {/* Admin Menu Items */}
          {userIsAdmin && (
            <>
              <MenuItem
                icon={LayoutDashboard}
                text="Dashboard"
                to="/admin/dashboard"
                isActive={currentRoute.includes('/dashboard')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
              <MenuItem
                icon={CalendarDays}
                text="Agenda"
                to="/admin/agenda"
                isActive={currentRoute.includes('/admin/agenda')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
              <MenuItem
                icon={UserPlus}
                text="Encaixe"
                to="/admin/encaixe"
                isActive={currentRoute.includes('/admin/encaixe')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
              <MenuItem
                icon={MessageSquare}
                text="Conversas"
                to="/admin/conversas"
                isActive={currentRoute.includes('/admin/conversas')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
              <MenuItem
                icon={Users}
                text="Clientes"
                to="/admin/clientes"
                isActive={currentRoute.includes('/admin/clientes')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
              <MenuItem
                icon={SquareMenu}
                text="Consultas"
                to="/admin/Consultas"
                isActive={currentRoute.includes('/admin/Consultas')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
              <MenuItem
                icon={MessageCircle}
                text="Sof-IA"
                to="/admin/sofia"
                isActive={currentRoute.includes('/admin/sofia')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
            </>
          )}

          {/* Doctor Menu Items */}
          {!userIsAdmin && (
            <>
              <MenuItem
                icon={CalendarDays}
                text="Agenda"
                to="/medico/agenda"
                isActive={currentRoute.includes('/medico/agenda')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
              <MenuItem
                icon={UserPlus}
                text="Encaixe"
                to="/medico/encaixe"
                isActive={currentRoute.includes('/medico/encaixe')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
              <MenuItem
                icon={MessageSquare}
                text="Conversas"
                to="/medico/conversas"
                isActive={currentRoute.includes('/medico/conversas')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
              <MenuItem
                icon={Users}
                text="Clientes"
                to="/medico/clientes"
                isActive={currentRoute.includes('/medico/clientes')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
              <MenuItem
                icon={SquareMenu}
                text="Consultas"
                to="/medico/Consultas"
                isActive={currentRoute.includes('/medico/Consultas')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
              <MenuItem
                icon={MessageCircle}
                text="Sof-IA"
                to="/medico/sof-ia"
                isActive={currentRoute.includes('/medico/sof-ia')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
            </>
          )}
        </div>

        {/* Configuration Section */}
        <div className="mt-8 border-t pt-4">
          {!isRailMode && (
            <h3 className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Configurações
            </h3>
          )}
          {userIsAdmin ? (
            <>
              <MenuItem
                icon={Settings}
                text="Configurações"
                to="/admin/configuracoes"
                isActive={currentRoute.includes('/admin/configuracoes')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
              <MenuItem
                icon={ClipboardList}
                text="Logs de Atividades"
                to="/admin/logs"
                isActive={currentRoute.includes('/admin/logs')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
            </>
          ) : (
            <>
              <MenuItem
                icon={Settings}
                text="Configurações"
                to="/medico/configuracoes"
                isActive={currentRoute.includes('/medico/configuracoes')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
              <MenuItem
                icon={ClipboardList}
                text="Logs de Atividades"
                to="/medico/logs"
                isActive={currentRoute.includes('/medico/logs')}
                isRail={isRailMode}
                onClick={isMobile ? closeMobileMenu : undefined}
              />
            </>
          )}
        </div>
      </nav>

      {/* Footer com botão Tema e Sair */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
        {/* Botão Tema */}
        {isRailMode ? (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleTheme}
                  className="w-full h-12 text-gray-500 hover:text-sofia-600 hover:bg-sofia-50 dark:text-gray-400 dark:hover:text-sofia-400 dark:hover:bg-gray-800"
                  aria-label={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
                >
                  {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p>{theme === 'dark' ? 'Modo claro' : 'Modo escuro'}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          <Button
            variant="ghost"
            onClick={toggleTheme}
            className="w-full justify-start text-gray-500 hover:text-sofia-600 hover:bg-sofia-50 dark:text-gray-400 dark:hover:text-sofia-400 dark:hover:bg-gray-800"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5 mr-3" /> : <Moon className="h-5 w-5 mr-3" />}
            <span>{theme === 'dark' ? 'Modo claro' : 'Modo escuro'}</span>
          </Button>
        )}

        {/* Botão Sair */}
        {isRailMode ? (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  id="logoutBtn"
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="w-full h-12 text-gray-500 hover:text-red-500 hover:bg-red-50 dark:text-gray-400 dark:hover:text-red-400 dark:hover:bg-red-950"
                  aria-label="Sair"
                >
                  <LogOut className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p>Sair</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          <Button
            id="logoutBtn"
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start text-gray-500 hover:text-red-500 hover:bg-red-50 dark:text-gray-400 dark:hover:text-red-400 dark:hover:bg-red-950"
          >
            <LogOut className="h-5 w-5 mr-3" />
            <span>Sair</span>
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile: Hamburger button */}
      <div className="md:hidden fixed top-4 left-4 z-50">
        <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 bg-white shadow-md"
              aria-label="Menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <SidebarContent isMobile={true} />
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop: Fixed sidebar (XL/LG) or Rail (MD) */}
      <aside 
        id="sidebar"
        className={`hidden md:flex flex-col bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 subtle-shadow transition-all duration-150 ${
          shouldShowRail ? 'w-[var(--sidebar-width-rail)] is-collapsed' : 'w-[var(--sidebar-width-full)]'
        }`}
        style={{ height: '100vh', position: 'sticky', top: 0 }}
      >
        <SidebarContent isRailMode={shouldShowRail} />
      </aside>
    </>
  );
};

export default ResponsiveSidebar;
