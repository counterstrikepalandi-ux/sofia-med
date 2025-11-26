import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';
import { getDeviceId } from './deviceId';

// URL da API obtida das variáveis de ambiente
const API_URL = import.meta.env.VITE_API_URL || 'https://app.croma.dev/api';

// Flag para habilitar logs detalhados (desativado em produção)
const ENABLE_DETAILED_LOGS = import.meta.env.VITE_ENABLE_DETAILED_LOGS === 'true';

// Função segura para logs
const safeLog = (message: string, data?: any) => {
  if (ENABLE_DETAILED_LOGS) {
    console.log(message, data);
  } else {
    // Em produção, apenas mostra mensagens genéricas sem dados sensíveis
    console.log(message);
  }
};

// Função segura para logs de erro
const safeErrorLog = (message: string, error?: any) => {
  if (ENABLE_DETAILED_LOGS) {
    console.error(message, error);
  } else {
    // Em produção, apenas mostra mensagens genéricas sem dados sensíveis
    console.error(message);
  }
};

// Cria a instância do Axios com interceptors para autenticação
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  // Importante para que os cookies sejam enviados automaticamente
  withCredentials: true,
});

// Interceptor para adicionar Device ID e CSRF token em todas as requisições
api.interceptors.request.use(config => {
  // Adiciona device ID único como header customizado
  const deviceId = getDeviceId();
  config.headers['X-Device-Id'] = deviceId;
  
  // CSRF Protection: Envia csrf_token do cookie no header
  const csrfToken = getCookie('csrf_token');
  if (csrfToken) {
    config.headers['X-Csrf-Token'] = csrfToken;
  }
  
  return config;
}, error => {
  return Promise.reject(error);
});

// Helper: Ler cookie
function getCookie(name: string): string | null {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(';').shift() || null;
  return null;
}

// SEGURANÇA: Removido envio de token via Authorization header
// Agora APENAS cookies HttpOnly são usados (anti-XSS)
// Se você ainda usa localStorage, migre para cookies imediatamente

// Interceptor de resposta para refresh automático
let isRefreshing = false;
let hasRefreshFailed = false; // ✅ Flag para evitar loop quando refresh falha
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });

  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // ✅ Se refresh já falhou, não tenta mais - apenas desloga
    if (hasRefreshFailed && (error.response?.status === 401 || error.response?.status === 403)) {
      safeLog('❌ Refresh já falhou anteriormente - redirecionando para login');
      useAuthStore.getState().logout();
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }

    // ✅ Se recebeu 403 no refresh, desloga imediatamente (refresh token inválido)
    if (error.response?.status === 403 && originalRequest.url?.includes('/auth/refresh')) {
      safeLog('❌ Refresh token inválido (403) - deslogando');
      hasRefreshFailed = true;
      useAuthStore.getState().logout();
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }

    // Se recebeu 401 e não é da rota de refresh/login
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/login')
    ) {
      // Se é erro de sessão não encontrada, não tenta refresh - apenas desloga
      const errorCode = error.response?.data?.code;
      if (errorCode === 'NO_ACTIVE_SESSION' || errorCode === 'SESSION_NOT_FOUND') {
        safeLog('❌ Sessão não encontrada no banco - deslogando');
        useAuthStore.getState().logout();
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
      
      if (isRefreshing) {
        // Se já está fazendo refresh, enfileira a request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            return api(originalRequest);
          })
          .catch(err => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Tenta renovar o token
        const response = await api.post('/auth/refresh');
        
        // Cookie é automaticamente atualizado pelo backend (HttpOnly)
        // Não precisa atualizar localStorage pois usamos cookies
        
        processQueue(null);
        isRefreshing = false;
        hasRefreshFailed = false; // ✅ Reset flag em caso de sucesso
        
        // Retenta a requisição original
        return api(originalRequest);
      } catch (refreshError: any) {
        processQueue(refreshError);
        isRefreshing = false;
        hasRefreshFailed = true; // ✅ Marca que refresh falhou para evitar loop
        
        safeLog('❌ Refresh token falhou - deslogando usuário');
        
        // Se o refresh falhou, desloga o usuário
        useAuthStore.getState().logout();
        
        // Redireciona para login se estiver em uma página protegida
        if (window.location.pathname !== '/login') {
          safeLog('🔄 Redirecionando para /login');
          window.location.href = '/login';
        }
        
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Interface para resposta de login com 2FA
interface LoginResponse {
  token?: string;
  id?: number;
  nome?: string;
  tipo?: string;
  clinica_id?: number;
  requireTwoFactor?: boolean;
  tempToken?: string;
  message?: string;
}

// Login normal
export const login = async (email: string, senha: string, trustDevice: boolean = false): Promise<LoginResponse> => {
  try {
    safeLog('Tentando fazer login');
    const response = await api.post('/login', { email, senha, trustDevice });
    safeLog('Resposta do login recebida');

    // Verifica se é necessário 2FA
    if (response.data.requireTwoFactor) {
      safeLog('Login requer verificação 2FA. Token temporário recebido.');
      return response.data; // Retorna { requireTwoFactor: true, tempToken, message }
    }

    // Login normal bem-sucedido
    safeLog('Login bem-sucedido sem 2FA');
    
    // ✅ Reset flag de refresh falho após login bem-sucedido
    hasRefreshFailed = false;
    
    // Se marcou dispositivo confiável, salva no localStorage
    if (trustDevice) {
      localStorage.setItem('trusted_device', 'true');
      safeLog('Dispositivo marcado como confiável');
    }
    
    return response.data; // { token, id, nome, tipo, clinica_id }
  } catch (error: any) {
    safeErrorLog('Erro no processo de login');
    throw error;
  }
};

// Verificação de código 2FA durante login
export const verifyTwoFactorCode = async (token: string, code: string): Promise<LoginResponse> => {
  try {
    if (!token) {
      safeErrorLog('Token ausente na chamada verifyTwoFactorCode');
      throw new Error('Token de autenticação ausente. Faça login novamente.');
    }

    safeLog('Enviando verificação 2FA para o backend');

    // Certifique-se de que o código seja uma string
    const cleanCode = code.toString().trim();

    const response = await api.post('/verify-2fa', { token, code: cleanCode });
    safeLog('Resposta da API para verificação 2FA recebida');

    // Verifica se a resposta contém um token válido
    if (!response.data.token) {
      safeLog('Resposta sem token recebida');
      throw new Error('Resposta inválida do servidor. Token ausente.');
    }

    safeLog('Verificação 2FA bem-sucedida');
    
    // ✅ Reset flag de refresh falho após verificação 2FA bem-sucedida
    hasRefreshFailed = false;
    
    return response.data; // { token, id, nome, tipo, clinica_id }
  } catch (error: any) {
    safeErrorLog('Erro na verificação 2FA');

    // Melhora a mensagem de erro
    if (error.response?.status === 401) {
      throw new Error('Sessão expirada ou token inválido. Faça login novamente.');
    } else if (error.response?.status === 400) {
      throw new Error(error.response.data.erro || 'Código inválido. Tente novamente.');
    }

    throw error;
  }
};

// Configuração inicial de 2FA
export const setupTwoFactor = async (token: string) => {
  try {
    // ✅ Não precisa mais enviar token - middleware global autentica via cookies
    safeLog('Enviando solicitação de configuração 2FA');
    const response = await api.post('/setup-2fa', {});
    safeLog('Resposta da API para configuração 2FA recebida');
    return response.data; // { qrCode, secret, message }
  } catch (error: any) {
    safeErrorLog('Erro na configuração 2FA', error);

    // Melhora a mensagem de erro
    if (error.response?.status === 401) {
      throw new Error('Sessão expirada. Faça login novamente.');
    }

    throw error;
  }
};

// Ativação de 2FA após escanear QR code
export const activateTwoFactor = async (token: string, code: string) => {
  try {
    if (!code || code.length !== 6) {
      throw new Error('Código inválido. Deve ser um número de 6 dígitos.');
    }

    safeLog('Enviando solicitação de ativação 2FA');
    // ✅ Envia token apenas se fornecido (caso de tempToken após login)
    // Se não fornecido, middleware global autentica via cookies
    const payload = token ? { token, code } : { code };
    const response = await api.post('/verify-2fa', payload);
    safeLog('Resposta da API para ativação 2FA recebida');
    return response.data; // { message: 'Autenticação de dois fatores ativada com sucesso', token, id, nome, tipo, clinica_id }
  } catch (error: any) {
    safeErrorLog('Erro na ativação 2FA', error);

    // Melhora a mensagem de erro
    if (error.response?.status === 401) {
      throw new Error('Sessão expirada. Faça login novamente.');
    } else if (error.response?.status === 400) {
      throw new Error(error.response.data.erro || 'Código inválido. Tente novamente.');
    }

    throw error;
  }
};

// Desativação de 2FA
export const disableTwoFactor = async (code: string) => {
  try {
    const response = await api.post('/disable-2fa', { code });
    return response.data; // { message: 'Autenticação de dois fatores desativada com sucesso' }
  } catch (error) {
    console.error('2FA deactivation error:', error);
    throw error;
  }
};


// ----------------------------------------------------------------
// STATUS 2FA
// ----------------------------------------------------------------
export const getTwoFactorStatus = async () => {
  try {
    const response = await api.get('/two-factor-status'); // token/cookie já vai no header
    return response.data;  // { enabled: true | false }
  } catch (error) {
    console.error('Erro ao verificar status 2FA:', error);
    throw error;
  }
};

// ----------------------------------------------------------------
// ALTERAÇÃO DE SENHA
// ----------------------------------------------------------------
export const changePassword = async (senhaAtual: string, novaSenha: string, confirmarSenha: string) => {
  try {
    const response = await api.post('/change-password', {
      senhaAtual,
      novaSenha,
      confirmarSenha
    });
    return response.data; // { message: 'Senha alterada com sucesso' }
  } catch (error) {
    console.error('Erro ao alterar senha:', error);
    throw error;
  }
};

// ----------------------------------------------------------------
// BLOQUEIOS MANUAIS
// ----------------------------------------------------------------

// Obter bloqueios manuais
export const getBloqueiosDoDia = async (medicoId: number, data: string) => {
  return api.get(`/agenda/${medicoId}/bloqueios/${data}`);
};

// Deletar bloqueio por ID
export const deletarBloqueio = async (bloqueioId: number) => {
  return api.delete(`/agenda/bloquear/${bloqueioId}`);
};

// Bloquear horário
export const bloquearHorario = async (payload: {
  medico_id: number;
  data_hora_inicio: string;
  data_hora_fim: string;
  motivo?: string;
  tipo?: string;
}) => {
  // Validar tipo: apenas valores válidos do ENUM do banco
  const tiposValidos = ['intervalo', 'folga', 'feriado', 'almoco', 'pausa', 'outro'];
  const tipoFinal = payload.tipo && tiposValidos.includes(payload.tipo) ? payload.tipo : 'folga';
  
  return api.post('/agenda/bloquear', {
    ...payload,
    tipo: tipoFinal
  });
};

// Desbloquear horário
export const desbloquearHorario = async (payload: {
  medico_id: number;
  data_hora_inicio: string;
  data_hora_fim: string;
}) => {
  return api.post('/agenda/desbloquear', payload);
};

// ----------------------------------------------------------------
// AGENDAS
// ----------------------------------------------------------------

// Obter config de agenda de um médico
export const getConfigAgendaMedico = async (medicoId: number) => {
  return api.get(`/config/agenda/${medicoId}`);
};

// Salvar config de agenda
export const salvarConfigAgenda = async (payload: {
  medico_id: number;
  dias_trabalho: string[];
  horario_entrada: string;
  horario_saida: string;
  almoco_inicio: string;
  almoco_fim: string;
}) => {
  return api.post('/config/agenda', payload);
};

// Adicionar exceção de trabalho
// busca as exceções atuais
export const getExcecoesTrabalho = (medico_id: number) =>
  api.get<string[]>(`/config/excecao-trabalho/${medico_id}`);

// adiciona (desbloqueia) um dia
export const adicionarExcecaoTrabalho = (payload: { medico_id: number; data: string }) =>
  api.post('/config/excecao-trabalho', payload);

// remove (bloqueia de volta) um dia
export const removerExcecaoTrabalho = (medico_id: number, data: string) =>
  api.delete(`/config/excecao-trabalho/${medico_id}/${data}`);


export const getConsultasConfirmadasPorMedico = async (
  clienteId: number,
  medicoId: number,
  params: Record<string, any> = {}
) => {
  return api.get(`/clientes/${clienteId}/consultas-confirmadas/${medicoId}`, {
    params
  });
};




// Listar horários disponíveis
export const getAgendaDisponiveis = async (medicoId: number, data: string) => {
  return api.get(`/agenda/${medicoId}/disponiveis/${data}`);
};

// Marcar consulta
export const marcarConsulta = async (payload: {
  medico_id: number;
  cliente_id: number;
  data_hora_inicio: string;
  data_hora_fim: string;
  observacoes?: string;
  dias_retorno?: number;
}) => {
  return api.post('/agenda/marcar', payload);
};


// Cancelar consulta (única ou múltipla)
export const cancelarConsulta = (dados: { id_horario: number; id_historico: number } | { id_horario: number; id_historico: number }[]) => {
  // Se for lista, mantém como está, se for único, converte para lista
  const payload = Array.isArray(dados) ? { ids: dados } : { ids: [dados] };
  return api.post('/agenda/cancelar', payload);
};

// Lista consultas (já devolvendo id_horario e id_historico)
export const getConsultasDoDia = async (
  medicoId: number,
  data: string
) => {
  return api.get(`/agenda/${medicoId}/consultas/${data}`);
};


// ----------------------------------------------------------------
// MÉDICOS
// ----------------------------------------------------------------

// Buscar médicos
export const getMedicos = async (clinicaId?: number) => {
  // Agora que a API não pede token, você pode mandar clinica_id na query ou no body
  // Exemplo: /medicos?clinica_id=1
  let url = '/medicos';
  if (clinicaId) {
    url += `?clinica_id=${clinicaId}`;
  }
  const response = await api.get(url);
  return response.data;
};

// Obter médicos ativos hoje (com base na configuração de agenda)
export const getMedicosAtivosHoje = async (clinicaId: number) => {
  try {
    // A API vai verificar os médicos que trabalham no dia atual
    const response = await api.get(`/medicos?clinica_id=${clinicaId}`);
    return response.data;
  } catch (error) {
    console.error('Erro ao buscar médicos ativos:', error);
    throw error;
  }
};

// ----------------------------------------------------------------
// CLIENTES
// ----------------------------------------------------------------

// Buscar clientes
export const getClientes = async (clinicaId: number, medicoId?: number) => {
  const params = new URLSearchParams();
  params.append('clinica_id', clinicaId.toString());
  if (medicoId) {
    params.append('medico_id', medicoId.toString());
  }

  const response = await api.get(`/clientes?${params.toString()}`);
  return response;
};

// Cadastrar cliente
export const cadastrarCliente = async (cliente: any) => {
  return api.post('/clientes', cliente);
};

/** Busca todos os clientes de uma clínica (sem filtro por agendamento) */
export const getClientesPorClinica = async (clinicaId: number) => {
  return api.get(`/clientes/clinica/${clinicaId}`);
};

// Buscar clientes com consulta marcada
export const getClientesAgendados = async (medicoId: number) => {
  return api.get(`/clientes-agendados/${medicoId}`);
};

export const getClientesAgendadosHistorico = async (medicoId: number) => {
  return api.get(`/clientes-agendados-historico/${medicoId}`);
};

export const getClientePorId = async (clienteId: number) => {
  return api.get(`/clientes/${clienteId}`);
};

// ----------------------------------------------------------------
// HISTÓRICO
// ----------------------------------------------------------------
export const getHistoricoConsultas = async (clienteId: number) => {
  return api.get(`/clientes/${clienteId}/historico`);
};

export const getHistoricoDoDia = async (medicoId: number, data: string) => {
  return api.get(`/agenda/${medicoId}/historico/${data}`);
};


// função para buscar consultas canceladas ou expiradas
export const getConsultasCanceladasOuExpiradas = async (
  clienteId: number,
  medicoId: number | null,
  clinicaId: number
) => {
  const params: any = {
    cliente_id: clienteId,
    clinica_id: clinicaId
  };

  if (medicoId !== null) {
    params.medico_id = medicoId;
  }

  return api.get('/consultas-canceladas-expiradas', { params });
};



// ----------------------------------------------------------------
// ENCAIXES
// ----------------------------------------------------------------

// Obter fila de encaixe de um médico
export const getEncaixes = async (medicoId: number, clinicaId: number) => {
  // Ex.: /encaixes/3?clinica_id=1
  const response = await api.get(`/encaixes/${medicoId}?clinica_id=${clinicaId}`);
  return response.data;
};

// Chamar encaixe
export const chamarEncaixe = async (encaixeId: number) => {
  const response = await api.post('/encaixes/chamar', { encaixe_id: encaixeId });
  return response.data;
};

// Adicionar encaixe
export const adicionarEncaixe = async (payload: {
  medico_id: number;
  cliente_id: number;
  status?: string;
  clinica_id: number;
}) => {
  const response = await api.post('/encaixes', payload);
  return response.data;
};

// ----------------------------------------------------------------
// ESTATÍSTICAS E DASHBOARD
// ----------------------------------------------------------------

// Obter consultas realizadas no período
export const getConsultasDaClinicaPorPeriodo = async (
  clinicaId: number,
  dataInicio?: string,
  dataFim?: string
) => {
  const params: any = {};
  if (dataInicio && dataFim) {
    params.data_inicio = dataInicio;
    params.data_fim = dataFim;
  }

  const response = await api.get(`/clinica/${clinicaId}/consultas`, { params });
  return response.data;
};


// Obter consultas canceladas no período
export const getConsultasCanceladasDaClinicaPorPeriodo = async (
  clinicaId: number,
  dataInicio: string,
  dataFim: string
) => {
  try {
    const response = await api.get(`/clinica/${clinicaId}/consultas-canceladas`, {
      params: { data_inicio: dataInicio, data_fim: dataFim },
    });
    return response.data;
  } catch (error) {
    console.error('Erro ao buscar consultas canceladas:', error);
    throw error;
  }
};

// Obter pacientes novos no período
export const getPacientesNovosPorPeriodo = async (
  clinicaId: number,
  dataInicio: string,
  dataFim: string
) => {
  try {
    const response = await api.get(`/clinica/${clinicaId}/pacientes-novos`, {
      params: { data_inicio: dataInicio, data_fim: dataFim },
    });
    return response.data;
  } catch (error) {
    console.error('Erro ao buscar pacientes novos:', error);
    throw error;
  }
};

// ----------------------------------------------------------------
// NOTIFICAÇÃO
// ----------------------------------------------------------------
export const enviarNotificacao = async (payload: {
  usuario_id: number;
  mensagem: string;
}) => {
  return api.post('/notificar', payload);
};

// ----------------------------------------------------------------
// LOGS DE ATIVIDADES
// ----------------------------------------------------------------
export const getLogs = async (clinicaId: number, limit: number = 100, offset: number = 0) => {
  try {
    const response = await api.get('/logs', {
      params: {
        clinica_id: clinicaId,
        limit,
        offset
      }
    });
    return response.data;
  } catch (error) {
    console.error('Erro ao buscar logs:', error);
    throw error;
  }
};

// ----------------------------------------------------------------
// LOGOUT
// ----------------------------------------------------------------
export const logout = async () => {
  try {
    console.log('🚪 Iniciando logout na API...');
    await api.post('/auth/logout');
    console.log('✅ Logout na API concluído com sucesso');
  } catch (error) {
    console.error('❌ Erro ao fazer logout na API:', error);
    // Não lança erro pois o logout deve sempre funcionar localmente
  }
};

// ----------------------------------------------------------------
// PING (para teste de status da API)
// ----------------------------------------------------------------
export const ping = async () => {
  try {
    const response = await api.get('/ping');
    return response.data;
  } catch (error) {
    console.error('Erro ao fazer ping na API:', error);
    throw error;
  }
};

// ================================================================
// GERENCIAMENTO DE SESSÕES
// ================================================================

export interface ActiveSession {
  jti: string;
  browser: string;
  os: string;
  deviceType: 'desktop' | 'mobile' | 'tablet';
  ipAddress: string;
  trusted: boolean;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

/**
 * Lista todas as sessões ativas do usuário
 */
export const getActiveSessions = async (): Promise<ActiveSession[]> => {
  try {
    const response = await api.get('/auth/sessions');
    return response.data.sessions;
  } catch (error: any) {
    safeErrorLog('Erro ao buscar sessões ativas');
    throw error;
  }
};

/**
 * Revoga uma sessão específica (desconecta um dispositivo)
 */
export const revokeSession = async (jti: string): Promise<void> => {
  try {
    await api.delete(`/auth/sessions/${jti}`);
    safeLog(`Sessão ${jti} revogada com sucesso`);
  } catch (error: any) {
    safeErrorLog('Erro ao revogar sessão');
    throw error;
  }
};

/**
 * Revoga todas as sessões exceto a atual
 * (Desloga de todos os outros dispositivos)
 */
export const revokeAllOtherSessions = async (): Promise<number> => {
  try {
    const response = await api.delete('/auth/sessions');
    safeLog(`${response.data.revokedCount} sessões revogadas`);
    return response.data.revokedCount;
  } catch (error: any) {
    safeErrorLog('Erro ao revogar todas as sessões');
    throw error;
  }
};

export default api;
