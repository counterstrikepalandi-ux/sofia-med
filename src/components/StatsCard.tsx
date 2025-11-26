import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  icon: LucideIcon;
  title: string;
  value: string | number;
  description?: string;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  className?: string;
  iconClassName?: string;
}

export function StatsCard({
  icon: Icon,
  title,
  value,
  description,
  trend,
  className,
  iconClassName,
}: StatsCardProps) {
  return (
    <Card className={cn("border-0 shadow-sm", className)}>
      <CardHeader className="pb-2">
        <div className={cn("rounded-full w-10 h-10 flex items-center justify-center mb-2", iconClassName || "bg-blue-100")}>
          <Icon className={cn("h-5 w-5", iconClassName ? "text-white" : "text-blue-600")} />
        </div>
        <CardTitle className="text-xl">{value}</CardTitle>
        <CardDescription>{title}</CardDescription>
      </CardHeader>
      {(description || trend) && (
        <CardContent className="text-sm text-gray-500">
          {description && <p>{description}</p>}
          {trend && (
            <p className={cn(
              "flex items-center gap-1 mt-1",
              trend.isPositive ? "text-green-600" : "text-red-600"
            )}>
              {trend.isPositive ? "↑" : "↓"} {trend.value}
            </p>
          )}
        </CardContent>
      )}
    </Card>
  );
}