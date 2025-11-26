import React, { useState } from 'react';
import { Calendar } from "@/components/ui/calendar";
import { format, subMonths, addMonths } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { ptBR } from 'date-fns/locale';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

interface CalendarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date;
  setSelectedDate: (date: Date) => void;
}

const CalendarDrawer = ({ 
  isOpen, 
  onClose, 
  selectedDate, 
  setSelectedDate 
}: CalendarDrawerProps) => {
  const [currentMonth, setCurrentMonth] = useState<Date>(selectedDate);
  
  const handlePreviousMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1));
  };
  
  const handleNextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1));
  };

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      setSelectedDate(date);
      // Salva preferência no localStorage
      localStorage.setItem('calendarDrawerState', 'closed');
      onClose();
    }
  };

  const handleToday = () => {
    const today = new Date();
    setSelectedDate(today);
    setCurrentMonth(today);
    localStorage.setItem('calendarDrawerState', 'closed');
    onClose();
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent 
        side="right" 
        className="w-full sm:w-[400px] p-0 bg-background"
        aria-describedby="calendar-drawer-description"
      >
        <SheetHeader className="p-4 border-b dark:border-gray-700">
          <SheetTitle className="dark:text-gray-100">Calendário</SheetTitle>
          <p id="calendar-drawer-description" className="text-sm text-gray-500 dark:text-gray-400 text-left">
            Selecione uma data para visualizar a agenda
          </p>
        </SheetHeader>
        
        <div className="p-4 bg-card">
          <div className="flex items-center justify-between mb-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={handlePreviousMonth}
              className="h-8 w-8"
              aria-label="Mês anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <h3 className="text-center font-medium capitalize dark:text-gray-100">
              {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
            </h3>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleNextMonth}
              className="h-8 w-8"
              aria-label="Próximo mês"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={handleDateSelect}
            month={currentMonth}
            onMonthChange={setCurrentMonth}
            className="w-full pointer-events-auto border-none shadow-none mx-auto"
            locale={ptBR}
            formatters={{
              formatCaption: () => '',
            }}
          />
          
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 space-y-2">
            <Button 
              variant="outline" 
              onClick={handleToday}
              className="w-full"
              size="sm"
            >
              Hoje
            </Button>
            <Button 
              variant="ghost" 
              onClick={onClose}
              className="w-full"
              size="sm"
            >
              Fechar
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default CalendarDrawer;
