import { useCallback, useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { ChessBoard } from "./components/ChessBoard";
import { MoveList } from "./components/MoveList";
import { useSocket } from "./hooks/useSocket";
import {
  GAME_OVER,
  INIT_GAME,
  MOVE,
  type ClientMessage,
  type GameStatus,
  type MovePayload,
  type PlayerColor,
  type ServerMessage,
} from "./types/chess";

export function App() {
  const { socket, isConnected, connectionError, reconnect } = useSocket();
  const chessRef = useRef(new Chess());
  const [, setBoardVersion] = useState(0);

  const [status, setStatus] = useState<GameStatus>("idle");
  const [playerColor, setPlayerColor] = useState<PlayerColor | null>(null);
  const [lastMove, setLastMove] = useState<MovePayload | null>(null);
  const [winner, setWinner] = useState<PlayerColor | "draw" | null>(null);
  const [gameOverReason, setGameOverReason] = useState<string | null>(null);

  const forceRender = useCallback(() => {
    setBoardVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const message = JSON.parse(event.data) as ServerMessage;

        switch (message.type) {
          case INIT_GAME: {
            chessRef.current = new Chess();
            setPlayerColor(message.payload.color);
            setStatus("playing");
            setLastMove(null);
            setWinner(null);
            setGameOverReason(null);
            forceRender();
            break;
          }
          case MOVE: {
            chessRef.current.move(message.payload);
            setLastMove(message.payload);
            forceRender();
            break;
          }
          case GAME_OVER: {
            setWinner(message.payload.winner);
            setGameOverReason(message.payload.reason ?? null);
            setStatus("game_over");
            break;
          }
        }
      } catch (err) {
        console.error("Failed to handle server message:", err);
      }
    };

    socket.addEventListener("message", handleMessage);
    return () => {
      socket.removeEventListener("message", handleMessage);
    };
  }, [socket, forceRender]);

  const sendMessage = useCallback(
    (payload: ClientMessage) => {
      if (!socket || socket.readyState !== WebSocket.OPEN) return;
      socket.send(JSON.stringify(payload));
    },
    [socket],
  );

  const handlePlay = () => {
    if (!isConnected) return;
    chessRef.current = new Chess();
    setPlayerColor(null);
    setLastMove(null);
    setWinner(null);
    setGameOverReason(null);
    setStatus("waiting");
    forceRender();
    sendMessage({ type: INIT_GAME });
  };

  const handleMove = (move: MovePayload) => {
    if (status !== "playing") return;
    try {
      chessRef.current.move(move);
      setLastMove(move);
      forceRender();
      sendMessage({ type: MOVE, move });
    } catch (err) {
      console.error("Illegal local move:", err);
    }
  };

  const chess = chessRef.current;
  const turn = chess.turn() === "w" ? "white" : "black";
  const isMyTurn = status === "playing" && playerColor === turn;

  const statusText = (() => {
    if (!isConnected) return "Disconnected from server";
    if (status === "idle") return "Ready to play";
    if (status === "waiting") return "Waiting for an opponent...";
    if (status === "game_over") {
      if (winner === "draw") return "Game Over — Draw";
      const didWin = winner === playerColor;
      const suffix =
        gameOverReason === "opponent_disconnected"
          ? " (opponent disconnected)"
          : "";
      return didWin ? `You won!${suffix}` : `You lost${suffix}`;
    }
    const checkSuffix = chess.inCheck() ? " — Check!" : "";
    return isMyTurn
      ? `Your turn (${playerColor})${checkSuffix}`
      : `Opponent's turn (${turn})${checkSuffix}`;
  })();

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 lg:flex-row lg:items-start lg:justify-center lg:py-10">
        {/* Chessboard */}
        <div className="flex flex-col items-center">
          <ChessBoard
            chess={chess}
            playerColor={playerColor}
            status={status}
            lastMove={lastMove}
            onMove={handleMove}
          />
        </div>

        {/* Minimalist Control & Move Panel */}
        <aside className="flex w-full flex-col gap-4 rounded-xl border border-zinc-800 bg-zinc-900 p-5 lg:w-80">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-bold tracking-tight text-white">
              Chess
            </h1>
            <span className="flex items-center gap-1.5 text-xs text-zinc-400">
              <span
                className={`h-2 w-2 rounded-full ${
                  isConnected ? "bg-emerald-500" : "bg-red-500"
                }`}
              />
              {isConnected ? "Connected" : "Offline"}
            </span>
          </div>

          <div
            className={`rounded-lg border px-3 py-2.5 text-sm font-medium ${
              status === "game_over"
                ? winner === playerColor
                  ? "border-emerald-700/60 bg-emerald-950/40 text-emerald-300"
                  : winner === "draw"
                    ? "border-zinc-700 bg-zinc-800 text-zinc-200"
                    : "border-red-800/60 bg-red-950/40 text-red-300"
                : isMyTurn
                  ? "border-emerald-700/50 bg-emerald-950/30 text-emerald-300"
                  : "border-zinc-800 bg-zinc-950/60 text-zinc-300"
            }`}
          >
            {statusText}
          </div>

          {connectionError && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-xs text-red-300">
              <span>{connectionError}</span>
              <button
                type="button"
                onClick={reconnect}
                className="shrink-0 rounded bg-red-900/60 px-2 py-1 font-medium text-red-100 hover:bg-red-800"
              >
                Retry
              </button>
            </div>
          )}

          {(status === "idle" || status === "game_over") && (
            <button
              type="button"
              onClick={handlePlay}
              disabled={!isConnected}
              className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {status === "game_over" ? "Play Again" : "Play"}
            </button>
          )}

          {status === "waiting" && (
            <button
              type="button"
              disabled
              className="w-full cursor-wait rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300"
            >
              Finding match...
            </button>
          )}

          {playerColor && (
            <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2 text-xs text-zinc-400">
              <span>You are playing as</span>
              <span className="font-semibold capitalize text-zinc-100">
                {playerColor}
              </span>
            </div>
          )}

          <MoveList history={chess.history()} />
        </aside>
      </div>
    </div>
  );
}

export default App;
