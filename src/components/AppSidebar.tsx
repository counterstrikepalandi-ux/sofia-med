
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import {
  CalendarDays,
  Users,
  MessageSquare,
  UserPlus,
  LogOut,
  LayoutDashboard,
  Settings,
  XCircle,
  MessageCircle,
  SquareMenu,
  ClipboardList,
  Shield
} from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const MenuItem = ({
  icon: Icon,
  text,
  to,
  isActive
}: {
  icon: React.ElementType;
  text: string;
  to: string;
  isActive: boolean
}) => (
  <Link to={to} className="w-full">
    <div
      className={`flex items-center px-4 py-3 mb-2 rounded-md transition-all-200 group ${isActive
        ? 'bg-sofia-600 text-white'
        : 'hover:bg-sofia-50 text-gray-700 hover:text-sofia-600'
        }`}
    >
      <Icon className={`h-5 w-5 mr-3 ${isActive ? 'text-white' : 'text-gray-500 group-hover:text-sofia-600'}`} />
      <span className="font-medium">{text}</span>
    </div>
  </Link>
);

const AppSidebar = () => {
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const currentRoute = location.pathname;
  const userIsAdmin = user?.tipo === 'admin';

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
    // No need to navigate, the AuthGuard will handle it
  };

  return (
    <aside className="h-screen flex flex-col w-64 bg-white border-r border-gray-200 subtle-shadow">
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src="" />
              <AvatarFallback className="bg-sofia-100 text-sofia-800">
                {user?.nome ? getInitials(user.nome) : 'MD'}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-medium text-gray-900">{user?.nome || 'Médico'}</h3>
              <p className="text-xs text-gray-500">{user?.tipo === 'medico' ? 'Médico' : 'Administrador'}</p>
            </div>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="h-8 w-8 text-gray-500 hover:text-red-500 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Sair</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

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
              />
              <MenuItem
                icon={CalendarDays}
                text="Agenda"
                to="/admin/agenda"
                isActive={currentRoute.includes('/admin/agenda')}
              />
              <MenuItem
                icon={UserPlus}
                text="Encaixe"
                to="/admin/encaixe"
                isActive={currentRoute.includes('/admin/encaixe')}
              />
              <MenuItem
                icon={MessageSquare}
                text="Conversas"
                to="/admin/conversas"
                isActive={currentRoute.includes('/admin/conversas')}
              />
              <MenuItem
                icon={Users}
                text="Clientes"
                to="/admin/clientes"
                isActive={currentRoute.includes('/admin/clientes')}
              />
              <MenuItem
                icon={SquareMenu}
                text="Consultas"
                to="/admin/Consultas"
                isActive={currentRoute.includes('/admin/Consultas')}
              />
              <MenuItem
                icon={MessageCircle}
                text="Sof-IA"
                to="/admin/sofia"
                isActive={currentRoute.includes('/admin/sofia')}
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
              />
              <MenuItem
                icon={UserPlus}
                text="Encaixe"
                to="/medico/encaixe"
                isActive={currentRoute.includes('/medico/encaixe')}
              />
              <MenuItem
                icon={MessageSquare}
                text="Conversas"
                to="/medico/conversas"
                isActive={currentRoute.includes('/medico/conversas')}
              />
              <MenuItem
                icon={Users}
                text="Clientes"
                to="/medico/clientes"
                isActive={currentRoute.includes('/medico/clientes')}
              />
              <MenuItem
                icon={SquareMenu}
                text="Consultas"
                to="/medico/Consultas"
                isActive={currentRoute.includes('/medico/Consultas')}
              />
              <MenuItem
                icon={MessageCircle}
                text="Sof-IA"
                to="/medico/sof-ia"
                isActive={currentRoute.includes('/medico/sof-ia')}
              />
            </>
          )}
        </div>

        {/* Configuration Section */}
        <div className="mt-8 border-t pt-4">
          <h3 className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Configurações
          </h3>
          {userIsAdmin ? (
            <>
              <MenuItem
                icon={Settings}
                text="Configurações"
                to="/admin/configuracoes"
                isActive={currentRoute.includes('/admin/configuracoes')}
              />
              <MenuItem
                icon={ClipboardList}
                text="Logs de Atividades"
                to="/admin/logs"
                isActive={currentRoute.includes('/admin/logs')}
              />
            </>
          ) : (
            <>
              <MenuItem
                icon={Settings}
                text="Configurações"
                to="/medico/configuracoes"
                isActive={currentRoute.includes('/medico/configuracoes')}
              />
              <MenuItem
                icon={ClipboardList}
                text="Logs de Atividades"
                to="/medico/logs"
                isActive={currentRoute.includes('/medico/logs')}
              />
            </>
          )}
        </div>
      </nav>

      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center space-x-2">
          <div className="h-2 w-2 rounded-full bg-green-500"></div>
          <span className="text-sm text-gray-600">Online</span>
        </div>
      </div>
    </aside>
  );
};

export default AppSidebar;
