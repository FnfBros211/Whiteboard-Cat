// Relay server for Whiteboard Cat live rooms with in-memory room state & roster caching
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

// Map<roomId, { shapes: Map<syncId, { tag, drawOrder, attrs }>, items: Map<syncId, object>, users: Map<string, object> }>
const roomStates = new Map();

function normalizeUserKey(name) {
  return String(name || '').trim().toLowerCase();
}

function getOrCreateRoomState(roomId) {
  if (!roomStates.has(roomId)) {
    roomStates.set(roomId, {
      shapes: new Map(),
      items: new Map(),
      users: new Map(),
    });
  }
  const st = roomStates.get(roomId);
  if (!st.users) st.users = new Map();
  return st;
}

function upsertRoomUser(roomId, msg, forceActive = null) {
  if (!roomId || !msg || typeof msg !== 'object') return null;
  const st = getOrCreateRoomState(roomId);
  const rawName = String(msg.userName || msg.authorName || msg.username || '').trim();
  const peerId = String(msg.senderId || msg.peerId || '').trim();
  const displayName = rawName || (peerId ? `Anon_${peerId.slice(-4)}` : '');
  const key = normalizeUserKey(displayName) || (peerId ? `peer:${peerId}` : '');
  if (!key) return null;

  const existing = st.users.get(key) || {
    peerId: peerId || key,
    name: displayName,
    isAnon: !rawName,
    active: true,
    firstSeen: Date.now(),
    lastSeen: Date.now(),
  };

  if (displayName) existing.name = displayName;
  if (peerId) existing.peerId = peerId;
  if (rawName) existing.isAnon = false;
  if (typeof forceActive === 'boolean') {
    existing.active = forceActive;
  } else if (typeof msg.active === 'boolean') {
    existing.active = msg.active;
  } else {
    existing.active = true;
  }
  existing.lastSeen = Date.now();

  st.users.set(key, existing);
  return existing;
}

function markRoomUserInactiveByPeer(roomId, peerId) {
  if (!roomId || !peerId) return null;
  const st = roomStates.get(roomId);
  if (!st || !st.users) return null;
  for (const u of st.users.values()) {
    if (u.peerId === peerId) {
      u.active = false;
      u.lastSeen = Date.now();
      return u;
    }
  }
  return null;
}

function sendCachedRoomRoster(ws, roomId, targetSenderId) {
  const st = roomStates.get(roomId);
  if (!st || !st.users || st.users.size === 0) return;
  const users = Array.from(st.users.values());
  const payload = JSON.stringify({
    type: 'room-users',
    room: roomId,
    senderId: 'server-cache',
    targetSenderId: targetSenderId || '',
    users,
  });
  if (ws && ws.readyState === 1) {
    try { ws.send(payload); } catch (_e) {}
  }
}

function recordMessageInRoomState(roomId, msg) {
  if (!roomId || !msg || typeof msg !== 'object') return;
  const st = getOrCreateRoomState(roomId);
  const pType = String(msg.type || '');

  if (pType === 'presence-leave' || pType === 'user-leave') {
    if (msg.senderId || msg.peerId) {
      markRoomUserInactiveByPeer(roomId, String(msg.senderId || msg.peerId));
    }
    if (msg.userName || msg.authorName || msg.username) {
      upsertRoomUser(roomId, msg, false);
    }
  } else if (pType !== 'sync-request' && pType !== 'sync-state' && pType !== 'room-users') {
    if (msg.senderId || msg.userName || msg.authorName || msg.username) {
      upsertRoomUser(roomId, msg, typeof msg.active === 'boolean' ? msg.active : true);
    }
  }

  if (pType === 'stroke-start' || pType === 'stroke-update' || pType === 'stroke-end') {
    const syncId = String(msg.syncId || msg.id || '');
    if (!syncId) return;
    const prev = st.shapes.get(syncId) || { tag: msg.tag || 'path', drawOrder: st.shapes.size + 1, attrs: {} };
    const drawOrder = Number(
      msg.drawOrder ||
      msg.attrs?.['data-draw-order'] ||
      prev.drawOrder ||
      prev.attrs?.['data-draw-order'] ||
      (st.shapes.size + 1)
    );
    const mergedAttrs = {
      ...prev.attrs,
      ...(msg.attrs || {}),
      'data-sync-id': syncId,
      'data-draw-order': String(drawOrder),
    };
    st.shapes.set(syncId, {
      tag: msg.tag || prev.tag || 'path',
      drawOrder,
      attrs: mergedAttrs,
    });
  } else if (pType === 'item-upsert' && msg.item && msg.item.syncId) {
    const prevItem = st.items.get(msg.item.syncId) || {};
    st.items.delete(msg.item.syncId);
    st.items.set(msg.item.syncId, { ...prevItem, ...msg.item });
  } else if (pType === 'batch-upsert' && Array.isArray(msg.elements)) {
    for (const entry of msg.elements) {
      if (!entry || !entry.syncId) continue;
      if (entry.kind === 'item' && entry.item) {
        const prevItem = st.items.get(entry.syncId) || {};
        st.items.delete(entry.syncId);
        st.items.set(entry.syncId, { ...prevItem, ...entry.item, syncId: entry.syncId });
      } else if (entry.kind === 'svg' && entry.tag && entry.attrs) {
        const prev = st.shapes.get(entry.syncId) || { tag: entry.tag, drawOrder: st.shapes.size + 1, attrs: {} };
        const drawOrder = Number(
          entry.drawOrder ||
          entry.attrs?.['data-draw-order'] ||
          prev.drawOrder ||
          prev.attrs?.['data-draw-order'] ||
          (st.shapes.size + 1)
        );
        st.shapes.delete(entry.syncId);
        st.shapes.set(entry.syncId, {
          tag: entry.tag || prev.tag,
          drawOrder,
          attrs: {
            ...prev.attrs,
            ...entry.attrs,
            'data-sync-id': entry.syncId,
            'data-draw-order': String(drawOrder),
          },
        });
      }
    }
  } else if (pType === 'shape-remove' || pType === 'element-remove') {
    const syncId = String(msg.syncId || msg.id || '');
    if (syncId) {
      st.shapes.delete(syncId);
      st.items.delete(syncId);
    }
  } else if ((pType === 'sync-state' || pType === 'room-state' || pType === 'snapshot') && msg.state) {
    const snap = msg.state;
    if (Array.isArray(snap.shapes)) {
      snap.shapes.forEach((s, idx) => {
        if (!s || !s.tag || !s.attrs) return;
        const syncId = String(s.attrs['data-sync-id'] || s.syncId || ('shape_' + idx));
        const drawOrder = Number(s.drawOrder || s.attrs?.['data-draw-order'] || (idx + 1));
        st.shapes.set(syncId, {
          tag: s.tag,
          drawOrder,
          attrs: {
            ...s.attrs,
            'data-sync-id': syncId,
            'data-draw-order': String(drawOrder),
          },
        });
      });
    }
    if (Array.isArray(snap.items)) {
      snap.items.forEach((it, idx) => {
        if (!it) return;
        const syncId = String(it.syncId || ('item_' + idx));
        st.items.set(syncId, { ...it, syncId });
      });
    }
  }
}

function sendCachedRoomSnapshot(ws, roomId, targetSenderId) {
  const st = roomStates.get(roomId);
  if (!st) return;
  const shapes = Array.from(st.shapes.values()).sort(
    (a, b) =>
      Number(a?.drawOrder || a?.attrs?.['data-draw-order'] || 0) -
      Number(b?.drawOrder || b?.attrs?.['data-draw-order'] || 0)
  );
  const items = Array.from(st.items.values());
  if (shapes.length > 0 || items.length > 0) {
    const payload = JSON.stringify({
      type: 'sync-state',
      room: roomId,
      senderId: 'server-cache',
      targetSenderId: targetSenderId || '',
      state: {
        version: 1,
        id: roomId,
        shapes,
        items,
      },
    });
    if (ws && ws.readyState === 1) {
      try { ws.send(payload); } catch (_e) {}
    }
  }
  sendCachedRoomRoster(ws, roomId, targetSenderId);
}

const roomCleanupTimers = new Map();
function cancelRoomCacheCleanup(roomId) {
  const t = roomCleanupTimers.get(roomId);
  if (t) {
    clearTimeout(t);
    roomCleanupTimers.delete(roomId);
  }
}
function scheduleRoomCacheCleanup(roomId, delayMs = 30 * 60 * 1000) {
  cancelRoomCacheCleanup(roomId);
  const timer = setTimeout(() => {
    roomCleanupTimers.delete(roomId);
    if (!rooms.has(roomId) || rooms.get(roomId).size === 0) {
      roomStates.delete(roomId);
    }
  }, delayMs);
  if (typeof timer.unref === 'function') timer.unref();
  roomCleanupTimers.set(roomId, timer);
}

function joinRoom(ws, roomId) {
  const clean = String(roomId || '').trim().replace(/[^a-zA-Z0-9-]/g, '');
  if (!clean) return;
  cancelRoomCacheCleanup(clean);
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
  if (ws.peerId) {
    markRoomUserInactiveByPeer(prev, ws.peerId);
  }
  const set = rooms.get(prev);
  if (set) {
    set.delete(ws);
    if (set.size === 0) {
      rooms.delete(prev);
      scheduleRoomCacheCleanup(prev);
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

    if (msg.senderId) ws.peerId = String(msg.senderId);
    if (msg.userName || msg.authorName || msg.username) {
      ws.userName = String(msg.userName || msg.authorName || msg.username).trim();
    }

    const targetRoom = String(msg.room || ws.joinedRoom || '')
      .trim()
      .replace(/[^a-zA-Z0-9-]/g, '');

    if (msg.type === 'join-room') {
      joinRoom(ws, targetRoom);
      upsertRoomUser(targetRoom, msg, true);
      sendCachedRoomSnapshot(ws, targetRoom, msg.senderId || '');
      return;
    }

    if (!targetRoom) return;
    if (!ws.joinedRoom) {
      joinRoom(ws, targetRoom);
    }

    if (msg.type === 'sync-request') {
      sendCachedRoomSnapshot(ws, targetRoom, msg.senderId || '');
    } else {
      recordMessageInRoomState(targetRoom, msg);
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
    const roomToNotify = ws.joinedRoom;
    const departedUser = ws.peerId ? markRoomUserInactiveByPeer(roomToNotify, ws.peerId) : null;
    leaveRoom(ws);
    if (roomToNotify && rooms.has(roomToNotify)) {
      const leaveMsg = JSON.stringify({
        type: 'user-leave',
        room: roomToNotify,
        senderId: ws.peerId || '',
        userName: departedUser?.name || ws.userName || '',
        active: false,
      });
      for (const client of rooms.get(roomToNotify)) {
        if (client !== ws && client.readyState === 1) {
          try { client.send(leaveMsg); } catch (_e) {}
        }
      }
    }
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
