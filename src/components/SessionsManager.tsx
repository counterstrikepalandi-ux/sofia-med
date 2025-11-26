import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Monitor, Smartphone, Tablet, MapPin, Clock, Shield, Trash2, LogOut, Loader2 } from 'lucide-react';
import { getActiveSessions, revokeSession, revokeAllOtherSessions, ActiveSession } from '../utils/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

const SessionsManager: React.FC = () => {
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [revokingJti, setRevokingJti] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);

  // Carrega sessões
  const loadSessions = async () => {
    try {
      setIsLoading(true);
      const data = await getActiveSessions();
      setSessions(data);
    } catch (error: any) {
      console.error('Erro ao carregar sessões:', error);
      toast.error('Erro ao carregar dispositivos conectados');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  // Desconectar um dispositivo específico
  const handleRevokeSession = async (jti: string, isCurrent: boolean) => {
    if (isCurrent) {
      toast.error('Você não pode desconectar o dispositivo atual');
      return;
    }

    try {
      setRevokingJti(jti);
      await revokeSession(jti);
      toast.success('Dispositivo desconectado com sucesso');
      await loadSessions(); // Recarrega lista
    } catch (error: any) {
      console.error('Erro ao desconectar dispositivo:', error);
      toast.error('Erro ao desconectar dispositivo');
    } finally {
      setRevokingJti(null);
    }
  };

  // Desconectar todos os outros dispositivos
  const handleRevokeAllOthers = async () => {
    try {
      setRevokingAll(true);
      const count = await revokeAllOtherSessions();
      if (count > 0) {
        toast.success(`${count} dispositivo(s) desconectado(s)`);
        await loadSessions();
      } else {
        toast.info('Nenhum outro dispositivo conectado');
      }
    } catch (error: any) {
      console.error('Erro ao desconectar todos:', error);
      toast.error('Erro ao desconectar dispositivos');
    } finally {
      setRevokingAll(false);
    }
  };

  // Ícone do dispositivo
  const getDeviceIcon = (deviceType: string, os: string) => {
    if (deviceType === 'mobile') return <Smartphone className="h-5 w-5" />;
    if (deviceType === 'tablet') return <Tablet className="h-5 w-5" />;
    return <Monitor className="h-5 w-5" />;
  };

  // Formata data
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diff < 60) return 'agora';
    if (diff < 3600) return `há ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `há ${Math.floor(diff / 3600)}h`;
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          <span className="ml-2 text-gray-500">Carregando dispositivos...</span>
        </CardContent>
      </Card>
    );
  }

  const otherSessions = sessions.filter(s => !s.isCurrent);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Dispositivos Conectados</CardTitle>
          <CardDescription>
            Gerencie os dispositivos que têm acesso à sua conta
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {sessions.length === 0 ? (
            <Alert>
              <AlertDescription>
                Nenhuma sessão ativa encontrada.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              {/* Sessões ativas */}
              {sessions.map((session) => (
                <div
                  key={session.jti}
                  className={`flex items-start justify-between p-4 border rounded-lg ${
                    session.isCurrent
                      ? 'bg-sofia-50 border-sofia-200'
                      : 'bg-white border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    {/* Ícone do dispositivo */}
                    <div className={`p-2 rounded-lg ${
                      session.isCurrent ? 'bg-sofia-100 text-sofia-600' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {getDeviceIcon(session.deviceType, session.os)}
                    </div>

                    {/* Informações */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-gray-900">
                          {session.browser} no {session.os}
                        </p>
                        {session.isCurrent && (
                          <span className="px-2 py-0.5 text-xs font-medium bg-sofia-100 text-sofia-700 rounded">
                            Dispositivo atual
                          </span>
                        )}
                        {session.trusted && (
                          <span title="Dispositivo confiável">
                            <Shield className="h-4 w-4 text-green-500" />
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex items-center gap-3 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {session.ipAddress}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(session.lastUsedAt)}
                        </span>
                      </div>

                      {!session.isCurrent && session.trusted && (
                        <p className="mt-1 text-xs text-gray-500">
                          Expira em {new Date(session.expiresAt).toLocaleDateString('pt-BR')}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Botão desconectar */}
                  {!session.isCurrent && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRevokeSession(session.jti, session.isCurrent)}
                      disabled={revokingJti === session.jti}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      {revokingJti === session.jti ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                </div>
              ))}

              {/* Botão para desconectar todos */}
              {otherSessions.length > 0 && (
                <div className="pt-2">
                  <Button
                    variant="outline"
                    onClick={handleRevokeAllOthers}
                    disabled={revokingAll}
                    className="w-full text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                  >
                    {revokingAll ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Desconectando...
                      </>
                    ) : (
                      <>
                        <LogOut className="h-4 w-4 mr-2" />
                        Desconectar todos os outros dispositivos ({otherSessions.length})
                      </>
                    )}
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Informações adicionais */}
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          <strong>Dica de segurança:</strong> Desconecte dispositivos que você não reconhece.
          Dispositivos com o ícone de escudo são marcados como confiáveis e permanecem conectados por até 90 dias.
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default SessionsManager;
