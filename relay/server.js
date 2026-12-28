// Minimal Node.js WebSocket relay server for Whiteboard Cat live rooms
// Install: npm init -y && npm install ws
// Run: PORT=8080 node server.js

const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT || 8080);

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Whiteboard Cat WebSocket relay running');
});

const wss = new WebSocketServer({ server });

// Map<roomId, Set<WebSocket>>
const rooms = new Map();

function joinRoom(ws, roomId) {
  const clean = String(roomId || '').trim().replace(/[^a-zA-Z0-9-]/g, '');
  if (!clean) return;
  if (ws.joinedRoom && ws.joinedRoom !== clean) {
    leaveRoom(ws);
  }
  ws.joinedRoom = clean;
  if (!rooms.has(clean)) {
    rooms.set(clean, new Set());
  }
  rooms.get(clean).add(ws);
}

function leaveRoom(ws) {
  const prev = ws.joinedRoom;
  if (!prev) return;
  const set = rooms.get(prev);
  if (set) {
    set.delete(ws);
    if (set.size === 0) {
      rooms.delete(prev);
    }
  }
  ws.joinedRoom = '';
}

wss.on('connection', (ws) => {
  ws.joinedRoom = '';
  ws.isAlive = true;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (rawData) => {
    let msg = null;
    try {
      msg = JSON.parse(String(rawData || ''));
    } catch (_e) {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    const targetRoom = String(msg.room || ws.joinedRoom || '')
      .trim()
      .replace(/[^a-zA-Z0-9-]/g, '');

    if (msg.type === 'join-room') {
      joinRoom(ws, targetRoom);
      return;
    }

    if (!targetRoom) return;
    if (!ws.joinedRoom) {
      joinRoom(ws, targetRoom);
    }

    const peers = rooms.get(targetRoom);
    if (!peers) return;

    const outbound = JSON.stringify({ ...msg, room: targetRoom });
    for (const client of peers) {
      if (client !== ws && client.readyState === 1) {
        try {
          client.send(outbound);
        } catch (_e) {}
      }
    }
  });

  ws.on('close', () => {
    leaveRoom(ws);
  });

  ws.on('error', () => {
    leaveRoom(ws);
  });
});

// Keep connections healthy across NAT/proxies
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      leaveRoom(ws);
      try { ws.terminate(); } catch (_e) {}
      continue;
    }
    ws.isAlive = false;
    try { ws.ping(); } catch (_e) {}
  }
}, 25000);

wss.on('close', () => {
  clearInterval(heartbeat);
});

server.listen(PORT, () => {
  console.log(`Relay server listening on port ${PORT}`);
});
