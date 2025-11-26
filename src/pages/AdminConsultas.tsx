import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { getConsultasDaClinicaPorPeriodo } from '../utils/api';
import { Button } from '@/components/ui/button';
import { Search, ArrowUpDown, Eye } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import ConsultaDetalhesModal from '@/components/agenda/ConsultaDetalhesModal';

interface Consulta {
  id: number;
  cliente_id: number;
  cliente_nome: string;
  medico_id: number;
  medico_nome: string;
  data_hora_inicio: string;
  data_hora_fim: string;
  status: 'confirmado' | 'cancelado' | 'expirado';
  observacoes: string;
  id_horario?: number; // Campo opcional para compatibilidade com o cancelamento
  id_historico?: number; // Campo opcional para compatibilidade com o cancelamento
}

const AdminConsultasPage: React.FC = () => {
  const { user } = useAuthStore();
  const clinicaId = user?.clinica_id;

  const today = new Date().toISOString().split('T')[0];
  const [dataInicio, setDataInicio] = useState(today);
  const [dataFim, setDataFim] = useState(today);

  const [isLoading, setIsLoading] = useState(false);
  const [consultas, setConsultas] = useState<Consulta[]>([]);
  const [filtered, setFiltered] = useState<Consulta[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<keyof Consulta>('cliente_nome');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const [selectedConsulta, setSelectedConsulta] = useState<Consulta | null>(null);
  const [pacienteDados, setPacienteDados] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!clinicaId) return;
    setIsLoading(true);

    const fetchConsultas = async () => {
      try {
        const data = await getConsultasDaClinicaPorPeriodo(clinicaId);
        const consultasTyped = data.map((consulta: any) => ({

          ...consulta,
          status: consulta.status as 'confirmado' | 'cancelado' | 'expirado'
        }));
        setConsultas(consultasTyped);
        setFiltered(consultasTyped);
      } catch (err) {
        console.error(err);
        toast.error('Erro ao carregar consultas');
      } finally {
        setIsLoading(false);
      }
    };

    fetchConsultas();
  }, [clinicaId, dataInicio, dataFim]);

  useEffect(() => {
    if (searchTerm) {
      const filteredList = consultas.filter(c =>
        c.cliente_nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.medico_nome.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFiltered(filteredList);
    } else {
      setFiltered(consultas);
    }
  }, [consultas, searchTerm]);

  const handleSort = (field: keyof Consulta) => {
    const newDirection = sortField === field && sortDirection === 'asc' ? 'desc' : 'asc';
    setSortField(field);
    setSortDirection(newDirection);

    const sorted = [...filtered].sort((a, b) => {
      let valA: any = a[field];
      let valB: any = b[field];

      if (field === 'data_hora_inicio') {
        valA = new Date(a.data_hora_inicio).getTime();
        valB = new Date(b.data_hora_inicio).getTime();
      }

      if (valA < valB) return newDirection === 'asc' ? -1 : 1;
      if (valA > valB) return newDirection === 'asc' ? 1 : -1;
      return 0;
    });

    setFiltered(sorted);
  };

  const openModal = async (consulta: Consulta) => {
    // Adiciona os campos id_horario e id_historico para compatibilidade com o cancelamento
    const consultaComIds = {
      ...consulta,
      id_horario: consulta.id, // Usa o ID da consulta como ID do horário
      id_historico: consulta.id // Usa o ID da consulta como ID do histórico
    };
    
    setSelectedConsulta(consultaComIds);
    setPacienteDados({ nome: consulta.cliente_nome, telefone: '' });
    setModalOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmado':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 dark:border-green-700';
      case 'cancelado':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700';
      case 'expirado':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700';
      default:
        return '';
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-48 mt-2" />
          </div>
          <Skeleton className="h-10 w-64" />
        </div>

        <Card className="shadow-lg border overflow-hidden rounded-xl">
          <CardHeader className="bg-card border-b pb-6">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[25%]"><Skeleton className="h-4 w-20" /></TableHead>
                    <TableHead className="w-[20%]"><Skeleton className="h-4 w-20" /></TableHead>
                    <TableHead className="w-[25%]"><Skeleton className="h-4 w-20" /></TableHead>
                    <TableHead className="w-[15%]"><Skeleton className="h-4 w-20" /></TableHead>
                    <TableHead className="w-[15%]"><Skeleton className="h-4 w-20" /></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array(5).fill(0).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-5 w-[80%]" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-[60%]" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card text-card-foreground p-6 rounded-xl border">
        <div>
          <h1 className="text-3xl font-bold">Consultas Marcadas</h1>
          <p className="text-muted-foreground mt-1">Gerenciamento de todas as consultas</p>
        </div>
        <div className="relative w-full sm:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-indigo-400 h-4 w-4" />
            <Input
              placeholder="Buscar por paciente ou médico..."
              className="pl-9 w-full sm:w-72 border-indigo-200 focus:border-indigo-400 bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      <Card className="shadow-lg border overflow-hidden rounded-xl">
        <CardHeader className="bg-card border-b pb-6">
          <CardTitle>Lista de Consultas</CardTitle>
          <CardDescription>
            Consultas agendadas para todos os médicos da clínica
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead
                    onClick={() => handleSort('cliente_nome')}
                    className="cursor-pointer w-[25%] font-semibold"
                  >
                    <div className="flex items-center">
                      Paciente
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    onClick={() => handleSort('medico_nome')}
                    className="cursor-pointer w-[20%] font-semibold"
                  >
                    <div className="flex items-center">
                      Médico
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    onClick={() => handleSort('data_hora_inicio')}
                    className="cursor-pointer w-[25%] font-semibold"
                  >
                    <div className="flex items-center">
                      Data e Hora
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    onClick={() => handleSort('status')}
                    className="cursor-pointer w-[15%] font-semibold"
                  >
                    <div className="flex items-center justify-center">
                      Status
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right w-[15%] font-semibold">
                    Ações
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length > 0 ? (
                  filtered.map((consulta) => (
                    <TableRow key={consulta.id} className="hover:bg-indigo-50/50 cursor-pointer transition-colors duration-150">
                      <TableCell className="font-medium text-indigo-900">
                        {consulta.cliente_nome}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {consulta.medico_nome}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {new Date(consulta.data_hora_inicio).toLocaleDateString('pt-BR')} - {' '}
                        {new Date(consulta.data_hora_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={getStatusColor(consulta.status)}>
                          {consulta.status === 'confirmado' ? 'Confirmado' :
                            consulta.status === 'cancelado' ? 'Cancelado' :
                              consulta.status === 'expirado' ? 'Expirado' : consulta.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openModal(consulta)}
                          className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-100"
                        >
                          <Eye className="h-4 w-4 mr-1" /> Detalhes
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-10">
                      <p className="text-gray-500 text-lg">Nenhuma consulta encontrada</p>
                      <p className="text-gray-400 text-sm mt-1">Tente usar outros termos na busca</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Detalhes Modal */}
      {selectedConsulta && (
        <ConsultaDetalhesModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          paciente={pacienteDados}
          consulta={selectedConsulta}
          onConsultaCancelada={() => {
            const updatedConsultas = consultas.map(c =>
              c.id === selectedConsulta.id ? { ...c, status: 'cancelado' as const } : c
            );
            setConsultas(updatedConsultas);
            setFiltered(updatedConsultas);
          }}
        />
      )}
    </div>
  );
};

export default AdminConsultasPage;