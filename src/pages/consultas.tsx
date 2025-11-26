import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { getClientesAgendados, getConsultasConfirmadasPorMedico, getClientePorId, cancelarConsulta } from '../utils/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Search, ArrowUpDown, Eye } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { addDays, differenceInCalendarDays, isBefore } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';


interface Consulta {
  id_horario: number;
  id_historico: number;
  cliente_id: number;
  cliente_nome: string;
  cliente_telefone: string;
  data_hora_inicio: string;
  data_hora_fim: string;
  status: 'confirmado' | 'cancelado';
  observacoes: string;
  dias_retorno?: number;
  tempoRetorno?: string;
  valorRetorno?: number;
}

const ConsultasPage: React.FC = () => {
  const { user } = useAuthStore();
  const medicoId = user?.id;
  const today = new Date().toISOString().split('T')[0];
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
    if (!medicoId) return;
    setIsLoading(true);

    (async () => {
      try {
        // 1) pega lista de clientes com consultas
        const { data: clients } = await getClientesAgendados(medicoId);

        // 2) para cada cliente, busca as consultas confirmadas desse médico
        const consultasPorCliente = await Promise.all(
          clients.map((cl: any) =>
            getConsultasConfirmadasPorMedico(cl.id, medicoId)
              .then(res => res.data.map((c: any) => ({
                id_horario: c.id,
                id_historico: c.id,          // se precisar do histórico real, adapte aqui
                cliente_id: cl.id,
                cliente_nome: cl.nome,
                cliente_telefone: cl.telefone,
                data_hora_inicio: c.data_hora_inicio,
                data_hora_fim: c.data_hora_fim,
                status: c.status,
                observacoes: c.observacoes,
                dias_retorno: c.dias_retorno
              })))
          )
        );

        // 3) achata tudo num array só
        const all = consultasPorCliente.flat() as Consulta[];

        // 4) aplica sua lógica de cálculo de tempoRetorno
        const consultasComRetorno = all.map(c => {
          // 1) canceladas continuam sem retorno
          if (c.status === 'cancelado') {
            return { ...c, tempoRetorno: 'Sem retorno', valorRetorno: 0 };
          }

          // 2) data de fim da consulta
          const dataFimConsulta = new Date(c.data_hora_fim);

          // 3) dias de retorno vindos do banco
          const diasParaRetorno = typeof c.dias_retorno === 'number'
            ? c.dias_retorno
            : 0;

          // 4) projeta data-limite
          const dataLimite = addDays(dataFimConsulta, diasParaRetorno);

          // 5) decide se já começou a contar:
          const agora = new Date();
          const diasRestantes = isBefore(agora, dataFimConsulta)
            // ainda não foi atendido → mostra o período inteiro
            ? diasParaRetorno
            // já foi atendido → diferença até a data-limite
            : differenceInCalendarDays(dataLimite, agora);

          // 6) formata o texto
          let tempoRetorno: string;
          if (diasRestantes > 1) tempoRetorno = `${diasRestantes} dias`;
          else if (diasRestantes === 1) tempoRetorno = '1 dia';
          else if (diasRestantes === 0) tempoRetorno = 'Hoje';
          else tempoRetorno = 'Expirado';

          return {
            ...c,
            tempoRetorno,
            valorRetorno: diasRestantes
          };
        });

        setConsultas(consultasComRetorno);
        setFiltered(consultasComRetorno);
      } catch (err) {
        console.error(err);
        toast.error('Erro ao carregar consultas');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [medicoId]);


  useEffect(() => {
    if (searchTerm) {
      const filteredList = consultas.filter(c =>
        c.cliente_nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.cliente_telefone.includes(searchTerm)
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
      if (field === 'tempoRetorno') {
        valA = a.valorRetorno ?? -9999;
        valB = b.valorRetorno ?? -9999;
      }

      if (valA < valB) return newDirection === 'asc' ? -1 : 1;
      if (valA > valB) return newDirection === 'asc' ? 1 : -1;
      return 0;
    });

    setFiltered(sorted);
  };


  const openModal = async (c: Consulta) => {
    try {
      const res = await getClientePorId(c.cliente_id);
      setPacienteDados(res.data);
      setSelectedConsulta(c);
      setModalOpen(true);
    } catch {
      toast.error('Erro ao carregar dados do paciente');
    }
  };

  const handleCancel = async () => {
    if (!selectedConsulta) return;
    try {
      await cancelarConsulta({
        id_horario: selectedConsulta.id_horario,
        id_historico: selectedConsulta.id_historico
      });
      toast.success('Consulta cancelada com sucesso');
      setModalOpen(false);
      // Remover a consulta cancelada da lista
      setConsultas(prev => prev.filter(c => c.id_horario !== selectedConsulta.id_horario));
    } catch {
      toast.error('Erro ao cancelar consulta');
    }
  };

  const getStatusColor = (tempoRetorno: string | undefined) => {
    if (!tempoRetorno) return 'default';
    if (tempoRetorno.includes('vencido')) return 'destructive';
    return 'default';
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
                    <TableHead className="w-[30%]"><Skeleton className="h-4 w-20" /></TableHead>
                    <TableHead className="w-[25%]"><Skeleton className="h-4 w-20" /></TableHead>
                    <TableHead className="w-[15%]"><Skeleton className="h-4 w-20" /></TableHead>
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
              placeholder="Buscar paciente..."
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
            Visualize e gerencie todas as consultas agendadas
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead
                    onClick={() => handleSort('cliente_nome')}
                    className="cursor-pointer w-[30%] font-semibold"
                  >
                    <div className="flex items-center">
                      Nome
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
                    <div className="flex items-center">
                      Status
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead
                    onClick={() => handleSort('tempoRetorno')}
                    className="cursor-pointer w-[15%] font-semibold"
                  >
                    <div className="flex items-center">
                      Retorno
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
                  filtered.map((c) => (
                    <TableRow key={c.id_horario} className="hover:bg-indigo-50/50 cursor-pointer transition-colors duration-150">
                      <TableCell className="font-medium text-indigo-900">
                        {c.cliente_nome}
                      </TableCell>
                      <TableCell className="text-gray-700">
                        {new Date(c.data_hora_inicio).toLocaleDateString('pt-BR')} - {' '}
                        {new Date(c.data_hora_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </TableCell>
                      <TableCell>
                        <Badge variant={c.status === 'confirmado' ? 'default' : 'destructive'}
                          className={c.status === 'confirmado'
                            ? 'bg-green-600 text-white dark:bg-green-700 dark:text-green-100'
                            : ''}>
                          {c.status === 'confirmado' ? 'Confirmado' : 'Cancelado'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusColor(c.tempoRetorno)}>
                          {c.tempoRetorno || 'Sem retorno'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openModal(c)}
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
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-indigo-900">
              Detalhes da Consulta
            </DialogTitle>
            <DialogDescription>
              Informações detalhadas sobre a consulta agendada
            </DialogDescription>
          </DialogHeader>

          {pacienteDados && selectedConsulta && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div className="p-4 bg-indigo-50 dark:bg-gray-700 rounded-lg">
                <h3 className="text-sm font-semibold text-indigo-700 dark:text-blue-300 mb-1">Paciente</h3>
                <p className="text-lg">{pacienteDados.nome}</p>
              </div>
              <div className="p-4 bg-indigo-50 dark:bg-gray-700 rounded-lg">
                <h3 className="text-sm font-semibold text-indigo-700 dark:text-blue-300 mb-1">Telefone</h3>
                <p className="text-lg">{pacienteDados.telefone}</p>
              </div>
              <div className="p-4 bg-indigo-50 dark:bg-gray-700 rounded-lg">
                <h3 className="text-sm font-semibold text-indigo-700 dark:text-blue-300 mb-1">Data</h3>
                <p className="text-lg">{new Date(selectedConsulta.data_hora_inicio).toLocaleDateString('pt-BR')}</p>
              </div>
              <div className="p-4 bg-indigo-50 dark:bg-gray-700 rounded-lg">
                <h3 className="text-sm font-semibold text-indigo-700 dark:text-blue-300 mb-1">Horário</h3>
                <p className="text-lg">
                  {new Date(selectedConsulta.data_hora_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} - {' '}
                  {new Date(selectedConsulta.data_hora_fim).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              <div className="p-4 bg-indigo-50 dark:bg-gray-700 rounded-lg">
                <h3 className="text-sm font-semibold text-indigo-700 dark:text-blue-300 mb-1">Status</h3>
                <Badge variant={selectedConsulta.status === 'confirmado' ? 'default' : 'destructive'}
                  className={selectedConsulta.status === 'confirmado'
                    ? 'bg-green-600 text-white dark:bg-green-700 dark:text-green-100'
                    : ''}>
                  {selectedConsulta.status === 'confirmado' ? 'Confirmado' : 'Cancelado'}
                </Badge>
              </div>
              <div className="p-4 bg-indigo-50 dark:bg-gray-700 rounded-lg">
                <h3 className="text-sm font-semibold text-indigo-700 dark:text-blue-300 mb-1">Retorno</h3>
                <Badge variant={getStatusColor(selectedConsulta.tempoRetorno)}>
                  {selectedConsulta.tempoRetorno || 'Sem retorno'}
                </Badge>
              </div>
              <div className="p-4 bg-indigo-50 dark:bg-gray-700 rounded-lg md:col-span-2">
                <h3 className="text-sm font-semibold text-indigo-700 dark:text-blue-300 mb-1">Observações</h3>
                <p className="text-lg">{selectedConsulta.observacoes || 'Sem observações'}</p>
              </div>
            </div>
          )}

          <DialogFooter className="flex justify-end space-x-2 mt-6">
            {selectedConsulta?.status === 'confirmado' && (
              <Button variant="destructive" onClick={handleCancel} className="bg-red-600 hover:bg-red-700">
                Cancelar Consulta
              </Button>
            )}
            <Button onClick={() => setModalOpen(false)} className="bg-indigo-600 hover:bg-indigo-700">
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ConsultasPage;