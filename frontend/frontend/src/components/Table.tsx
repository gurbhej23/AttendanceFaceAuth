// src/components/Table.tsx

interface TableProps {
  headers: string[];
  children: React.ReactNode;
  className?: string;
}

export default function Table({ headers, children, className = "" }: TableProps) {
  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="w-full text-left text-white border-collapse">
        {/* TABLE HEADER */}
        <thead className="bg-slate-900/75 border-y border-white/10 text-center">
          <tr>
            {headers.map((header, index) => (
              <th
                key={index}
                className="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 whitespace-nowrap"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>

        {/* TABLE BODY */}
        <tbody className="divide-y divide-white/5">{children}</tbody>
      </table>
    </div>
  );
}
