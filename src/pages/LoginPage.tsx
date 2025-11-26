import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { login, verifyTwoFactorCode } from '../utils/api';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Lock, Mail, Shield, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import TwoFactorVerificationForm from './TwoFactorVerificationForm';

// FORÇA modo claro IMEDIATAMENTE (antes do React renderizar)
if (typeof document !== 'undefined') {
  document.documentElement.classList.remove('dark');
}

const imagemAgenda = '/imagemAgenda1.png';
const imagemIA = '/imagemIA2.png';
const imagemPainel = '/imagemPainel3.png';
const imagemSeguranca = '/imagemSegurança4.png';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [trustDevice, setTrustDevice] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [requireTwoFactor, setRequireTwoFactor] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const { setUser, user } = useAuthStore();
  const navigate = useNavigate();

  const images = [imagemAgenda, imagemIA, imagemPainel, imagemSeguranca];

  // ✅ Redireciona se já estiver logado
  useEffect(() => {
    if (user) {
      console.log('Usuário já autenticado, redirecionando...');
      navigate('/medico/agenda', { replace: true });
    }
  }, [user, navigate]);

  // FORÇA modo claro na página de login
  useEffect(() => {
    // Remove a classe 'dark' do HTML
    document.documentElement.classList.remove('dark');
    
    // Cleanup: não adiciona de volta, pois o tema é gerenciado pelo ThemeProvider
    return () => {
      // Não faz nada no cleanup - o tema será restaurado quando sair da página
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prevIndex) => (prevIndex + 1) % images.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [images.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !senha) {
      toast.error('Por favor, preencha todos os campos');
      return;
    }

    setIsLoading(true);

    try {
      const response = await login(email, senha, trustDevice);

      // Verifica se é necessário autenticação de dois fatores
      if (response.requireTwoFactor) {
        setRequireTwoFactor(true);
        setTempToken(response.tempToken);
        toast.info('É necessário verificar o código do autenticador');
        setIsLoading(false);
        return;
      }

      // Login normal bem-sucedido
      handleLoginSuccess(response);
    } catch (error) {
      console.error('Login error:', error);
      toast.error('Falha no login. Verifique suas credenciais.');
      setIsLoading(false);
    }
  };

  // Função para lidar com a verificação bem-sucedida do 2FA
  const handleTwoFactorSuccess = (userData: any) => {
    console.log('Verificação 2FA bem-sucedida:', userData);
    toast.success('Verificação de dois fatores concluída com sucesso!');
    handleLoginSuccess(userData);
    setRequireTwoFactor(false);
    setTempToken('');
  };

  // Função para cancelar o fluxo de 2FA
  const handleTwoFactorCancel = () => {
    setRequireTwoFactor(false);
    setTempToken('');
    setSenha('');
  };

  // Função comum para processar login bem-sucedido
  const handleLoginSuccess = (userData: any) => {
    setUser({
      id: userData.id,
      nome: userData.nome,
      tipo: userData.tipo as 'medico' | 'admin',
      token: userData.token || null,
      clinica_id: userData.clinica_id,
    });

    if (userData.tipo === 'medico') {
      navigate('/medico/agenda');
    } else {
      navigate('/admin/dashboard');
    }

    toast.success('Login realizado com sucesso!');
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };



  return (
    <div className="min-h-screen bg-gradient-to-br from-sofia-100 to-white flex flex-col md:flex-row items-center justify-center p-8 gap-8 light-mode-only">

      {/* Imagens (ocultas em telas menores) */}
      <div className="hidden md:flex w-1/2 flex-col items-center">
        <div className="relative w-full max-w-2xl h-[600px] overflow-hidden">
          {images.map((img, index) => (
            <img
              key={index}
              src={img}
              alt={`Imagem ${index + 1}`}
              className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-500 ${activeIndex === index ? 'opacity-100' : 'opacity-0'
                }`}
            />
          ))}
        </div>
        <div className="flex mt-4 gap-2">
          {images.map((_, index) => (
            <div
              key={index}
              onClick={() => setActiveIndex(index)}
              className={`relative w-2.5 h-2.5 rounded-full cursor-pointer transition-all duration-300 ${activeIndex === index ? 'bg-gray-800' : 'bg-gray-400'
                }`}
              style={{
                transform: activeIndex === index ? 'scale(1.3)' : 'scale(1)',
                transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            />
          ))}
        </div>
      </div>

      {/* Formulário de Login ou Verificação 2FA */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.2 }}
          >
            <h1 className="text-4xl font-bold text-sofia-800 mb-2">Sofia-Med</h1>
            <p className="text-gray-600">Sistema de Agendamento Médico</p>
          </motion.div>
        </div>

        {requireTwoFactor ? (
          <TwoFactorVerificationForm
            tempToken={tempToken}
            onSuccess={handleTwoFactorSuccess}
            onCancel={handleTwoFactorCancel}
          />
        ) : (
          <Card className="w-full shadow-lg border-0 subtle-shadow overflow-hidden">
            <CardHeader className="bg-white pb-6">
              <CardTitle className="text-center text-2xl font-semibold text-gray-800">
                Acesso ao Sistema
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                      <Mail className="h-5 w-5 text-gray-400" />
                    </div>
                    <Input
                      type="email"
                      placeholder="Email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                      <Lock className="h-5 w-5 text-gray-400" />
                    </div>
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Senha"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      className="pl-10 pr-10"
                      required
                    />
                    <div
                      className="absolute inset-y-0 right-0 flex items-center pr-3 cursor-pointer"
                      onClick={togglePasswordVisibility}
                    >
                      {showPassword ? <EyeOff className="h-5 w-5 text-gray-400" /> : <Eye className="h-5 w-5 text-gray-400" />}
                    </div>
                  </div>
                </div>

                {/* Checkbox para confiar no dispositivo */}
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="trustDevice"
                    checked={trustDevice}
                    onChange={(e) => setTrustDevice(e.target.checked)}
                    className="w-4 h-4 text-sofia-600 border-gray-300 rounded focus:ring-sofia-500"
                  />
                  <label htmlFor="trustDevice" className="text-sm text-gray-600 cursor-pointer">
                    Confiar neste dispositivo
                  </label>
                </div>

                <Button type="submit" className="w-full bg-sofia-600 hover:bg-sofia-700" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Entrando...
                    </>
                  ) : 'Entrar'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="text-center mt-6 text-gray-500 text-sm">
          © {new Date().getFullYear()}{" "}
          <a
            href="https://croma.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-500 hover:text-gray-700 underline transition-all duration-200"
          >
            CromaDev
          </a>{" "}
          - Todos os Direitos Reservados
        </div>
      </motion.div>
    </div>
  );
};

export default LoginPage;