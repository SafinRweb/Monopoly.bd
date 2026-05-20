import React, { useState, useMemo, useEffect, useRef } from 'react';
import { BOARD_SPACES, COLOR_GROUPS } from '../boardData';
import GameCenter from './GameCenter';

// Grid positions: each cell maps to [row, col] in an 11x11 grid (1-indexed)
// Space 0 (Go) at Top-Left. Movement is CLOCKWISE: right along top, down right side, left along bottom, up left side.
const CELL_POSITIONS = (() => {
  const pos = {};
  // Space 0 (GO): Top-Left corner
  pos[0] = { row: 1, col: 1 };

  // Spaces 1-9: Top row going RIGHT
  for (let i = 1; i <= 9; i++) {
    pos[i] = { row: 1, col: 1 + i };
  }

  // Space 10 (Jail): Top-Right corner
  pos[10] = { row: 1, col: 11 };

  // Spaces 11-19: Right column going DOWN
  for (let i = 1; i <= 9; i++) {
    pos[10 + i] = { row: 1 + i, col: 11 };
  }

  // Space 20 (Free Parking): Bottom-Right corner
  pos[20] = { row: 11, col: 11 };

  // Spaces 21-29: Bottom row going LEFT
  for (let i = 1; i <= 9; i++) {
    pos[20 + i] = { row: 11, col: 11 - i };
  }

  // Space 30 (Go to Jail): Bottom-Left corner
  pos[30] = { row: 11, col: 1 };

  // Spaces 31-39: Left column going UP
  for (let i = 1; i <= 9; i++) {
    pos[30 + i] = { row: 11 - i, col: 1 };
  }
  return pos;
})();

const SIDE_MAP = (() => {
  const s = {};
  s[0] = 'corner'; s[10] = 'corner'; s[20] = 'corner'; s[30] = 'corner';
  for (let i = 1; i <= 9; i++) s[i] = 'top';
  for (let i = 11; i <= 19; i++) s[i] = 'right';
  for (let i = 21; i <= 29; i++) s[i] = 'bottom';
  for (let i = 31; i <= 39; i++) s[i] = 'left';
  return s;
})();

// Corner display names
const CORNER_LABELS = {
  0: 'START',
  10: 'JAIL',
  20: 'PARKING',
  30: 'GO TO JAIL',
};

function getCellClass(id) {
  const side = SIDE_MAP[id];
  if (side === 'corner') return 'board-cell cell-corner';
  if (side === 'top') return 'board-cell cell-top';
  if (side === 'bottom') return 'board-cell cell-bottom';
  if (side === 'left') return 'board-cell cell-left';
  if (side === 'right') return 'board-cell cell-right';
  return 'board-cell';
}

function getColorBar(space) {
  if (!space.group || !COLOR_GROUPS[space.group]) return null;
  const color = COLOR_GROUPS[space.group];
  return <div className="cell-color-bar" style={{ background: color }} />;
}

function formatTaka(n) {
  if (!n && n !== 0) return '0';
  return Number(n).toLocaleString('en-IN');
}

function DiceFace({ value, rolling }) {
  const layouts = {
    1: [[1, 1]],
    2: [[0, 0], [2, 2]],
    3: [[0, 0], [1, 1], [2, 2]],
    4: [[0, 0], [0, 2], [2, 0], [2, 2]],
    5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
    6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
  };
  const dots = layouts[value] || [];
  const grid = Array(9).fill(false);
  dots.forEach(([r, c]) => { grid[r * 3 + c] = true; });
  return (
    <div className={`die ${rolling ? 'rolling' : ''}`}>
      {grid.map((filled, i) => (
        <div key={i} className={`dot ${filled ? '' : 'empty'}`} />
      ))}
    </div>
  );
}

// Helper to get center coordinates of a grid cell in percentage
function getSpaceCenter(spaceId) {
  const { row, col } = CELL_POSITIONS[spaceId];
  const x = col === 1 ? 7 : col === 11 ? 93 : 18 + (col - 2) * 8;
  const y = row === 1 ? 7 : row === 11 ? 93 : 18 + (row - 2) * 8;
  return { x, y };
}

// Helper to stagger player pawns when they land on the same space
function getPlayerOffset(playerIndex, totalPlayers) {
  if (totalPlayers <= 1) return { x: 0, y: 0 };
  if (totalPlayers === 2) {
    return playerIndex === 0 ? { x: -0.7, y: -0.7 } : { x: 0.7, y: 0.7 };
  }
  if (totalPlayers === 3) {
    const angle = (playerIndex * 2 * Math.PI) / 3;
    return {
      x: 0.9 * Math.cos(angle),
      y: 0.9 * Math.sin(angle)
    };
  }
  // 4 or more players
  const angle = (playerIndex * 2 * Math.PI) / totalPlayers;
  return {
    x: 1.1 * Math.cos(angle),
    y: 1.1 * Math.sin(angle)
  };
}

export default function GameBoard({ room, myId, socket, showToast }) {
  const { players, properties, dice } = room;
  const [selectedSpace, setSelectedSpace] = useState(null);

  // Local state for synchronized animated dice rolling
  const [localDice, setLocalDice] = useState(dice || [1, 1]);
  const [isRolling, setIsRolling] = useState(false);
  const prevDiceRef = useRef(dice);

  useEffect(() => {
    if (!dice) return;

    const hasChanged = !prevDiceRef.current || 
                       prevDiceRef.current[0] !== dice[0] || 
                       prevDiceRef.current[1] !== dice[1];
    
    prevDiceRef.current = dice;

    if (hasChanged) {
      setIsRolling(true);

      const interval = setInterval(() => {
        setLocalDice([
          Math.floor(Math.random() * 6) + 1,
          Math.floor(Math.random() * 6) + 1
        ]);
      }, 70);

      const timeout = setTimeout(() => {
        clearInterval(interval);
        setLocalDice(dice);
        setIsRolling(false);
      }, 800);

      return () => {
        clearInterval(interval);
        clearTimeout(timeout);
      };
    } else {
      setLocalDice(dice);
    }
  }, [dice]);

  return (
    <div className="board-wrapper">
      <div className="board">
        {BOARD_SPACES.map((space) => {
          const { row, col } = CELL_POSITIONS[space.id];
          const side = SIDE_MAP[space.id];
          const propState = properties?.[space.id];
          const ownerPlayer = propState?.ownerId ? players.find(p => p.id === propState.ownerId) : null;
          const isCorner = side === 'corner';
          const isOwned = !!ownerPlayer;

          return (
            <div
              key={space.id}
              className={`${getCellClass(space.id)} ${isOwned ? 'owned' : ''} cell-type-${space.type}${isCorner ? ` corner-${space.id}` : ''}`}
              style={{
                gridRow: row,
                gridColumn: col,
                ...(isOwned ? { '--owner-glow': ownerPlayer.avatar } : {})
              }}
              onClick={() => setSelectedSpace(space)}
            >
              {/* Color bar for properties */}
              {!isCorner && getColorBar(space)}

              {/* Mortgaged overlay */}
              {propState?.mortgaged && <div className="cell-mortgaged-overlay" />}

              {/* Corner label or property name */}
              {isCorner ? (
                <div className="cell-name">{CORNER_LABELS[space.id]}</div>
              ) : (
                <>
                  <div className="cell-name">{space.name}</div>
                  {space.price && (
                    <div className="cell-price">{(space.price / 1000).toFixed(0)}K</div>
                  )}
                </>
              )}

              {/* Houses / Hotels */}
              {propState && propState.houses > 0 && (
                <div className="cell-buildings">
                  {propState.houses === 5 ? (
                    <div className="hotel-dot" />
                  ) : (
                    Array.from({ length: propState.houses }).map((_, i) => (
                      <div key={i} className="house-dot" />
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Center of board */}
        <div className="board-center">
          <div className="center-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '6px' }}>
            <div className="center-logo" style={{ fontSize: '2.2cqw', marginBottom: '0' }}>KOTIPOTI</div>
            <div className="center-subtitle" style={{ fontSize: '0.6cqw', letterSpacing: '0.2em', opacity: 0.5 }}>BANGLADESH MONOPOLY</div>

            {/* Dice display in center */}
            {localDice && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '0.5cqw' }}>
                <div className="dice-container">
                  <DiceFace value={localDice[0]} rolling={isRolling} />
                  <DiceFace value={localDice[1]} rolling={isRolling} />
                </div>
                {!isRolling && (
                  <div className="dice-total" style={{ fontSize: '0.7cqw', marginTop: '0.4cqw' }}>
                    Total: {localDice[0] + localDice[1]}{localDice[0] === localDice[1] ? ' - Double!' : ''}
                  </div>
                )}
                {isRolling && (
                  <div className="dice-rolling-text" style={{ fontSize: '0.7cqw', marginTop: '0.4cqw' }}>
                    Rolling...
                  </div>
                )}
              </div>
            )}

            {/* Turn Controls inside the center */}
            <div style={{ width: '100%', maxWidth: '280px', marginTop: '2px' }}>
              <GameCenter room={room} socket={socket} myId={myId} showToast={showToast} />
            </div>
          </div>
        </div>

        {/* Absolute Pawns with sliding CSS transition */}
        {players.filter(p => !p.isBankrupt).map((p) => {
          const sameSpacePlayers = players.filter(other => !other.isBankrupt && other.position === p.position);
          const playerIndexOnSpace = sameSpacePlayers.findIndex(other => other.id === p.id);
          const totalPlayersOnSpace = sameSpacePlayers.length;
          
          const center = getSpaceCenter(p.position);
          const offset = getPlayerOffset(playerIndexOnSpace, totalPlayersOnSpace);

          return (
            <div
              key={p.id}
              className="pawn-token"
              style={{
                position: 'absolute',
                left: `${center.x}%`,
                top: `${center.y}%`,
                transform: `translate(-50%, -50%) translate(${offset.x}cqw, ${offset.y}cqw)`,
                background: p.avatar,
                color: '#fff',
                transition: 'left 0.6s cubic-bezier(0.25, 1, 0.5, 1), top 0.6s cubic-bezier(0.25, 1, 0.5, 1), transform 0.3s ease',
                zIndex: 10 + playerIndexOnSpace
              }}
              title={p.name}
            >
              {p.name.substring(0, 2).toUpperCase()}
            </div>
          );
        })}
      </div>

      {/* Property Details Modal */}
      {selectedSpace && (
        <div className="modal-overlay" onClick={() => setSelectedSpace(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div
              className="modal-color-header"
              style={{
                background: selectedSpace.group ? COLOR_GROUPS[selectedSpace.group] : '#1E293B',
              }}
            >
              {selectedSpace.group && (
                <span className="header-label">{selectedSpace.group} Group</span>
              )}
              <button className="modal-close-btn" onClick={() => setSelectedSpace(null)}>
                x
              </button>
            </div>
            
            <div className="modal-body">
              <h2 className="property-name-en">{selectedSpace.name}</h2>
              
              {/* Type = property */}
              {selectedSpace.type === 'property' && (
                <>
                  <div className="property-price-tag">{formatTaka(selectedSpace.price)}</div>
                  <table className="rent-table">
                    <tbody>
                      <tr>
                        <td>Rent (Base)</td>
                        <td>{formatTaka(selectedSpace.rent[0])}</td>
                      </tr>
                      <tr>
                        <td>With 1 House</td>
                        <td>{formatTaka(selectedSpace.rent[1])}</td>
                      </tr>
                      <tr>
                        <td>With 2 Houses</td>
                        <td>{formatTaka(selectedSpace.rent[2])}</td>
                      </tr>
                      <tr>
                        <td>With 3 Houses</td>
                        <td>{formatTaka(selectedSpace.rent[3])}</td>
                      </tr>
                      <tr>
                        <td>With 4 Houses</td>
                        <td>{formatTaka(selectedSpace.rent[4])}</td>
                      </tr>
                      <tr>
                        <td>With Hotel</td>
                        <td>{formatTaka(selectedSpace.rent[5])}</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="divider" style={{ margin: '14px 0' }} />

                  <div className="modal-info-row">
                    <span className="label">House Build Cost</span>
                    <span className="value">{formatTaka(selectedSpace.houseCost)}</span>
                  </div>
                  <div className="modal-info-row">
                    <span className="label">House Sell Refund</span>
                    <span className="value">{formatTaka(selectedSpace.houseCost / 2)}</span>
                  </div>
                  <div className="modal-info-row">
                    <span className="label">Mortgage Value</span>
                    <span className="value">{formatTaka(selectedSpace.mortgageValue)}</span>
                  </div>
                  <div className="modal-info-row">
                    <span className="label">Unmortgage Cost</span>
                    <span className="value">{formatTaka(selectedSpace.unmortgageValue)}</span>
                  </div>
                </>
              )}

              {/* Type = railroad */}
              {selectedSpace.type === 'railroad' && (
                <>
                  <div className="property-price-tag">{formatTaka(selectedSpace.price)}</div>
                  <table className="rent-table">
                    <tbody>
                      <tr>
                        <td>1 Owned</td>
                        <td>{formatTaka(selectedSpace.rent[0])}</td>
                      </tr>
                      <tr>
                        <td>2 Owned</td>
                        <td>{formatTaka(selectedSpace.rent[1])}</td>
                      </tr>
                      <tr>
                        <td>3 Owned</td>
                        <td>{formatTaka(selectedSpace.rent[2])}</td>
                      </tr>
                      <tr>
                        <td>4 Owned</td>
                        <td>{formatTaka(selectedSpace.rent[3])}</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="divider" style={{ margin: '14px 0' }} />

                  <div className="modal-info-row">
                    <span className="label">Mortgage Value</span>
                    <span className="value">{formatTaka(selectedSpace.mortgageValue)}</span>
                  </div>
                  <div className="modal-info-row">
                    <span className="label">Unmortgage Cost</span>
                    <span className="value">{formatTaka(selectedSpace.unmortgageValue)}</span>
                  </div>
                </>
              )}

              {/* Type = utility */}
              {selectedSpace.type === 'utility' && (
                <>
                  <div className="property-price-tag">{formatTaka(selectedSpace.price)}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 14 }}>
                    If <strong>one</strong> utility is owned, rent is <strong>4x</strong> the dice roll.<br/>
                    If <strong>both</strong> utilities are owned, rent is <strong>10x</strong> the dice roll.
                  </div>

                  <div className="divider" style={{ margin: '14px 0' }} />

                  <div className="modal-info-row">
                    <span className="label">Mortgage Value</span>
                    <span className="value">{formatTaka(selectedSpace.mortgageValue)}</span>
                  </div>
                  <div className="modal-info-row">
                    <span className="label">Unmortgage Cost</span>
                    <span className="value">{formatTaka(selectedSpace.unmortgageValue)}</span>
                  </div>
                </>
              )}

              {/* Type = tax */}
              {selectedSpace.type === 'tax' && (
                <>
                  <div className="property-price-tag" style={{ color: 'var(--red)' }}>
                    {formatTaka(selectedSpace.taxAmount)}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    Must pay <strong>{formatTaka(selectedSpace.taxAmount)}</strong> tax automatically when landing on this space.
                  </div>
                </>
              )}

              {/* Special spaces */}
              {!['property', 'railroad', 'utility', 'tax'].includes(selectedSpace.type) && (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {selectedSpace.type === 'go' && "Start Space: Pass or land here to collect your GO salary."}
                  {selectedSpace.type === 'jail' && "Jail: Just Visiting or Locked up. If locked, spend 3 turns trying to roll doubles, pay fine, or use a Get Out of Jail Free card."}
                  {selectedSpace.type === 'parking' && "Free Parking: A safe space with no rent, taxes, or forced operations."}
                  {selectedSpace.type === 'gotojail' && "Go directly to jail. Do not pass GO, do not collect salary."}
                  {selectedSpace.type === 'chance' && "Chance: Draw a card from the deck and follow the instructions."}
                  {selectedSpace.type === 'chest' && "Community Chest: Draw a card from the deck and follow instructions."}
                </div>
              )}

              {/* Live Ownership Status */}
              {['property', 'railroad', 'utility'].includes(selectedSpace.type) && (
                <div style={{
                  marginTop: 16,
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border)'
                }}>
                  <div style={{
                    fontSize: '0.68rem',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginBottom: 4
                  }}>
                    Ownership Status
                  </div>
                  {(() => {
                    const pState = properties?.[selectedSpace.id];
                    const owner = pState?.ownerId ? players.find(p => p.id === pState.ownerId) : null;
                    if (owner) {
                      return (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ width: 14, height: 14, borderRadius: '50%', background: owner.avatar }} />
                            <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>{owner.name}</span>
                          </div>
                          <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: pState.mortgaged ? 'var(--red)' : 'var(--green)' }}>
                            {pState.mortgaged ? 'Mortgaged' : pState.houses > 0 ? (pState.houses === 5 ? 'Hotel' : `${pState.houses} Houses`) : 'Active'}
                          </span>
                        </div>
                      );
                    } else {
                      return <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>For Sale</span>;
                    }
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
