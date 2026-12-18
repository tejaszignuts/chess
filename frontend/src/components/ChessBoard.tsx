import { useMemo, useState } from "react";
import type { Chess, Color, PieceSymbol, Square } from "chess.js";
import type { GameStatus, MovePayload, PlayerColor } from "../types/chess";
import { ChessPiece } from "./ChessPiece";
import { PromotionModal } from "./PromotionModal";

interface ChessBoardProps {
  chess: Chess;
  playerColor: PlayerColor | null;
  status: GameStatus;
  lastMove: MovePayload | null;
  onMove: (move: MovePayload) => void;
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"] as const;

export function ChessBoard({
  chess,
  playerColor,
  status,
  lastMove,
  onMove,
}: ChessBoardProps) {
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square;
    to: Square;
  } | null>(null);

  const myColorChar: Color | null =
    playerColor === "white" ? "w" : playerColor === "black" ? "b" : null;
  const isMyTurn =
    status === "playing" && myColorChar !== null && chess.turn() === myColorChar;

  const isFlipped = playerColor === "black";
  const displayRanks = isFlipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = isFlipped ? [...FILES].reverse() : FILES;

  const board = chess.board();

  // Compute legal target squares for the currently selected square
  const legalTargets = useMemo(() => {
    if (!selectedSquare || !isMyTurn) return new Map<Square, boolean>();
    const moves = chess.moves({ square: selectedSquare, verbose: true });
    const map = new Map<Square, boolean>();
    for (const m of moves) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [selectedSquare, isMyTurn, chess, lastMove]);

  // Find king square in check for visual alert
  const checkedKingSquare = useMemo<Square | null>(() => {
    if (!chess.inCheck()) return null;
    const turn = chess.turn();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.type === "k" && piece.color === turn) {
          return `${FILES[c]}${RANKS[r]}` as Square;
        }
      }
    }
    return null;
  }, [chess, board]);

  function attemptMove(from: Square, to: Square) {
    if (!isMyTurn) return;

    const legalMoves = chess.moves({ square: from, verbose: true });
    const matchingMoves = legalMoves.filter((m) => m.to === to);
    if (matchingMoves.length === 0) return;

    const requiresPromotion = matchingMoves.some((m) => Boolean(m.promotion));
    if (requiresPromotion) {
      setPendingPromotion({ from, to });
      setSelectedSquare(null);
      return;
    }

    onMove({ from, to });
    setSelectedSquare(null);
  }

  function handleSquareClick(square: Square, pieceColor?: Color) {
    if (!isMyTurn) {
      setSelectedSquare(null);
      return;
    }

    if (selectedSquare === square) {
      setSelectedSquare(null);
      return;
    }

    if (selectedSquare && legalTargets.has(square)) {
      attemptMove(selectedSquare, square);
      return;
    }

    if (pieceColor === myColorChar) {
      setSelectedSquare(square);
    } else {
      setSelectedSquare(null);
    }
  }

  function handleDragStart(e: React.DragEvent, square: Square, pieceColor: Color) {
    if (!isMyTurn || pieceColor !== myColorChar) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData("text/plain", square);
    e.dataTransfer.effectAllowed = "move";
    setSelectedSquare(square);
  }

  function handleDrop(e: React.DragEvent, targetSquare: Square) {
    e.preventDefault();
    const fromSquare = e.dataTransfer.getData("text/plain") as Square;
    if (!fromSquare || fromSquare === targetSquare) return;
    attemptMove(fromSquare, targetSquare);
  }

  function handlePromotionSelect(piece: Exclude<PieceSymbol, "p" | "k">) {
    if (!pendingPromotion) return;
    onMove({
      from: pendingPromotion.from,
      to: pendingPromotion.to,
      promotion: piece,
    });
    setPendingPromotion(null);
  }

  return (
    <div className="relative w-full max-w-[560px] select-none">
      <div className="grid aspect-square w-full grid-cols-8 grid-rows-8 overflow-hidden rounded-lg border-2 border-zinc-800 shadow-2xl">
        {displayRanks.map((rank, rowIdx) =>
          displayFiles.map((file, colIdx) => {
            const square = `${file}${rank}` as Square;
            const boardRow = RANKS.indexOf(rank);
            const boardCol = FILES.indexOf(file);
            const piece = board[boardRow][boardCol];

            const isLight = (boardRow + boardCol) % 2 === 0;
            const isSelected = selectedSquare === square;
            const isLastMove =
              lastMove?.from === square || lastMove?.to === square;
            const isLegalTarget = legalTargets.has(square);
            const isCaptureTarget = legalTargets.get(square) === true;
            const isCheckedKing = checkedKingSquare === square;

            let bgClass = isLight ? "bg-[#eeeed2]" : "bg-[#769656]";
            if (isLastMove) {
              bgClass = isLight ? "bg-[#f6f669]" : "bg-[#baca2b]";
            }
            if (isSelected) {
              bgClass = "bg-[#f6f669]";
            }

            const coordTextColor = isLight ? "text-[#769656]" : "text-[#eeeed2]";
            const canDrag = Boolean(
              piece && isMyTurn && piece.color === myColorChar,
            );

            return (
              <div
                key={square}
                onClick={() => handleSquareClick(square, piece?.color)}
                onDragOver={(e) => {
                  if (isMyTurn) e.preventDefault();
                }}
                onDrop={(e) => handleDrop(e, square)}
                className={`relative flex items-center justify-center ${bgClass} ${
                  canDrag || isLegalTarget ? "cursor-pointer" : "cursor-default"
                }`}
                data-square={square}
              >
                {isCheckedKing && (
                  <div className="pointer-events-none absolute inset-0 bg-radial from-red-600/80 via-red-600/40 to-transparent" />
                )}

                {/* Rank coordinate on leftmost column */}
                {colIdx === 0 && (
                  <span
                    className={`pointer-events-none absolute top-0.5 left-1 text-[10px] font-bold leading-none ${coordTextColor}`}
                  >
                    {rank}
                  </span>
                )}

                {/* File coordinate on bottommost row */}
                {rowIdx === 7 && (
                  <span
                    className={`pointer-events-none absolute right-1 bottom-0.5 text-[10px] font-bold leading-none ${coordTextColor}`}
                  >
                    {file}
                  </span>
                )}

                {/* Legal move indicator */}
                {isLegalTarget && !isCaptureTarget && (
                  <span className="pointer-events-none z-10 h-3.5 w-3.5 rounded-full bg-black/20" />
                )}
                {isLegalTarget && isCaptureTarget && (
                  <span className="pointer-events-none absolute inset-1 z-10 rounded-full border-4 border-black/20" />
                )}

                {/* Piece */}
                {piece && (
                  <div
                    draggable={canDrag}
                    onDragStart={(e) => handleDragStart(e, square, piece.color)}
                    className="z-20 h-[84%] w-[84%] transition-transform active:scale-105"
                  >
                    <ChessPiece type={piece.type} color={piece.color} />
                  </div>
                )}
              </div>
            );
          }),
        )}
      </div>

      {pendingPromotion && myColorChar && (
        <PromotionModal
          color={myColorChar}
          onSelect={handlePromotionSelect}
          onCancel={() => setPendingPromotion(null)}
        />
      )}
    </div>
  );
}
