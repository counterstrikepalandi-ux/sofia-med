import { useEffect, useRef } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'https://app.croma.dev/api';

/**
 * Hook para refresh automático de token antes de expirar
 * 
 * FUNCIONAMENTO SIMPLIFICADO:
 * - Cookies HttpOnly gerenciados pelo backend
 * - Interceptor do axios já lida com refresh quando necessário (401)
 * - Este hook faz refresh proativo a cada 50 minutos se usuário estiver ativo
 * - Detecta atividade do usuário (mouse, teclado, scroll, touch)
 * 
 * NOTA: Não conseguimos ler cookies HttpOnly no frontend (segurança).
 * Portanto, confiamos no interceptor do axios para lidar com expiração.
 */
export function useTokenRefresh() {
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const isRefreshingRef = useRef<boolean>(false);
  const isActiveRef = useRef<boolean>(false);

  // Configurações
  const TOKEN_LIFETIME = 60 * 60 * 1000; // 1 hora em ms
  const REFRESH_BEFORE = 10 * 60 * 1000; // Refresha 10 min antes de expirar
  const INACTIVITY_THRESHOLD = 30 * 60 * 1000; // 30 min de inatividade = não refresh
  const REFRESH_INTERVAL = TOKEN_LIFETIME - REFRESH_BEFORE; // 50 min

  // Helper para ler cookie não-HttpOnly (apenas csrf)
  const getCookie = (name: string): string | null => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop()?.split(';').shift() || null;
    return null;
  };

  // Atualiza timestamp de última atividade
  const updateActivity = () => {
    lastActivityRef.current = Date.now();
    isActiveRef.current = true;
  };

  // Verifica se usuário está ativo
  const isUserActive = () => {
    const timeSinceActivity = Date.now() - lastActivityRef.current;
    return timeSinceActivity < INACTIVITY_THRESHOLD;
  };

  // Função para fazer refresh do token
  const refreshToken = async () => {
    // Evita múltiplos refreshes simultâneos
    if (isRefreshingRef.current) {
      console.log('⏭️ Refresh já em andamento, pulando...');
      return;
    }

    // Não faz refresh se usuário está inativo
    if (!isUserActive()) {
      console.log('😴 Usuário inativo há mais de 30 min, não fazendo refresh proativo');
      // Reagenda para tentar novamente depois
      scheduleNextRefresh();
      return;
    }

    try {
      isRefreshingRef.current = true;
      const now = new Date().toLocaleTimeString();
      console.log(`🔄 [${now}] Fazendo refresh proativo do token...`);

      const response = await axios.post(`${API_URL}/auth/refresh`, {}, {
        withCredentials: true,
        headers: {
          'X-Csrf-Token': getCookie('csrf_token') || ''
        }
      });

      if (response.data.ok) {
        const now = new Date().toLocaleTimeString();
        console.log(`✅ [${now}] Token renovado com sucesso (sessão mantida)`);
        console.log(`   Próximo refresh em ${REFRESH_INTERVAL / 1000 / 60} minutos`);
        // Agenda próximo refresh
        scheduleNextRefresh();
      }
    } catch (error: any) {
      const now = new Date().toLocaleTimeString();
      console.error(`❌ [${now}] Erro ao fazer refresh proativo:`, error.response?.data || error.message);
      
      // Se falhou, não tenta mais (usuário será deslogado pelo interceptor)
      if (error.response?.status === 401) {
        console.log('🚪 Sessão expirada. Usuário será deslogado na próxima requisição.');
        // Limpa timer para não tentar mais
        if (refreshTimerRef.current) {
          clearTimeout(refreshTimerRef.current);
          refreshTimerRef.current = null;
        }
        isActiveRef.current = false;
      } else {
        // Para outros erros, tenta novamente depois
        scheduleNextRefresh();
      }
    } finally {
      isRefreshingRef.current = false;
    }
  };

  // Agenda o próximo refresh
  const scheduleNextRefresh = () => {
    // Limpa timer anterior se existir
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
    }

    // Agenda novo refresh
    refreshTimerRef.current = setTimeout(() => {
      refreshToken();
    }, REFRESH_INTERVAL);

    const now = new Date().toLocaleTimeString();
    const nextTime = new Date(Date.now() + REFRESH_INTERVAL).toLocaleTimeString();
    console.log(`⏰ [${now}] Próximo refresh agendado para ${nextTime} (~${REFRESH_INTERVAL / 1000 / 60} min)`);
  };

  useEffect(() => {
    // Detecta atividade do usuário
    const activityEvents = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    
    activityEvents.forEach(event => {
      window.addEventListener(event, updateActivity);
    });

    // Inicia o timer de refresh após primeira atividade
    const now = new Date().toLocaleTimeString();
    //console.log(`🔐 [${now}] Sistema de refresh automático ativado`);
    //console.log(`   Sessão baseada em cookies HttpOnly`);
    //console.log(`   Refresh proativo a cada 50 minutos (se ativo)`);
    
    // Marca como ativo inicialmente
    isActiveRef.current = true;
    
    // Agenda o primeiro refresh
    scheduleNextRefresh();

    // Cleanup
    return () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
      
      activityEvents.forEach(event => {
        window.removeEventListener(event, updateActivity);
      });
    };
  }, []); // Executa apenas uma vez no mount

  return null;
}
