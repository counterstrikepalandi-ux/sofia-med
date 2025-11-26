import { useState, useCallback, useEffect } from 'react';

import {
  getAgendaDisponiveis, bloquearHorario, marcarConsulta, desbloquearHorario, getBloqueiosDoDia, deletarBloqueio,
  adicionarExcecaoTrabalho, getExcecoesTrabalho, removerExcecaoTrabalho, getConfigAgendaMedico, getConsultasDoDia
} from '@/utils/api';

import { format, addDays, startOfWeek, isSameDay } from 'date-fns';
import { toast } from 'sonner';


const atualizarExcecoesEEAgenda = async (
  medicoId: number,
  dia: Date,
  setExcecoes: React.Dispatch<React.SetStateAction<string[]>>,
  fetchAgenda: (date: Date) => Promise<void>
) => {
  try {
    // Atualiza a lista de exceções
    const { data: lista } = await getExcecoesTrabalho(medicoId);
    setExcecoes(lista);

    // Garante que a agenda seja atualizada com as novas exceções
    setTimeout(() => fetchAgenda(dia), 0);
  } catch (error) {
    console.error('Erro ao atualizar exceções e agenda:', error);
    toast.error('Erro ao atualizar exceções e agenda');
  }
};

interface TimeSlot {
  id?: number;
  inicio: Date;
  fim: Date;
  disponivel?: boolean;
  paciente?: string;
  isBlocked?: boolean;
  day?: number;
}

// Converte Date local para ISO sem shift de timezone
const localDateToISOString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
};

export const useAgenda = (medicoId: number | null) => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isBlocking, setIsBlocking] = useState(false);

  // Modal de bloqueio
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [selectedBlockDate, setSelectedBlockDate] = useState<Date | null>(null);
  const [selectedBlockHour, setSelectedBlockHour] = useState<number>();
  const [isFullDayBlock, setIsFullDayBlock] = useState(false);
  const [selectedSlotForBlock, setSelectedSlotForBlock] = useState<TimeSlot | null>(null);

  // Dias de exceção (desbloqueados) e estado de “dia todo bloqueado”
  const [excecoes, setExcecoes] = useState<string[]>([]);
  const [isDayFullyBlocked, setIsDayFullyBlocked] = useState(false);
  const [bloqueiosRaw, setBloqueiosRaw] = useState<any[]>([]);



  // Carrega as exceções quando muda de médico (silencia 404)
  useEffect(() => {
    if (!medicoId) return;

    const carregarExcecoes = async () => {
      try {
        const res = await getExcecoesTrabalho(medicoId);
        setExcecoes(res.data);
      } catch (err) {
        console.error('Erro ao carregar exceções:', err);
        toast.error('Erro ao carregar exceções');
      }
    };

    carregarExcecoes();
  }, [medicoId]);


  useEffect(() => {
    if (!medicoId || !selectedDate) return;

    const checkDayFullyBlocked = async () => {
      try {
        const formattedDate = format(selectedDate, 'yyyy-MM-dd');
        const desbloqueadoPorExcecao = excecoes.includes(formattedDate);
        const agendaRes = await getAgendaDisponiveis(medicoId, formattedDate);
        const todosBloqueados = agendaRes.data.every((slot: any) => slot.isBlocked);

        setIsDayFullyBlocked(!desbloqueadoPorExcecao && todosBloqueados);
      } catch (error) {
        console.error('Erro ao verificar se o dia está totalmente bloqueado:', error);
      }
    };


    checkDayFullyBlocked();
  }, [medicoId, selectedDate, excecoes]);

  // ──────────────────────────────────────────────────────────────────────────
  // 1) Fetch agenda (vagas + bloqueios)
  // ──────────────────────────────────────────────────────────────────────────
  const fetchAgenda = useCallback(async (date: Date) => {
    if (!medicoId) return;
    setIsLoading(true);

    try {
      const formattedDate = format(date, 'yyyy-MM-dd');

      // vagas + bloqueios manuais em paralelo
      const [agendaRes, bloqueiosRes] = await Promise.all([
        getAgendaDisponiveis(medicoId, formattedDate),
        getBloqueiosDoDia(medicoId, formattedDate)
      ]);
      const bloqueios = Array.isArray(bloqueiosRes.data) ? bloqueiosRes.data : [];
      setBloqueiosRaw(bloqueios);

      // 2) Mapeia vagas usando a flag 'disponivel' do backend
      const slotsDisponiveis: TimeSlot[] = agendaRes.data.map((slot: any) => {
        const inicio = new Date(slot.inicio);
        const fim = new Date(slot.fim);
        
        // Backend já informa se está disponível ou bloqueado
        const isBlocked = !slot.disponivel;
        
        // Se bloqueado, procura o ID do bloqueio para operações futuras
        let bloqueioId = null;
        if (isBlocked) {
          const found = bloqueios.find((b: any) => {
            const bloqInicio = new Date(b.data_hora_inicio);
            const bloqFim = new Date(b.data_hora_fim);
            return inicio >= bloqInicio && fim <= bloqFim;
          });
          bloqueioId = found?.id;
        }
        
        return {
          inicio,
          fim,
          disponivel: slot.disponivel,
          isBlocked,
          id: bloqueioId
        };
      });

      // 3) Gera extras (bloqueios que não coincidem com vaga)
      const extrasRaw = bloqueios.map((b: any) => {
        const inicio = new Date(b.data_hora_inicio);
        const fim = new Date(b.data_hora_fim);
        const exists = slotsDisponiveis.some(s =>
          s.inicio.getTime() === inicio.getTime() &&
          s.fim.getTime() === fim.getTime()
        );
        return exists
          ? null
          : { inicio, fim, disponivel: false, isBlocked: true, id: b.id } as TimeSlot;
      });

      // → Aqui eliminamos o erro TS: usamos filter(...) as TimeSlot[]
      const extras = (extrasRaw.filter(s => s !== null)) as TimeSlot[];

      // 4) Junta vagas + extras, ordena e marca horários passados
      const todos = [...slotsDisponiveis, ...extras].sort((a, b) =>
        a.inicio.getTime() - b.inicio.getTime()
      );
      const now = new Date();
      const hoje = new Date(); hoje.setHours(0, 0, 0, 0);

      const slotsComBloqueioDinamico = todos.map(s => {
        const mesmoDia = s.inicio.toDateString() === now.toDateString();
        const horarioPassou = mesmoDia && s.inicio <= now;
        const diaPassado = s.inicio < hoje;
        const isPassado = diaPassado || horarioPassou;
        return {
          ...s,
          disponivel: s.disponivel && !isPassado,
          isBlocked: s.isBlocked || isPassado
        };
      });

      setTimeSlots(slotsComBloqueioDinamico);

      // 5) Estado do botão Bloquear/Desbloquear Dia
      const desbloqueadoPorExcecao = excecoes.includes(formattedDate);
      setIsDayFullyBlocked(!desbloqueadoPorExcecao && slotsDisponiveis.length === 0);

    } catch (err) {
      console.error('Error fetching agenda:', err);
      toast.error('Erro ao carregar a agenda');
    } finally {
      setIsLoading(false);
    }
  }, [medicoId, excecoes]);

  // ──────────────────────────────────────────────────────────────────────────
  // 2) Agendar consulta
  // ──────────────────────────────────────────────────────────────────────────
  const handleScheduleAppointment = useCallback(
    async (
      pacienteId: number,
      slot: TimeSlot,
      diasRet: number,
      observ: string
    ) => {
      if (!medicoId) return;

      await marcarConsulta({
        medico_id: medicoId,
        cliente_id: pacienteId,
        data_hora_inicio: localDateToISOString(slot.inicio),
        data_hora_fim: localDateToISOString(slot.fim),
        dias_retorno: diasRet,
        observacoes: observ,
      });

      /* 1️⃣ atualiza a grade de vagas/bloqueios */
      await fetchAgenda(selectedDate);

      /* 2️⃣ avisa todos os <DayView> para recarregar as consultas confirmadas */
      window.dispatchEvent(new Event('agendaRefresh'));

      return true;                // mantém interface do Modal inalterada
    },
    [medicoId, fetchAgenda, selectedDate]
  );

  // ──────────────────────────────────────────────────────────────────────────
  // 3) Bloquear horário (slot / hora / dia inteiro)
  // ──────────────────────────────────────────────────────────────────────────
  const handleBlockTime = useCallback(async (motivo: string, tipo: string) => {
    if (!medicoId || (!selectedBlockDate && !selectedSlotForBlock)) return;
    setIsBlocking(true);
    try {
      if (selectedSlotForBlock) {
        // bloqueio pontual
        const inicio = selectedSlotForBlock.inicio;
        const fim = selectedSlotForBlock.fim;
        await bloquearHorario({
          medico_id: medicoId,
          data_hora_inicio: localDateToISOString(inicio),
          data_hora_fim: localDateToISOString(fim),
          motivo,
          tipo
        });
        toast.success(`Horário ${format(inicio, 'HH:mm')} bloqueado!`);

      } else if (isFullDayBlock && selectedBlockDate) {
        // dia inteiro
        const startDate = new Date(selectedBlockDate); startDate.setHours(0, 0, 0, 0);
        const endDate = new Date(selectedBlockDate); endDate.setHours(23, 59, 59, 0);
        await bloquearHorario({
          medico_id: medicoId,
          data_hora_inicio: localDateToISOString(startDate),
          data_hora_fim: localDateToISOString(endDate),
          motivo,
          tipo
        });
        toast.success('Dia bloqueado com sucesso!');

      } else if (selectedBlockHour !== undefined && selectedBlockDate) {
        // hora específica
        const startDate = new Date(selectedBlockDate); startDate.setHours(selectedBlockHour, 0, 0, 0);
        const endDate = new Date(selectedBlockDate); endDate.setHours(selectedBlockHour + 1, 0, 0, 0);
        await bloquearHorario({
          medico_id: medicoId,
          data_hora_inicio: localDateToISOString(startDate),
          data_hora_fim: localDateToISOString(endDate),
          motivo,
          tipo
        });
        toast.success('Horário bloqueado com sucesso!');
      }

      setIsBlockModalOpen(false);
      setSelectedSlotForBlock(null);
      setSelectedBlockDate(null);
      setSelectedBlockHour(undefined);

      await fetchAgenda(selectedDate);

    } catch (err) {
      console.error('Error blocking time:', err);
      toast.error('Erro ao bloquear horário');
    } finally {
      setIsBlocking(false);
    }
  }, [
    medicoId,
    selectedBlockDate,
    selectedSlotForBlock,
    selectedBlockHour,
    isFullDayBlock,
    fetchAgenda,
    selectedDate
  ]);

  // ──────────────────────────────────────────────────────────────────────────
  // 4) Bloquear faixa horária
  // ──────────────────────────────────────────────────────────────────────────
  const handleBlockTimeRange = useCallback(async (
    startTime: string,
    endTime: string,
    repeatDaily: boolean,
    motivo: string = "Bloqueio de faixa horária",
    tipo: string = "outro"
  ) => {
    if (!medicoId) return;
    setIsBlocking(true);
    try {
      const [h1, m1] = startTime.split(':').map(Number);
      const [h2, m2] = endTime.split(':').map(Number);

      if (repeatDaily) {
        const weekStart = startOfWeek(selectedDate, { weekStartsOn: 0 });
        const promessas: Promise<any>[] = [];
        for (let i = 0; i < 7; i++) {
          const d = addDays(weekStart, i);
          const startDate = new Date(d); startDate.setHours(h1, m1, 0, 0);
          const endDate = new Date(d); endDate.setHours(h2, m2, 0, 0);
          promessas.push(bloquearHorario({
            medico_id: medicoId,
            data_hora_inicio: localDateToISOString(startDate),
            data_hora_fim: localDateToISOString(endDate),
            motivo,
            tipo
          }));
        }
        await Promise.all(promessas);
        toast.success('Horários bloqueados!');

      } else {
        const startDate = new Date(selectedDate); startDate.setHours(h1, m1, 0, 0);
        const endDate = new Date(selectedDate); endDate.setHours(h2, m2, 0, 0);
        await bloquearHorario({
          medico_id: medicoId,
          data_hora_inicio: localDateToISOString(startDate),
          data_hora_fim: localDateToISOString(endDate),
          motivo,
          tipo
        });
        toast.success('Horário bloqueado!');
      }

      await fetchAgenda(selectedDate);

    } catch (err) {
      console.error('Error blocking time range:', err);
      toast.error('Erro ao bloquear horários');
    } finally {
      setIsBlocking(false);
    }
  }, [medicoId, selectedDate, fetchAgenda]);

  // ──────────────────────────────────────────────────────────────────────────
  // 5) Bloquear finais de semana
  // ──────────────────────────────────────────────────────────────────────────
  const handleBlockWeekends = useCallback(async (
    sundaysOnly: boolean = false,
    motivo: string = sundaysOnly ? "Bloqueio de domingos" : "Bloqueio de fim de semana",
    tipo: string = "folga"
  ) => {
    if (!medicoId) return;
    setIsBlocking(true);
    try {
      const weekStart = startOfWeek(selectedDate, { weekStartsOn: 0 });
      const promessas: Promise<any>[] = [];
      for (let i = 0; i < 7; i++) {
        const d = addDays(weekStart, i);
        const dow = d.getDay();
        if ((sundaysOnly && dow === 0) || (!sundaysOnly && (dow === 0 || dow === 6))) {
          const startDate = new Date(d); startDate.setHours(0, 0, 0, 0);
          const endDate = new Date(d); endDate.setHours(23, 59, 59, 0);
          promessas.push(bloquearHorario({
            medico_id: medicoId,
            data_hora_inicio: localDateToISOString(startDate),
            data_hora_fim: localDateToISOString(endDate),
            motivo,
            tipo
          }));
        }
      }
      await Promise.all(promessas);
      toast.success(
        sundaysOnly
          ? 'Domingos bloqueados!'
          : 'Finais de semana bloqueados!'
      );
      await fetchAgenda(selectedDate);

    } catch (err) {
      console.error('Error blocking weekends:', err);
      toast.error('Erro ao bloquear fim de semana');
    } finally {
      setIsBlocking(false);
    }
  }, [medicoId, selectedDate, fetchAgenda]);

  // ──────────────────────────────────────────────────────────────────────────
  // 6) Desbloquear slot individual
  // ──────────────────────────────────────────────────────────────────────────
  const handleSlotUnblockClick = useCallback(async (slot: TimeSlot) => {
    if (!medicoId) return;
    try {
      if (slot.id) {
        await deletarBloqueio(slot.id);
      } else {
        await desbloquearHorario({
          medico_id: medicoId,
          data_hora_inicio: localDateToISOString(slot.inicio),
          data_hora_fim: localDateToISOString(slot.fim)
        });
      }
      toast.success('Horário desbloqueado com sucesso!');
      await fetchAgenda(selectedDate);

    } catch (err) {
      console.error('Error unblocking slot:', err);
      toast.error('Erro ao desbloquear horário');
    }
  }, [medicoId, fetchAgenda, selectedDate]);

  // ──────────────────────────────────────────────────────────────────────────
  // 7) Toggle “Bloquear/Desbloquear Dia” (exceção)
  // ──────────────────────────────────────────────────────────────────────────

  // useAgenda.tsx (parte do hook useAgenda)
  const handleDayBlockClick = useCallback(async (date: Date) => {
    if (!medicoId) return;

    const diaStr = format(date, 'yyyy-MM-dd');
    const dow = date.getDay();
    const diasSemana = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
    const nomeDia = diasSemana[dow];

    // 1) Busca a configuração atual do dia
    const { data: config } = await getConfigAgendaMedico(medicoId);
    const trabalhaHoje = Number(config[nomeDia]) === 1;
    const estaNaExcecao = excecoes.includes(diaStr);

    // 2) Se é folga (config=0), toggla exceção
    if (!trabalhaHoje) {
      if (estaNaExcecao) {
        await removerExcecaoTrabalho(medicoId, diaStr);
        toast.success(`Dia ${diaStr} voltou a ser folga`);
      } else {
        await adicionarExcecaoTrabalho({ medico_id: medicoId, data: diaStr });
        toast.success(`Dia ${diaStr} agora é dia de trabalho`);
      }
      await atualizarExcecoesEEAgenda(medicoId, date, setExcecoes, fetchAgenda);
      return;
    }

    // 3) Se é dia de trabalho (config=1), trata bloqueio full-day
    //    – procura em bloqueiosRaw por um entry que cubra o dia inteiro
    const fullDay = bloqueiosRaw.find(b => {
      const ini = new Date(b.data_hora_inicio);
      const fim = new Date(b.data_hora_fim);
      return ini.getHours() === 0 && fim.getHours() >= 23;
    });

    if (fullDay) {
      // já existe full-day → remove
      await deletarBloqueio(fullDay.id);
      toast.success(`Dia ${diaStr} desbloqueado com sucesso`);
    } else {
      // ainda não existe → cria bloqueio das 00:00 às 23:59
      const inicio = new Date(date); inicio.setHours(0, 0, 0, 0);
      const fim = new Date(date); fim.setHours(23, 59, 59, 0);
      
      await bloquearHorario({
        medico_id: medicoId,
        data_hora_inicio: localDateToISOString(inicio),
        data_hora_fim: localDateToISOString(fim),
        motivo: 'Bloqueio de dia inteiro',
        tipo: 'outro'
      });
      
      toast.success(`Dia ${diaStr} bloqueado manualmente`);
    }

    // 4) Recarrega exceções e agenda
    await atualizarExcecoesEEAgenda(medicoId, date, setExcecoes, fetchAgenda);
  }, [medicoId, excecoes, bloqueiosRaw, fetchAgenda]);


  // ──────────────────────────────────────────────────────────────────────────
  // 8) Clique direito abre modal de bloqueio de slot
  // ──────────────────────────────────────────────────────────────────────────
  const handleSlotRightClick = useCallback((slot: TimeSlot, e: React.MouseEvent) => {
    e.preventDefault();
    if (!slot.disponivel) {
      toast.info('Este horário já está ocupado');
      return;
    }
    setSelectedBlockDate(new Date(slot.inicio));
    setSelectedBlockHour(new Date(slot.inicio).getHours());
    setIsFullDayBlock(false);
    setSelectedSlotForBlock(null);
    setIsBlockModalOpen(true);
  }, []);

  // ──────────────────────────────────────────────────────────────────────────
  // 9) Clique no ícone bloqueia slot
  // ──────────────────────────────────────────────────────────────────────────
  const handleSlotBlockClick = useCallback((slot: TimeSlot) => {
    if (!slot.disponivel) {
      toast.info('Este horário não pode ser bloqueado');
      return;
    }
    setSelectedSlotForBlock(slot);
    setSelectedBlockDate(null);
    setSelectedBlockHour(undefined);
    setIsFullDayBlock(false);
    setIsBlockModalOpen(true);
  }, []);

  // Carrega agenda sempre que mudar médico ou data
  useEffect(() => {
    if (!medicoId) return;
    fetchAgenda(selectedDate);
  }, [medicoId, selectedDate, fetchAgenda]);

  useEffect(() => {
    const onAgendaRefresh = () => fetchAgenda(selectedDate);
    window.addEventListener('agendaRefresh', onAgendaRefresh);
    return () => window.removeEventListener('agendaRefresh', onAgendaRefresh);
  }, [fetchAgenda, selectedDate]);

  return {
    excecoes,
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
  };
};
