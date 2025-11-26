import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { getLogs } from '../utils/api';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Log {
  id: number;
  usuario_id: number;
  usuario_nome: string;
  usuario_tipo: string;
  acao: string;
  detalhes: string;
  data_hora: string;
}

export default function LogsPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const user = useAuthStore((state) => state.user);
  const limit = 20;

  useEffect(() => {
    if (user?.clinica_id) {
      fetchLogs();
    }
  }, [user, page]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const offset = page * limit;
      const data = await getLogs(user!.clinica_id, limit, offset);
      
      if (data.length < limit) {
        setHasMore(false);
      }
      
      if (page === 0) {
        setLogs(data);
      } else {
        setLogs(prev => [...prev, ...data]);
      }
      
      setError(null);
    } catch (err) {
      setError('Erro ao carregar logs de atividades');
      console.error('Erro ao carregar logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return format(date, "dd/MM/yyyy 'às' HH:mm:ss", { locale: ptBR });
    } catch (error) {
      return dateString;
    }
  };

  const loadMore = () => {
    setPage(prev => prev + 1);
  };

  const getUserTypeLabel = (tipo: string) => {
    return tipo === 'admin' ? 'Administrador' : 'Médico';
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Logs de Atividades</h1>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      
      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Data/Hora</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Usuário</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ação</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Detalhes</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {logs.length === 0 && !loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                  Nenhum log de atividade encontrado
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(log.data_hora)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {log.usuario_nome}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {getUserTypeLabel(log.usuario_tipo)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {log.acao}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {log.detalhes}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      
      {loading && (
        <div className="flex justify-center mt-4">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      )}
      
      {hasMore && !loading && (
        <div className="flex justify-center mt-4">
          <button
            onClick={loadMore}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Carregar mais
          </button>
        </div>
      )}
    </div>
  );
}
