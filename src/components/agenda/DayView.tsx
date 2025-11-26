import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LockIcon, LockOpenIcon, CalendarPlusIcon, TriangleAlert } from 'lucide-react';
import { getConfigAgendaMedico, getExcecoesTrabalho } from '@/utils/api';
import { getConsultasDoDia, getClientePorId, getHistoricoDoDia, cancelarConsulta, } from '@/utils/api';
import ConsultaDetalhesModal from './ConsultaDetalhesModal';
import ConfirmationModal from './ConfirmationModal';
import { toast } from "sonner";

interface TimeSlot {
  id?: number;
  inicio: Date;
  fim: Date;
  disponivel?: boolean;
  paciente?: string;
  isBlocked?: boolean;
  cliente?: any;
  dadosConsulta?: any;
}

interface DayViewProps {
  date: Date;
  timeSlots: TimeSlot[];
  isLoading: boolean;
  isDayFullyBlocked?: boolean;
  onSlotClick: (slot: TimeSlot) => void;
  onSlotRightClick: (slot: TimeSlot, e: React.MouseEvent) => void;
  onDayBlockClick: (date: Date) => void;
  onSlotBlockClick: (slot: TimeSlot) => void;
  onSlotUnblockClick: (slot: TimeSlot) => void;
  medicoId: number;
  excecoes: string[];
}


const DayView = ({
  date,
  timeSlots,
  isLoading,
  isDayFullyBlocked = false,
  onSlotClick,
  onSlotRightClick,
  onDayBlockClick,
  onSlotBlockClick,
  onSlotUnblockClick,
  medicoId
}: DayViewProps) => {
  const [selectedConsulta, setSelectedConsulta] = useState<any | null>(null);
  const [selectedPaciente, setSelectedPaciente] = useState<any | null>(null);
  const [isConsultaModalOpen, setIsConsultaModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [consultasDoDia, setConsultasDoDia] = useState<any[]>([]);
  const [confirmModalMessage, setConfirmModalMessage] = useState<React.ReactNode>("");
  const [configAgenda, setConfigAgenda] = useState<any>(null);
  const [horariosMarcados, setHorariosMarcados] = useState<any[]>([]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isPastDay = date < today;
  const [excecoes, setExcecoes] = useState<string[]>([]);



  // Função para carregar consultas do dia
  const carregarConsultas = async () => {
    try {
      const formattedDate = format(date, 'yyyy-MM-dd');
      const resConsultas = await getConsultasDoDia(medicoId, formattedDate);

      // Filtra para incluir apenas as consultas não canceladas
      const detalhesCompletos = await Promise.all(
        resConsultas.data
          .filter((slot: any) => slot.status !== "cancelado") // Ignora consultas canceladas
          .map(async (slot: any) => {
            const cliente = await getClientePorId(slot.cliente_id);
            const isPassado = new Date(slot.data_hora_fim) < new Date();

            return {
              inicio: new Date(slot.data_hora_inicio),
              fim: new Date(slot.data_hora_fim),
              disponivel: false,
              paciente: `${cliente.data.nome} - ${slot.status} - ${slot.observacoes || ''}`,
              isBlocked: isPassado,
              dadosConsulta: slot,
              cliente: cliente.data
            };
          })
      );

      // Atualiza os horários marcados (exibição na agenda)
      setHorariosMarcados(detalhesCompletos);
      setConsultasDoDia(detalhesCompletos);
    } catch (err) {
      console.error("Erro ao carregar horários marcados:", err);
    }
  };

  // carrega exceções
  useEffect(() => {
    if (!medicoId) return;
    getExcecoesTrabalho(medicoId)
      .then(res => setExcecoes(res.data))
      .catch(err => console.error('Erro ao carregar exceções:', err));
  }, [medicoId, date]);


  // ** carrega configuração de dias de trabalho **
  useEffect(() => {
    if (!medicoId) return;
    getConfigAgendaMedico(medicoId)
      .then(res => setConfigAgenda(res.data))
      .catch(err => console.error('Erro ao carregar configAgenda:', err));
  }, [medicoId]);


  const cancelarTodasConsultasDoDia = async (medicoId: number, data: Date) => {
    try {
      const formattedDate = data.toISOString().split("T")[0];

      console.log("📅 [FRONT] Iniciando cancelamento de todas as consultas do dia:", formattedDate);

      // Busca todas as consultas confirmadas para o dia
      const res = await getConsultasDoDia(medicoId, formattedDate);
      const consultas = res.data;

      if (consultas.length === 0) {
        console.log("⚠️ [FRONT] Nenhuma consulta confirmada encontrada para o dia", formattedDate);
        return;
      }

      // Cria o payload para cancelamento em massa
      const idsParaCancelar = consultas.map((consulta: any) => ({
        id_horario: consulta.id_horario,
        id_historico: consulta.id_historico,
      }));

      console.log("🗑️ [FRONT] IDs para cancelamento:", idsParaCancelar);

      // Faz o cancelamento (mesma rota)
      const response = await cancelarConsulta(idsParaCancelar);

      console.log("✅ [FRONT] Resposta do servidor:", response.data);
      console.log("✅ [FRONT] Todas as consultas do dia foram canceladas com sucesso");
    } catch (error) {
      console.error("❌ [FRONT] Erro ao cancelar todas as consultas do dia:", error);
    }
  };

  // Efeito para carregar consultas quando a data ou médico mudar
  useEffect(() => {
    if (medicoId) {
      carregarConsultas();
    }
  }, [medicoId, date]);


  useEffect(() => {
    // Cria uma função de callback que referencia a versão atual de carregarConsultas
    const onAgendaRefresh = () => {
      console.log('Evento agendaRefresh recebido, recarregando consultas...');
      // Limpa os horários marcados antes de recarregar para evitar duplicação
      setHorariosMarcados([]);
      setTimeout(() => carregarConsultas(), 100); // Pequeno delay para garantir que o estado foi atualizado
    };
    
    // Adiciona o listener de evento
    window.addEventListener('agendaRefresh', onAgendaRefresh);
    
    // Remove o listener quando o componente for desmontado
    return () => window.removeEventListener('agendaRefresh', onAgendaRefresh);
  }, [date, medicoId]); // Dependências atualizadas


  const hours = Array.from({ length: 24 }, (_, i) => i);

  const getSlotsByHour = (hour: number) => {
    const hourString = hour.toString().padStart(2, '0');

    // 1) Filtra apenas os timeSlots que não coincidem com nenhuma consulta
    const slots = timeSlots.filter(slot => {
      const slotHour = new Date(slot.inicio).getHours().toString().padStart(2, '0');
      const isSameHour = slotHour === hourString;
      // Verifica se o slot está DENTRO de alguma consulta marcada
      const hasConsulta = horariosMarcados.some(
        consulta => {
          const slotInicio = slot.inicio.getTime();
          const slotFim = slot.fim.getTime();
          const consultaInicio = consulta.inicio.getTime();
          const consultaFim = consulta.fim.getTime();
          // Slot está dentro da consulta se seu início é >= consulta.inicio E seu fim é <= consulta.fim
          return slotInicio >= consultaInicio && slotFim <= consultaFim;
        }
      );
      return isSameHour && !hasConsulta;
    });

    // 2) Todas as consultas marcadas nesta hora
    const markedSlots = horariosMarcados.filter(consulta => {
      const slotHour = consulta.inicio.getHours().toString().padStart(2, '0');
      return slotHour === hourString;
    });

    // 3) Se nenhum slot livre nem consulta, gera o vazio (podendo estar bloqueado)
    if (slots.length === 0 && markedSlots.length === 0) {
      return [generateEmptySlot(date, hour)];
    }

    // 4) Junta consultas primeiro, depois os slots livres, aplica isBlocked correto e ordena
    return [...markedSlots, ...slots]
      .map(slot => ({
        ...slot,
        // mantém consults desbloqueadas; para os demais, respeita isDayFullyBlocked/isPastDay
        isBlocked: slot.paciente
          ? false
          : (slot.isBlocked || isDayFullyBlocked || isPastDay)
      }))
      .sort((a, b) => a.inicio.getTime() - b.inicio.getTime());
  };


  const handleDayBlockClick = () => {
    if (consultasDoDia.length > 0) {
      setConfirmModalTitle("Bloquear Dia");
      setConfirmModalMessage(`Existem ${consultasDoDia.length} consultas marcadas para este dia. Tem certeza que deseja bloqueá-lo?`);
      setIsConfirmModalOpen(true);
    } else {
      onDayBlockClick(date); // Bloqueia o dia diretamente se não houver consultas
    }
  };

  const [confirmModalTitle, setConfirmModalTitle] = useState<string | JSX.Element>("");

  // ↓↓↓ aqui começa o generateEmptySlot ↓↓↓
  const generateEmptySlot = (day: Date, hour: number): TimeSlot => {
    const inicio = new Date(day);
    inicio.setHours(hour, 0, 0, 0);

    const fim = new Date(day);
    fim.setHours(hour, 30, 0, 0);

    // enquanto carrega config, mantemos bloqueado
    if (!configAgenda) {
      return { inicio, fim, disponivel: false, isBlocked: true };
    }

    const dias = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
    const diaNome = dias[inicio.getDay()];


    const formattedDay = format(day, 'yyyy-MM-dd');
    const isException = excecoes.includes(formattedDay);
    const trabalhaConfig = Number(configAgenda[diaNome]) === 1;
    const trabalha = trabalhaConfig || isException || !isDayFullyBlocked;


    if (!trabalha) {
      return { inicio, fim, disponivel: false, isBlocked: true };
    }

    const entradaHora = parseInt(configAgenda.horario_entrada.split(':')[0], 10);
    const saidaHora = parseInt(configAgenda.horario_saida.split(':')[0], 10);
    const almocoInicioHora = parseInt(configAgenda.almoco_inicio.split(':')[0], 10);
    const almocoFimHora = parseInt(configAgenda.almoco_fim.split(':')[0], 10);

    const isWorkingHour = hour >= entradaHora && hour < saidaHora;
    const isLunchHour = hour >= almocoInicioHora && hour < almocoFimHora;
    const disponivel = isWorkingHour && !isLunchHour;

    return { inicio, fim, disponivel, isBlocked: !disponivel };
  };
  // ↑↑↑ aqui termina o generateEmptySlot ↑↑↑

  const formatHour = (hour: number) => {
    return `${hour}:00`;
  };

  return (
    <Card className="subtle-shadow border-0 h-full overflow-auto dark:bg-[#1E2533] dark:border-[#2E3646]">
      <div className="bg-sofia-50 dark:bg-[#171c28] p-3 sticky top-0 z-10 flex justify-between items-center border-b border-gray-200 dark:border-[#2E3646]">
        <div className="text-center font-medium text-gray-900 dark:text-gray-100">
          {format(date, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
        </div>
        <Button
          variant="outline"
          size="sm"
          className={`flex items-center gap-2 ${isDayFullyBlocked ? 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/60' : 'dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 dark:hover:bg-gray-750'}`}
          onClick={async () => {
            if (isDayFullyBlocked) {
              // Desbloqueia diretamente
              await onDayBlockClick(date);
              carregarConsultas();
            } else {
              if (consultasDoDia.length > 0) {
                // Prepara a lista de consultas para exibir no modal
                const listaConsultas = (
                  <>
                    <ul className="mt-2 pl-4 list-disc text-left">
                      {consultasDoDia.map((consulta, index) => (
                        <li key={index}>
                          {consulta.cliente.nome} às {format(new Date(consulta.inicio), 'HH:mm')}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4">
                      Deseja realmente bloquear este dia? Ao confirmar, todas as consultas serão desmarcadas.
                    </p>
                  </>
                );

                setConfirmModalTitle(
                  <>
                    <div className="flex items-center gap-2">
                      <TriangleAlert className="w-6 h-6 text-yellow-600" />
                      <span>Confirmação de Bloqueio do Dia</span>
                    </div>
                  </>
                );

                setConfirmModalMessage(listaConsultas);
                setIsConfirmModalOpen(true);
              } else {
                // Bloqueia diretamente se não houver consultas
                await onDayBlockClick(date);
                carregarConsultas();
              }
            }
          }}
        >
          {isDayFullyBlocked ? (
            <>
              <LockOpenIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Desbloquear Dia</span>
            </>
          ) : (
            <>
              <LockIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Bloquear Dia</span>
            </>
          )}
        </Button>

        <ConfirmationModal
          isOpen={isConfirmModalOpen}
          onClose={() => setIsConfirmModalOpen(false)}
          title={confirmModalTitle}
          message={confirmModalMessage}
          onConfirm={async () => {
            try {
              console.log("🗓️ [FRONT] Tentando cancelar todas as consultas do dia:", date);

              await cancelarTodasConsultasDoDia(medicoId, date);

              console.log("✅ [FRONT] Cancelamento do dia confirmado, bloqueando o dia...");

              await onDayBlockClick(date);

              console.log("✅ [FRONT] Dia bloqueado com sucesso.");

              setIsConfirmModalOpen(false);
              carregarConsultas();
              toast.success('Dia bloqueado e consultas canceladas com sucesso!');

            } catch (error) {
              console.error("❌ [FRONT] Erro ao cancelar e bloquear o dia:", error);
              toast.error("Erro ao cancelar e bloquear o dia");
            }
          }}
        />

      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-500">Carregando horários...</p>
        </div>
      ) : (
        <div className={`divide-y max-h-[calc(100vh-200px)] overflow-y-auto ${isDayFullyBlocked || isPastDay ? 'bg-red-50 dark:bg-red-950/20' : ''}`}>
          {hours.map(hour => (
            <div key={hour} className="py-2 hover:bg-gray-50 dark:hover:bg-gray-800/50">
              <div className="flex">
                <div className="w-16 text-right pr-4 pt-2 text-gray-500 dark:text-gray-400 font-medium">
                  {formatHour(hour)}
                </div>
                <div className="flex-1 min-h-[60px] border-l border-gray-200 dark:border-gray-700 pl-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {getSlotsByHour(hour).map((slot, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          // Impede clique em horários bloqueados
                          if (slot.isBlocked && !slot.cliente) {
                            toast.info('Este horário está bloqueado');
                            return;
                          }
                          
                          if (slot.cliente) {
                            setSelectedConsulta(slot.dadosConsulta);
                            setSelectedPaciente(slot.cliente);
                            setIsConsultaModalOpen(true);
                          } else {
                            onSlotClick(slot);
                          }
                        }}

                        onContextMenu={(e) => {
                          e.preventDefault();
                          // Impede menu de contexto em horários bloqueados
                          if (slot.isBlocked && !slot.cliente) {
                            toast.info('Este horário está bloqueado');
                            return;
                          }
                          onSlotRightClick(slot, e);
                        }}
                        className={`
                          p-2 sm:p-3 rounded-lg text-xs sm:text-sm border transition-all min-h-[var(--touch-target)]
                          ${slot.isBlocked
                            ? 'bg-red-50 border-red-300 cursor-not-allowed dark:bg-red-950/40 dark:border-red-800/60 dark:text-red-200'
                            : slot.disponivel === false
                              ? 'bg-blue-100 border-blue-300 hover:bg-blue-200 cursor-pointer shadow-sm dark:bg-blue-950/40 dark:border-blue-800/60 dark:hover:bg-blue-900/50 dark:text-blue-100'
                              : 'bg-white hover:bg-sofia-50 border-gray-200 hover:border-sofia-300 cursor-pointer shadow-sm hover:shadow-md dark:bg-gray-800 dark:border-gray-700 dark:hover:bg-gray-750 dark:hover:border-sofia-600 dark:text-gray-100'
                          }
                        `}
                      >
                        <div className="font-medium flex justify-between items-center">
                          <span>
                            {format(new Date(slot.inicio), 'HH:mm')} - {format(new Date(slot.fim), 'HH:mm')}
                          </span>
                          <div className="flex gap-1">
                            {slot.isBlocked ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSlotUnblockClick(slot);
                                }}
                                className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 p-1 min-w-[var(--touch-target)] min-h-[var(--touch-target)] flex items-center justify-center"
                                title="Desbloquear"
                                aria-label="Desbloquear horário"
                              >
                                <LockOpenIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                              </button>
                            ) : (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSlotBlockClick(slot);
                                  }}
                                  className="text-gray-500 hover:text-red-700 dark:text-gray-400 dark:hover:text-red-400 p-1 hidden sm:flex items-center justify-center"
                                  title="Bloquear"
                                  aria-label="Bloquear horário"
                                >
                                  <LockIcon className="h-4 w-4" />
                                </button>
                                {slot.disponivel && !slot.isBlocked && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSlotClick(slot);
                                    }}
                                    className="text-sofia-600 hover:text-sofia-800 dark:text-sofia-400 dark:hover:text-sofia-300 p-1 flex items-center justify-center"
                                    title="Agendar"
                                    aria-label="Agendar consulta"
                                  >
                                    <CalendarPlusIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                        <div className="text-xs mt-1 line-clamp-2 sm:line-clamp-1">
                          {slot.isBlocked ? (
                            <span className="text-red-600 dark:text-red-400 font-medium flex items-center gap-1">
                              <LockIcon className="h-3 w-3" />
                              Bloqueado
                            </span>
                          ) : slot.paciente ? (
                            <span className="text-gray-700 dark:text-gray-300 font-medium">{slot.paciente}</span>
                          ) : (
                            <span className="text-gray-400 dark:text-gray-500 italic">Disponível</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <ConsultaDetalhesModal
        isOpen={isConsultaModalOpen}
        onClose={() => setIsConsultaModalOpen(false)}
        consulta={selectedConsulta}
        paciente={selectedPaciente}
        onConsultaCancelada={() => {
          carregarConsultas();

        }}
      />
    </Card>
  );
};

export default DayView;
