import { io } from "socket.io-client";
import { refreshSession } from "@/app/api";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? "http://localhost:3000";

// Backend authenticates the socket from the accessToken cookie → withCredentials is required.
export const socket = io(SOCKET_URL, { autoConnect: false, withCredentials: true });

let retried = false;
socket.on("connect", () => { retried = false; });
socket.on("connect_error", async (err) => {
  // Access token lasts a short time; refresh the cookie once, then reconnect.
  if (!retried && /expired|authentication required/i.test(err.message)) {
    retried = true;
    if (await refreshSession()) socket.connect();
  }
});

export const connectSocket = () => { if (!socket.connected && !socket.active) socket.connect(); };
export const disconnectSocket = () => socket.disconnect();

/** socket.emit with ack → Promise. Backend acks { success, message?, data? } */
export const emitAck = (event, payload) =>
  new Promise((resolve, reject) => {
    socket.timeout(8000).emit(event, payload, (err, res) => {
      if (err) return reject(new Error("Server did not respond"));
      if (res && res.success === false) return reject(new Error(res.message || "Request failed"));
      resolve(res);
    });
  });
