import React, { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import './App.css';
import GameBoard from './components/GameBoard';
import GamePanels from './components/GamePanels';

const SOCKET_URL = 'http://localhost:5000';

const PAWNS = [
  { name: 'Gold', color: '#EAB308' },
  { name: 'Red', color: '#EF4444' },
  { name: 'Orange', color: '#F97316' },
  { name: 'Purple', color: '#8B5CF6' },
  { name: 'Green', color: '#22C55E' },
  { name: 'Pink', color: '#EC4899' },
  { name: 'Blue', color: '#3B82F6' },
  { name: 'Teal', color: '#14B8A6' },
];

export default function App() {
  const [socket, setSocket] = useState(null);
  const [view, setView] = useState('home'); // home | waiting | game
  const [room, setRoom] = useState(null);
  const [myId, setMyId] = useState(null);
  const [toast, setToast] = useState('');
  const [copied, setCopied] = useState(false);

  // Lobby form state
  const [playerName, setPlayerName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(0);
  const [settings, setSettings] = useState({
    initialCash: 150000,
    maxPlayers: 6,
    salary: 20000
  });

  const socketRef = useRef(null);

  // Show toast helper
  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }, []);

  useEffect(() => {
    const s = io(SOCKET_URL, { transports: ['websocket'] });
    socketRef.current = s;
    setSocket(s);

    s.on('connect', () => setMyId(s.id));

    s.on('room_created', ({ roomCode, room }) => {
      setRoom(room);
      setView('waiting');
    });

    s.on('room_updated', (updatedRoom) => {
      setRoom(updatedRoom);
    });

    s.on('game_started', (updatedRoom) => {
      setRoom(updatedRoom);
      setView('game');
    });

    s.on('game_updated', (updatedRoom) => {
      setRoom(updatedRoom);
    });

    s.on('trade_proposed', (trade) => {
      setRoom(prev => prev ? { ...prev, activeTrade: trade } : prev);
    });

    s.on('trade_resolved', ({ accepted, room: updatedRoom }) => {
      if (updatedRoom) setRoom(updatedRoom);
      showToast(accepted ? 'Trade accepted!' : 'Trade rejected.');
    });

    s.on('chat_updated', (chat) => {
      setRoom(prev => prev ? { ...prev, chat } : prev);
    });

    s.on('error_msg', (msg) => {
      showToast(msg);
    });

    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code) setJoinCode(code.toUpperCase());

    return () => s.disconnect();
  }, [showToast]);

  const handleCreate = () => {
    if (!playerName.trim()) { showToast('Please enter your name!'); return; }
    const av = PAWNS[selectedAvatar];
    socketRef.current.emit('create_room', {
      playerName: playerName.trim(),
      avatar: av.color,
      settings
    });
  };

  const handleJoin = () => {
    if (!playerName.trim()) { showToast('Please enter your name!'); return; }
    if (!joinCode.trim()) { showToast('Please enter a room code!'); return; }
    const av = PAWNS[selectedAvatar];
    socketRef.current.emit('join_room', {
      roomCode: joinCode.trim().toUpperCase(),
      playerName: playerName.trim(),
      avatar: av.color,
    });
    setRoom(null);
    socketRef.current.once('room_updated', (r) => {
      setRoom(r);
      setView('waiting');
    });
  };

  const handleStart = () => {
    if (!room) return;
    socketRef.current.emit('start_game', { roomCode: room.code });
  };

  const handleUpdateSettings = (newSettings) => {
    if (!room) return;
    socketRef.current.emit('update_settings', { roomCode: room.code, settings: newSettings });
    setSettings(newSettings);
  };

  const copyRoomLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const isOwner = room && myId && room.ownerId === myId;

  if (view === 'game' && room && socket) {
    return (
      <div className="page-wrapper">
        <div className="game-page">
          {/* Left Sidebar */}
          <GamePanels
            room={room}
            socket={socket}
            myId={myId}
            side="left"
            showToast={showToast}
          />

          {/* Main Board */}
          <main className="game-main">
            <GameBoard room={room} myId={myId} socket={socket} showToast={showToast} />
          </main>

          {/* Right Sidebar */}
          <GamePanels
            room={room}
            socket={socket}
            myId={myId}
            side="right"
            showToast={showToast}
          />
        </div>

        {/* Win Screen */}
        {room.gameState === 'ENDED' && (
          <WinScreen room={room} onPlayAgain={() => window.location.reload()} />
        )}

        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  if (view === 'waiting' && room) {
    return (
      <div className="page-wrapper">
        <div className="waiting-room">
          <div className="waiting-room-header">
            <div className="logo-icon" style={{ margin: '0 auto 12px' }}>K</div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 900 }}>
              <span style={{ background: 'linear-gradient(135deg, var(--gold), #d4a012)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>KOTIPOTI</span>
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '2px' }}>Waiting Room Lobby</p>
            
            <div className="room-code-badge">
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.04em' }}>ROOM CODE</div>
                <div className="code">{room.code}</div>
              </div>
              <button className="copy-btn" onClick={copyRoomLink}>
                {copied ? 'Copied!' : 'Copy Link'}
              </button>
            </div>
          </div>

          <div className="waiting-content">
            {/* Players Grid Card */}
            <div className="settings-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h3 style={{ fontSize: '0.92rem', fontWeight: 700 }}>Players ({room.players.length}/{room.settings?.maxPlayers || 6})</h3>
                {isOwner && room.players.length >= 2 && (
                  <button className="btn btn-primary btn-sm" onClick={handleStart}>
                    Start Game
                  </button>
                )}
              </div>
              <div className="players-grid">
                {room.players.map((p) => (
                  <div key={p.id} className="player-slot filled">
                    <div className="player-pawn-lg" style={{ background: p.avatar, color: '#fff' }}>
                      {p.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="player-name">{p.name}</div>
                    {p.id === room.ownerId ? (
                      <div className="owner-badge">Host</div>
                    ) : null}
                    {p.id === myId && <div style={{ fontSize: '0.68rem', color: 'var(--blue)', fontWeight: 600 }}>You</div>}
                  </div>
                ))}
                {Array.from({ length: Math.max(0, (room.settings?.maxPlayers || 6) - room.players.length) }).map((_, i) => (
                  <div key={`empty-${i}`} className="player-slot empty">
                    <div className="placeholder">Open Slot</div>
                  </div>
                ))}
              </div>
              {!isOwner && (
                <p style={{ marginTop: '16px', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Waiting for host to launch game...
                </p>
              )}
            </div>

            {/* Game Setup Panel */}
            <div className="settings-panel">
              <h3>Game Settings</h3>
              <div className="divider" style={{ margin: '4px 0 8px' }} />
              
              <div className="settings-row">
                <label>Starting Money</label>
                <select
                  className="input"
                  value={settings.initialCash}
                  onChange={e => {
                    const v = { ...settings, initialCash: parseInt(e.target.value) };
                    setSettings(v);
                    if (isOwner) handleUpdateSettings(v);
                  }}
                  disabled={!isOwner}
                  style={{ fontSize: '0.8rem', padding: '6px 10px' }}
                >
                  <option value={100000}>৳1,00,000</option>
                  <option value={150000}>৳1,50,000</option>
                  <option value={200000}>৳2,00,000</option>
                  <option value={300000}>৳3,00,000</option>
                </select>
              </div>

              <div className="settings-row">
                <label>Max Players Allowed</label>
                <select
                  className="input"
                  value={settings.maxPlayers}
                  onChange={e => {
                    const v = { ...settings, maxPlayers: parseInt(e.target.value) };
                    setSettings(v);
                    if (isOwner) handleUpdateSettings(v);
                  }}
                  disabled={!isOwner}
                  style={{ fontSize: '0.8rem', padding: '6px 10px' }}
                >
                  {[2, 3, 4, 5, 6].map(n => (
                    <option key={n} value={n}>{n} Players</option>
                  ))}
                </select>
              </div>

              <div className="settings-row">
                <label>GO salary</label>
                <select
                  className="input"
                  value={settings.salary}
                  onChange={e => {
                    const v = { ...settings, salary: parseInt(e.target.value) };
                    setSettings(v);
                    if (isOwner) handleUpdateSettings(v);
                  }}
                  disabled={!isOwner}
                  style={{ fontSize: '0.8rem', padding: '6px 10px' }}
                >
                  <option value={15000}>৳15,000</option>
                  <option value={20000}>৳20,000</option>
                  <option value={25000}>৳25,000</option>
                  <option value={30000}>৳30,000</option>
                </select>
              </div>

              <div className="divider" style={{ marginTop: '8px' }} />
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                Send the room code to your friends. Minimum 2 players are required to start.<br />
                <span style={{ color: 'var(--gold)', fontWeight: 600 }}>Rules:</span> Landing exactly on GO awards a 25% extra bonus. Players with a negative balance cannot roll the dice until they mortgage properties or sell houses to raise cash.
              </p>
            </div>
          </div>
        </div>
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  // Home / Landing Page
  return (
    <div className="page-wrapper">
      <div className="lobby-page">
        <div className="lobby-header">
          <div className="lobby-logo">
            <div className="logo-icon">K</div>
            <div>
              <h1 style={{ fontSize: '2rem', lineHeight: 1 }}>
                <span style={{ background: 'linear-gradient(135deg, var(--gold), #d4a012)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>KOTIPOTI</span>
              </h1>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: '2px' }}>Bangladesh Monopoly</div>
            </div>
          </div>
          <p className="lobby-tagline">
            Buy Dhaka's famous landmarks, construct luxury hotels, trade properties, collect high rent and become the ultimate millionaire!
          </p>
        </div>

        {/* Identity Section Card */}
        <div className="lobby-card" style={{ width: '100%', maxWidth: '680px', marginBottom: '20px', padding: '24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="input-group">
              <label>Your Name</label>
              <input
                className="input"
                placeholder="e.g. Rahim Bhai"
                value={playerName}
                onChange={e => setPlayerName(e.target.value)}
                maxLength={20}
              />
            </div>
            <div className="pawn-picker">
              <label>Pawn Color</label>
              <div className="pawn-grid">
                {PAWNS.map((pawn, i) => (
                  <button
                    key={i}
                    className={`pawn-option ${selectedAvatar === i ? 'selected' : ''}`}
                    style={{ background: pawn.color }}
                    onClick={() => setSelectedAvatar(i)}
                    title={pawn.name}
                  >
                    <div className="pawn-piece" style={{ background: pawn.color }} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="lobby-cards">
          {/* Create Room */}
          <div className="lobby-card">
            <h2>Create Room</h2>
            <p className="subtitle">Start a new custom room lobby</p>
            <div className="form-stack">
              <div className="input-group">
                <label>Starting Money</label>
                <select className="input" value={settings.initialCash} onChange={e => setSettings(s => ({ ...s, initialCash: parseInt(e.target.value) }))}>
                  <option value={100000}>৳1,00,000</option>
                  <option value={150000}>৳1,50,000</option>
                  <option value={200000}>৳2,00,000</option>
                  <option value={300000}>৳3,00,000</option>
                </select>
              </div>
              <div className="input-group">
                <label>Max Players</label>
                <select className="input" value={settings.maxPlayers} onChange={e => setSettings(s => ({ ...s, maxPlayers: parseInt(e.target.value) }))}>
                  {[2,3,4,5,6].map(n => <option key={n} value={n}>{n} Players</option>)}
                </select>
              </div>
              <div className="input-group">
                <label>Salary (GO)</label>
                <select className="input" value={settings.salary} onChange={e => setSettings(s => ({ ...s, salary: parseInt(e.target.value) }))}>
                  <option value={15000}>৳15,000</option>
                  <option value={20000}>৳20,000</option>
                  <option value={25000}>৳25,000</option>
                  <option value={30000}>৳30,000</option>
                </select>
              </div>
              <button className="btn btn-primary btn-full" onClick={handleCreate} style={{ marginTop: '8px', padding: '10px 18px' }}>
                Create Game Room
              </button>
            </div>
          </div>

          {/* Join Room */}
          <div className="lobby-card">
            <h2>Join Room</h2>
            <p className="subtitle">Connect to an existing lobby code</p>
            <div className="form-stack">
              <div className="input-group">
                <label>Room Code</label>
                <div className="code-input-wrapper">
                  <input
                    className="input"
                    placeholder="LOBBY CODE"
                    value={joinCode}
                    onChange={e => setJoinCode(e.target.value.toUpperCase())}
                    maxLength={6}
                  />
                </div>
              </div>
              <button className="btn btn-secondary btn-full" onClick={handleJoin} style={{ marginTop: '8px', padding: '10px 18px' }}>
                Join Game Room
              </button>
              <div className="divider" style={{ margin: '12px 0' }} />
              <div style={{ textAlign: 'center' }}>
                <span className="badge badge-gold">2–6 Players</span>{' '}
                <span className="badge badge-green">Real-time</span>{' '}
                <span className="badge badge-red">Bangladesh theme</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function WinScreen({ room, onPlayAgain }) {
  const winner = room.players.find(p => !p.isBankrupt);
  const confetti = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    color: ['#EAB308', '#22C55E', '#3B82F6', '#EF4444', '#8B5CF6', '#14B8A6'][i % 6],
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 2}s`,
    duration: `${2 + Math.random() * 3}s`,
    size: `${8 + Math.random() * 8}px`,
  }));

  return (
    <div className="win-screen">
      {confetti.map(c => (
        <div
          key={c.id}
          className="confetti-piece"
          style={{
            left: c.left,
            top: '-20px',
            background: c.color,
            width: c.size,
            height: c.size,
            animationDelay: c.delay,
            animationDuration: c.duration,
          }}
        />
      ))}
      <div className="win-card">
        <div className="win-trophy" style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '14px' }}>VICTORY</div>
        <h1>Game Over!</h1>
        <p style={{ marginTop: '6px' }}>
          <span className="winner-name" style={{ fontSize: '1.5rem', fontWeight: 800 }}>{winner?.name || 'Someone'}</span>
        </p>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 20px' }}>
          is the ultimate <span style={{ color: 'var(--gold)', fontWeight: 600 }}>KOTIPOTI MILLIONAIRE</span>!
        </p>
        
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '24px' }}>
          {room.players
            .sort((a, b) => b.balance - a.balance)
            .map((p, i) => (
              <div key={p.id} style={{ textAlign: 'center', opacity: p.isBankrupt ? 0.4 : 1, width: '70px' }}>
                <div className="player-pawn-sm" style={{ background: p.avatar, color: '#fff', margin: '0 auto 4px', width: '32px', height: '32px', fontSize: '11px', border: i === 0 ? '2px solid var(--gold)' : '2.5px solid rgba(255,255,255,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {p.name.substring(0, 2).toUpperCase()}
                </div>
                <div style={{ fontSize: '0.72rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
                <div style={{ fontSize: '0.68rem', color: 'var(--green)', fontWeight: 600 }}>৳{(p.balance / 1000).toFixed(0)}K</div>
              </div>
          ))}
        </div>
        
        <button className="btn btn-primary btn-lg" onClick={onPlayAgain} style={{ padding: '10px 24px', fontSize: '0.9rem' }}>
          Play Again
        </button>
      </div>
    </div>
  );
}
