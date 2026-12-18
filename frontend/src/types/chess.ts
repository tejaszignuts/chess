import type { Color, PieceSymbol } from "chess.js";

export const INIT_GAME = "init_game" as const;
export const MOVE = "move" as const;
export const GAME_OVER = "game_over" as const;

export type PlayerColor = "white" | "black";

export type GameStatus = "idle" | "waiting" | "playing" | "game_over";

export interface MovePayload {
  from: string;
  to: string;
  promotion?: string;
}

export type ServerMessage =
  | {
      type: typeof INIT_GAME;
      payload: {
        color: PlayerColor;
      };
    }
  | {
      type: typeof MOVE;
      payload: MovePayload;
    }
  | {
      type: typeof GAME_OVER;
      payload: {
        winner: PlayerColor | "draw";
        reason?: string;
      };
    };

export type ClientMessage =
  | {
      type: typeof INIT_GAME;
    }
  | {
      type: typeof MOVE;
      move: MovePayload;
    };

export interface BoardPiece {
  type: PieceSymbol;
  color: Color;
}
