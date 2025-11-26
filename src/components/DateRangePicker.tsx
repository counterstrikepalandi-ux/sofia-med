import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { format, startOfMonth, endOfDay } from 'date-fns';
import { pt } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

interface DateRangePickerProps {
  onRangeChange: (startDate: Date, endDate: Date) => void;
}

export default function DateRangePicker({ onRangeChange }: DateRangePickerProps) {
  // Default to first day of month to current day
  const [dateRange, setDateRange] = useState<{
    from: Date;
    to: Date;
  }>({
    from: startOfMonth(new Date()),
    to: endOfDay(new Date()),
  });
  
  const [isOpen, setIsOpen] = useState(false);

  // Format the date range for display
  const formatDateRange = () => {
    if (!dateRange.from || !dateRange.to) {
      return "Selecione um período";
    }
    
    return `${format(dateRange.from, "d 'de' MMMM", { locale: pt })} a ${format(
      dateRange.to,
      "d 'de' MMMM 'de' yyyy",
      { locale: pt }
    )}`;
  };

  // Call the onRangeChange callback when the date range changes
  useEffect(() => {
    if (dateRange.from && dateRange.to) {
      onRangeChange(dateRange.from, dateRange.to);
    }
  }, [dateRange, onRangeChange]);

  return (
    <div className="flex items-center justify-end mb-6">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "justify-start text-left font-normal",
              !dateRange && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {formatDateRange()}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar
            initialFocus
            mode="range"
            defaultMonth={dateRange.from}
            selected={dateRange}
            onSelect={(value) => {
              setDateRange(value as { from: Date; to: Date });
              if (value?.from && value?.to) {
                setIsOpen(false);
              }
            }}
            numberOfMonths={2}
            className={cn("p-3 pointer-events-auto")}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}