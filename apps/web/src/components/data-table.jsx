function DataTable({ columns, rows, emptyState = "No live records are available yet." }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-separate border-spacing-y-3">
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column}
                className="px-3 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length > 0 ? rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="rounded-[1.2rem] bg-white shadow-[0_12px_24px_rgba(11,61,145,0.06)]">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="border-y border-[var(--border)] px-3 py-4 text-sm text-[var(--foreground)] first:rounded-l-[1.2rem] first:border-l last:rounded-r-[1.2rem] last:border-r">
                  {cell}
                </td>
              ))}
            </tr>
          )) : (
            <tr className="rounded-[1.2rem] bg-white shadow-[0_12px_24px_rgba(11,61,145,0.06)]">
              <td colSpan={columns.length} className="rounded-[1.2rem] border border-[var(--border)] px-4 py-8 text-sm leading-7 text-[var(--muted)]">
                {emptyState}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export {
  DataTable
};
