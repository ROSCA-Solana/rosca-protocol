import { io, Socket } from "socket.io-client";

/**
 * Notification Client — Connects to the ROSCA Backend via Socket.io.
 */
export class NotificationClient {
  private socket: Socket;
  private onNotification: (payload: any) => void;

  constructor(apiUrl: string, token: string, onNotification: (payload: any) => void) {
    this.onNotification = onNotification;
    
    this.socket = io(apiUrl, {
      auth: { token },
      path: "/socket.io",
      transports: ["websocket"], // More reliable for mobile MWA contexts
    });

    this.setupListeners();
    console.log("[Notifications] Connecting to:", apiUrl);
  }

  private setupListeners(): void {
    this.socket.on("connect", () => {
      console.log("[Notifications] Connected to server");
    });

    this.socket.on("notification", (payload) => {
      console.log("[Notifications] Received notification:", payload);
      this.onNotification(payload);
    });

    this.socket.on("connect_error", (err) => {
      console.error("[Notifications] Connection error:", err.message);
    });

    this.socket.on("disconnect", (reason) => {
      console.warn("[Notifications] Disconnected:", reason);
    });
  }

  /**
   * Subscribe to a specific pod room.
   */
  subscribeToPod(podId: string): void {
    console.log("[Notifications] Subscribing to pod:", podId);
    this.socket.emit("subscribe:pod", { podId });
  }

  /**
   * Unsubscribe from a pod room.
   */
  unsubscribeFromPod(podId: string): void {
    this.socket.emit("unsubscribe:pod", { podId });
  }

  /**
   * Disconnect the client.
   */
  disconnect(): void {
    this.socket.disconnect();
  }
}
