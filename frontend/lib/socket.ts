import { io, Socket } from "socket.io-client";

declare global {
  var _socket: Socket | undefined;
}

export const socket =
  globalThis._socket ??
  (globalThis._socket = io(
    process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000",
  ));
