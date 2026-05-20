import React, { useState, useRef, useEffect } from 'react';
import { BOARD_SPACES } from '../boardData';

export default function GameCenter({ room, socket, myId, showToast }) {
  const activePlayer = room.players[room.turnIndex];
  const isMyTurn = activePlayer?.id === myId;
  const me = room.players.find(p => p.id === myId);
  const [rolling, setRolling] = useState(false);
  const [hasRolled, setHasRolled] = useState(false);
  const [awaitingEndTurn, setAwaitingEndTurn] = useState(false);

  // Track turn changes - reset hasRolled when turn index changes
  const prevTurnIndex = useRef(room.turnIndex);
  if (prevTurnIndex.current !== room.turnIndex) {
    prevTurnIndex.current = room.turnIndex;
    setHasRolled(false);
    setAwaitingEndTurn(false);
  }

  // Handle doubles re-roll: when awaiting end turn and server confirms (logs update but turn stays)
  const prevLogsLen = useRef(room.logs.length);
  useEffect(() => {
    if (room.logs.length !== prevLogsLen.current) {
      prevLogsLen.current = room.logs.length;
      if (awaitingEndTurn && isMyTurn) {
        // Server confirmed doubles - allow another roll
        setAwaitingEndTurn(false);
        setHasRolled(false);
      }
    }
  }, [room.logs.length, awaitingEndTurn, isMyTurn]);

  const handleRoll = () => {
    if (!isMyTurn || hasRolled || rolling) return;
    setRolling(true);
    setTimeout(() => {
      socket.emit('roll_dice', { roomCode: room.code });
      setRolling(false);
      setHasRolled(true);
    }, 650);
  };

  const handleEndTurn = () => {
    if (!isMyTurn) return;
    setAwaitingEndTurn(true);
    socket.emit('end_turn', { roomCode: room.code });
    // Do NOT reset hasRolled here - wait for server to confirm turn change
  };

  const handleBuy = () => {
    socket.emit('buy_property', { roomCode: room.code });
  };

  const handleJailPay = () => {
    socket.emit('jail_action', { roomCode: room.code, action: 'pay' });
  };

  const handleJailCard = () => {
    socket.emit('jail_action', { roomCode: room.code, action: 'card' });
  };

  const handleBankrupt = () => {
    if (!window.confirm('Are you sure you want to declare bankruptcy? You will be eliminated from the game.')) return;
    socket.emit('declare_bankruptcy', { roomCode: room.code });
  };

  // Determine the current space
  const currentSpace = activePlayer ? BOARD_SPACES[activePlayer.position] : null;
  const propState = currentSpace ? room.properties?.[currentSpace.id] : null;
  const canBuy = isMyTurn && hasRolled && currentSpace &&
    ['property', 'railroad', 'utility'].includes(currentSpace.type) &&
    propState && !propState.ownerId;

  // Active card
  const activeCard = room.activeCard;

  const formatTakaLocal = (n) => {
    if (!n && n !== 0) return '0';
    return Number(n).toLocaleString('en-IN');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
      {/* Turn Banner */}
      <div className="turn-banner">
        <div className="whose-turn">Current Turn</div>
        <div className="player-name-display" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '4px' }}>
          <span className="player-pawn-sm" style={{ background: activePlayer?.avatar, color: '#fff', width: '22px', height: '22px', fontSize: '9px', fontWeight: 'bold' }}>
            {activePlayer?.name ? activePlayer.name.substring(0, 2).toUpperCase() : '??'}
          </span>
          <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>
            {activePlayer?.name || '...'}
          </span>
          {isMyTurn && <span className="badge badge-gold" style={{ fontSize: '0.62rem', padding: '1px 5px' }}>You</span>}
        </div>
        {activePlayer?.inJail && (
          <div className="jail-notice">In Jail (Turn {activePlayer.jailTurns}/3)</div>
        )}
        {isMyTurn && (
          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Balance: <span style={{ color: me?.balance < 0 ? 'var(--red)' : 'var(--green)', fontWeight: 700 }}>
              {formatTakaLocal(me?.balance)}
            </span>
          </div>
        )}
      </div>

      {/* Active Card */}
      {activeCard && (
        <div className="drawn-card">
          <div className={`card-type ${activeCard.type}`}>
            {activeCard.type === 'chance' ? 'Chance' : 'Community Chest'}
          </div>
          <div className="card-text">{activeCard.text}</div>
        </div>
      )}

      {/* Action Buttons */}
      {isMyTurn ? (
        <div className="action-buttons">
          {/* Negative balance warning */}
          {me?.balance < 0 && (
            <div style={{
              color: 'var(--red)',
              fontSize: '0.72rem',
              fontWeight: 600,
              textAlign: 'center',
              padding: '6px 8px',
              background: 'var(--red-soft)',
              border: '1px solid rgba(248,81,73,0.15)',
              borderRadius: 'var(--radius-sm)',
              lineHeight: 1.3
            }}>
              ⚠️ Negative balance! You cannot roll the dice or end your turn. Mortgage properties or sell houses to raise cash.
            </div>
          )}

          {/* Roll */}
          {!hasRolled && !awaitingEndTurn && (
            <button
              className="btn btn-primary btn-full"
              onClick={handleRoll}
              disabled={rolling || me?.balance < 0}
              id="btn-roll-dice"
              style={{ padding: '10px 18px', fontSize: '0.88rem' }}
            >
              {rolling ? (
                <><div className="spinner" /> Rolling...</>
              ) : (
                'Roll Dice'
              )}
            </button>
          )}

          {/* Awaiting server response */}
          {awaitingEndTurn && (
            <div style={{
              textAlign: 'center',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
              padding: '8px',
            }}>
              <div className="spinner" style={{ margin: '0 auto 4px' }} />
              Processing...
            </div>
          )}

          {/* Jail actions */}
          {!hasRolled && !awaitingEndTurn && activePlayer?.inJail && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
              <button className="btn btn-secondary btn-sm btn-full" onClick={handleJailPay} id="btn-pay-jail">
                Pay 5,000 Fine
              </button>
              {me?.getOutOfJailCards > 0 && (
                <button className="btn btn-secondary btn-sm btn-full" onClick={handleJailCard} id="btn-jail-card">
                  Use Get Out of Jail Card
                </button>
              )}
            </div>
          )}

          {/* Buy Property */}
          {canBuy && (
            <button className="btn btn-success btn-full" onClick={handleBuy} id="btn-buy-property" style={{ padding: '10px 18px', fontSize: '0.88rem' }}>
              Buy - {formatTakaLocal(currentSpace?.price)}
            </button>
          )}

          {/* End Turn */}
          {hasRolled && !activePlayer?.inJail && !awaitingEndTurn && (
            <button
              className="btn btn-secondary btn-full"
              onClick={handleEndTurn}
              disabled={me?.balance < 0}
              id="btn-end-turn"
              style={{ padding: '10px 18px', fontSize: '0.88rem' }}
            >
              End Turn
            </button>
          )}
        </div>
      ) : (
        <div style={{
          textAlign: 'center',
          fontSize: '0.78rem',
          color: 'var(--text-muted)',
          padding: '12px 8px',
          background: 'rgba(255,255,255,0.01)',
          border: '1px dashed var(--border)',
          borderRadius: 'var(--radius-md)',
        }}>
          Waiting for <strong>{activePlayer?.name}</strong> to take action
        </div>
      )}

    </div>
  );
}
