import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { getClientesPorClinica, getClientePorId, getConsultasConfirmadasPorMedico, getHistoricoConsultas, getConsultasCanceladasOuExpiradas } from '../utils/api';
import { toast } from 'sonner';
import { Search, ArrowUpDown, ChevronLeft, ChevronRight, Eye, UserPlus } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import PageTransition from '../components/PageTransition';
import CadastroClienteModal from '../components/clientes/CadastroClienteModal';

interface Cliente {
  id: number;
  nome: string;
  telefone: string;
  email?: string;
  endereco?: string;
  cidade?: string;
  estado?: string;
  idade?: number;
  genero?: string;
  consultasConfirmadas?: any[];
  consultasPassadas?: any[];
  consultasCanceladas?: any[];
}

const ClientesPage = () => {
  const [showModal, setShowModal] = useState(false);
  const [showCadastroModal, setShowCadastroModal] = useState(false);
  const [clienteSelecionado, setClienteSelecionado] = useState<Cliente | null>(null);
  const { user } = useAuthStore();
  const clinicaId = user?.clinica_id;
  const medicoId = user?.id;

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [filteredClientes, setFilteredClientes] = useState<Cliente[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const rowsPerPage = 10;

  const [sortField, setSortField] = useState<keyof Cliente>('nome');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const fetchClientes = async () => {
    if (!clinicaId) return;
    setIsLoading(true);
    try {
      const response = await getClientesPorClinica(clinicaId);
      setClientes(response.data);
      setFilteredClientes(response.data);
      setTotalPages(Math.ceil(response.data.length / rowsPerPage));
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
      toast.error('Erro ao carregar clientes');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerInformacoes = async (cliente: Cliente) => {
    setLoadingDetails(true);
    try {
      // pega dados do paciente
      const resCliente = await getClientePorId(cliente.id);

      // consultas ativas (horarios_marcados)
      const resConfirmadas = await getConsultasConfirmadasPorMedico(cliente.id, medicoId);

      // histórico completo (historico_consultas)
      const resHistorico = await getHistoricoConsultas(cliente.id);

      // filtra só as do médico logado
      const consultasPassadas = resHistorico.data.filter((h: any) =>
        h.medico_id === medicoId && h.status === 'confirmado'
      );

      // consultas canceladas ou expiradas
      const resCanceladas = await getConsultasCanceladasOuExpiradas(cliente.id, null, clinicaId);

      setClienteSelecionado({
        ...resCliente.data,
        consultasConfirmadas: resConfirmadas.data,
        consultasPassadas,
        consultasCanceladas: resCanceladas.data
      });
      setShowModal(true);
    } catch (error) {
      console.error('Erro ao buscar dados do paciente:', error);
      toast.error('Erro ao buscar informações');
    } finally {
      setLoadingDetails(false);
    }
  };

  useEffect(() => {
    if (searchQuery) {
      const filtered = clientes.filter(
        cliente =>
          cliente.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
          cliente.telefone.includes(searchQuery)
      );
      setFilteredClientes(filtered);
      setTotalPages(Math.ceil(filtered.length / rowsPerPage));
      setCurrentPage(1);
    } else {
      setFilteredClientes(clientes);
      setTotalPages(Math.ceil(clientes.length / rowsPerPage));
    }
  }, [searchQuery, clientes]);

  useEffect(() => {
    fetchClientes();
  }, [clinicaId]);

  const handleSort = (field: keyof Cliente) => {
    const newDirection = sortField === field && sortDirection === 'asc' ? 'desc' : 'asc';
    setSortField(field);
    setSortDirection(newDirection);

    const sorted = [...filteredClientes].sort((a, b) => {
      const valA = a[field];
      const valB = b[field];

      if (valA < valB) return newDirection === 'asc' ? -1 : 1;
      if (valA > valB) return newDirection === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredClientes(sorted);
  };

  const getCurrentPageData = () => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    return filteredClientes.slice(startIndex, endIndex);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmado':
        return <Badge className="bg-green-600 text-white dark:bg-green-700 dark:text-green-100">Confirmado</Badge>;
      case 'cancelado':
        return <Badge variant="destructive">Cancelado</Badge>;
      case 'expirado':
        return <Badge variant="outline" className="border-amber-300 text-amber-700 bg-amber-50 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700">Expirado</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <PageTransition>
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card text-card-foreground p-6 rounded-xl border">
          <div>
            <h1 className="text-3xl font-bold">Clientes</h1>
            <p className="text-muted-foreground mt-1">Gerenciamento de todos os pacientes</p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-indigo-400 h-4 w-4" />
              <Input
                placeholder="Buscar por nome ou telefone..."
                className="pl-9 w-full border-indigo-200 focus:border-indigo-400 bg-white"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button 
              onClick={() => setShowCadastroModal(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1"
            >
              <UserPlus size={16} />
              <span className="hidden sm:inline">Novo Paciente</span>
            </Button>
          </div>
        </div>

        <Card className="shadow-lg border overflow-hidden rounded-xl">
          <CardHeader className="bg-card border-b pb-6">
            <CardTitle>Lista de Pacientes</CardTitle>
            <CardDescription>
              Visualize e gerencie todos os pacientes da clínica
            </CardDescription>
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead onClick={() => handleSort('nome')} className="cursor-pointer w-[40%] font-semibold">
                      <div className="flex items-center">
                        Nome
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                      </div>
                    </TableHead>
                    <TableHead className="w-[30%] font-semibold">Telefone</TableHead>
                    <TableHead className="w-[30%] font-semibold">Email</TableHead>
                    <TableHead className="text-right w-[10%] font-semibold">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array(5).fill(0).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton className="h-6 w-[250px]" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-[120px]" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-[180px]" /></TableCell>
                        <TableCell><Skeleton className="h-6 w-[120px] ml-auto" /></TableCell>
                      </TableRow>
                    ))
                  ) : getCurrentPageData().length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-10">
                        <p className="text-gray-500 text-lg">Nenhum cliente encontrado</p>
                        <p className="text-gray-400 text-sm mt-1">Tente usar outros termos na busca</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    getCurrentPageData().map((cliente) => (
                      <TableRow key={cliente.id} className="hover:bg-indigo-50/50 cursor-pointer transition-colors duration-150">
                        <TableCell className="font-medium text-indigo-900">{cliente.nome}</TableCell>
                        <TableCell className="text-gray-700">{cliente.telefone}</TableCell>
                        <TableCell className="text-gray-700">{cliente.email || "-"}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleVerInformacoes(cliente)}
                            className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-100"
                          >
                            <Eye className="h-4 w-4 mr-1" /> Detalhes
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {filteredClientes.length > 0 && (
              <div className="flex justify-between items-center px-6 py-4 border-t bg-gray-50">
                <div className="text-sm text-gray-600">
                  Mostrando <span className="font-medium">{Math.min((currentPage - 1) * rowsPerPage + 1, filteredClientes.length)}</span> a <span className="font-medium">{Math.min(currentPage * rowsPerPage, filteredClientes.length)}</span> de <span className="font-medium">{filteredClientes.length}</span> clientes
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="border-indigo-200 text-indigo-700 dark:text-blue-300 hover:bg-indigo-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <div className="text-sm text-indigo-700 dark:text-blue-300 font-medium px-2">
                    Página {currentPage} de {totalPages}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="border-indigo-200 text-indigo-700 dark:text-blue-300 hover:bg-indigo-50"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <CadastroClienteModal 
        isOpen={showCadastroModal}
        onClose={() => setShowCadastroModal(false)}
        onClienteCadastrado={(novoCliente) => {
          setClientes(prev => [...prev, novoCliente]);
          setFilteredClientes(prev => [...prev, novoCliente]);
          toast.success("Paciente cadastrado com sucesso!");
        }}
      />

      {showModal && clienteSelecionado && (
        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold dark:text-gray-100">
                {clienteSelecionado.nome}
              </DialogTitle>
              <DialogDescription>
                Informações detalhadas do paciente
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div className="p-4 bg-indigo-50 dark:bg-gray-700 rounded-lg">
                <h3 className="text-sm font-semibold text-indigo-700 dark:text-blue-300 mb-1">Telefone</h3>
                <p className="text-lg">{clienteSelecionado.telefone}</p>
              </div>
              <div className="p-4 bg-indigo-50 dark:bg-gray-700 rounded-lg">
                <h3 className="text-sm font-semibold text-indigo-700 dark:text-blue-300 mb-1">Email</h3>
                <p className="text-lg">{clienteSelecionado.email || 'Não informado'}</p>
              </div>
              <div className="p-4 bg-indigo-50 dark:bg-gray-700 rounded-lg md:col-span-2">
                <h3 className="text-sm font-semibold text-indigo-700 dark:text-blue-300 mb-1">Endereço</h3>
                <p className="text-lg">
                  {clienteSelecionado.endereco ?
                    `${clienteSelecionado.endereco}, ${clienteSelecionado.cidade || ''} - ${clienteSelecionado.estado || ''}` :
                    'Não informado'}
                </p>
              </div>
            </div>

            <Tabs defaultValue="consultas" className="mt-6">
              <TabsList className="w-full bg-indigo-100 dark:bg-gray-800">
                <TabsTrigger value="consultas" className="flex-1 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:text-indigo-900 dark:data-[state=active]:text-gray-100">Consultas Confirmadas</TabsTrigger>
                <TabsTrigger value="canceladas" className="flex-1 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:text-indigo-900 dark:data-[state=active]:text-gray-100">Consultas Canceladas/Expiradas</TabsTrigger>
                <TabsTrigger value="info" className="flex-1 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:text-indigo-900 dark:data-[state=active]:text-gray-100">Informações Adicionais</TabsTrigger>
              </TabsList>

              <TabsContent value="consultas" className="mt-4 focus-visible:outline-none focus-visible:ring-0">
                {loadingDetails ? (
                  <div className="space-y-3">
                    {Array(2).fill(0).map((_, i) => (
                      <Card key={i} className="overflow-hidden">
                        <CardHeader className="py-3">
                          <Skeleton className="h-5 w-1/3" />
                        </CardHeader>
                        <CardContent className="py-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-full" />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : clienteSelecionado.consultasConfirmadas?.length > 0 ? (
                  <div className="space-y-3">
                    {clienteSelecionado.consultasConfirmadas.map((c: any) => (
                      <Card key={c.id} className="overflow-hidden">
                        <CardHeader className="bg-card border-b dark:border-gray-700 py-3">
                          <div className="flex justify-between items-center">
                            <CardTitle className="text-base">
                              {new Date(c.data_hora_inicio).toLocaleDateString('pt-BR')}
                            </CardTitle>
                            {getStatusBadge('confirmado')}
                          </div>
                        </CardHeader>
                        <CardContent className="py-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                            <div>
                              <p className="text-gray-500">Médico</p>
                              <p className="font-medium">{c.medico_nome}</p>
                            </div>
                            <div>
                              <p className="text-gray-500">Especialidade</p>
                              <p className="font-medium">{c.especialidade}</p>
                            </div>
                            <div className="sm:col-span-2">
                              <p className="text-gray-500">Horário</p>
                              <p className="font-medium">
                                {new Date(c.data_hora_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} - {' '}
                                {new Date(c.data_hora_fim).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            {c.observacoes && (
                              <div className="sm:col-span-2">
                                <p className="text-gray-500">Observações</p>
                                <p className="font-medium">{c.observacoes}</p>
                              </div>
                            )}
                            {c.dias_retorno !== null && (
                              <div className="sm:col-span-2">
                                <p className="text-gray-500">Retorno</p>
                                <p className="font-medium">{c.dias_retorno} dias</p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-gray-50 rounded-lg">
                    <p className="text-gray-500 font-medium">Nenhuma consulta marcada</p>
                    <p className="text-gray-400 text-sm mt-1">O paciente não possui consultas agendadas</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="canceladas" className="mt-4 focus-visible:outline-none focus-visible:ring-0">
                {loadingDetails ? (
                  <div className="space-y-3">
                    {Array(2).fill(0).map((_, i) => (
                      <Card key={i} className="overflow-hidden">
                        <CardHeader className="py-3">
                          <Skeleton className="h-5 w-1/3" />
                        </CardHeader>
                        <CardContent className="py-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-full" />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : clienteSelecionado.consultasCanceladas?.length > 0 ? (
                  <div className="space-y-3">
                    {clienteSelecionado.consultasCanceladas.map((c: any) => (
                      <Card key={c.id} className="overflow-hidden">
                        <CardHeader className="bg-card border-b dark:border-gray-700 py-3">
                          <div className="flex justify-between items-center">
                            <CardTitle className="text-base">
                              {new Date(c.data_hora_inicio).toLocaleDateString('pt-BR')}
                            </CardTitle>
                            {getStatusBadge(c.status)}
                          </div>
                        </CardHeader>
                        <CardContent className="py-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                            <div>
                              <p className="text-gray-500">Médico</p>
                              <p className="font-medium">{c.medico_nome}</p>
                            </div>
                            <div className="sm:col-span-2">
                              <p className="text-gray-500">Horário</p>
                              <p className="font-medium">
                                {new Date(c.data_hora_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} - {' '}
                                {new Date(c.data_hora_fim).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            {c.observacoes && (
                              <div className="sm:col-span-2">
                                <p className="text-gray-500">Observações</p>
                                <p className="font-medium">{c.observacoes}</p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-gray-50 rounded-lg">
                    <p className="text-gray-500 font-medium">Nenhuma consulta cancelada ou expirada</p>
                    <p className="text-gray-400 text-sm mt-1">O paciente não possui histórico de cancelamentos</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="info" className="mt-4 focus-visible:outline-none focus-visible:ring-0">
                {loadingDetails ? (
                  <div className="space-y-3">
                    {Array(2).fill(0).map((_, i) => (
                      <Card key={i} className="overflow-hidden">
                        <CardHeader className="py-3">
                          <Skeleton className="h-5 w-1/3" />
                        </CardHeader>
                        <CardContent className="py-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-full" />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : clienteSelecionado.consultasPassadas?.length > 0 ? (
                  <div className="space-y-3">
                    {clienteSelecionado.consultasPassadas.map((c: any) => (
                      <Card key={c.id} className="overflow-hidden">
                        <CardHeader className="bg-card border-b dark:border-gray-700 py-3">
                          <div className="flex justify-between items-center">
                            <CardTitle className="text-base">
                              {new Date(c.data_hora_inicio).toLocaleDateString('pt-BR')}
                            </CardTitle>
                            <Badge variant="default" className="bg-blue-100 text-blue-800">Realizada</Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="py-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                            <div>
                              <p className="text-gray-500">Horário</p>
                              <p className="font-medium">
                                {new Date(c.data_hora_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} –{' '}
                                {new Date(c.data_hora_fim).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            {c.observacoes && (
                              <div className="sm:col-span-2">
                                <p className="text-gray-500">Observações</p>
                                <p className="font-medium">{c.observacoes}</p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-gray-50 rounded-lg">
                    <p className="text-gray-500 font-medium">Nenhuma consulta anterior</p>
                    <p className="text-gray-400 text-sm mt-1">O paciente não possui histórico de consultas</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>

            <DialogFooter className="mt-6">
              <Button onClick={() => setShowModal(false)} className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700">
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </PageTransition>
  );
};

export default ClientesPage;