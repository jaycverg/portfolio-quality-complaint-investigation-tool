import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: "default" | "danger" | "success" | "warning";
}) {
  const toneClasses = {
    default: "text-gray-900",
    danger: "text-rose-600",
    success: "text-green-600",
    warning: "text-amber-600",
  }[tone];

  const iconBg = {
    default: "bg-gray-100 text-gray-500",
    danger: "bg-rose-50 text-rose-500",
    success: "bg-green-50 text-green-500",
    warning: "bg-amber-50 text-amber-500",
  }[tone];

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-sm text-gray-500">{label}</p>
          <p className={cn("text-3xl font-bold mt-1", toneClasses)}>{value}</p>
          {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
        </div>
        {Icon && (
          <div className={cn("rounded-lg p-2", iconBg)}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </Card>
  );
}
