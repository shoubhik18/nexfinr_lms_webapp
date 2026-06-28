export interface PieLegendItem {
  name: string;
  value: number;
  color: string;
}

export function PieLegend({ items }: { items: PieLegendItem[] }) {
  return (
    <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
      {items.map((item) => (
        <li
          key={item.name}
          className="flex items-center gap-2 text-xs text-gray-600"
        >
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-sm"
            style={{ backgroundColor: item.color }}
            aria-hidden
          />
          <span>
            {item.name}
            <span className="ml-1 font-medium text-gray-900">{item.value}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
