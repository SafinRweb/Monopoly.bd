// Board Data for Kotipoti (কোটিপতি) - Bangladesh Monopoly

export const BOARD_SPACES = [
  {
    id: 0,
    name: "Shuru (GO)",
    bengaliName: "শুরু",
    type: "go",
    description: "Collect ৳20,000 when passing.",
    color: "#10B981"
  },
  {
    id: 1,
    name: "Sadarghat",
    bengaliName: "সদরঘাট",
    type: "property",
    price: 6000,
    rent: [200, 1000, 3000, 9000, 16000, 25000],
    houseCost: 5000,
    group: "brown",
    mortgageValue: 3000,
    unmortgageValue: 3300
  },
  {
    id: 2,
    name: "Kalyan Tohobil",
    bengaliName: "কল্যাণ তহবিল",
    type: "chest"
  },
  {
    id: 3,
    name: "Farmgate",
    bengaliName: "ফার্মগেট",
    type: "property",
    price: 6000,
    rent: [400, 2000, 6000, 18000, 32000, 45000],
    houseCost: 5000,
    group: "brown",
    mortgageValue: 3000,
    unmortgageValue: 3300
  },
  {
    id: 4,
    name: "Aikor (Income Tax)",
    bengaliName: "আয়কর",
    type: "tax",
    price: 20000,
    taxAmount: 20000
  },
  {
    id: 5,
    name: "Dhaka Metro Rail (MRT-6)",
    bengaliName: "মেট্রোরেল (MRT-6)",
    type: "railroad",
    price: 20000,
    rent: [2500, 5000, 10000, 20000],
    group: "railroad",
    mortgageValue: 10000,
    unmortgageValue: 11000
  },
  {
    id: 6,
    name: "Mirpur 10",
    bengaliName: "মিরপুর ১০",
    type: "property",
    price: 10000,
    rent: [600, 3000, 9000, 27000, 40000, 55000],
    houseCost: 5000,
    group: "lightblue",
    mortgageValue: 5000,
    unmortgageValue: 5500
  },
  {
    id: 7,
    name: "Bhagyo (Chance)",
    bengaliName: "ভাগ্য",
    type: "chance"
  },
  {
    id: 8,
    name: "Mirpur DOHS",
    bengaliName: "মিরপুর DOHS",
    type: "property",
    price: 10000,
    rent: [600, 3000, 9000, 27000, 40000, 55000],
    houseCost: 5000,
    group: "lightblue",
    mortgageValue: 5000,
    unmortgageValue: 5500
  },
  {
    id: 9,
    name: "Wari",
    bengaliName: "ওয়ারী",
    type: "property",
    price: 12000,
    rent: [800, 4000, 10000, 30000, 45000, 60000],
    houseCost: 5000,
    group: "lightblue",
    mortgageValue: 6000,
    unmortgageValue: 6600
  },
  {
    id: 10,
    name: "Garod (Jail)",
    bengaliName: "গারদ / পরিদর্শন",
    type: "jail",
    description: "Just Visiting / In Jail"
  },
  {
    id: 11,
    name: "Mohammadpur",
    bengaliName: "মোহাম্মদপুর",
    type: "property",
    price: 14000,
    rent: [1000, 5000, 15000, 45000, 62500, 75000],
    houseCost: 10000,
    group: "pink",
    mortgageValue: 7000,
    unmortgageValue: 7700
  },
  {
    id: 12,
    name: "DPDC Electricity",
    bengaliName: "ডিপিডিসি বিদ্যুৎ",
    type: "utility",
    price: 15000,
    group: "utility",
    mortgageValue: 7500,
    unmortgageValue: 8250
  },
  {
    id: 13,
    name: "Bailey Road",
    bengaliName: "বেইলি রোড",
    type: "property",
    price: 14000,
    rent: [1000, 5000, 15000, 45000, 62500, 75000],
    houseCost: 10000,
    group: "pink",
    mortgageValue: 7000,
    unmortgageValue: 7700
  },
  {
    id: 14,
    name: "Kakrail",
    bengaliName: "কাকরাইল",
    type: "property",
    price: 16000,
    rent: [1200, 6000, 18000, 50000, 70000, 90000],
    houseCost: 10000,
    group: "pink",
    mortgageValue: 8000,
    unmortgageValue: 8800
  },
  {
    id: 15,
    name: "Padma Bridge Toll",
    bengaliName: "পদ্মা সেতু টোল",
    type: "railroad",
    price: 20000,
    rent: [2500, 5000, 10000, 20000],
    group: "railroad",
    mortgageValue: 10000,
    unmortgageValue: 11000
  },
  {
    id: 16,
    name: "Dhanmondi 32",
    bengaliName: "ধানমণ্ডি ৩২",
    type: "property",
    price: 18000,
    rent: [1400, 7000, 20000, 55000, 75000, 95000],
    houseCost: 10000,
    group: "orange",
    mortgageValue: 9000,
    unmortgageValue: 9900
  },
  {
    id: 17,
    name: "Kalyan Tohobil",
    bengaliName: "কল্যাণ তহবিল",
    type: "chest"
  },
  {
    id: 18,
    name: "Dhanmondi 27",
    bengaliName: "ধানমণ্ডি ২৭",
    type: "property",
    price: 18000,
    rent: [1400, 7000, 20000, 55000, 75000, 95000],
    houseCost: 10000,
    group: "orange",
    mortgageValue: 9000,
    unmortgageValue: 9900
  },
  {
    id: 19,
    name: "Dhanmondi R/A",
    bengaliName: "ধানমণ্ডি আ/এ",
    type: "property",
    price: 20000,
    rent: [1600, 8000, 22000, 60000, 80000, 100000],
    houseCost: 10000,
    group: "orange",
    mortgageValue: 10000,
    unmortgageValue: 11000
  },
  {
    id: 20,
    name: "Free Parking",
    bengaliName: "অবসর পার্কিং",
    type: "parking",
    description: "Relax here. No rent, no fees."
  },
  {
    id: 21,
    name: "Uttara Sector 3",
    bengaliName: "উত্তরা সেক্টর ৩",
    type: "property",
    price: 22000,
    rent: [1800, 9000, 25000, 70000, 87500, 105000],
    houseCost: 15000,
    group: "red",
    mortgageValue: 11000,
    unmortgageValue: 12100
  },
  {
    id: 22,
    name: "Bhagyo (Chance)",
    bengaliName: "ভাগ্য",
    type: "chance"
  },
  {
    id: 23,
    name: "Uttara Sector 11",
    bengaliName: "উত্তরা সেক্টর ১১",
    type: "property",
    price: 22000,
    rent: [1800, 9000, 25000, 70000, 87500, 105000],
    houseCost: 15000,
    group: "red",
    mortgageValue: 11000,
    unmortgageValue: 12100
  },
  {
    id: 24,
    name: "Uttara Sector 18",
    bengaliName: "উত্তরা সেক্টর ১৮",
    type: "property",
    price: 24000,
    rent: [2000, 10000, 30000, 75000, 92500, 110000],
    houseCost: 15000,
    group: "red",
    mortgageValue: 12000,
    unmortgageValue: 13200
  },
  {
    id: 25,
    name: "Cox's Bazar Express",
    bengaliName: "কক্সবাজার এক্সপ্রেস",
    type: "railroad",
    price: 20000,
    rent: [2500, 5000, 10000, 20000],
    group: "railroad",
    mortgageValue: 10000,
    unmortgageValue: 11000
  },
  {
    id: 26,
    name: "Banani",
    bengaliName: "বনানী",
    type: "property",
    price: 26000,
    rent: [2200, 11000, 33000, 80000, 97500, 115000],
    houseCost: 15000,
    group: "yellow",
    mortgageValue: 13000,
    unmortgageValue: 14300
  },
  {
    id: 27,
    name: "Banani DOHS",
    bengaliName: "বনানী DOHS",
    type: "property",
    price: 26000,
    rent: [2200, 11000, 33000, 80000, 97500, 115000],
    houseCost: 15000,
    group: "yellow",
    mortgageValue: 13000,
    unmortgageValue: 14300
  },
  {
    id: 28,
    name: "Dhaka WASA Water",
    bengaliName: "ঢাকা ওয়াসা পানি",
    type: "utility",
    price: 15000,
    group: "utility",
    mortgageValue: 7500,
    unmortgageValue: 8250
  },
  {
    id: 29,
    name: "Gulshan 1",
    bengaliName: "গুলশান ১",
    type: "property",
    price: 28000,
    rent: [2400, 12000, 36000, 85000, 102500, 120000],
    houseCost: 15000,
    group: "yellow",
    mortgageValue: 14000,
    unmortgageValue: 15400
  },
  {
    id: 30,
    name: "Garode Jan (Go to Jail)",
    bengaliName: "গারদে যান",
    type: "gotojail",
    description: "Go directly to jail. Do not pass GO. Do not collect ৳20,000."
  },
  {
    id: 31,
    name: "Gulshan 2",
    bengaliName: "গুলশান ২",
    type: "property",
    price: 30000,
    rent: [2600, 13000, 39000, 90000, 110000, 127500],
    houseCost: 20000,
    group: "green",
    mortgageValue: 15000,
    unmortgageValue: 16500
  },
  {
    id: 32,
    name: "Baridhara Diplomatic",
    bengaliName: "বারিধারা ডিপ্লোমেটিক",
    type: "property",
    price: 30000,
    rent: [2600, 13000, 39000, 90000, 110000, 127500],
    houseCost: 20000,
    group: "green",
    mortgageValue: 15000,
    unmortgageValue: 16500
  },
  {
    id: 33,
    name: "Kalyan Tohobil",
    bengaliName: "কল্যাণ তহবিল",
    type: "chest"
  },
  {
    id: 34,
    name: "Bashundhara R/A",
    bengaliName: "বসুন্ধরা আ/এ",
    type: "property",
    price: 32000,
    rent: [2800, 15000, 45000, 100000, 120000, 140000],
    houseCost: 20000,
    group: "green",
    mortgageValue: 16000,
    unmortgageValue: 17600
  },
  {
    id: 35,
    name: "Biman Bangladesh Airlines",
    bengaliName: "বিমান বাংলাদেশ",
    type: "railroad",
    price: 20000,
    rent: [2500, 5000, 10000, 20000],
    group: "railroad",
    mortgageValue: 10000,
    unmortgageValue: 11000
  },
  {
    id: 36,
    name: "Bhagyo (Chance)",
    bengaliName: "ভাগ্য",
    type: "chance"
  },
  {
    id: 37,
    name: "Motijheel C/A",
    bengaliName: "মতিঝিল বা/এ",
    type: "property",
    price: 35000,
    rent: [3500, 17500, 50000, 110000, 130000, 150000],
    houseCost: 20000,
    group: "darkblue",
    mortgageValue: 17500,
    unmortgageValue: 19250
  },
  {
    id: 38,
    name: "Bilashita Kor (Luxury Tax)",
    bengaliName: "বিলাসিতা কর",
    type: "tax",
    price: 10000,
    taxAmount: 10000
  },
  {
    id: 39,
    name: "Purbachal New Town",
    bengaliName: "পূর্বাচল নতুন শহর",
    type: "property",
    price: 40000,
    rent: [5000, 20000, 60000, 140000, 170000, 200000],
    houseCost: 20000,
    group: "darkblue",
    mortgageValue: 20000,
    unmortgageValue: 22000
  }
];

export const CHANCE_CARDS = [
  { id: 1, text: "Advance to Go. Collect ৳20,000.", action: "advance_to_go" },
  { id: 2, text: "Advance to Motijheel C/A. If you pass Go, collect ৳20,000.", action: "advance_to_property", targetId: 37 },
  { id: 3, text: "Advance to Sadarghat. If you pass Go, collect ৳20,000.", action: "advance_to_property", targetId: 1 },
  { id: 4, text: "Advance to Metro Rail (MRT-6). If you pass Go, collect ৳20,000.", action: "advance_to_property", targetId: 5 },
  { id: 5, text: "Bank pays you dividend of ৳5,000.", action: "give_cash", amount: 5000 },
  { id: 6, text: "Get Out of Jail Free card. This card can be kept until needed.", action: "get_out_of_jail_card" },
  { id: 7, text: "Traffic detour! Go Back 3 Spaces.", action: "go_back_spaces", amount: 3 },
  { id: 8, text: "Caught violating traffic rules! Go directly to Jail. Do not pass Go, do not collect ৳20,000.", action: "go_to_jail" },
  { id: 9, text: "Perform general repairs on all your property. Pay ৳2,500 per house and ৳10,000 per hotel.", action: "repairs", houseCost: 2500, hotelCost: 10000 },
  { id: 10, text: "Toll fee penalty! Pay ৳1,500.", action: "pay_cash", amount: 1500 },
  { id: 11, text: "Take a trip to Cox's Bazar Express. If you pass Go, collect ৳20,000.", action: "advance_to_property", targetId: 25 },
  { id: 12, text: "Speeding ticket in Metro expressway! Pay ৳1,500.", action: "pay_cash", amount: 1500 },
  { id: 13, text: "You have been elected Chairman of the Board. Pay each player ৳5,000.", action: "pay_each_player", amount: 5000 },
  { id: 14, text: "Your savings scheme matures! Collect ৳15,000.", action: "give_cash", amount: 15000 }
];

export const CHEST_CARDS = [
  { id: 1, text: "Advance to Go. Collect ৳20,000.", action: "advance_to_go" },
  { id: 2, text: "Bank error in your favor! Receive ৳20,000.", action: "give_cash", amount: 20000 },
  { id: 3, text: "Doctor's visit! Pay ৳5,000.", action: "pay_cash", amount: 5000 },
  { id: 4, text: "From sale of investments, collect ৳5,000.", action: "give_cash", amount: 5000 },
  { id: 5, text: "Get Out of Jail Free card. This card can be kept until needed.", action: "get_out_of_jail_card" },
  { id: 6, text: "Tax evasion charge! Go directly to Jail. Do not pass Go, do not collect ৳20,000.", action: "go_to_jail" },
  { id: 7, text: "Savings plan matures! Receive ৳10,000.", action: "give_cash", amount: 10000 },
  { id: 8, text: "Income tax refund! Collect ৳2,000.", action: "give_cash", amount: 2000 },
  { id: 9, text: "It is your birthday! Collect ৳1,000 from every player.", action: "collect_from_each_player", amount: 1000 },
  { id: 10, text: "Life insurance matures! Collect ৳10,000.", action: "give_cash", amount: 10000 },
  { id: 11, text: "Hospital bills! Pay ৳10,000.", action: "pay_cash", amount: 10000 },
  { id: 12, text: "Tuition fees payment! Pay ৳5,000.", action: "pay_cash", amount: 5000 },
  { id: 13, text: "Receive consulting fee of ৳2,500.", action: "give_cash", amount: 2500 },
  { id: 14, text: "You are assessed for street repairs. Pay ৳4,000 per house and ৳11,500 per hotel.", action: "repairs", houseCost: 4000, hotelCost: 11500 },
  { id: 15, text: "You won second prize in Dhaka Quiz Contest! Collect ৳1,000.", action: "give_cash", amount: 1000 },
  { id: 16, text: "You inherit ৳10,000.", action: "give_cash", amount: 10000 }
];

export const COLOR_GROUPS = {
  brown: "#8B5A2B",
  lightblue: "#87CEEB",
  pink: "#FF69B4",
  orange: "#FF8C00",
  red: "#FF0000",
  yellow: "#FFD700",
  green: "#008000",
  darkblue: "#00008B"
};
