import WebSocket from "ws";
import { GAME_OVER, INIT_GAME, MOVE } from "./messages.js";
import { Game } from "./Game.js";

export class GameManager {
  private games: Game[] = [];
  private pendingUser: WebSocket | null = null;
  private users: WebSocket[] = [];

  addUser(socket: WebSocket) {
    this.users.push(socket);
    this.addHandler(socket);
  }

  removeUser(socket: WebSocket) {
    this.users = this.users.filter((user) => user !== socket);

    // Remove disconnected pending user
    if (this.pendingUser === socket) {
      this.pendingUser = null;
    }

    // Notify opponent and clean up any active game involving the disconnected user
    const activeGame = this.games.find(
      (g) => g.player1 === socket || g.player2 === socket,
    );
    if (activeGame) {
      const opponent =
        activeGame.player1 === socket ? activeGame.player2 : activeGame.player1;
      const winner = activeGame.player1 === socket ? "black" : "white";
      if (opponent.readyState === WebSocket.OPEN) {
        opponent.send(
          JSON.stringify({
            type: GAME_OVER,
            payload: { winner, reason: "opponent_disconnected" },
          }),
        );
      }
      this.games = this.games.filter((g) => g !== activeGame);
    }
  }

  private addHandler(socket: WebSocket) {
    socket.on("message", (data) => {
      try {
        const message = JSON.parse(data.toString());

        if (message.type === INIT_GAME) {
          if (this.pendingUser && this.pendingUser !== socket) {
            const game = new Game(this.pendingUser, socket);

            this.games.push(game);
            this.pendingUser = null;
          } else {
            this.pendingUser = socket;
          }
        }

        if (message.type === MOVE) {
          const game = this.games.find(
            (g) => g.player1 === socket || g.player2 === socket,
          );

          if (game) {
            game.makeMove(socket, message.move);
          }
        }
      } catch (error) {
        console.error("Message handling error:", error);
      }
    });
  }
}
