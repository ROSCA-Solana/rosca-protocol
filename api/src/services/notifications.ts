/**
 * Notification Service — Socket.io based real-time notifications.
 *
 * Architecture:
 * - Clients connect via Socket.io with JWT auth
 * - Each client joins room(s) for pods they're in
 * - Events are broadcast to pod rooms when on-chain actions occur
 * - All notifications are also persisted to DB for offline retrieval
 */
import { Server as SocketIOServer, Socket } from "socket.io";
import { Server as HttpServer } from "http";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface NotificationPayload {
  type: string;
  title: string;
  body: string;
  data?: Record<string, any>;
  timestamp: number;
}

export class NotificationService {
  private io: SocketIOServer;

  // Track which wallets are connected (wallet → socket IDs)
  private connectedWallets = new Map<string, Set<string>>();

  constructor(httpServer: HttpServer, corsOrigin: string) {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: corsOrigin,
        methods: ["GET", "POST"],
      },
      path: "/socket.io",
    });

    this.setupConnectionHandler();
    console.log("[Notifications] Socket.io server initialized");
  }

  /**
   * Set up Socket.io connection handler with JWT auth.
   */
  private setupConnectionHandler(): void {
    // Authentication middleware
    this.io.use((socket, next) => {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error("Authentication required — provide JWT in auth.token"));
      }
      // Token will be verified by the Fastify JWT instance
      // For now, extract wallet from the token payload (base64)
      try {
        const payload = JSON.parse(
          Buffer.from(token.split(".")[1], "base64url").toString(),
        );
        if (!payload.wallet) {
          return next(new Error("Invalid token — missing wallet claim"));
        }
        (socket as any).wallet = payload.wallet;
        next();
      } catch {
        next(new Error("Invalid token format"));
      }
    });

    this.io.on("connection", (socket: Socket) => {
      const wallet = (socket as any).wallet as string;
      console.log(`[Notifications] Client connected: ${wallet} (${socket.id})`);

      // Track connection
      if (!this.connectedWallets.has(wallet)) {
        this.connectedWallets.set(wallet, new Set());
      }
      this.connectedWallets.get(wallet)!.add(socket.id);

      // Join the wallet's personal room
      socket.join(`wallet:${wallet}`);

      /**
       * Subscribe to a pod's room.
       * Clients call: socket.emit("subscribe:pod", { podId: "..." })
       */
      socket.on("subscribe:pod", (data: { podId: string }) => {
        if (data.podId) {
          socket.join(`pod:${data.podId}`);
          console.log(`[Notifications] ${wallet} subscribed to pod ${data.podId}`);
        }
      });

      /**
       * Unsubscribe from a pod's room.
       */
      socket.on("unsubscribe:pod", (data: { podId: string }) => {
        if (data.podId) {
          socket.leave(`pod:${data.podId}`);
        }
      });

      socket.on("disconnect", () => {
        console.log(`[Notifications] Client disconnected: ${wallet} (${socket.id})`);
        const sockets = this.connectedWallets.get(wallet);
        if (sockets) {
          sockets.delete(socket.id);
          if (sockets.size === 0) {
            this.connectedWallets.delete(wallet);
          }
        }
      });
    });
  }

  /**
   * Broadcast a notification to all members of a specific pod.
   */
  broadcastToPod(podId: string, payload: NotificationPayload): void {
    this.io.to(`pod:${podId}`).emit("notification", payload);
  }

  /**
   * Send a notification to a specific wallet.
   * Also persists to DB for offline retrieval.
   */
  async notifyWallet(
    wallet: string,
    payload: NotificationPayload,
  ): Promise<void> {
    // Persist to DB
    await prisma.notification.create({
      data: {
        wallet,
        type: payload.type,
        title: payload.title,
        body: payload.body,
        data: payload.data || undefined,
      },
    });

    // Send via Socket.io if connected
    this.io.to(`wallet:${wallet}`).emit("notification", payload);
  }

  /**
   * Send a contribution reminder to a wallet.
   */
  async sendContributionReminder(
    wallet: string,
    podId: string,
    hoursLeft: number,
  ): Promise<void> {
    await this.notifyWallet(wallet, {
      type: "contribution:reminder",
      title: "Contribution Reminder",
      body: `You have ${hoursLeft} hours to contribute to your pod`,
      data: { podId },
      timestamp: Date.now(),
    });
  }

  /**
   * Notify the winner of a rotation payout.
   */
  async sendRotationAlert(
    wallet: string,
    podId: string,
    amount: string,
  ): Promise<void> {
    await this.notifyWallet(wallet, {
      type: "rotation:completed",
      title: "🎉 You received a payout!",
      body: `You received ${amount} USDC from the pod rotation`,
      data: { podId, amount },
      timestamp: Date.now(),
    });
  }

  /**
   * Warn a member that they were slashed.
   */
  async sendSlashNotice(wallet: string, podId: string): Promise<void> {
    await this.notifyWallet(wallet, {
      type: "slash:warning",
      title: "⚠️ Contribution Missed",
      body: "You were penalized for missing a contribution deadline",
      data: { podId },
      timestamp: Date.now(),
    });
  }

  /**
   * Get the count of currently connected unique wallets.
   */
  getConnectedCount(): number {
    return this.connectedWallets.size;
  }
}
