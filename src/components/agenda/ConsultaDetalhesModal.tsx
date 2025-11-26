import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cancelarConsulta } from "@/utils/api";
import { toast } from "sonner";

interface ConsultaDetalhesModalProps {
  isOpen: boolean;
  onClose: () => void;
  paciente: any;
  consulta: any;
  onConsultaCancelada?: () => void;
}

const ConsultaDetalhesModal = ({ isOpen, onClose, paciente, consulta, onConsultaCancelada }: ConsultaDetalhesModalProps) => {
  if (!paciente || !consulta) return null;

  const handleCancel = async () => {
    try {
      // Verifica quais campos estão disponíveis no objeto consulta
      console.log('Dados da consulta para cancelamento:', consulta);
      
      // Cria payload para consulta única
      // Tenta usar os campos id_horario e id_historico, ou usa o id da consulta para ambos
      // se os campos específicos não estiverem disponíveis
      const payload = { 
        id_horario: consulta.id_horario || consulta.id || 0, 
        id_historico: consulta.id_historico || consulta.id || 0 
      };
      
      console.log('Payload para cancelamento:', payload);
      
      // Verifica se temos IDs válidos antes de prosseguir
      if (!payload.id_horario || !payload.id_historico) {
        toast.error('Dados insuficientes para cancelar a consulta');
        return;
      }

      // Envia para API
      await cancelarConsulta(payload);

      // Mensagem de sucesso
      toast.success('Consulta cancelada com sucesso');

      // Atualiza a lista de consultas se necessário
      onConsultaCancelada?.();
      onClose();
      // dispara o refresh global
      window.dispatchEvent(new Event('agendaRefresh'));
    } catch (error) {
      console.error('Erro ao cancelar consulta:', error);
      toast.error('Erro ao cancelar consulta');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold dark:text-gray-100">Detalhes da Consulta</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          <div className="p-3 bg-blue-50 dark:bg-gray-700 rounded-lg col-span-2">
            <h3 className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-1">Paciente</h3>
            <p className="text-base">{paciente.nome}</p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-gray-700 rounded-lg">
            <h3 className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-1">Telefone</h3>
            <p className="text-base">{paciente.telefone}</p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-gray-700 rounded-lg">
            <h3 className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-1">Status</h3>
            <p className="text-base capitalize">{consulta.status}</p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-gray-700 rounded-lg">
            <h3 className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-1">Data</h3>
            <p className="text-base">{new Date(consulta.data_hora_inicio).toLocaleDateString('pt-BR')}</p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-gray-700 rounded-lg">
            <h3 className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-1">Horário</h3>
            <p className="text-base">
              {new Date(consulta.data_hora_inicio).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})} - {new Date(consulta.data_hora_fim).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}
            </p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-gray-700 rounded-lg md:col-span-2">
            <h3 className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-1">Observações</h3>
            <p className="text-base">{consulta.observacoes || 'Sem observações'}</p>
          </div>
        </div>

        <DialogFooter className="mt-4">
          {consulta.status !== 'cancelado' && (
            <Button variant="destructive" onClick={handleCancel}>
              Cancelar Consulta
            </Button>
          )}
          <Button onClick={onClose}>Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ConsultaDetalhesModal;
