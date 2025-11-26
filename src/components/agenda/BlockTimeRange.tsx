
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarClock, Ban } from 'lucide-react';

interface BlockTimeRangeProps {
  onBlockTimeRange: (startTime: string, endTime: string, repeatDaily: boolean) => Promise<void>;
  onBlockWeekends: (sundaysOnly: boolean) => Promise<void>;
  isLoading: boolean;
}

const BlockTimeRange: React.FC<BlockTimeRangeProps> = ({ 
  onBlockTimeRange,
  onBlockWeekends,
  isLoading 
}) => {
  const [startTime, setStartTime] = useState('12:30');
  const [endTime, setEndTime] = useState('13:30');
  const [repeatDaily, setRepeatDaily] = useState(false);
  
  // Generate time options (every 30 minutes)
  const generateTimeOptions = () => {
    const options = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const formattedHour = hour.toString().padStart(2, '0');
        const formattedMinute = minute.toString().padStart(2, '0');
        options.push(`${formattedHour}:${formattedMinute}`);
      }
    }
    return options;
  };
  
  const timeOptions = generateTimeOptions();
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onBlockTimeRange(startTime, endTime, repeatDaily);
  };

  return (
    <Card className="subtle-shadow border-0 mb-6">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-medium text-center">Bloqueio Rápido</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-6">
          {/* Quick block buttons */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium mb-2 text-center">Bloqueios Recorrentes</h3>
            <div className="flex justify-center gap-2">
              <Button
                variant="outline"
                className="flex items-center gap-2"
                onClick={() => onBlockWeekends(false)}
                disabled={isLoading}
              >
                <Ban className="h-4 w-4" />
                <span>Bloquear Finais de Semana</span>
              </Button>
              <Button
                variant="outline"
                className="flex items-center gap-2"
                onClick={() => onBlockWeekends(true)}
                disabled={isLoading}
              >
                <Ban className="h-4 w-4" />
                <span>Bloquear Domingos</span>
              </Button>
            </div>
          </div>
          
          {/* Time range block */}
          <div className="text-center">
            <h3 className="text-sm font-medium mb-2">Bloqueio de Horários</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="flex flex-wrap items-end justify-center gap-2">
                <div>
                  <Label htmlFor="startTime" className="text-xs">Início</Label>
                  <Select
                    value={startTime}
                    onValueChange={setStartTime}
                  >
                    <SelectTrigger id="startTime" className="h-9 w-24">
                      <SelectValue placeholder="Início" />
                    </SelectTrigger>
                    <SelectContent>
                      {timeOptions.map(time => (
                        <SelectItem key={`start-${time}`} value={time}>
                          {time}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="endTime" className="text-xs">Fim</Label>
                  <Select
                    value={endTime}
                    onValueChange={setEndTime}
                  >
                    <SelectTrigger id="endTime" className="h-9 w-24">
                      <SelectValue placeholder="Fim" />
                    </SelectTrigger>
                    <SelectContent>
                      {timeOptions.map(time => (
                        <SelectItem key={`end-${time}`} value={time}>
                          {time}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <Button 
                  type="submit" 
                  className="mt-2"
                  disabled={isLoading}
                >
                  <CalendarClock className="h-4 w-4 mr-2" />
                  Bloquear
                </Button>
              </div>
              
              <div className="flex items-center justify-center space-x-2">
                <Checkbox 
                  id="repeatDaily"
                  checked={repeatDaily}
                  onCheckedChange={(checked) => setRepeatDaily(checked === true)}
                />
                <Label htmlFor="repeatDaily" className="text-sm">
                  Repetir todos os dias
                </Label>
              </div>
            </form>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default BlockTimeRange;
