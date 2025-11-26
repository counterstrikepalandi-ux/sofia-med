import React, { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface BlockTimeModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date;
  selectedHour?: number;
  isFullDay?: boolean;
  onBlock: (motivo: string, tipo: string) => void;
  isLoading: boolean;
}

const blockTypes = [
  { value: 'folga', label: 'Folga' },
  { value: 'almoco', label: 'Almoço' },
  { value: 'feriado', label: 'Feriado' },
  { value: 'pausa', label: 'Pausa' },
  { value: 'outro', label: 'Outro' }
];

const BlockTimeModal = ({
  isOpen,
  onClose,
  selectedDate,
  selectedHour,
  isFullDay = false,
  onBlock,
  isLoading
}: BlockTimeModalProps) => {
  const [motivo, setMotivo] = useState('');
  const [tipo, setTipo] = useState('folga');

  const formatDateTime = () => {
    if (isFullDay) {
      return `Dia inteiro: ${format(selectedDate, 'dd/MM/yyyy', { locale: ptBR })}`;
    }
  
    if (selectedHour !== undefined) {
      return `${format(selectedDate, 'dd/MM/yyyy', { locale: ptBR })} às ${String(selectedHour).padStart(2, '0')}:00`;
    }
  
    return format(selectedDate, 'dd/MM/yyyy', { locale: ptBR });
  };
  

  const handleBlock = () => {
    if (!motivo) return;
    onBlock(motivo, tipo);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {isFullDay ? 'Bloquear Dia' : 'Bloquear Horário'}
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="mb-4 p-3 bg-red-50 rounded-md text-center">
            <p className="text-red-800 font-medium">
              {formatDateTime()}
            </p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="tipo">Tipo de Bloqueio</Label>
            <Select
              value={tipo}
              onValueChange={setTipo}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo de bloqueio" />
              </SelectTrigger>
              <SelectContent>
                {blockTypes.map(type => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="motivo">Motivo</Label>
            <Input
              id="motivo"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Informe o motivo do bloqueio"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleBlock}
            className="bg-red-600 hover:bg-red-700"
            disabled={isLoading}
          >
            {isLoading ? 'Bloqueando...' : 'Bloquear'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default BlockTimeModal;


