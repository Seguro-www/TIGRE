export interface SymbolDef {
  id: string;
  icon: string;
  value: number; // Multiplier
  color: string;
}

export interface SpinResult {
  grid: SymbolDef[][];
  winnings: number;
  winningLines: number[]; // Indices of winning lines (0-4)
}

export interface Transaction {
  id: string;
  type: 'deposit' | 'withdraw';
  amount: number;
  date: string;
  status: 'pending' | 'completed';
}

export enum GameState {
  IDLE = 'IDLE',
  SPINNING = 'SPINNING',
  WIN = 'WIN',
  LOSE = 'LOSE',
}