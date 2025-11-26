import React, { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import PageTransition from '../components/PageTransition';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Clock, Calendar as CalendarIcon } from 'lucide-react';

// Importa a função de salvar config
import { salvarConfigAgenda } from '../utils/api';

const ConfigAgendaPage = () => {
  const { user } = useAuthStore();
  const isMedico = user?.tipo === 'medico';

  // Estados para os dias de trabalho (em inglês, mas mapearemos para pt-BR)
  const [workingDays, setWorkingDays] = useState({
    sunday: false,
    monday: true,
    tuesday: true,
    wednesday: true,
    thursday: true,
    friday: true,
    saturday: false
  });

  // Estados para horários de trabalho
  const [startTime, setStartTime] = useState('08:00');
  const [lunchStartTime, setLunchStartTime] = useState('12:00');
  const [lunchEndTime, setLunchEndTime] = useState('13:00');
  const [endTime, setEndTime] = useState('18:00');

  // Mapeia do front-end (EN) para a API (PT)
  const dayMap: Record<string, string> = {
    sunday: 'domingo',
    monday: 'segunda',
    tuesday: 'terca',
    wednesday: 'quarta',
    thursday: 'quinta',
    friday: 'sexta',
    saturday: 'sabado'
  };

  // Ao salvar configurações:
  const handleSaveSettings = async () => {
    // Monta array de dias_trabalho
    const diasSelecionados = Object.entries(workingDays)
      .filter(([_, isActive]) => isActive) // só pega os que estão true
      .map(([enDay]) => dayMap[enDay]);    // mapeia para PT

    // Monta payload para API
    const payload = {
      medico_id: user?.id,             // ID do médico logado
      dias_trabalho: diasSelecionados, // ex: ['segunda','terca','quarta','quinta','sexta']
      horario_entrada: startTime,      // '08:00'
      horario_saida: endTime,          // '18:00'
      almoco_inicio: lunchStartTime,   // '12:00'
      almoco_fim: lunchEndTime         // '13:00'
    };

    try {
      const response = await salvarConfigAgenda(payload);
      console.log('Salvar Config:', response);
      toast.success('Configurações salvas com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar config:', error);
      toast.error('Erro ao salvar configurações');
    }
  };

  const handleDayChange = (day: string, checked: boolean) => {
    setWorkingDays(prev => ({
      ...prev,
      [day]: checked
    }));
  };

  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Configurações</h1>
          <p className="text-gray-600">Configurações e preferências da agenda</p>
          <div className="flex space-x-4 mt-4">
            <Button variant="outline" className="bg-white border-indigo-200 text-indigo-700 font-medium">
              Agenda
            </Button>
            <Button 
              variant="outline" 
              className="bg-white hover:bg-gray-50 hover:text-indigo-700" 
              onClick={() => window.location.href = user?.tipo === 'medico' ? '/medico/configuracoes-seguranca' : '/admin/configuracoes-seguranca'}
            >
              Segurança
            </Button>
          </div>
        </div>

        {isMedico ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Card: Dias de Trabalho */}
            <Card className="p-6">
              <h2 className="text-xl font-medium mb-4 flex items-center">
                <CalendarIcon className="mr-2 h-5 w-5" />
                Dias de Trabalho
              </h2>
              <p className="text-gray-500 mb-4">
                Configure seus dias de trabalho na semana. Os dias não selecionados
                serão automaticamente bloqueados na agenda.
              </p>

              <div className="space-y-4">
                {Object.entries({
                  sunday: 'Domingo',
                  monday: 'Segunda-feira',
                  tuesday: 'Terça-feira',
                  wednesday: 'Quarta-feira',
                  thursday: 'Quinta-feira',
                  friday: 'Sexta-feira',
                  saturday: 'Sábado',
                }).map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between">
                    <Label htmlFor={key} className="cursor-pointer">
                      {label}
                    </Label>
                    <Switch
                      id={key}
                      checked={workingDays[key as keyof typeof workingDays]}
                      onCheckedChange={(checked) => handleDayChange(key, checked)}
                    />
                  </div>
                ))}
              </div>

              <Button className="mt-6 w-full" onClick={handleSaveSettings}>
                Salvar Configurações
              </Button>
            </Card>

            {/* Card: Horários de Trabalho */}
            <Card className="p-6">
              <h2 className="text-xl font-medium mb-4 flex items-center">
                <Clock className="mr-2 h-5 w-5" />
                Horários de Trabalho
              </h2>
              <p className="text-gray-500 mb-4">
                Configure seu horário de entrada, almoço e saída. Estes horários serão
                aplicados automaticamente à sua agenda.
              </p>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="startTime">Horário de Início</Label>
                  <Input
                    id="startTime"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="lunchStartTime">Início do Almoço</Label>
                  <Input
                    id="lunchStartTime"
                    type="time"
                    value={lunchStartTime}
                    onChange={(e) => setLunchStartTime(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="lunchEndTime">Fim do Almoço</Label>
                  <Input
                    id="lunchEndTime"
                    type="time"
                    value={lunchEndTime}
                    onChange={(e) => setLunchEndTime(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="endTime">Horário de Término</Label>
                  <Input
                    id="endTime"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>

              <Button className="mt-6 w-full" onClick={handleSaveSettings}>
                Salvar Configurações
              </Button>
            </Card>

            {/* Card: Bloqueios de Horário (Futuro) */}
            <Card className="p-6">
              <h2 className="text-xl font-medium mb-4">Bloqueios de Horário</h2>
              <p className="text-gray-500 mb-4">
                Configure bloqueios de horários para férias, ausências ou outros compromissos.
              </p>
              <Button className="w-full">
                Gerenciar Bloqueios
              </Button>
            </Card>
          </div>
        ) : (
          <Card className="p-6 text-center">
            <h2 className="text-xl font-medium mb-4">Configurações Administrativas</h2>
            <p className="text-gray-500">
              Esta área está reservada para configurações administrativas futuras.
              No momento, não há configurações disponíveis para administradores.
            </p>
          </Card>
        )}
      </div>
    </PageTransition>
  );
};

export default ConfigAgendaPage;