
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { logout as apiLogout } from '../utils/api';

interface User {
  clinica_id: number;
  id: number;
  nome: string;
  tipo: 'medico' | 'admin';
  token: string | null;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setUser: (userData: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      setUser: (userData) => 
        set({ 
          user: userData, 
          token: userData.token || null,
          isAuthenticated: true 
        }),
      logout: async () => {
        console.log('🚪 useAuthStore.logout() chamado');
        try {
          // ✅ CHAMA API PARA DELETAR SESSÃO DO BANCO
          console.log('📞 Chamando apiLogout()...');
          await apiLogout();
          console.log('✅ apiLogout() concluído com sucesso');
        } catch (error) {
          console.error('❌ Erro no logout da API:', error);
          // Continua mesmo se API falhar - logout local sempre deve funcionar
        }
        
        // ✅ LIMPA ESTADO LOCAL
        console.log('🧹 Limpando estado local...');
        set({ 
          user: null, 
          token: null,
          isAuthenticated: false 
        });
        console.log('✅ Estado local limpo');
      },
    }),
    {
      name: 'sofia-auth-storage',
    }
  )
);
