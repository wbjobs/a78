import { WebSocketServer, WebSocket } from 'ws';
import http from 'http';
import app from './app.js';
import { recognizeGesture } from './services/gestureRecognizer.js';
import type {
  TrajectoryMessage,
  StaticGestureMessage,
  GestureResultMessage,
  RegionActionMessage,
  HandRegionAssignment,
} from '../shared/types.js';
import { WEBSOCKET_CONFIG } from '../src/utils/constants.js';

const PORT = process.env.PORT ? parseInt(process.env.PORT) : WEBSOCKET_CONFIG.PORT;

const server = http.createServer(app);

const wss = new WebSocketServer({ server, path: '/ws' });

interface ClientMap {
  [key: string]: {
    ws: WebSocket;
    isAlive: boolean;
  };
}

const clients: ClientMap = {};
let clientIdCounter = 0;
const globalAssignment: HandRegionAssignment = {};

wss.on('connection', (ws) => {
  const clientId = `client_${++clientIdCounter}`;
  clients[clientId] = { ws, isAlive: true };

  console.log(`[WS] Client connected: ${clientId}, total: ${wss.clients.size}`);

  ws.send(
    JSON.stringify({
      type: 'status',
      connected: true,
      clientId,
      message: 'Connected to multi-user gesture recognition server',
      assignment: globalAssignment,
    }),
  );

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      handleMessage(ws, msg, clientId);
    } catch (e) {
      console.error('[WS] Parse error:', e);
    }
  });

  ws.on('pong', () => {
    if (clients[clientId]) clients[clientId].isAlive = true;
  });

  ws.on('close', () => {
    delete clients[clientId];
    console.log(`[WS] Client disconnected: ${clientId}, remaining: ${wss.clients.size}`);
  });

  ws.on('error', (err) => {
    console.error(`[WS] Client ${clientId} error:`, err.message);
  });
});

function handleMessage(ws: WebSocket, msg: { type: string; [k: string]: unknown }, clientId: string) {
  switch (msg.type) {
    case 'trajectory': {
      const trajMsg = msg as unknown as TrajectoryMessage;
      const handId = trajMsg.handId;
      const regionId = trajMsg.regionId;

      if (trajMsg.isComplete && trajMsg.points.length > 10) {
        const result = recognizeGesture(trajMsg.points);
        const response: GestureResultMessage = {
          type: 'gesture_result',
          handId,
          regionId,
          gesture: result.gesture,
          confidence: result.confidence,
          timestamp: Date.now(),
        };
        ws.send(JSON.stringify(response));
        broadcastExcept(clientId, JSON.stringify(response));
        console.log(
          `[WS] ${clientId} | hand=${handId} region=${regionId} trajectory recognized: ${result.gesture} (${(result.confidence * 100).toFixed(1)}%)`,
        );
      }
      break;
    }
    case 'static_gesture': {
      const staticMsg = msg as unknown as StaticGestureMessage;
      broadcastExcept(clientId, JSON.stringify(staticMsg));
      console.log(
        `[WS] ${clientId} | hand=${staticMsg.handId} region=${staticMsg.regionId} static gesture: ${staticMsg.gesture} (${(staticMsg.confidence * 100).toFixed(0)}%)`,
      );
      break;
    }
    case 'region_action': {
      const regionMsg = msg as unknown as RegionActionMessage;
      broadcastExcept(clientId, JSON.stringify(regionMsg));
      console.log(
        `[WS] ${clientId} | hand=${regionMsg.handId} region=${regionMsg.regionId} action: ${regionMsg.action} via ${regionMsg.gesture}`,
      );
      break;
    }
    case 'hand_mapping': {
      const assignment = (msg as any).assignment as HandRegionAssignment;
      if (assignment) {
        Object.assign(globalAssignment, assignment);
        broadcastAll(JSON.stringify(msg));
        console.log(`[WS] ${clientId} updated hand mapping:`, Object.keys(assignment));
      }
      break;
    }
    case 'ping': {
      ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
      break;
    }
    default:
      console.log(`[WS] ${clientId} unknown message type: ${msg.type}`);
  }
}

function broadcastExcept(excludeId: string, data: string) {
  Object.entries(clients).forEach(([id, entry]) => {
    if (id !== excludeId && entry.ws.readyState === WebSocket.OPEN) {
      entry.ws.send(data);
    }
  });
}

function broadcastAll(data: string) {
  Object.entries(clients).forEach(([_, entry]) => {
    if (entry.ws.readyState === WebSocket.OPEN) {
      entry.ws.send(data);
    }
  });
}

const heartbeat = setInterval(() => {
  Object.entries(clients).forEach(([id, entry]) => {
    if (!entry.isAlive) {
      console.log(`[WS] Client ${id} timeout, terminating`);
      entry.ws.terminate();
      delete clients[id];
      return;
    }
    entry.isAlive = false;
    entry.ws.ping();
  });
}, WEBSOCKET_CONFIG.HEARTBEAT_INTERVAL_MS);

wss.on('close', () => {
  clearInterval(heartbeat);
});

server.listen(PORT, () => {
  console.log(`[Server] HTTP/WS listening on port ${PORT}`);
  console.log(`[Server] WebSocket endpoint: ws://localhost:${PORT}/ws`);
  console.log(`[Server] Health check: http://localhost:${PORT}/api/health`);
  console.log(`[Server] Multi-user mode: enabled (up to 4 hands, 3 regions)`);
});
