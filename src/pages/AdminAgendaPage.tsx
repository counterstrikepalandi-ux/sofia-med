import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Search, CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import PageTransition from '../components/PageTransition';
import CalendarSidebar from '../components/agenda/CalendarSidebar';
import ScheduleModal from '../components/agenda/ScheduleModal';
import DayView from '../components/agenda/DayView';
import BlockTimeModal from '../components/agenda/BlockTimeModal';
import DoctorSelector from '../components/agenda/DoctorSelector';
import { useAgenda } from '../hooks/useAgenda';
import { format, addDays, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useAuthStore } from '@/store/useAuthStore';
import { cadastrarCliente } from '../utils/api';
import { useCalendarCollapsed } from '../hooks/useCalendarCollapsed';
import CalendarDrawer from '../components/agenda/CalendarDrawer';

interface TimeSlot {
  id?: number;
  inicio: Date;
  fim: Date;
  disponivel?: boolean;
  paciente?: string;
  isBlocked?: boolean;
}

// Chave para armazenar o ID do médico selecionado no localStorage
const SELECTED_DOCTOR_KEY = 'adminAgenda_selectedDoctor';

const AdminAgendaPage = () => {
  const { user } = useAuthStore();
  const clinicaId = user?.clinica_id;
  
  const isCalendarCollapsed = useCalendarCollapsed();
  const [isCalendarDrawerOpen, setIsCalendarDrawerOpen] = useState(false);

  const [selectedDoctor, setSelectedDoctor] = useState<number | null>(null);

  // Modal de agendamento
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [isScheduling, setIsScheduling] = useState(false);

  // Use o hook useAgenda com o selectedDoctor
  const {
    selectedDate,
    setSelectedDate,
    timeSlots,
    isLoading,
    isBlocking,
    isBlockModalOpen,
    setIsBlockModalOpen,
    selectedBlockDate,
    selectedBlockHour,
    isFullDayBlock,
    isDayFullyBlocked,
    selectedSlotForBlock,
    handleDayBlockClick,
    handleSlotRightClick,
    handleBlockTime,
    handleSlotBlockClick,
    handleSlotUnblockClick,
    fetchAgenda,
    handleScheduleAppointment,
  } = useAgenda(selectedDoctor);

  // Carrega o médico selecionado do localStorage ao iniciar
  useEffect(() => {
    const savedDoctorId = localStorage.getItem(SELECTED_DOCTOR_KEY);
    if (savedDoctorId) {
      setSelectedDoctor(Number(savedDoctorId));
    }
  }, []);

  // Abre modal de agendamento
  const handleOpenScheduleModal = (slot: TimeSlot) => {
    if (!selectedDoctor) {
      toast.info('Selecione um médico antes');
      return;
    }
    if (slot.isBlocked) {
      toast.info('Este horário está bloqueado');
      return;
    }
    if (!slot.disponivel) {
      toast.info('Este horário já está ocupado');
      return;
    }
    setSelectedSlot(slot);
    setIsModalOpen(true);
  };

  // Drawer do calendário
  const openCalendarDrawer = () => setIsCalendarDrawerOpen(true);
  const closeCalendarDrawer = () => setIsCalendarDrawerOpen(false);

  // Navegação de dias
  const handlePreviousDay = () => {
    setSelectedDate(subDays(selectedDate, 1));
  };

  const handleNextDay = () => {
    setSelectedDate(addDays(selectedDate, 1));
  };

  const handleToday = () => {
    setSelectedDate(new Date());
  };

  // Handler para seleção de médico
  const handleSelectDoctor = (doctorId: number) => {
    setSelectedDoctor(doctorId);
    // Salva no localStorage para persistência
    localStorage.setItem(SELECTED_DOCTOR_KEY, doctorId.toString());
  };

  // Recarrega agenda quando selectedDoctor ou selectedDate muda
  useEffect(() => {
    if (selectedDoctor) {
      fetchAgenda(selectedDate);
    }
  }, [selectedDoctor, selectedDate, fetchAgenda]);

  const handleAgendamentoModal = async (
    pacienteId: number,
    slot: TimeSlot,
    diasRet: number,
    observ: string
  ) => {
    if (!selectedDoctor) return;
    setIsScheduling(true);

    try {
      /* grava no banco (função original) */
      await handleScheduleAppointment(
        pacienteId,
        slot,
        diasRet,
        observ
      );

      toast.success('Consulta agendada com sucesso! Atualizando agenda…');

      /* recarrega vagas/bloqueios */
      await fetchAgenda(selectedDate);

      /* avisa todos os DayView para buscarem as novas consultas   */
      window.dispatchEvent(new Event('agendaRefresh'));

      setIsModalOpen(false);
    } catch (err) {
      toast.error((err as Error).message || 'Erro ao agendar consulta');
    } finally {
      setIsScheduling(false);
    }
  };

  return (
    <PageTransition>
      <div className="max-w-[1600px] mx-auto px-2 sm:px-4">
        {/* Header responsivo */}
        <div className="mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 mb-4">
            <div className="text-center md:text-left w-full sm:w-auto">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-gray-100">Agenda</h1>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">Gerenciamento de consultas e horários</p>
            </div>

            {/* Ações do header - mostrar apenas quando calendário está oculto */}
            {isCalendarCollapsed && (
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleToday}
                  className="flex-1 sm:flex-none"
                >
                  Hoje
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={openCalendarDrawer}
                  className="flex-1 sm:flex-none flex items-center gap-2"
                  aria-label="Abrir calendário"
                >
                  <CalendarIcon className="h-4 w-4" />
                  <span className="hidden sm:inline">Calendário</span>
                </Button>
              </div>
            )}
          </div>

          {/* Seletor de Médico */}
          {clinicaId && (
            <div className="mb-4 w-full max-w-xs">
              <DoctorSelector onSelectDoctor={handleSelectDoctor} clinicaId={clinicaId} />
            </div>
          )}
        </div>

        {!selectedDoctor ? (
          <div className="bg-card text-card-foreground p-6 md:p-10 text-center rounded-lg shadow-sm border">
            <p className="text-muted-foreground mb-4">
              {clinicaId ? 'Selecione um médico para visualizar a agenda' : 'Clínica não identificada. Faça login novamente.'}
            </p>
          </div>
        ) : (
          <>
            {/* Layout principal */}
            <div className={`grid grid-cols-1 gap-4 sm:gap-6 ${!isCalendarCollapsed ? 'xl:grid-cols-[320px_1fr]' : ''}`}>
              {/* Calendário fixo (≥1280px) */}
              {!isCalendarCollapsed && (
                <div className="calendar-col">
                  <CalendarSidebar
                    selectedDate={selectedDate}
                    setSelectedDate={setSelectedDate}
                  />
                </div>
              )}

              {/* Agenda */}
              <div className="min-w-0">
                <DayView
                  date={selectedDate}
                  timeSlots={timeSlots}
                  isLoading={isLoading}
                  isDayFullyBlocked={isDayFullyBlocked}
                  onSlotClick={handleOpenScheduleModal}
                  onSlotRightClick={handleSlotRightClick}
                  onDayBlockClick={handleDayBlockClick}
                  onSlotBlockClick={handleSlotBlockClick}
                  onSlotUnblockClick={handleSlotUnblockClick}
                  medicoId={selectedDoctor}
                  excecoes={[]}
                />
              </div>
            </div>

            {/* Drawer do calendário (quando oculto) */}
            {isCalendarCollapsed && (
              <CalendarDrawer
                isOpen={isCalendarDrawerOpen}
                onClose={closeCalendarDrawer}
                selectedDate={selectedDate}
                setSelectedDate={setSelectedDate}
              />
            )}
          </>
        )}

        {/* Modal de Agendamento */}
        <ScheduleModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          selectedDate={selectedDate}
          selectedSlot={selectedSlot}
          isLoading={isScheduling}
          onAgendado={handleAgendamentoModal}
        />

        {/* Modal de Bloqueio */}
        <BlockTimeModal
          isOpen={isBlockModalOpen}
          onClose={() => setIsBlockModalOpen(false)}
          selectedDate={
            selectedBlockDate
              ? selectedBlockDate
              : selectedSlotForBlock
                ? new Date(selectedSlotForBlock.inicio)
                : new Date()
          }
          selectedHour={selectedBlockHour}
          isFullDay={isFullDayBlock}
          onBlock={handleBlockTime}
          isLoading={isBlocking}
        />
      </div>
    </PageTransition>
  );
};

export default AdminAgendaPage;