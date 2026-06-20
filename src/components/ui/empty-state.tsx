export function EmptyState({
  icon: Icon,
  title,
  message,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  message?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      {Icon && <Icon className="h-10 w-10 text-gray-300 mb-3" />}
      <p className="text-sm font-medium text-gray-900">{title}</p>
      {message && <p className="text-sm text-gray-500 mt-1 max-w-sm">{message}</p>}
    </div>
  );
}
