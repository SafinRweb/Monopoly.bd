import React, { useState, useRef, useEffect } from 'react';
import { BOARD_SPACES } from '../boardData';

const GROUP_COLORS = {
  brown: '#92400E', lightblue: '#0EA5E9', pink: '#EC4899',
  orange: '#F97316', red: '#EF4444', yellow: '#EAB308',
  green: '#22C55E', darkblue: '#3B82F6',
  railroad: '#94A3B8', utility: '#A78BFA',
};

function formatTaka(n) {
  if (!n && n !== 0) return '৳0';
  return '৳' + Number(n).toLocaleString('en-IN');
}

// ─── LEFT SIDEBAR ──────────────────────────────────────────────────────────────
function LeftPanel({ room, socket, myId, showToast }) {
  return (
    <>
      {/* Players Leaderboard */}
      <div className="panel">
        <div className="panel-header">Players</div>
        <div className="panel-body" style={{ gap: '6px' }}>
          {room.players.map((p, i) => {
            const isActive = i === room.turnIndex && room.gameState === 'PLAYING';
            const isMe = p.id === myId;
            const propCount = Object.values(room.properties || {}).filter(pr => pr.ownerId === p.id).length;
            return (
              <div
                key={p.id}
                className={`player-row ${isActive ? 'active-turn' : ''} ${p.isBankrupt ? 'bankrupt' : ''}`}
              >
                <div className="player-pawn-sm" style={{ background: p.avatar, color: '#fff' }}>
                  {p.name.substring(0, 2).toUpperCase()}
                </div>
                <div className="player-info">
                  <div className="name">
                    {p.name}
                    {isMe && <span style={{ fontSize: '0.62rem', color: 'var(--blue)', marginLeft: '4px', fontWeight: 600 }}>you</span>}
                    {p.isBankrupt && <span style={{ fontSize: '0.62rem', color: 'var(--red)', marginLeft: '4px' }}>[Bankrupt]</span>}
                    {p.inJail && <span style={{ fontSize: '0.62rem', color: 'var(--gold)', marginLeft: '4px' }}>[Jail]</span>}
                    {p.getOutOfJailCards > 0 && <span style={{ fontSize: '0.62rem', color: 'var(--purple)', marginLeft: '4px', fontWeight: 700 }}>J×{p.getOutOfJailCards}</span>}
                  </div>
                  <div className={`balance ${p.balance < 20000 ? 'low' : ''}`}>
                    {formatTaka(p.balance)}
                    <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginLeft: '6px', fontSize: '0.68rem' }}>
                      • {propCount} props
                    </span>
                  </div>
                </div>
                {isActive && !p.isBankrupt && <div className="turn-indicator" />}
              </div>
            );
          })}
        </div>
      </div>

      {/* Game Log */}
      <div className="panel game-log-panel" style={{ flex: 1 }}>
        <div className="panel-header">Activity Log</div>
        <div className="game-log-list">
          {[...room.logs].reverse().map((log, i) => (
            <div key={i} className="log-entry">{log}</div>
          ))}
        </div>
      </div>
    </>
  );
}

// ─── RIGHT SIDEBAR ─────────────────────────────────────────────────────────────
function RightPanel({ room, socket, myId, showToast }) {
  const [activeTab, setActiveTab] = useState('assets'); // assets | trade | chat
  const chatEndRef = useRef(null);
  const [chatMsg, setChatMsg] = useState('');

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [room.chat]);

  const me = room.players.find(p => p.id === myId);
  const myProps = Object.entries(room.properties || {})
    .filter(([, pr]) => pr.ownerId === myId)
    .map(([id]) => BOARD_SPACES[parseInt(id)])
    .filter(Boolean);

  const handleBuildHouse = (spaceId) => {
    socket.emit('build_house', { roomCode: room.code, spaceId });
  };

  const handleSellHouse = (spaceId) => {
    socket.emit('sell_house', { roomCode: room.code, spaceId });
  };

  const handleMortgage = (spaceId) => {
    socket.emit('mortgage_property', { roomCode: room.code, spaceId });
  };

  const handleUnmortgage = (spaceId) => {
    socket.emit('unmortgage_property', { roomCode: room.code, spaceId });
  };

  const sendChat = () => {
    if (!chatMsg.trim()) return;
    socket.emit('send_chat', { roomCode: room.code, message: chatMsg.trim() });
    setChatMsg('');
  };

  return (
    <>
      {/* Tab switcher */}
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        <div className="tab-row">
          {[
            { id: 'assets', label: 'Assets' },
            { id: 'trade', label: 'Trade' },
            { id: 'chat', label: 'Chat' },
          ].map(t => (
            <button
              key={t.id}
              className={`tab-btn ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ASSETS TAB */}
        {activeTab === 'assets' && (
          <div className="panel-body" style={{ maxHeight: '290px', overflowY: 'auto' }}>
            {myProps.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', textAlign: 'center', padding: '24px 0' }}>
                No properties owned yet. Buy from the board!
              </div>
            ) : (
              myProps.map(space => {
                const propState = room.properties[space.id];
                const groupColor = GROUP_COLORS[space.group] || '#666';
                return (
                  <div key={space.id} style={{
                    background: 'rgba(255,255,255,0.015)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '8px',
                    marginBottom: '6px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: groupColor, flexShrink: 0 }} />
                      <div style={{ flex: 1, fontSize: '0.78rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {space.name}
                      </div>
                      {propState.mortgaged && (
                        <span className="badge badge-red" style={{ fontSize: '0.62rem', padding: '1px 5px' }}>Mortgaged</span>
                      )}
                    </div>

                    {/* House display */}
                    {space.type === 'property' && !propState.mortgaged && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
                        {propState.houses === 5 ? (
                          <div style={{ width: '14px', height: '8px', background: 'var(--red)', borderRadius: '1px', marginRight: '4px' }} />
                        ) : (
                          Array.from({ length: propState.houses }).map((_, i) => (
                            <div key={i} style={{ width: '8px', height: '8px', background: 'var(--green)', borderRadius: '1px' }} />
                          ))
                        )}
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginLeft: '4px' }}>
                          {propState.houses === 5 ? 'Hotel' : propState.houses === 0 ? 'No houses' : `${propState.houses} house${propState.houses > 1 ? 's' : ''}`}
                        </span>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      {space.type === 'property' && !propState.mortgaged && propState.houses < 5 && (
                        <button className="btn btn-success btn-sm" onClick={() => handleBuildHouse(space.id)} style={{ fontSize: '0.68rem', padding: '3px 6px' }}>
                          +House {formatTaka(space.houseCost)}
                        </button>
                      )}
                      {space.type === 'property' && !propState.mortgaged && propState.houses > 0 && (
                        <button className="btn btn-secondary btn-sm" onClick={() => handleSellHouse(space.id)} style={{ fontSize: '0.68rem', padding: '3px 6px' }}>
                          -House Sell
                        </button>
                      )}
                      {!propState.mortgaged && propState.houses === 0 && (
                        <button className="btn btn-danger btn-sm" onClick={() => handleMortgage(space.id)} style={{ fontSize: '0.68rem', padding: '3px 6px' }}>
                          Mortgage
                        </button>
                      )}
                      {propState.mortgaged && (
                        <button className="btn btn-success btn-sm" onClick={() => handleUnmortgage(space.id)} style={{ fontSize: '0.68rem', padding: '3px 6px' }}>
                          Unmortgage
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TRADE TAB */}
        {activeTab === 'trade' && (
          <TradePanel room={room} socket={socket} myId={myId} me={me} showToast={showToast} />
        )}

        {/* CHAT TAB */}
        {activeTab === 'chat' && (
          <div className="chat-panel">
            <div className="chat-messages">
              {room.chat?.length === 0 && (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', textAlign: 'center', padding: '24px 0' }}>
                  No messages yet. Start chatting!
                </div>
              )}
              {room.chat?.map((msg, i) => (
                <div key={i} className="chat-msg">
                  <div className="chat-avatar" style={{ background: msg.avatar || '#666', color: '#fff', fontSize: '8px', fontWeight: 'bold' }}>
                    {msg.sender?.substring(0, 2).toUpperCase() || '?'}
                  </div>
                  <div className="chat-content">
                    <div className="sender" style={{ color: msg.avatar || 'var(--gold)' }}>
                      {msg.sender} <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: '0.62rem', marginLeft: '4px' }}>{msg.timestamp}</span>
                    </div>
                    <div className="text">{msg.text}</div>
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="chat-input-row">
              <input
                className="input"
                placeholder="Type a message..."
                value={chatMsg}
                onChange={e => setChatMsg(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendChat()}
                maxLength={120}
                id="chat-input"
              />
              <button className="btn btn-primary btn-sm" onClick={sendChat}>Send</button>
            </div>
          </div>
        )}
      </div>

      {/* All Properties Overview */}
      <div className="panel" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div className="panel-header">Property Map</div>
        <div className="panel-body" style={{ gap: '4px', overflowY: 'auto', flex: 1 }}>
          {BOARD_SPACES.filter(s => ['property','railroad','utility'].includes(s.type)).map(space => {
            const propState = room.properties?.[space.id];
            const owner = propState?.ownerId ? room.players.find(p => p.id === propState.ownerId) : null;
            const groupColor = GROUP_COLORS[space.group] || '#666';
            return (
              <div key={space.id} className="prop-item" title={space.name}>
                <div className="prop-color-dot" style={{ background: groupColor }} />
                <div className="prop-item-name">{space.name}</div>
                {propState?.mortgaged && <span className="badge badge-red" style={{ fontSize: '0.55rem', padding: '0px 4px', marginRight: '4px' }}>M</span>}
                {owner ? (
                  <div style={{
                    width: '16px', height: '16px', borderRadius: '50%',
                    background: owner.avatar,
                    display: 'flex', alignItems: 'center', justifycontent: 'center',
                    fontSize: '7px', fontWeight: 'bold', color: '#fff', flexShrink: 0,
                  }} title={owner.name}>
                    {owner.name.substring(0, 2).toUpperCase()}
                  </div>
                ) : (
                  <div className="prop-item-price">{formatTaka(space.price)}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

// ─── TRADE PANEL ──────────────────────────────────────────────────────────────
function TradePanel({ room, socket, myId, me, showToast }) {
  const [targetId, setTargetId] = useState('');
  const [giveCash, setGiveCash] = useState(0);
  const [receiveCash, setReceiveCash] = useState(0);
  const [giveProps, setGiveProps] = useState([]);
  const [receiveProps, setReceiveProps] = useState([]);

  const otherPlayers = room.players.filter(p => p.id !== myId && !p.isBankrupt);
  const myProps = Object.entries(room.properties || {})
    .filter(([, pr]) => pr.ownerId === myId)
    .map(([id]) => BOARD_SPACES[parseInt(id)])
    .filter(Boolean);
  const targetProps = targetId ? Object.entries(room.properties || {})
    .filter(([, pr]) => pr.ownerId === targetId)
    .map(([id]) => BOARD_SPACES[parseInt(id)])
    .filter(Boolean) : [];

  const incomingTrade = room.activeTrade && room.activeTrade.receiverId === myId;

  const handlePropose = () => {
    if (!targetId) { showToast('Select a player to trade with!'); return; }
    
    // Trade rule: Must include at least one property
    if (giveProps.length === 0 && receiveProps.length === 0) {
      showToast('⚠️ Trades must include at least one property!');
      return;
    }

    socket.emit('propose_trade', {
      roomCode: room.code,
      trade: {
        receiverId: targetId,
        giveCash: parseInt(giveCash) || 0,
        receiveCash: parseInt(receiveCash) || 0,
        giveProperties: giveProps,
        receiveProperties: receiveProps,
      }
    });
    showToast('Trade proposal sent!');
    setGiveCash(0); setReceiveCash(0); setGiveProps([]); setReceiveProps([]);
  };

  const handleRespond = (accept) => {
    socket.emit('respond_to_trade', {
      roomCode: room.code,
      tradeId: room.activeTrade.id,
      accept,
    });
  };

  const toggleProp = (arr, setArr, id) => {
    setArr(arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id]);
  };

  return (
    <div className="panel-body" style={{ maxHeight: '290px', overflowY: 'auto', gap: '10px' }}>
      {/* Incoming Trade */}
      {incomingTrade && (
        <div style={{
          background: 'var(--gold-soft)',
          border: '1px solid rgba(240,180,41,0.2)',
          borderRadius: 'var(--radius-md)',
          padding: '10px',
          marginBottom: '6px',
        }}>
          <div style={{ fontWeight: 700, fontSize: '0.8rem', marginBottom: '4px', color: 'var(--gold)' }}>
            Trade Proposal
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            <strong>From:</strong> {room.players.find(p => p.id === room.activeTrade.proposerId)?.name}<br/>
            <strong>Offer:</strong> {formatTaka(room.activeTrade.giveCash)}
            {room.activeTrade.giveProperties.length > 0 && (
              <> + {room.activeTrade.giveProperties.map(id => BOARD_SPACES[id]?.name).join(', ')}</>
            )}<br/>
            <strong>Want:</strong> {formatTaka(room.activeTrade.receiveCash)}
            {room.activeTrade.receiveProperties.length > 0 && (
              <> + {room.activeTrade.receiveProperties.map(id => BOARD_SPACES[id]?.name).join(', ')}</>
            )}
          </div>
          <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
            <button className="btn btn-success btn-sm" onClick={() => handleRespond(true)}>Accept</button>
            <button className="btn btn-danger btn-sm" onClick={() => handleRespond(false)}>Reject</button>
          </div>
        </div>
      )}

      {/* Propose Trade */}
      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.3 }}>
        * Trades must include at least one property
      </div>

      <div className="input-group">
        <label>Trade Partner</label>
        <select className="input" value={targetId} onChange={e => { setTargetId(e.target.value); setReceiveProps([]); }} style={{ padding: '6px 10px', fontSize: '0.8rem' }}>
          <option value="">Select player...</option>
          {otherPlayers.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <div className="input-group">
          <label>You Give Cash</label>
          <input
            className="input"
            type="number"
            min={0}
            value={giveCash}
            onChange={e => setGiveCash(e.target.value)}
            style={{ padding: '6px 8px', fontSize: '0.78rem' }}
          />
        </div>
        <div className="input-group">
          <label>You Ask Cash</label>
          <input
            className="input"
            type="number"
            min={0}
            value={receiveCash}
            onChange={e => setReceiveCash(e.target.value)}
            style={{ padding: '6px 8px', fontSize: '0.78rem' }}
          />
        </div>
      </div>

      {/* Give Properties */}
      {myProps.length > 0 && (
        <div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '4px' }}>
            Offer Properties:
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', maxHeight: '80px', overflowY: 'auto' }}>
            {myProps.map(sp => (
              <label key={sp.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.75rem' }}>
                <input
                  type="checkbox"
                  checked={giveProps.includes(sp.id)}
                  onChange={() => toggleProp(giveProps, setGiveProps, sp.id)}
                  style={{ accentColor: 'var(--gold)' }}
                />
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: GROUP_COLORS[sp.group] || '#666' }} />
                {sp.name}
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Receive Properties */}
      {targetProps.length > 0 && (
        <div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '4px' }}>
            Request Properties:
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', maxHeight: '80px', overflowY: 'auto' }}>
            {targetProps.map(sp => (
              <label key={sp.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.75rem' }}>
                <input
                  type="checkbox"
                  checked={receiveProps.includes(sp.id)}
                  onChange={() => toggleProp(receiveProps, setReceiveProps, sp.id)}
                  style={{ accentColor: 'var(--gold)' }}
                />
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: GROUP_COLORS[sp.group] || '#666' }} />
                {sp.name}
              </label>
            ))}
          </div>
        </div>
      )}

      <button className="btn btn-primary btn-full btn-sm" onClick={handlePropose} disabled={!targetId} style={{ marginTop: '4px' }}>
        Propose Trade
      </button>
    </div>
  );
}

// ─── MAIN EXPORT ──────────────────────────────────────────────────────────────
export default function GamePanels({ room, socket, myId, side, showToast }) {
  if (side === 'left') {
    return (
      <aside className="game-sidebar-left">
        <div style={{
          textAlign: 'center',
          padding: '6px 0 10px',
          fontWeight: 900,
          fontSize: '1.1rem',
          background: 'linear-gradient(135deg, var(--gold), #d4a012)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          letterSpacing: '0.04em',
        }}>
          KOTIPOTI
        </div>
        <LeftPanel room={room} socket={socket} myId={myId} showToast={showToast} />
      </aside>
    );
  }

  return (
    <aside className="game-sidebar-right">
      <RightPanel room={room} socket={socket} myId={myId} showToast={showToast} />
    </aside>
  );
}
