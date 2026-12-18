import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { GameManager } from "./GameManager.js";

const PORT = Number(process.env.PORT) || 8080;

const server = createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Chess WebSocket server is running\n");
});

const wss = new WebSocketServer({ server });

const gameManager = new GameManager();

wss.on("connection", function connection(ws) {
  gameManager.addUser(ws);

  ws.on("close", () => {
    gameManager.removeUser(ws);
  });
});

server.listen(PORT, () => {
  console.log(`Chess WebSocket server listening on port ${PORT}`);
});
