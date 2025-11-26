
import React from 'react';
import { format, addDays, startOfWeek, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  LockIcon, 
  LockOpenIcon, 
  CalendarPlusIcon 
} from 'lucide-react';

interface TimeSlot {
  id?: number;
  inicio: Date;
  fim: Date;
  disponivel?: boolean;
  paciente?: string;
  isBlocked?: boolean;
  day?: number;
}

interface WeekViewProps {
  selectedDate: Date;
  timeSlots: TimeSlot[];
  isLoading: boolean;
  onSlotClick: (slot: TimeSlot) => void;
  onSlotRightClick: (slot: TimeSlot, e: React.MouseEvent) => void;
  onDayBlockClick: (date: Date) => void;
  onSlotBlockClick: (slot: TimeSlot) => void;
  onSlotUnblockClick: (slot: TimeSlot) => void;
}

const WeekView = ({ 
  selectedDate, 
  timeSlots, 
  isLoading, 
  onSlotClick,
  onSlotRightClick,
  onDayBlockClick,
  onSlotBlockClick,
  onSlotUnblockClick
}: WeekViewProps) => {
  // Get start of week (Sunday)
  const startDay = startOfWeek(selectedDate, { weekStartsOn: 0 });
  
  // Create 7 days of the week
  const days = Array.from({ length: 7 }, (_, i) => addDays(startDay, i));
  
  // Create all 24 hours
  const hours = Array.from({ length: 24 }, (_, i) => i);
  
  // Check if a day is fully blocked
  const isDayFullyBlocked = (day: Date) => {
    const daySlots = timeSlots.filter(slot => 
      isSameDay(new Date(slot.inicio), day)
    );
    
    // If we have slots for the day and they're all blocked
    return daySlots.length > 0 && daySlots.every(slot => slot.isBlocked);
  };
  
  // Group slots by day and hour
  const getSlotsByDayAndHour = (day: Date, hour: number) => {
    const dayString = format(day, 'yyyy-MM-dd');
    const slotsForDay = timeSlots.filter(slot => {
      const slotDate = format(new Date(slot.inicio), 'yyyy-MM-dd');
      const slotHour = new Date(slot.inicio).getHours();
      return slotDate === dayString && slotHour === hour;
    });
    
    if (slotsForDay.length === 0) {
      // If no slots exist for this day/hour, create an empty one
      return [generateEmptySlot(day, hour)];
    }
    
    return slotsForDay;
  };

  // Generate an empty slot if none exists
  const generateEmptySlot = (day: Date, hour: number): TimeSlot => {
    const inicio = new Date(day);
    inicio.setHours(hour, 0, 0, 0);
    
    const fim = new Date(day);
    fim.setHours(hour, 30, 0, 0);
    
    const isFullyBlocked = isDayFullyBlocked(day);
    
    return {
      inicio,
      fim,
      disponivel: true,
      isBlocked: isFullyBlocked
    };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-gray-500">Carregando horários...</p>
      </div>
    );
  }

  return (
    <Card className="subtle-shadow border-0 overflow-auto">
      {/* Header with days */}
      <div className="grid grid-cols-8 bg-sofia-50 sticky top-0 z-10">
        <div className="p-2 border-r border-gray-200"></div>
        {days.map((day, index) => {
          const isFullyBlocked = isDayFullyBlocked(day);
          
          return (
            <div 
              key={index} 
              className={`p-2 text-center border-r border-gray-200 last:border-r-0 ${isFullyBlocked ? 'bg-red-50' : ''}`}
            >
              <div className="font-bold">{format(day, 'dd', { locale: ptBR })}</div>
              <div className="text-xs capitalize">{format(day, 'EEEE', { locale: ptBR })}</div>
              <Button 
                variant="ghost" 
                size="sm" 
                className={`mt-1 p-1 h-8 ${isFullyBlocked ? 'text-red-700' : ''}`}
                onClick={() => onDayBlockClick(day)}
              >
                {isFullyBlocked ? (
                  <>
                    <LockOpenIcon className="h-3 w-3 mr-1" />
                    <span className="text-xs">Desbloquear</span>
                  </>
                ) : (
                  <>
                    <LockIcon className="h-3 w-3 mr-1" />
                    <span className="text-xs">Bloquear</span>
                  </>
                )}
              </Button>
            </div>
          );
        })}
      </div>

      {/* Body with hours and slots */}
      <div className="max-h-[calc(100vh-220px)] overflow-y-auto">
        {hours.map(hour => (
          <div key={hour} className="grid grid-cols-8 border-b border-gray-100 last:border-b-0 hover:bg-gray-50">
            {/* Hour column */}
            <div className="p-2 text-right pr-3 text-gray-500 font-medium border-r border-gray-200">
              {hour}:00
            </div>
            
            {/* Day columns */}
            {days.map((day, dayIndex) => {
              const isFullyBlocked = isDayFullyBlocked(day);
              const slotsForHour = getSlotsByDayAndHour(day, hour);
              
              return (
                <div 
                  key={dayIndex} 
                  className={`p-1 min-h-[60px] border-r border-gray-100 last:border-r-0 ${isFullyBlocked ? 'bg-red-50' : ''}`}
                >
                  {slotsForHour.map((slot, slotIndex) => (
                    <div 
                      key={slotIndex}
                      onClick={() => onSlotClick(slot)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        onSlotRightClick(slot, e);
                      }}
                      className={`
                        p-1 rounded-sm text-xs border my-1 cursor-pointer transition-all
                        ${slot.isBlocked 
                          ? 'bg-red-50 border-red-200 hover:bg-red-100' 
                          : slot.disponivel === false
                            ? 'bg-blue-100 border-blue-200 hover:bg-blue-200'
                            : 'bg-white hover:bg-sofia-50 border-gray-200 hover:border-sofia-200'
                        }
                      `}
                    >
                      <div className="font-medium flex justify-between items-center">
                        <span>
                          {format(new Date(slot.inicio), 'HH:mm')}
                        </span>
                        <div className="flex gap-1">
                          {slot.isBlocked ? (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                onSlotUnblockClick(slot);
                              }}
                              className="text-red-500 hover:text-red-700 p-1"
                            >
                              <LockOpenIcon className="h-3 w-3" />
                            </button>
                          ) : (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                onSlotBlockClick(slot);
                              }}
                              className="text-gray-500 hover:text-red-700 p-1"
                            >
                              <LockIcon className="h-3 w-3" />
                            </button>
                          )}
                          {slot.disponivel && !slot.isBlocked && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onSlotClick(slot);
                              }}
                              className="text-sofia-600 hover:text-sofia-800 p-1"
                            >
                              <CalendarPlusIcon className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      {!slot.disponivel && slot.paciente && (
                        <div className="text-xs text-gray-600 truncate">
                          {slot.paciente}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </Card>
  );
};

export default WeekView;
