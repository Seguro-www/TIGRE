

import { SymbolDef } from './types';

// Classic "Fortune Tiger" Style Symbols
export const SYMBOLS: SymbolDef[] = [
  { id: 'tiger', icon: 'wild', value: 100, color: 'text-yellow-500' }, // The Wild/Jackpot
  { id: 'scatter', icon: 'scatter', value: 0, color: 'text-blue-500' }, // Free Spins Trigger
  { id: 'dragon', icon: 'dragon', value: 80, color: 'text-yellow-600' }, // High Value
  { id: 'seven', icon: 'seven', value: 50, color: 'text-red-600' }, // 777
  { id: 'gold_ingot', icon: 'ingot', value: 40, color: 'text-yellow-300' }, // Yuanbao
  { id: 'money_bag', icon: 'bag', value: 30, color: 'text-red-700' }, // Bag
  { id: 'red_envelope', icon: 'envelope', value: 20, color: 'text-red-500' }, // Hongbao
  { id: 'watermelon', icon: 'watermelon', value: 15, color: 'text-green-500' }, // Fruit
  { id: 'orange', icon: 'orange', value: 10, color: 'text-orange-400' }, // Fruit
  { id: 'A', icon: 'A', value: 5, color: 'text-purple-400' }, // Low
  { id: 'K', icon: 'K', value: 3, color: 'text-blue-400' }, // Low
  { id: 'Q', icon: 'Q', value: 2, color: 'text-pink-400' }, // Low
];

export const INITIAL_CREDITS = 20; 
export const MIN_BET = 1.00;
export const MAX_BET = 500;
export const REEL_COUNT = 3;
export const ROW_COUNT = 3;
export const SPIN_DURATION = 4500; 
export const FREE_SPINS_AWARD = 10;
export const BONUS_CASH_PRIZE = 100.00;

// Leveling System
export const XP_PER_SPIN = 15;
export const XP_PER_WIN = 30;
export const MAX_LEVEL = 50;
export const LEVEL_BASE_XP = 100; // XP needed for level 2

// Fake Ticker Data
export const FAKE_WINNERS = [
  "João S. ganhou R$ 250,00 no Dragon Fortune",
  "Maria L. sacou R$ 1.200,00 via Pix",
  "Carlos R. ativou Bônus de 10 Rodadas",
  "Ana P. ganhou R$ 50,00",
  "Pedro H. ganhou Jackpot Minor R$ 500,00",
  "Lucas M. ganhou R$ 75,00",
  "Julia T. subiu para VIP Prata",
  "Marcos V. ganhou R$ 300,00 no Tigre"
];

// Chat Simulation Data
export const CHAT_NAMES = [
  "TigerKing", "AnaSorte", "BetoPix", "LucroCerto", "VipMaster", "Joao99", 
  "MarianaV", "PedroH", "SilvaGamer", "LuckyGirl", "ReiDoCassino", "ForraTudo"
];

export const CHAT_MESSAGES = [
  "Solta a carta!",
  "Alguém sacou agora?",
  "Boraaa ganhar!",
  "Essa plataforma tá pagando muito",
  "Ganhei 50tao agora",
  "Travou o bônus kkk",
  "Qual o horário pagante?",
  "Vem pro VIP galera",
  "Sorte pra nós",
  "O tigre tá on",
  "Acabei de fazer o pix, caiu na hora",
  "Hoje eu fico rico"
];

export const WINNING_LINES = [
  [[0,0], [0,1], [0,2]], 
  [[1,0], [1,1], [1,2]], 
  [[2,0], [2,1], [2,2]], 
  [[0,0], [1,1], [2,2]], 
  [[2,0], [1,1], [0,2]], 
];
