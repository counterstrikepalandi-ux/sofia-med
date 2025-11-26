
import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { getEncaixes, chamarEncaixe } from '../utils/api';
import { toast } from 'sonner';
import { Clock, Phone, User, Bell } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion } from 'framer-motion';
import PageTransition from '../components/PageTransition';

interface Encaixe {
  id: number;
  paciente: string;
  telefone: string;
  tempoEspera: string;
  chamado: boolean;
}

const EncaixePage = () => {
  const { user } = useAuthStore();
  const medicoId = user?.id;
  
  const [encaixes, setEncaixes] = useState<Encaixe[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [calling, setCalling] = useState<number | null>(null);

  // Fetch encaixes data
  const fetchEncaixes = async () => {
    if (!medicoId) return;
    
    setIsLoading(true);
    
    try {
      const response = await getEncaixes(medicoId);
      
      if (response.data) {
        setEncaixes(response.data);
      }
    } catch (error) {
      console.error('Error fetching encaixes:', error);
      toast.error('Erro ao carregar encaixes');
    } finally {
      setIsLoading(false);
    }
  };

  // Call patient
  const handleCallPatient = async (encaixeId: number) => {
    setCalling(encaixeId);
    
    try {
      await chamarEncaixe(encaixeId);
      
      // Update the local state to reflect the change
      setEncaixes(encaixes.map(encaixe => 
        encaixe.id === encaixeId ? { ...encaixe, chamado: true } : encaixe
      ));
      
      toast.success('Paciente chamado com sucesso!');
    } catch (error) {
      console.error('Error calling patient:', error);
      toast.error('Erro ao chamar paciente');
    } finally {
      setCalling(null);
    }
  };

  // Load data on component mount
  useEffect(() => {
    fetchEncaixes();
    
    // Refresh the list every 30 seconds
    const intervalId = setInterval(fetchEncaixes, 30000);
    
    return () => clearInterval(intervalId);
  }, [medicoId]);

  // Motion variants for animations
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };
  
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <PageTransition>
      <div className="max-w-5xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Encaixes</h1>
          <p className="text-gray-600">Pacientes aguardando encaixe na agenda</p>
        </div>
        
        {isLoading && encaixes.length === 0 ? (
          <div className="text-center py-12">
            <div className="animate-pulse">
              <p className="text-gray-400">Carregando encaixes...</p>
            </div>
          </div>
        ) : encaixes.length === 0 ? (
          <Card className="bg-white subtle-shadow border-0">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="rounded-full bg-sofia-50 p-4 mb-4">
                <Bell className="h-8 w-8 text-sofia-600" />
              </div>
              <h3 className="text-xl font-medium text-gray-800 mb-2">Nenhum encaixe pendente</h3>
              <p className="text-gray-500 text-center max-w-md">
                Não há pacientes aguardando encaixe na sua agenda no momento.
              </p>
            </CardContent>
          </Card>
        ) : (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid gap-4"
          >
            {encaixes.map((encaixe) => (
              <motion.div key={encaixe.id} variants={itemVariants}>
                <Card className="overflow-hidden subtle-shadow border-0 hover:shadow-md transition-all">
                  <CardContent className="p-0">
                    <div className="flex flex-col md:flex-row md:items-center">
                      <div className="flex-1 p-5">
                        <div className="flex flex-col md:flex-row md:items-center gap-4">
                          <div className="rounded-full bg-sofia-50 p-3 md:self-start">
                            <User className="h-6 w-6 text-sofia-600" />
                          </div>
                          
                          <div className="flex-1">
                            <h3 className="text-lg font-medium text-gray-800">{encaixe.paciente}</h3>
                            
                            <div className="flex flex-wrap gap-4 mt-2">
                              <div className="flex items-center text-gray-600">
                                <Phone className="h-4 w-4 mr-1" />
                                <span>{encaixe.telefone}</span>
                              </div>
                              
                              <div className="flex items-center text-gray-600">
                                <Clock className="h-4 w-4 mr-1" />
                                <span>Espera: {encaixe.tempoEspera}</span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="mt-4 md:mt-0 md:self-center">
                            {encaixe.chamado ? (
                              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 py-1">
                                Aguardando comparecimento
                              </Badge>
                            ) : (
                              <Button
                                onClick={() => handleCallPatient(encaixe.id)}
                                disabled={calling === encaixe.id}
                                className="bg-sofia-600 hover:bg-sofia-700"
                              >
                                {calling === encaixe.id ? 'Chamando...' : 'Chamar Paciente'}
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </PageTransition>
  );
};

export default EncaixePage;
