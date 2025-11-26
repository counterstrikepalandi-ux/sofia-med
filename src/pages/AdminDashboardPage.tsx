import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { format, parseISO, startOfMonth, endOfDay } from 'date-fns';
import { pt } from 'date-fns/locale';
import { 
  CalendarClock, 
  Users, 
  UserPlus, 
  X, 
  ChevronRight, 
  Calendar,
  Clock,
  CheckCheck
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from '../store/useAuthStore';
import PageTransition from '../components/PageTransition';
import { 
  getMedicosAtivosHoje, 
  getConsultasDaClinicaPorPeriodo, 
  getConsultasCanceladasDaClinicaPorPeriodo,
  getPacientesNovosPorPeriodo 
} from '../utils/api';
import DateRangePicker from '@/components/DateRangePicker';
import { StatsCard } from '@/components/StatsCard';

const AdminDashboardPage = () => {
  const { user } = useAuthStore();
  const clinicaId = user?.clinica_id;

  // Estado para controle do período de datas
  const [dateRange, setDateRange] = useState({
    startDate: startOfMonth(new Date()),
    endDate: endOfDay(new Date()),
  });

  // Formata as datas para o formato que a API espera
  const formattedStartDate = useMemo(() => 
    format(dateRange.startDate, 'yyyy-MM-dd'),
    [dateRange.startDate]
  );
  
  const formattedEndDate = useMemo(() => 
    format(dateRange.endDate, 'yyyy-MM-dd'),
    [dateRange.endDate]
  );

  // Query para buscar médicos ativos hoje
  const { 
    data: medicosAtivos, 
    isLoading: isLoadingMedicos,
    error: medicosError
  } = useQuery({
    queryKey: ['medicosAtivos', clinicaId],
    queryFn: () => clinicaId ? getMedicosAtivosHoje(clinicaId) : Promise.resolve([]),
    enabled: !!clinicaId,
  });

  // Query para buscar consultas realizadas no período
  const { 
    data: consultasRealizadas, 
    isLoading: isLoadingConsultas,
    error: consultasError
  } = useQuery({
    queryKey: ['consultasRealizadas', clinicaId, formattedStartDate, formattedEndDate],
    queryFn: () => clinicaId 
      ? getConsultasDaClinicaPorPeriodo(clinicaId, formattedStartDate, formattedEndDate) 
      : Promise.resolve([]),
    enabled: !!clinicaId,
  });

  // Query para buscar consultas canceladas no período
  const { 
    data: consultasCanceladas, 
    isLoading: isLoadingCanceladas,
    error: canceladasError
  } = useQuery({
    queryKey: ['consultasCanceladas', clinicaId, formattedStartDate, formattedEndDate],
    queryFn: () => clinicaId 
      ? getConsultasCanceladasDaClinicaPorPeriodo(clinicaId, formattedStartDate, formattedEndDate) 
      : Promise.resolve([]),
    enabled: !!clinicaId,
  });

  // Query para buscar pacientes novos no período
  const { 
    data: pacientesNovos, 
    isLoading: isLoadingPacientes,
    error: pacientesError
  } = useQuery({
    queryKey: ['pacientesNovos', clinicaId, formattedStartDate, formattedEndDate],
    queryFn: () => clinicaId 
      ? getPacientesNovosPorPeriodo(clinicaId, formattedStartDate, formattedEndDate) 
      : Promise.resolve({ total_pacientes_novos: 0 }),
    enabled: !!clinicaId,
  });

  // Trata erros das queries
  useEffect(() => {
    if (medicosError) {
      toast.error('Erro ao carregar médicos ativos');
    }
    if (consultasError) {
      toast.error('Erro ao carregar consultas realizadas');
    }
    if (canceladasError) {
      toast.error('Erro ao carregar consultas canceladas');
    }
    if (pacientesError) {
      toast.error('Erro ao carregar pacientes novos');
    }
  }, [medicosError, consultasError, canceladasError, pacientesError]);

  // Handler para mudança no período de datas
  const handleDateRangeChange = (startDate: Date, endDate: Date) => {
    setDateRange({ startDate, endDate });
  };

  // Consultas do dia atual
  const consultasHoje = useMemo(() => {
    if (!consultasRealizadas) return [];
    const hoje = format(new Date(), 'yyyy-MM-dd');
    
    return consultasRealizadas.filter((consulta: any) => {
      const dataConsulta = consulta.data_hora_inicio.split('T')[0];
      return dataConsulta === hoje;
    });
  }, [consultasRealizadas]);

  // Estatísticas
  const totalConsultas = Array.isArray(consultasRealizadas) ? consultasRealizadas.length : 0;
  const totalCanceladas = Array.isArray(consultasCanceladas) ? consultasCanceladas.length : 0;
  const totalPacientesNovos = pacientesNovos?.total_pacientes_novos || 0;

  // Taxa de cancelamento
  const taxaCancelamento = totalConsultas + totalCanceladas > 0
    ? ((totalCanceladas / (totalConsultas + totalCanceladas)) * 100).toFixed(1)
    : '0';

  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
            <p className="text-gray-600">Bem-vindo(a), {user?.nome}</p>
          </div>
          <DateRangePicker onRangeChange={handleDateRangeChange} />
        </div>
        
        {/* Cards de estatísticas */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <StatsCard 
            icon={CheckCheck}
            title="Consultas realizadas"
            value={totalConsultas}
            description={`No período selecionado`}
            iconClassName="bg-green-600"
          />
          
          <StatsCard 
            icon={X}
            title="Consultas canceladas"
            value={totalCanceladas}
            description={`Taxa de ${taxaCancelamento}% de cancelamento`}
            iconClassName="bg-red-600"
          />
          
          <StatsCard 
            icon={Clock}
            title="Agendamentos"
            value={totalConsultas + totalCanceladas}
            description={`${consultasHoje.length} consultas hoje`}
            iconClassName="bg-blue-600"
          />
          
          <StatsCard 
            icon={UserPlus}
            title="Pacientes novos"
            value={totalPacientesNovos}
            description="No período selecionado"
            iconClassName="bg-amber-600"
          />
        </div>
        
        {/* Cards informativos */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Médicos Ativos Hoje */}
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="mr-2 h-5 w-5 text-blue-600" />
                Médicos Ativos Hoje
              </CardTitle>
              <CardDescription>Lista de médicos atendendo hoje</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {isLoadingMedicos ? (
                  <>
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </>
                ) : medicosAtivos && medicosAtivos.length > 0 ? (
                  medicosAtivos.map((medico: any) => (
                    <div key={medico.id} className="flex items-center justify-between p-3 border rounded-md bg-white hover:bg-gray-50 transition-colors">
                      <div>
                        <h3 className="font-medium text-gray-900">{medico.nome}</h3>
                        <p className="text-sm text-gray-500">{medico.especialidade || 'Especialidade não informada'}</p>
                      </div>
                      <div className="text-right">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Ativo
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 text-gray-500">
                    <Calendar className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                    <p>Nenhum médico ativo hoje</p>
                  </div>
                )}
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="ghost" className="ml-auto text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                Ver todos <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
          
          {/* Consultas Hoje */}
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center">
                <CalendarClock className="mr-2 h-5 w-5 text-blue-600" />
                Consultas Hoje
              </CardTitle>
              <CardDescription>Agenda do dia</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {isLoadingConsultas ? (
                  <>
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </>
                ) : consultasHoje && consultasHoje.length > 0 ? (
                  consultasHoje.map((consulta: any) => (
                    <div key={consulta.id} className="flex items-center justify-between p-3 border rounded-md bg-white hover:bg-gray-50 transition-colors">
                      <div className="flex items-center">
                        <div className="bg-blue-100 text-blue-800 font-medium px-3 py-1 rounded-md mr-3">
                          {format(parseISO(consulta.data_hora_inicio), 'HH:mm')}
                        </div>
                        <div>
                          <h3 className="font-medium text-gray-900">{consulta.cliente_nome}</h3>
                          <p className="text-xs text-gray-500">Consulta</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-sm text-gray-700">{consulta.medico_nome}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 text-gray-500">
                    <CalendarClock className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                    <p>Nenhuma consulta agendada para hoje</p>
                  </div>
                )}
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="ghost" className="ml-auto text-blue-600 hover:text-blue-700 hover:bg-blue-50" onClick={() => window.location.href = '/admin/consultas'}>
                Ver agenda completa <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
};

export default AdminDashboardPage;