import React, { useState, useEffect, useCallback } from 'react';
import { verifyTwoFactorCode } from '../../utils/api';
import { useAuthStore } from '../../store/useAuthStore';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Shield, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface TwoFactorVerificationProps {
  tempToken: string;
  onSuccess: (userData: any) => void;
  onCancel: () => void;
}

const TwoFactorVerification: React.FC<TwoFactorVerificationProps> = ({ 
  tempToken, 
  onSuccess, 
  onCancel 
}) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(30); // 30 segundos para expirar
  const [autoSubmitEnabled, setAutoSubmitEnabled] = useState(true); // Controla se deve fazer auto-submit
  
  // Efeito para gerenciar o contador regressivo
  useEffect(() => {
    // Calcula o tempo restante com base no tempo atual
    const calculateTimeLeft = () => {
      const now = new Date();
      const seconds = now.getSeconds();
      // Os códigos TOTP mudam a cada 30 segundos (0-29, 30-59)
      return seconds >= 30 ? 60 - seconds : 30 - seconds;
    };
    
    // Inicializa o contador
    setTimeLeft(calculateTimeLeft());
    
    // Atualiza o contador a cada segundo
    const timer = setInterval(() => {
      const newTimeLeft = calculateTimeLeft();
      setTimeLeft(newTimeLeft);
      
      // Se o código expirou e o usuário já digitou algo, limpa o campo
      if (newTimeLeft === 30 && code.length > 0 && !loading) {
        setCode('');
        if (!error) {
          setError('O código expirou. Por favor, digite o novo código.');
        }
      }
    }, 1000);
    
    // Limpa o timer quando o componente for desmontado
    return () => clearInterval(timer);
  }, [code, loading, error]);

  const handleVerify = useCallback(async () => {
    if (!code || code.length !== 6) {
      setError('Digite um código de 6 dígitos válido');
      return;
    }

    if (!tempToken) {
      const errorMsg = 'Token temporário ausente. Faça login novamente.';
      console.error(errorMsg);
      toast.error(errorMsg);
      setError(errorMsg);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Log seguro sem exibir dados sensíveis
      console.log('Enviando código para verificação 2FA');
      
      const response = await verifyTwoFactorCode(tempToken, code);
      // Log seguro sem exibir dados sensíveis
      console.log('Resposta da verificação 2FA recebida');
      
      // Verifica se a resposta contém um token válido
      if (!response.token) {
        // Log seguro sem exibir dados sensíveis
        console.warn('Resposta sem token recebida');
        toast.error('Resposta inválida do servidor. Tente novamente.');
        setError('Resposta inválida do servidor. Tente novamente.');
        setCode('');
        setLoading(false);
        return;
      }
      
      // Se a verificação for bem-sucedida, chama o callback de sucesso
      console.log('Verificação 2FA bem-sucedida');
      toast.success('Código verificado com sucesso!');
      onSuccess(response);
    } catch (err: any) {
      // Log seguro sem exibir dados sensíveis
      console.error('Erro na verificação 2FA');
      
      // Extrai mensagens de erro detalhadas da resposta
      const errorData = err.response?.data;
      const errorMessage = errorData?.erro || 'Código inválido. Tente novamente.';
      const errorDetails = errorData?.detalhes;
      
      // Mostra toast com a mensagem de erro
      const fullErrorMessage = errorDetails ? `${errorMessage} ${errorDetails}` : errorMessage;
      toast.error(fullErrorMessage);
      
      // Define a mensagem de erro principal
      setError(fullErrorMessage);
      setCode('');
      
      // Desabilita auto-submit após erro - usuário deve clicar manualmente
      setAutoSubmitEnabled(false);
      
      // Verifica se o erro está relacionado ao token
      if (errorMessage.includes('Token') || errorMessage.includes('token') || errorMessage.includes('sessão')) {
        toast.error('Problema com o token. Faça login novamente.');
      }
      
      // Adiciona uma pausa antes de permitir nova tentativa
      await new Promise(resolve => setTimeout(resolve, 1000));
    } finally {
      setLoading(false);
    }
  }, [code, tempToken, onSuccess]);

  // Auto-submit quando 6 dígitos forem digitados
  useEffect(() => {
    if (code.length === 6 && autoSubmitEnabled && !loading) {
      handleVerify();
    }
  }, [code, autoSubmitEnabled, loading, handleVerify]);

  return (
    <Card className="w-full max-w-md mx-auto mt-8 shadow-lg border-0">
      <CardHeader>
        <div className="flex items-center justify-center mb-2">
          <Shield className="h-6 w-6 text-sofia-600 mr-2" />
          <CardTitle>Verificação de Dois Fatores</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-center mb-6">
          <p className="text-muted-foreground mb-4">
            Digite o código de 6 dígitos do seu aplicativo autenticador
          </p>
          
          <div className="mb-4">
            <Input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={code}
              onChange={(e) => {
                const newCode = e.target.value.replace(/[^0-9]/g, '');
                setCode(newCode);
                // Limpa erro quando usuário começa a digitar novamente
                if (error && newCode.length > 0) {
                  setError(null);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && code.length === 6 && !loading) {
                  e.preventDefault();
                  handleVerify();
                }
              }}
              placeholder="000000"
              className="text-center text-xl tracking-widest font-mono"
              autoFocus
              disabled={loading}
            />
            <div className="flex items-center justify-center mt-2">
              <div className="w-full max-w-[200px] bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 overflow-hidden">
                <div 
                  className="bg-sofia-600 h-2.5 rounded-full transition-all duration-1000 ease-linear" 
                  style={{ width: `${(timeLeft / 30) * 100}%` }}
                ></div>
              </div>
              <span className="text-xs text-muted-foreground ml-2">{timeLeft}s</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              O código muda a cada 30 segundos no seu aplicativo autenticador
            </p>
          </div>
          
          {error && (
            <Alert variant="destructive" className="mt-4">
              <AlertDescription>
                {error}
                {error.includes('expirado') && (
                  <div className="mt-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => {
                        setError(null);
                        setCode('');
                      }}
                      className="text-xs"
                    >
                      Tentar novamente
                    </Button>
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button
          variant="outline"
          onClick={onCancel}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onCancel();
            }
          }}
          className="w-[45%]"
          disabled={loading}
        >
          Voltar
        </Button>
        
        <Button
          variant="default"
          onClick={handleVerify}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !loading && code.length === 6) {
              e.preventDefault();
              handleVerify();
            }
          }}
          disabled={loading || code.length !== 6}
          className="w-[45%] bg-sofia-600 hover:bg-sofia-700"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Verificando...
            </>
          ) : (
            'Verificar'
          )}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default TwoFactorVerification;
