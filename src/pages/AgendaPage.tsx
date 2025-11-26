import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { toast } from 'sonner';
import { CalendarIcon } from 'lucide-react';
import { Button } from "@/components/ui/button";
import PageTransition from '../components/PageTransition';
import CalendarSidebar from '../components/agenda/CalendarSidebar';
import CalendarDrawer from '../components/agenda/CalendarDrawer';
import DayView from '../components/agenda/DayView';
import ScheduleModal from '../components/agenda/ScheduleModal';
import BlockTimeModal from '../components/agenda/BlockTimeModal';
import { useAgenda } from '../hooks/useAgenda';
import { useCalendarCollapsed } from '../hooks/useCalendarCollapsed';

interface TimeSlot {
  id?: number;
  inicio: Date;
  fim: Date;
  disponivel?: boolean;
  paciente?: string;
  isBlocked?: boolean;
}

const AgendaPage = () => {
  const { user } = useAuthStore();
  const medicoId = user?.id;

  const isCalendarCollapsed = useCalendarCollapsed();
  const [isCalendarDrawerOpen, setIsCalendarDrawerOpen] = useState(false);

  // Modal de agendamento
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [isScheduling, setIsScheduling] = useState(false);

  // Hook principal de agenda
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
    selectedSlotForBlock,
    isDayFullyBlocked,
    handleDayBlockClick,
    handleSlotBlockClick,
    handleSlotUnblockClick,
    handleSlotRightClick,
    handleBlockTime,
    handleScheduleAppointment,
    fetchAgenda,
    excecoes, // <== ADICIONADO AQUI
  } = useAgenda(medicoId);

  // Abre modal de agendamento
  const handleOpenScheduleModal = (slot: TimeSlot) => {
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



  const handleToday = () => {
    setSelectedDate(new Date());
  };

  const openCalendarDrawer = () => {
    setIsCalendarDrawerOpen(true);
  };


  // Salva a consulta vinda do <ScheduleModal>
  const handleAgendamentoModal = async (
    pacienteId: number,
    slot: TimeSlot,
    diasRet: number,
    observ: string
  ) => {
    if (!medicoId) return;
    setIsScheduling(true);

    try {
      await handleScheduleAppointment(pacienteId, slot, diasRet, observ);

      toast.success('Consulta agendada com sucesso! Atualizando agenda…');

      await fetchAgenda(selectedDate);          // recarrega slots do dia
      window.dispatchEvent(new Event('agendaRefresh')); // sincroniza outras telas
      setIsModalOpen(false);                    // fecha o modal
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
        </div>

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
              excecoes={excecoes}
              onSlotClick={handleOpenScheduleModal}
              onSlotRightClick={handleSlotRightClick}
              onDayBlockClick={handleDayBlockClick}
              onSlotBlockClick={handleSlotBlockClick}
              onSlotUnblockClick={handleSlotUnblockClick}
              medicoId={medicoId}
            />
          </div>
        </div>

        {/* Drawer do calendário (quando oculto) */}
        {isCalendarCollapsed && (
          <CalendarDrawer
            isOpen={isCalendarDrawerOpen}
            onClose={() => setIsCalendarDrawerOpen(false)}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
          />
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
          selectedDate={selectedBlockDate ? selectedBlockDate
            : selectedSlotForBlock
              ? new Date(selectedSlotForBlock.inicio)
              : new Date()}
          selectedHour={selectedBlockHour}
          isFullDay={isFullDayBlock}
          onBlock={handleBlockTime}
          isLoading={isBlocking}
        />
      </div>
    </PageTransition>
  );
};

export default AgendaPage;
