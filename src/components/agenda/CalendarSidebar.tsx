
import React, { useState } from 'react';
import { Calendar } from "@/components/ui/calendar";
import { format, subMonths, addMonths } from 'date-fns';
import { ChevronLeft, ChevronRight, CalendarIcon } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ptBR } from 'date-fns/locale';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface CalendarSidebarProps {
  selectedDate: Date;
  setSelectedDate: (date: Date) => void;
  onToggleCalendar?: (isOpen: boolean) => void;
}

const CalendarSidebar = ({ 
  selectedDate, 
  setSelectedDate,
  onToggleCalendar
}: CalendarSidebarProps) => {
  const [currentMonth, setCurrentMonth] = useState<Date>(selectedDate);
  const [isOpen, setIsOpen] = useState(true);
  
  const handlePreviousMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1));
  };
  
  const handleNextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1));
  };

  const handleToggle = (open: boolean) => {
    setIsOpen(open);
    if (onToggleCalendar) {
      onToggleCalendar(open);
    }
  };

  return (
    <Card className="subtle-shadow border-0 dark:bg-[#1E2533] dark:border-[#2E3646]">
      <Collapsible
        open={isOpen}
        onOpenChange={handleToggle}
        className="transition-all duration-300 ease-in-out"
      >
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="w-full flex items-center justify-center py-2 gap-2"
          >
            <CalendarIcon className="h-4 w-4" />
            <span>{isOpen ? 'Esconder Calendário' : 'Mostrar Calendário'}</span>
            <ChevronRight className={`h-4 w-4 transform transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`} />
          </Button>
        </CollapsibleTrigger>
        
        <CollapsibleContent className="animate-slide-down">
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={handlePreviousMonth}
                className="h-8 w-8"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <h3 className="text-center font-medium capitalize">
                {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
              </h3>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleNextMonth}
                className="h-8 w-8"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              month={currentMonth}
              onMonthChange={setCurrentMonth}
              className="w-full pointer-events-auto border-none shadow-none mx-auto"
              locale={ptBR}
              formatters={{
                formatCaption: () => '', // Hide the duplicate caption
              }}
            />
            
            <div className="mt-4 pt-4 border-t border-gray-100">
              <Button 
                variant="outline" 
                onClick={() => setSelectedDate(new Date())}
                className="w-full"
                size="sm"
              >
                Hoje
              </Button>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
};

export default CalendarSidebar;
