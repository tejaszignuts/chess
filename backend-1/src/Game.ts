import { Chess } from "chess.js";
import WebSocket from "ws";
import { GAME_OVER, INIT_GAME, MOVE } from "./messages.js";

export class Game {
  public player1: WebSocket;
  public player2: WebSocket;
  private board: Chess;
  private startTime: Date;

  constructor(player1: WebSocket, player2: WebSocket) {
    this.player1 = player1;
    this.player2 = player2;
    this.board = new Chess();
    this.startTime = new Date();

    // Notify Player 1
    this.player1.send(
      JSON.stringify({
        type: INIT_GAME,
        payload: {
          color: "white",
        },
      }),
    );

    // Notify Player 2
    this.player2.send(
      JSON.stringify({
        type: INIT_GAME,
        payload: {
          color: "black",
        },
      }),
    );
  }

  makeMove(
    socket: WebSocket,
    move: {
      from: string;
      to: string;
      promotion?: string;
    },
  ) {
    // Validate whose turn it is
    if (
      (this.board.turn() === "w" && socket !== this.player1) ||
      (this.board.turn() === "b" && socket !== this.player2)
    ) {
      console.error("Not your turn");
      return;
    }

    try {
      this.board.move(move);
    } catch (e) {
      console.error("Invalid move:", e);
      return;
    }

    // Send move to opponent so their board stays in sync even on game over
    const opponent = socket === this.player1 ? this.player2 : this.player1;
    opponent.send(
      JSON.stringify({
        type: MOVE,
        payload: move,
      }),
    );

    // Check game over
    if (this.board.isGameOver()) {
      const winner = this.board.isCheckmate()
        ? this.board.turn() === "w"
          ? "black"
          : "white"
        : "draw";

      const gameOverMessage = JSON.stringify({
        type: GAME_OVER,
        payload: {
          winner,
        },
      });

      this.player1.send(gameOverMessage);
      this.player2.send(gameOverMessage);
    }
  }
}
