import React, { useEffect, useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getMedicos } from '@/utils/api';
import { toast } from 'sonner';

interface Doctor {
  id: number;
  nome: string;
  especialidade: string;
}

interface DoctorSelectorProps {
  onSelectDoctor: (doctorId: number) => void;
  clinicaId: number;
}

const DoctorSelector: React.FC<DoctorSelectorProps> = ({ onSelectDoctor, clinicaId }) => {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!clinicaId) return;
    setIsLoading(true);
    getMedicos(clinicaId)
      .then(res => {
        const lista = Array.isArray(res?.data) ? res.data : res;
        setDoctors(lista);
      })
      .catch(() => {
        toast.error('Não foi possível carregar a lista de médicos');
      })
      .finally(() => setIsLoading(false));
  }, [clinicaId]);

  return (
    <div className="relative z-50 w-full max-w-xs">
      <Select
        onValueChange={val => onSelectDoctor(Number(val))}
        disabled={isLoading}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder={isLoading ? 'Carregando médicos...' : 'Selecione um médico'} />
        </SelectTrigger>
        <SelectContent
          className="z-[9999]" // força acima de tudo
          position="popper"    // força renderizar como popup (fora do fluxo)
        >
          {doctors.map(doc => (
            <SelectItem key={doc.id} value={doc.id.toString()}>
              {doc.nome}{doc.especialidade ? ` - ${doc.especialidade}` : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default DoctorSelector;
