/* src/pages/ConfigSegurancaPage.tsx */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageTransition from '../components/PageTransition';
import { useAuthStore } from '../store/useAuthStore';

import { setupTwoFactor, activateTwoFactor, disableTwoFactor, getTwoFactorStatus, changePassword } from '../utils/api';
import TwoFactorVerificationForm from './TwoFactorVerificationForm';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';

import {
    Shield,
    Loader2,
    QrCode,
    Copy,
    Check,
} from 'lucide-react';

const ConfigSegurancaPage: React.FC = () => {
    /* -----------------------------------------------------------------------
     * ESTADOS E CONTEXTO
     * --------------------------------------------------------------------- */
    const { token, user, logout } = useAuthStore();
    const navigate = useNavigate();

    // 2FA
    const [loading, setLoading] = useState(false);
    const [qrCode, setQrCode] = useState<string | null>(null);
    const [secret, setSecret] = useState<string | null>(null);
    const [verificationCode, setVerificationCode] = useState('');
    const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
    const [isDisabling, setIsDisabling] = useState(false);

    // UI auxiliares
    const [copied, setCopied] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    // Alteração de senha
    const [senhaAtual, setSenhaAtual] = useState('');
    const [novaSenha, setNovaSenha] = useState('');
    const [confirmarSenha, setConfirmarSenha] = useState('');
    const [loadingPassword, setLoadingPassword] = useState(false);

    /* -----------------------------------------------------------------------
     * FUNÇÕES DE NEGÓCIO (2FA)
     * --------------------------------------------------------------------- */
    const handleSetup2FA = async () => {
        setLoading(true);
        setError(null);
        try {
            const { qrCode: img, secret: sec } = await setupTwoFactor(token);
            setQrCode(img);
            setSecret(sec);
        } catch (err: any) {
            setError(err?.response?.data?.erro || 'Erro ao configurar 2FA');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyAndActivate = async () => {
        if (verificationCode.length !== 6) {
            setError('Digite o código de 6 dígitos');
            return;
        }
        setLoading(true);
        setError(null);
        try {
            await activateTwoFactor(token, verificationCode);
            setSuccess('Autenticação de dois fatores ativada com sucesso!');
            setTwoFactorEnabled(true);
            setQrCode(null);
            setSecret(null);
            setVerificationCode('');
        } catch (err: any) {
            setError(err?.response?.data?.erro || 'Código inválido. Tente novamente.');
        } finally {
            setLoading(false);
        }
    };
    React.useEffect(() => {
        // consulta assíncrona para saber se o usuário já tem 2FA ativo
        (async () => {
            try {
                const { enabled } = await getTwoFactorStatus(); 
                setTwoFactorEnabled(enabled);                   
            } catch {
                
            }
        })();
    }, [token]); 

    const handleDisable2FA = async () => {
        if (verificationCode.length !== 6) {
            setError('Digite o código de verificação');
            return;
        }
        setLoading(true);
        setError(null);
        try {
            await disableTwoFactor(verificationCode);
            setSuccess('Autenticação de dois fatores desativada com sucesso!');
            setTwoFactorEnabled(false);
            setQrCode(null);
            setSecret(null);
            setIsDisabling(false);
            setVerificationCode('');
        } catch (err: any) {
            setError(err?.response?.data?.erro || 'Código inválido. Tente novamente.');
        } finally {
            setLoading(false);
        }
    };

    const copySetupKey = () => {
        if (!secret) return;
        navigator.clipboard.writeText(secret);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    /* -----------------------------------------------------------------------
     * ALTERAÇÃO DE SENHA
     * --------------------------------------------------------------------- */
    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoadingPassword(true);
        setError(null);
        setSuccess(null);

        try {
            const response = await changePassword(senhaAtual, novaSenha, confirmarSenha);
            toast.success('Senha alterada com sucesso! Você será deslogado de todos os dispositivos.');
            setSuccess('Senha alterada com sucesso!');
            
            // ✅ Se API retornou logout: true, desloga o usuário
            if (response?.logout) {
                console.log('🔐 Senha alterada - deslogando por segurança...');
                setTimeout(() => {
                    logout();
                    navigate('/login');
                }, 2000); // Aguarda 2s para usuário ver a mensagem
            } else {
                // Limpa os campos se não for deslogar
                setSenhaAtual('');
                setNovaSenha('');
                setConfirmarSenha('');
            }
        } catch (err: any) {
            const errorMsg = err?.response?.data?.erro || err?.message || 'Erro ao alterar senha';
            toast.error(errorMsg);
            setError(errorMsg);
        } finally {
            setLoadingPassword(false);
        }
    };

    /* -----------------------------------------------------------------------
     * RENDER
     * --------------------------------------------------------------------- */
    return (
        <PageTransition>
            <div className="max-w-7xl mx-auto">
                {/* Cabeçalho + Tabs ------------------------------------------------ */}
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-800">
                        Configurações de Segurança
                    </h1>
                    <p className="text-gray-600">
                        Gerencie as configurações de segurança da sua conta
                    </p>

                    <div className="flex space-x-4 mt-4">
                        <Button
                            variant="outline"
                            className="bg-white hover:bg-gray-50 hover:text-indigo-700"
                            onClick={() =>
                                window.location.href =
                                user?.tipo === 'medico'
                                    ? '/medico/configuracoes'
                                    : '/admin/configuracoes'
                            }
                        >
                            Agenda
                        </Button>
                        <Button
                            variant="outline"
                            className="bg-white border-indigo-200 text-indigo-700 font-medium"
                        >
                            Segurança
                        </Button>
                    </div>
                </div>

                {/* Cards ---------------------------------------------------------- */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* --- CARD 2FA ------------------------------------------------- */}
                    <Card className="p-6 space-y-4">
                        <h2 className="text-xl font-medium flex items-center">
                            <Shield className="h-5 w-5 text-indigo-600 mr-2" />
                            Autenticação de Dois Fatores (2FA)
                        </h2>

                        {error && (
                            <Alert variant="destructive">
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}
                        {success && (
                            <Alert className="bg-green-50 text-green-800 border-green-200">
                                <AlertDescription>{success}</AlertDescription>
                            </Alert>
                        )}

                        {/* 2FA ainda não configurado -------------------------------- */}
                        {!twoFactorEnabled && !qrCode && !isDisabling && (
                            <>
                                <p>
                                    A autenticação de dois fatores não está ativada. Ative-a para
                                    aumentar a segurança da sua conta.
                                </p>
                                <Button
                                    onClick={handleSetup2FA}
                                    className="w-full bg-indigo-600 hover:bg-indigo-700"
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                    ) : (
                                        <Shield className="h-4 w-4 mr-2" />
                                    )}
                                    Configurar Autenticação de Dois Fatores
                                </Button>
                            </>
                        )}

                        {/* Exibe QR Code / chave manual ----------------------------- */}
                        {qrCode && (
                            <>
                                {/* Passo 1 */}
                                <div className="bg-gray-50 p-4 rounded-lg">
                                    <h3 className="font-medium text-gray-800 mb-2 flex items-center">
                                        <QrCode className="mr-2 h-4 w-4" />
                                        Escaneie o QR Code
                                    </h3>
                                    <p className="text-sm text-gray-600 mb-3">
                                        Use Google Authenticator (Android / iOS), Authy ou Microsoft
                                        Authenticator para escanear.
                                    </p>
                                    <div className="flex justify-center my-4">
                                        <img
                                            src={qrCode}
                                            alt="QR Code para 2FA"
                                            className="w-48 h-48 border p-2 rounded"
                                        />
                                    </div>
                                </div>

                                {/* Passo 2 */}
                                {secret && (
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <h3 className="font-medium text-gray-800 mb-2">
                                            Ou insira a chave manualmente
                                        </h3>
                                        <div className="flex items-center justify-between bg-white border rounded-md p-2">
                                            <code className="font-mono tracking-wider">{secret}</code>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={copySetupKey}
                                                className="text-indigo-600 hover:text-indigo-800"
                                            >
                                                {copied ? (
                                                    <Check className="h-4 w-4" />
                                                ) : (
                                                    <Copy className="h-4 w-4" />
                                                )}
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                {/* Passo 3 */}
                                <div className="bg-gray-50 p-4 rounded-lg">
                                    <h3 className="font-medium text-gray-800 mb-2">
                                        Verifique o código
                                    </h3>
                                    <p className="text-sm text-gray-600 mb-3">
                                        Digite o código de 6 dígitos gerado pelo aplicativo:
                                    </p>
                                    <div className="flex gap-2">
                                        <Input
                                            value={verificationCode}
                                            onChange={(e) =>
                                                setVerificationCode(
                                                    e.target.value.replace(/\D/g, '').slice(0, 6),
                                                )
                                            }
                                            placeholder="000000"
                                            className="font-mono text-center text-lg"
                                            maxLength={6}
                                        />
                                        <Button
                                            onClick={handleVerifyAndActivate}
                                            className="bg-indigo-600 hover:bg-indigo-700"
                                            disabled={verificationCode.length !== 6 || loading}
                                        >
                                            {loading ? (
                                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                            ) : (
                                                'Verificar'
                                            )}
                                        </Button>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* 2FA já ativo -------------------------------------------- */}
                        {twoFactorEnabled && !isDisabling && (
                            <>
                                <div className="flex items-center justify-between bg-green-50 p-4 rounded-lg">
                                    <div>
                                        <h3 className="font-medium text-green-800">
                                            Autenticação de dois fatores ativada
                                        </h3>
                                        <p className="text-sm text-green-600">
                                            Sua conta está protegida.
                                        </p>
                                    </div>
                                    <Shield className="h-6 w-6 text-green-600" />
                                </div>
                                <Button
                                    variant="outline"
                                    className="w-full text-red-600 border-red-200 hover:bg-red-50"
                                    onClick={() => setIsDisabling(true)}
                                >
                                    Desativar 2FA
                                </Button>
                            </>
                        )}

                        {/* Confirma desativação ------------------------------------ */}
                        {isDisabling && (
                            <div className="space-y-4">
                                <Alert variant="destructive">
                                    <AlertDescription>
                                        Atenção! Desativar a autenticação de dois fatores reduzirá a
                                        segurança da sua conta.
                                    </AlertDescription>
                                </Alert>

                                <Input
                                    value={verificationCode}
                                    onChange={(e) =>
                                        setVerificationCode(
                                            e.target.value.replace(/\D/g, '').slice(0, 6),
                                        )
                                    }
                                    placeholder="Digite o código atual (6 dígitos)"
                                    className="font-mono text-center text-lg"
                                    maxLength={6}
                                />

                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        className="flex-1"
                                        onClick={() => {
                                            setIsDisabling(false);
                                            setVerificationCode('');
                                            setError(null);
                                        }}
                                    >
                                        Cancelar
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        className="flex-1"
                                        onClick={handleDisable2FA}
                                        disabled={verificationCode.length !== 6 || loading}
                                    >
                                        {loading ? (
                                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                        ) : (
                                            'Desativar 2FA'
                                        )}
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Card>

                    {/* --- CARD ALTERAÇÃO DE SENHA -------------------------------- */}
                    <Card className="p-6 space-y-4">
                        <h2 className="text-xl font-medium flex items-center">
                            <Shield className="h-5 w-5 text-indigo-600 mr-2" />
                            Alteração de Senha
                        </h2>
                        <p className="text-gray-500">
                            Altere sua senha periodicamente para manter sua conta segura.
                        </p>

                        <form onSubmit={handleChangePassword} className="space-y-4">
                            <div>
                                <Label htmlFor="currentPassword">Senha Atual</Label>
                                <Input
                                    id="currentPassword"
                                    type="password"
                                    className="mt-1"
                                    placeholder="Digite sua senha atual"
                                    value={senhaAtual}
                                    onChange={(e) => setSenhaAtual(e.target.value)}
                                    required
                                />
                            </div>
                            <div>
                                <Label htmlFor="newPassword">Nova Senha</Label>
                                <Input
                                    id="newPassword"
                                    type="password"
                                    className="mt-1"
                                    placeholder="Digite a nova senha (mínimo 8 caracteres)"
                                    value={novaSenha}
                                    onChange={(e) => setNovaSenha(e.target.value)}
                                    required
                                    minLength={8}
                                />
                            </div>
                            <div>
                                <Label htmlFor="confirmPassword">Confirmar Nova Senha</Label>
                                <Input
                                    id="confirmPassword"
                                    type="password"
                                    className="mt-1"
                                    placeholder="Confirme a nova senha"
                                    value={confirmarSenha}
                                    onChange={(e) => setConfirmarSenha(e.target.value)}
                                    required
                                />
                            </div>

                            <Button 
                                type="submit"
                                className="w-full bg-indigo-600 hover:bg-indigo-700"
                                disabled={loadingPassword}
                            >
                                {loadingPassword ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                        Alterando...
                                    </>
                                ) : (
                                    'Alterar Senha'
                                )}
                            </Button>
                        </form>
                    </Card>
                </div>
            </div>
        </PageTransition>
    );
};

export default ConfigSegurancaPage;
