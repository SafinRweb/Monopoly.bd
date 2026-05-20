import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { BOARD_SPACES, CHANCE_CARDS, CHEST_CARDS } from "./src/boardData.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// In production, serve Vite static assets
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "dist")));
  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "dist", "index.html"));
  });
} else {
  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy", time: new Date() });
  });
}

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// Game rooms in-memory store
const rooms = new Map();

// Helper: Generate unique room code
function generateRoomCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Helper: Shuffle array
function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Helper: Get properties in a group
function getPropertiesInGroup(group) {
  return BOARD_SPACES.filter(s => s.type === "property" && s.group === group);
}

// Helper: Check if player owns all properties of a group
function ownsAllInGroup(room, playerId, group) {
  const groupProps = getPropertiesInGroup(group);
  if (groupProps.length === 0) return false;
  return groupProps.every(prop => room.properties[prop.id]?.ownerId === playerId && !room.properties[prop.id]?.mortgaged);
}

io.on("connection", (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // Create Room
  socket.on("create_room", ({ playerName, avatar, settings }) => {
    const roomCode = generateRoomCode();
    const player = {
      id: socket.id,
      name: playerName || "Host",
      avatar: avatar || "#EF4444",
      position: 0,
      balance: settings?.initialCash || 150000,
      isBankrupt: false,
      inJail: false,
      jailTurns: 0,
      getOutOfJailCards: 0
    };

    const room = {
      code: roomCode,
      ownerId: socket.id,
      gameState: "LOBBY", // LOBBY, PLAYING, ENDED
      players: [player],
      properties: {}, // spaceId -> { ownerId, houses (0-5), mortgaged }
      turnIndex: 0,
      dice: [1, 1],
      doubleCount: 0,
      logs: [`Room created by ${player.name}`],
      chat: [],
      chanceDeck: shuffle(CHANCE_CARDS.map(c => c.id)),
      chestDeck: shuffle(CHEST_CARDS.map(c => c.id)),
      activeCard: null, // Currently drawn card
      activeTrade: null, // Current trade proposal
      settings: {
        initialCash: settings?.initialCash || 150000,
        maxPlayers: settings?.maxPlayers || 6,
        salary: settings?.salary || 20000
      }
    };

    rooms.set(roomCode, room);
    socket.join(roomCode);
    
    socket.emit("room_created", { roomCode, room });
    console.log(`Room created: ${roomCode} by ${playerName}`);
  });

  // Join Room
  socket.on("join_room", ({ roomCode, playerName, avatar }) => {
    const code = roomCode?.toUpperCase();
    const room = rooms.get(code);

    if (!room) {
      socket.emit("error_msg", "Room not found.");
      return;
    }

    if (room.gameState !== "LOBBY") {
      socket.emit("error_msg", "Game has already started in this room.");
      return;
    }

    if (room.players.length >= room.settings.maxPlayers) {
      socket.emit("error_msg", "Room is full.");
      return;
    }

    const player = {
      id: socket.id,
      name: playerName || `Player ${room.players.length + 1}`,
      avatar: avatar || "#3B82F6",
      position: 0,
      balance: room.settings.initialCash,
      isBankrupt: false,
      inJail: false,
      jailTurns: 0,
      getOutOfJailCards: 0
    };

    room.players.push(player);
    room.logs.push(`${player.name} joined the room.`);
    socket.join(code);

    io.to(code).emit("room_updated", room);
    console.log(`${player.name} joined room: ${code}`);
  });

  // Update Settings (Owner only)
  socket.on("update_settings", ({ roomCode, settings }) => {
    const room = rooms.get(roomCode);
    if (!room || room.ownerId !== socket.id) return;

    room.settings = { ...room.settings, ...settings };
    room.players.forEach(p => {
      p.balance = room.settings.initialCash;
    });

    io.to(roomCode).emit("room_updated", room);
  });

  // Start Game
  socket.on("start_game", ({ roomCode }) => {
    const room = rooms.get(roomCode);
    if (!room || room.ownerId !== socket.id) return;

    if (room.players.length < 2) {
      socket.emit("error_msg", "Need at least 2 players to start!");
      return;
    }

    room.gameState = "PLAYING";
    room.turnIndex = 0;
    room.logs.push("Game started! High rollers first!");
    
    // Initialize properties empty
    BOARD_SPACES.forEach(space => {
      if (["property", "railroad", "utility"].includes(space.type)) {
        room.properties[space.id] = {
          ownerId: null,
          houses: 0,
          mortgaged: false
        };
      }
    });

    io.to(roomCode).emit("game_started", room);
  });

  // Chat Message
  socket.on("send_chat", ({ roomCode, message }) => {
    const room = rooms.get(roomCode);
    if (!room) return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;

    const chatMsg = {
      sender: player.name,
      avatar: player.avatar,
      text: message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    room.chat.push(chatMsg);
    io.to(roomCode).emit("chat_updated", room.chat);
  });

  // Roll Dice
  socket.on("roll_dice", ({ roomCode }) => {
    const room = rooms.get(roomCode);
    if (!room || room.gameState !== "PLAYING") return;

    const activePlayer = room.players[room.turnIndex];
    if (activePlayer.id !== socket.id) {
      socket.emit("error_msg", "Not your turn!");
      return;
    }

    // CHECK FOR NEGATIVE BALANCE BEFORE ROLLING
    if (activePlayer.balance < 0) {
      socket.emit("error_msg", "You have a negative balance! You must mortgage assets or declare bankruptcy before you can roll the dice!");
      return;
    }

    // Roll two dice
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    room.dice = [d1, d2];
    const rollTotal = d1 + d2;
    const isDouble = d1 === d2;

    room.logs.push(`${activePlayer.name} rolled ${d1} & ${d2} (Total: ${rollTotal})${isDouble ? " - DOUBLE!" : ""}`);

    // Jail check
    if (activePlayer.inJail) {
      if (isDouble) {
        activePlayer.inJail = false;
        activePlayer.jailTurns = 0;
        room.logs.push(`${activePlayer.name} rolled doubles and got out of Jail!`);
        // Move them
        movePlayer(room, activePlayer, rollTotal, roomCode);
        room.doubleCount = 0; // Doubles out of jail don't trigger extra turn
      } else {
        activePlayer.jailTurns++;
        room.logs.push(`${activePlayer.name} failed to roll doubles in Jail (Turn ${activePlayer.jailTurns}/3).`);
        if (activePlayer.jailTurns >= 3) {
          activePlayer.balance -= 5000;
          activePlayer.inJail = false;
          activePlayer.jailTurns = 0;
          room.logs.push(`${activePlayer.name} spent 3 turns in jail. Paid ৳5,000 fine and got out.`);
          movePlayer(room, activePlayer, rollTotal, roomCode);
        } else {
          // Stay in jail, turn ends
          endTurn(room, roomCode);
        }
      }
    } else {
      // Normal turn doubles count
      if (isDouble) {
        room.doubleCount++;
        if (room.doubleCount >= 3) {
          room.logs.push(`${activePlayer.name} rolled 3 doubles in a row and got arrested for speeding!`);
          sendPlayerToJail(activePlayer, room);
          endTurn(room, roomCode);
          return;
        }
      } else {
        room.doubleCount = 0;
      }

      // Move player
      movePlayer(room, activePlayer, rollTotal, roomCode);
    }
  });

  // Buy Property
  socket.on("buy_property", ({ roomCode }) => {
    const room = rooms.get(roomCode);
    if (!room || room.gameState !== "PLAYING") return;

    const activePlayer = room.players[room.turnIndex];
    if (activePlayer.id !== socket.id) return;

    const space = BOARD_SPACES[activePlayer.position];
    if (!["property", "railroad", "utility"].includes(space.type)) return;

    const propState = room.properties[space.id];
    if (propState.ownerId) {
      socket.emit("error_msg", "Property is already owned.");
      return;
    }

    if (activePlayer.balance < space.price) {
      socket.emit("error_msg", "Insufficient balance!");
      return;
    }

    activePlayer.balance -= space.price;
    propState.ownerId = activePlayer.id;
    room.logs.push(`${activePlayer.name} bought ${space.name} (৳${space.bengaliName}) for ৳${space.price.toLocaleString()}.`);

    io.to(roomCode).emit("game_updated", room);
  });

  // Pay Rent/Tax/Fine
  socket.on("pay_rent", ({ roomCode }) => {
    const room = rooms.get(roomCode);
    if (!room || room.gameState !== "PLAYING") return;

    const activePlayer = room.players[room.turnIndex];
    if (activePlayer.id !== socket.id) return;

    const space = BOARD_SPACES[activePlayer.position];
    
    // Tax space rent
    if (space.type === "tax") {
      if (activePlayer.balance < space.taxAmount) {
        socket.emit("error_msg", "Insufficient balance! Mortgage assets or declare bankruptcy.");
        return;
      }
      activePlayer.balance -= space.taxAmount;
      room.logs.push(`${activePlayer.name} paid ৳${space.taxAmount.toLocaleString()} tax.`);
      io.to(roomCode).emit("game_updated", room);
      return;
    }

    // Property rent
    if (!["property", "railroad", "utility"].includes(space.type)) return;
    const propState = room.properties[space.id];
    if (!propState.ownerId || propState.ownerId === activePlayer.id || propState.mortgaged) return;

    const owner = room.players.find(p => p.id === propState.ownerId);
    if (!owner || owner.isBankrupt) return;

    const rent = calculateRent(room, space, propState);
    if (activePlayer.balance < rent) {
      socket.emit("error_msg", "Insufficient balance! Mortgage assets or declare bankruptcy.");
      return;
    }

    activePlayer.balance -= rent;
    owner.balance += rent;
    room.logs.push(`${activePlayer.name} paid ৳${rent.toLocaleString()} rent to ${owner.name} for ${space.name}.`);

    io.to(roomCode).emit("game_updated", room);
  });

  // End Turn
  socket.on("end_turn", ({ roomCode }) => {
    const room = rooms.get(roomCode);
    if (!room || room.gameState !== "PLAYING") return;

    const activePlayer = room.players[room.turnIndex];
    if (activePlayer.id !== socket.id) return;

    // Check if player has negative balance - must mortgage or bankrupt
    if (activePlayer.balance < 0) {
      socket.emit("error_msg", "You must mortgage assets or declare bankruptcy before ending your turn!");
      return;
    }

    // If active player rolled double, they get another turn (unless they went to jail)
    if (room.doubleCount > 0 && !activePlayer.inJail) {
      room.logs.push(`${activePlayer.name} gets another roll for doubles!`);
      io.to(roomCode).emit("game_updated", room);
    } else {
      room.doubleCount = 0;
      endTurn(room, roomCode);
    }
  });

  // Propose Trade
  socket.on("propose_trade", ({ roomCode, trade }) => {
    const room = rooms.get(roomCode);
    if (!room) return;

    // Validate trade property constraint (must include at least one property)
    const giveProps = trade.giveProperties || [];
    const receiveProps = trade.receiveProperties || [];
    if (giveProps.length === 0 && receiveProps.length === 0) {
      socket.emit("error_msg", "A trade must include at least one property.");
      return;
    }

    room.activeTrade = {
      ...trade,
      id: Math.random().toString(36).substring(7),
      proposerId: socket.id
    };

    io.to(roomCode).emit("trade_proposed", room.activeTrade);
  });

  // Respond to Trade
  socket.on("respond_to_trade", ({ roomCode, tradeId, accept }) => {
    const room = rooms.get(roomCode);
    if (!room || !room.activeTrade || room.activeTrade.id !== tradeId) return;

    const trade = room.activeTrade;
    room.activeTrade = null; // Clear it

    if (!accept) {
      room.logs.push("Trade proposal rejected.");
      io.to(roomCode).emit("trade_resolved", { accepted: false, room });
      return;
    }

    const proposer = room.players.find(p => p.id === trade.proposerId);
    const receiver = room.players.find(p => p.id === trade.receiverId);

    if (!proposer || !receiver) return;

    // Verify proposer has money and props
    if (proposer.balance < trade.giveCash) {
      room.logs.push("Trade failed: Proposer has insufficient balance.");
      io.to(roomCode).emit("trade_resolved", { accepted: false, room });
      return;
    }

    // Verify receiver has money and props
    if (receiver.balance < trade.receiveCash) {
      room.logs.push("Trade failed: Receiver has insufficient balance.");
      io.to(roomCode).emit("trade_resolved", { accepted: false, room });
      return;
    }

    // Execute Trade
    proposer.balance -= trade.giveCash;
    proposer.balance += trade.receiveCash;
    receiver.balance -= trade.receiveCash;
    receiver.balance += trade.giveCash;

    trade.giveProperties.forEach(propId => {
      const p = room.properties[propId];
      if (p) p.ownerId = receiver.id;
    });

    trade.receiveProperties.forEach(propId => {
      const p = room.properties[propId];
      if (p) p.ownerId = proposer.id;
    });

    room.logs.push(`Trade completed between ${proposer.name} and ${receiver.name}!`);
    io.to(roomCode).emit("trade_resolved", { accepted: true, room });
  });

  // Build House
  socket.on("build_house", ({ roomCode, spaceId }) => {
    const room = rooms.get(roomCode);
    if (!room) return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;

    const space = BOARD_SPACES[spaceId];
    if (space.type !== "property") return;

    const prop = room.properties[spaceId];
    if (prop.ownerId !== player.id || prop.mortgaged) return;

    // Verify owns entire group
    if (!ownsAllInGroup(room, player.id, space.group)) {
      socket.emit("error_msg", "You must own all properties of this color group before building!");
      return;
    }

    if (prop.houses >= 5) {
      socket.emit("error_msg", "Already reached maximum hotels (5 buildings)!");
      return;
    }

    // Even building rule (cannot have houses difference > 1)
    const groupProps = getPropertiesInGroup(space.group);
    const targetHouses = prop.houses;
    const canBuild = groupProps.every(gSpace => {
      const gProp = room.properties[gSpace.id];
      return gProp.houses >= targetHouses;
    });

    if (!canBuild) {
      socket.emit("error_msg", "You must build evenly! Add houses to other properties of this group first.");
      return;
    }

    if (player.balance < space.houseCost) {
      socket.emit("error_msg", "Insufficient balance!");
      return;
    }

    player.balance -= space.houseCost;
    prop.houses++;
    room.logs.push(`${player.name} built a ${prop.houses === 5 ? "hotel" : `house`} on ${space.name} (Total: ${prop.houses}).`);

    io.to(roomCode).emit("game_updated", room);
  });

  // Sell House
  socket.on("sell_house", ({ roomCode, spaceId }) => {
    const room = rooms.get(roomCode);
    if (!room) return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;

    const space = BOARD_SPACES[spaceId];
    if (space.type !== "property") return;

    const prop = room.properties[spaceId];
    if (prop.ownerId !== player.id || prop.houses === 0) return;

    // Even selling rule
    const groupProps = getPropertiesInGroup(space.group);
    const targetHouses = prop.houses;
    const canSell = groupProps.every(gSpace => {
      const gProp = room.properties[gSpace.id];
      return gProp.houses <= targetHouses;
    });

    if (!canSell) {
      socket.emit("error_msg", "You must sell evenly! Sell houses from other properties of this group first.");
      return;
    }

    const refund = space.houseCost / 2;
    player.balance += refund;
    prop.houses--;
    room.logs.push(`${player.name} sold a building on ${space.name}. Refunded ৳${refund.toLocaleString()}.`);

    io.to(roomCode).emit("game_updated", room);
  });

  // Mortgage Property
  socket.on("mortgage_property", ({ roomCode, spaceId }) => {
    const room = rooms.get(roomCode);
    if (!room) return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;

    const space = BOARD_SPACES[spaceId];
    const prop = room.properties[spaceId];
    if (!prop || prop.ownerId !== player.id || prop.mortgaged) return;

    if (prop.houses > 0) {
      socket.emit("error_msg", "Must sell all houses in this group before mortgaging!");
      return;
    }

    prop.mortgaged = true;
    player.balance += space.mortgageValue;
    room.logs.push(`${player.name} mortgaged ${space.name} for ৳${space.mortgageValue.toLocaleString()}.`);

    io.to(roomCode).emit("game_updated", room);
  });

  // Unmortgage Property
  socket.on("unmortgage_property", ({ roomCode, spaceId }) => {
    const room = rooms.get(roomCode);
    if (!room) return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;

    const space = BOARD_SPACES[spaceId];
    const prop = room.properties[spaceId];
    if (!prop || prop.ownerId !== player.id || !prop.mortgaged) return;

    if (player.balance < space.unmortgageValue) {
      socket.emit("error_msg", "Insufficient balance!");
      return;
    }

    player.balance -= space.unmortgageValue;
    prop.mortgaged = false;
    room.logs.push(`${player.name} unmortgaged ${space.name} for ৳${space.unmortgageValue.toLocaleString()}.`);

    io.to(roomCode).emit("game_updated", room);
  });

  // Declare Bankruptcy
  socket.on("declare_bankruptcy", ({ roomCode }) => {
    const room = rooms.get(roomCode);
    if (!room || room.gameState !== "PLAYING") return;

    const activePlayer = room.players.find(p => p.id === socket.id);
    if (!activePlayer || activePlayer.isBankrupt) return;

    activePlayer.isBankrupt = true;
    room.logs.push(`BANKRUPT! ${activePlayer.name} has been eliminated.`);

    // Find creditor: who is the current active player landing on?
    const space = BOARD_SPACES[activePlayer.position];
    let creditorId = null;

    if (["property", "railroad", "utility"].includes(space.type)) {
      creditorId = room.properties[space.id]?.ownerId;
    }

    if (creditorId && creditorId !== activePlayer.id) {
      const creditor = room.players.find(p => p.id === creditorId);
      if (creditor && !creditor.isBankrupt) {
        // Transfer all cash
        if (activePlayer.balance > 0) {
          creditor.balance += activePlayer.balance;
        }
        // Transfer all properties, stripping houses
        Object.entries(room.properties).forEach(([pId, prop]) => {
          if (prop.ownerId === activePlayer.id) {
            prop.ownerId = creditorId;
            prop.houses = 0; // Strip buildings
          }
        });
        room.logs.push(`All of ${activePlayer.name}'s properties were transferred to ${creditor.name}.`);
      }
    } else {
      // Bank bankrupt: release all properties to the market
      Object.entries(room.properties).forEach(([pId, prop]) => {
        if (prop.ownerId === activePlayer.id) {
          prop.ownerId = null;
          prop.houses = 0;
          prop.mortgaged = false;
        }
      });
      room.logs.push(`All of ${activePlayer.name}'s properties were returned to the bank.`);
    }

    activePlayer.balance = 0;

    // Check Win Condition
    const activePlayersCount = room.players.filter(p => !p.isBankrupt).length;
    if (activePlayersCount <= 1) {
      const winner = room.players.find(p => !p.isBankrupt);
      room.gameState = "ENDED";
      room.logs.push(`GAME OVER! ${winner ? winner.name : "Someone"} wins the game!`);
    } else {
      // Automatically end turn to next active player
      endTurn(room, roomCode);
    }

    io.to(roomCode).emit("game_updated", room);
  });

  // Use Jail Card or Pay Jail Fine
  socket.on("jail_action", ({ roomCode, action }) => {
    const room = rooms.get(roomCode);
    if (!room || room.gameState !== "PLAYING") return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player || !player.inJail) return;

    if (action === "pay") {
      if (player.balance < 5000) {
        socket.emit("error_msg", "Not enough cash to pay the fine.");
        return;
      }
      player.balance -= 5000;
      player.inJail = false;
      player.jailTurns = 0;
      room.logs.push(`${player.name} paid ৳5,000 fine to get out of Jail.`);
    } else if (action === "card") {
      if (player.getOutOfJailCards <= 0) return;
      player.getOutOfJailCards--;
      player.inJail = false;
      player.jailTurns = 0;
      room.logs.push(`${player.name} used a Get Out of Jail Free card.`);
    }

    io.to(roomCode).emit("game_updated", room);
  });

  // Disconnect
  socket.on("disconnect", () => {
    console.log(`Socket disconnected: ${socket.id}`);
    
    // Find room the socket was in
    rooms.forEach((room, roomCode) => {
      const playerIndex = room.players.findIndex(p => p.id === socket.id);
      if (playerIndex !== -1) {
        const player = room.players[playerIndex];
        
        if (room.gameState === "LOBBY") {
          // Safe to remove from lobby
          room.players.splice(playerIndex, 1);
          room.logs.push(`${player.name} left the room.`);
          
          if (room.players.length === 0) {
            rooms.delete(roomCode);
            console.log(`Deleted empty room: ${roomCode}`);
          } else {
            // Re-assign owner if owner left
            if (room.ownerId === socket.id) {
              room.ownerId = room.players[0].id;
              room.logs.push(`${room.players[0].name} is now the room owner.`);
            }
            io.to(roomCode).emit("room_updated", room);
          }
        } else {
          // Playing: Mark bankrupt/inactive so game can proceed
          if (!player.isBankrupt) {
            player.isBankrupt = true;
            room.logs.push(`${player.name} disconnected. Marked as Bankrupt.`);
            
            // Release properties
            Object.entries(room.properties).forEach(([pId, prop]) => {
              if (prop.ownerId === player.id) {
                prop.ownerId = null;
                prop.houses = 0;
                prop.mortgaged = false;
              }
            });

            // Check if game is over
            const activePlayersCount = room.players.filter(p => !p.isBankrupt).length;
            if (activePlayersCount <= 1) {
              const winner = room.players.find(p => !p.isBankrupt);
              room.gameState = "ENDED";
              room.logs.push(`GAME OVER! ${winner ? winner.name : "Someone"} wins the game!`);
            } else {
              // Switch turn if it was their turn
              if (room.turnIndex === playerIndex) {
                endTurn(room, roomCode);
              }
            }
            io.to(roomCode).emit("game_updated", room);
          }
        }
      }
    });
  });
});

// Helper: Automatically check and pay rent or tax
function checkRentAndTax(room, player) {
  const space = BOARD_SPACES[player.position];

  // 1. Tax check
  if (space.type === "tax") {
    player.balance -= space.taxAmount;
    room.logs.push(`${player.name} automatically paid ৳${space.taxAmount.toLocaleString()} tax.`);
    return;
  }

  // 2. Rent check for properties/railroads/utilities
  if (["property", "railroad", "utility"].includes(space.type)) {
    const propState = room.properties[space.id];
    if (propState && propState.ownerId && propState.ownerId !== player.id && !propState.mortgaged) {
      const owner = room.players.find(p => p.id === propState.ownerId);
      if (owner && !owner.isBankrupt) {
        const rent = calculateRent(room, space, propState);
        player.balance -= rent;
        owner.balance += rent;
        room.logs.push(`${player.name} automatically paid ৳${rent.toLocaleString()} rent to ${owner.name} for ${space.name}.`);
      }
    }
  }
}

// Helper: Move player mechanics
function movePlayer(room, player, steps, roomCode) {
  const oldPos = player.position;
  player.position = (player.position + steps) % 40;
  
  room.logs.push(`${player.name} moved from ${BOARD_SPACES[oldPos].name} to ${BOARD_SPACES[player.position].name}.`);

  // Pass GO check
  if (player.position === 0) {
    const landedSalary = Math.round(room.settings.salary * 1.25);
    player.balance += landedSalary;
    room.logs.push(`${player.name} landed on GO and collected ৳${landedSalary.toLocaleString()} (with 25% extra)!`);
  } else if (player.position < oldPos) {
    player.balance += room.settings.salary;
    room.logs.push(`${player.name} passed GO and collected ৳${room.settings.salary.toLocaleString()}!`);
  }

  const space = BOARD_SPACES[player.position];
  
  // Land logic
  if (space.type === "gotojail") {
    sendPlayerToJail(player, room);
  } else if (space.type === "chance") {
    drawCard(room, "chance", player);
  } else if (space.type === "chest") {
    drawCard(room, "chest", player);
  } else {
    // Clear active card from last turn
    room.activeCard = null;
    // Check rent/tax if not a special space
    checkRentAndTax(room, player);
  }

  io.to(roomCode).emit("game_updated", room);
}

// Helper: Send player to jail
function sendPlayerToJail(player, room) {
  player.position = 10; // Jail cell index
  player.inJail = true;
  player.jailTurns = 0;
  room.doubleCount = 0;
  room.logs.push(`${player.name} has been sent to Jail!`);
}

// Helper: Draw Card
function drawCard(room, type, player) {
  const isChance = type === "chance";
  const deck = isChance ? room.chanceDeck : room.chestDeck;
  const cards = isChance ? CHANCE_CARDS : CHEST_CARDS;
  
  if (deck.length === 0) {
    // Reshuffle
    const ids = cards.map(c => c.id);
    if (isChance) room.chanceDeck = shuffle(ids);
    else room.chestDeck = shuffle(ids);
  }

  const cardId = deck.shift();
  const card = cards.find(c => c.id === cardId);
  room.activeCard = { ...card, type };

  room.logs.push(`${player.name} drew a ${isChance ? "Chance" : "Community Chest"} card: "${card.text}"`);

  // Execute card actions that are instant
  switch (card.action) {
    case "advance_to_go":
      player.position = 0;
      const landedSalary = Math.round(room.settings.salary * 1.25);
      player.balance += landedSalary;
      room.logs.push(`Landed on GO and collected ৳${landedSalary.toLocaleString()} (with 25% extra).`);
      break;
    
    case "advance_to_property":
      const targetId = card.targetId;
      const oldPos = player.position;
      player.position = targetId;
      room.logs.push(`${player.name} advanced to ${BOARD_SPACES[targetId].name}.`);
      if (player.position < oldPos) {
        player.balance += room.settings.salary;
        room.logs.push(`Passed GO and collected ৳${room.settings.salary.toLocaleString()}.`);
      }
      checkRentAndTax(room, player);
      break;
    
    case "give_cash":
      player.balance += card.amount;
      break;
    
    case "pay_cash":
      player.balance -= card.amount;
      break;
    
    case "get_out_of_jail_card":
      player.getOutOfJailCards++;
      break;
    
    case "go_to_jail":
      sendPlayerToJail(player, room);
      break;
    
    case "go_back_spaces":
      player.position = (player.position - card.amount + 40) % 40;
      room.logs.push(`${player.name} moved back to ${BOARD_SPACES[player.position].name}.`);
      checkRentAndTax(room, player);
      break;
    
    case "pay_each_player":
      room.players.forEach(p => {
        if (p.id !== player.id && !p.isBankrupt) {
          player.balance -= card.amount;
          p.balance += card.amount;
        }
      });
      break;
    
    case "collect_from_each_player":
      room.players.forEach(p => {
        if (p.id !== player.id && !p.isBankrupt) {
          player.balance += card.amount;
          p.balance -= card.amount;
        }
      });
      break;

    case "repairs":
      let totalCost = 0;
      BOARD_SPACES.forEach(sp => {
        const prop = room.properties[sp.id];
        if (prop && prop.ownerId === player.id) {
          if (prop.houses === 5) totalCost += card.hotelCost;
          else totalCost += prop.houses * card.houseCost;
        }
      });
      player.balance -= totalCost;
      room.logs.push(`Paid ৳${totalCost.toLocaleString()} for street/property repairs.`);
      break;
  }
}

// Helper: Calculate Rent
function calculateRent(room, space, propState) {
  if (space.type === "property") {
    const baseRent = space.rent[propState.houses];
    // Check if owns all color group and 0 houses
    if (propState.houses === 0 && ownsAllInGroup(room, propState.ownerId, space.group)) {
      return baseRent * 2;
    }
    return baseRent;
  }

  if (space.type === "railroad") {
    // Count owned railroads
    const ownedCount = BOARD_SPACES.filter(s => s.type === "railroad" && room.properties[s.id]?.ownerId === propState.ownerId).length;
    return space.rent[Math.min(ownedCount - 1, 3)];
  }

  if (space.type === "utility") {
    // Count owned utilities
    const ownedCount = BOARD_SPACES.filter(s => s.type === "utility" && room.properties[s.id]?.ownerId === propState.ownerId).length;
    const diceTotal = room.dice[0] + room.dice[1];
    const multiplier = ownedCount === 2 ? 1000 : 400; // Scaled multiplier (standard is 10x or 4x)
    return diceTotal * multiplier;
  }

  return 0;
}

// Helper: End Turn sequence
function endTurn(room, roomCode) {
  const activePlayers = room.players.filter(p => !p.isBankrupt);
  if (activePlayers.length <= 1) {
    room.gameState = "ENDED";
    const winner = activePlayers[0];
    room.logs.push(`GAME OVER! ${winner ? winner.name : "Someone"} wins the game!`);
    io.to(roomCode).emit("game_updated", room);
    return;
  }

  // Clear drawn cards
  room.activeCard = null;

  // Move to next non-bankrupt player
  do {
    room.turnIndex = (room.turnIndex + 1) % room.players.length;
  } while (room.players[room.turnIndex].isBankrupt);

  room.doubleCount = 0;
  const nextPlayer = room.players[room.turnIndex];
  room.logs.push(`It is now ${nextPlayer.name}'s turn.`);
  io.to(roomCode).emit("game_updated", room);
}

httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
