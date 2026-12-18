import type { Color, PieceSymbol } from "chess.js";
import { ChessPiece } from "./ChessPiece";

interface PromotionModalProps {
  color: Color;
  onSelect: (piece: Exclude<PieceSymbol, "p" | "k">) => void;
  onCancel: () => void;
}

const PROMOTION_PIECES: Array<{ type: Exclude<PieceSymbol, "p" | "k">; label: string }> = [
  { type: "q", label: "Queen" },
  { type: "r", label: "Rook" },
  { type: "b", label: "Bishop" },
  { type: "n", label: "Knight" },
];

/**
 * Modal for choosing a promotion piece when a pawn reaches the last rank.
 */
export function PromotionModal({ color, onSelect, onCancel }: PromotionModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label="Choose promotion piece"
    >
      <div
        className="rounded-xl border border-zinc-700 bg-zinc-900 p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="mb-3 text-center text-sm font-medium text-zinc-200">
          Promote pawn to
        </p>
        <div className="grid grid-cols-4 gap-2">
          {PROMOTION_PIECES.map(({ type, label }) => (
            <button
              key={type}
              type="button"
              onClick={() => onSelect(type)}
              className="flex flex-col items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 p-2.5 transition hover:border-emerald-500 hover:bg-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              aria-label={label}
            >
              <div className="h-12 w-12">
                <ChessPiece type={type} color={color} />
              </div>
              <span className="text-xs text-zinc-300">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
