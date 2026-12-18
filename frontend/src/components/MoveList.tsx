interface MoveListProps {
  history: string[];
}

/**
 * Displays algebraic notation moves in standard paired White/Black rows.
 */
export function MoveList({ history }: MoveListProps) {
  const movePairs: Array<{ number: number; white: string; black?: string }> = [];
  for (let i = 0; i < history.length; i += 2) {
    movePairs.push({
      number: i / 2 + 1,
      white: history[i],
      black: history[i + 1],
    });
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/70">
      <div className="border-b border-zinc-800 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
        Moves
      </div>
      {movePairs.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-4 text-sm text-zinc-500">
          No moves yet
        </div>
      ) : (
        <div className="max-h-72 overflow-y-auto p-2 text-sm">
          {movePairs.map((pair) => (
            <div
              key={pair.number}
              className="grid grid-cols-[2.25rem_1fr_1fr] items-center rounded px-2 py-1 odd:bg-zinc-800/40"
            >
              <span className="font-mono text-xs text-zinc-500">
                {pair.number}.
              </span>
              <span className="font-mono font-medium text-zinc-100">
                {pair.white}
              </span>
              <span className="font-mono font-medium text-zinc-300">
                {pair.black ?? ""}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
