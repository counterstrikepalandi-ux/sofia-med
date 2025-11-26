import React, { useState, useEffect, useCallback } from 'react';
import { verifyTwoFactorCode } from '../utils/api';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent, CardFooter, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Loader2 } from 'lucide-react';

interface Props {
  tempToken: string;
  onSuccess: (u: any) => void;
  onCancel: () => void;
}

const TwoFactorVerificationForm: React.FC<Props> = ({ tempToken, onSuccess, onCancel }) => {
  const [code, setCode] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [autoSubmitEnabled, setAutoSubmitEnabled] = useState(true);

  const handleVerify = useCallback(async () => {
    if (code.length !== 6) {
      setVerifyError('Digite um código de 6 dígitos válido');
      return;
    }
    setVerifyLoading(true);
    setVerifyError(null);
    try {
      const userData = await verifyTwoFactorCode(tempToken, code);
      toast.success('Código verificado com sucesso!');
      onSuccess(userData);
    } catch (err: any) {
      const msg = err.response?.data?.erro || 'Código inválido. Tente novamente.';
      setVerifyError(msg);
      toast.error(msg);
      setCode('');
      // Desabilita auto-submit após erro - usuário deve clicar manualmente
      setAutoSubmitEnabled(false);
    } finally {
      setVerifyLoading(false);
    }
  }, [code, tempToken, onSuccess]);

  // Auto-submit quando 6 dígitos forem digitados
  useEffect(() => {
    if (code.length === 6 && autoSubmitEnabled && !verifyLoading) {
      handleVerify();
    }
  }, [code, autoSubmitEnabled, verifyLoading, handleVerify]);

  return (
    <Card className="w-full shadow-lg border-0">
      <CardHeader className="bg-white pb-4">
        <div className="flex items-center justify-center mb-2">
          <Shield className="h-6 w-6 text-sofia-600 mr-2" />
        </div>
        <CardTitle className="text-center text-xl font-semibold text-gray-800">
          Verificação de Dois Fatores
        </CardTitle>
      </CardHeader>

      <CardContent>
        <div className="text-center mb-6 text-gray-600">
          Digite o código de 6 dígitos do seu aplicativo autenticador
        </div>

        {verifyError && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{verifyError}</AlertDescription>
          </Alert>
        )}

        <Input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          placeholder="000000"
          value={code}
          onChange={(e) => {
            const newCode = e.target.value.replace(/\D/g, '').slice(0, 6);
            setCode(newCode);
            // Limpa erro quando usuário começa a digitar novamente
            if (verifyError && newCode.length > 0) {
              setVerifyError(null);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && code.length === 6 && !verifyLoading) {
              e.preventDefault();
              handleVerify();
            }
          }}
          className="text-center text-lg tracking-widest"
          autoComplete="one-time-code"
          autoFocus
        />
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
          disabled={verifyLoading}
        >
          Voltar
        </Button>
        <Button
          onClick={handleVerify}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !verifyLoading && code.length === 6) {
              e.preventDefault();
              handleVerify();
            }
          }}
          className="w-[45%] bg-sofia-600 hover:bg-sofia-700"
          disabled={verifyLoading || code.length !== 6}
        >
          {verifyLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : 'Verificar'}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default React.memo(TwoFactorVerificationForm);
