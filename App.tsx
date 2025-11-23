
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, SymbolDef, Transaction } from './types';
import { SYMBOLS, INITIAL_CREDITS, MIN_BET, MAX_BET, ROW_COUNT, REEL_COUNT, WINNING_LINES, SPIN_DURATION, FREE_SPINS_AWARD, BONUS_CASH_PRIZE, FAKE_WINNERS, XP_PER_SPIN, XP_PER_WIN, LEVEL_BASE_XP } from './constants';
import Reel from './components/Reel';
import WinEffect from './components/WinEffect';
import PaylineOverlay from './components/PaylineOverlay';
import TigerJumpScare from './components/TigerJumpScare';
import ChatWidget from './components/ChatWidget';
import { audioManager } from './utils/audio';

// --- UTILITY COMPONENTS ---

// 1. CountUp Animation for Numbers
const CountUp: React.FC<{ value: number; prefix?: string; className?: string }> = ({ value, prefix = '', className = '' }) => {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const startValue = displayValue;
    const duration = 1000; // 1s animation

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3); // Cubic ease out

      const current = startValue + (value - startValue) * easeProgress;
      setDisplayValue(current);

      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }, [value]);

  return <span className={className}>{prefix}{displayValue.toFixed(2)}</span>;
};

// 2. Rolling Ticker
const WinnerTicker = () => {
  return (
    <div className="w-full bg-black/80 border-b border-white/10 h-8 flex items-center overflow-hidden relative z-50">
      <div className="flex gap-8 animate-ticker whitespace-nowrap pl-[100%]">
        {FAKE_WINNERS.map((msg, i) => (
          <span key={i} className="text-xs font-bold text-slate-300 flex items-center gap-2">
            <span className="text-yellow-500">★</span> {msg}
          </span>
        ))}
        {/* Duplicate for infinite loop illusion */}
        {FAKE_WINNERS.map((msg, i) => (
          <span key={`dup-${i}`} className="text-xs font-bold text-slate-300 flex items-center gap-2">
            <span className="text-yellow-500">★</span> {msg}
          </span>
        ))}
      </div>
    </div>
  );
};

// 3. Level / XP Progress Bar
const LevelProgress: React.FC<{ level: number, xp: number }> = ({ level, xp }) => {
  const nextLevelXp = level * LEVEL_BASE_XP;
  const progress = Math.min((xp / nextLevelXp) * 100, 100);

  return (
    <div className="flex flex-col w-24">
      <div className="flex justify-between text-[10px] font-bold text-yellow-500 uppercase mb-1">
         <span>VIP {level}</span>
         <span>{Math.floor(progress)}%</span>
      </div>
      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
        <div 
          className="h-full bg-gradient-to-r from-yellow-600 to-yellow-300 transition-all duration-1000"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    </div>
  );
};

// 4. Progressive Jackpot Display
const JackpotDisplay: React.FC = () => {
  const [jackpot, setJackpot] = useState(1245090.55);

  useEffect(() => {
    const interval = setInterval(() => {
      setJackpot(prev => prev + Math.random() * 0.5);
    }, 100);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full max-w-lg mx-auto mb-4 relative group cursor-pointer transform hover:scale-105 transition-transform">
      <div className="absolute inset-0 bg-yellow-500/20 blur-xl rounded-full group-hover:bg-yellow-500/30 transition-all"></div>
      <div className="relative bg-gradient-to-r from-slate-900 via-black to-slate-900 border-y-2 border-yellow-600/50 p-2 text-center overflow-hidden">
        <div className="text-[10px] uppercase tracking-[0.3em] text-yellow-200 mb-1 font-bold">Grand Jackpot</div>
        <div className="text-3xl md:text-4xl font-black font-display animate-shine tracking-tighter">
           R$ {jackpot.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        {/* Sparkles */}
        <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-30 animate-pulse"></div>
      </div>
    </div>
  );
};

// 5. Toast Notification
const ToastNotification: React.FC<{ message: string; type: 'success' | 'info'; onClose: () => void }> = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed top-24 right-4 z-[100] animate-[slideIn_0.5s_ease-out]">
       <div className={`
         backdrop-blur-md border border-white/10 shadow-2xl rounded-xl p-4 flex items-center gap-4
         ${type === 'success' ? 'bg-green-900/80 border-green-500/50' : 'bg-slate-900/80'}
       `}>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xl ${type === 'success' ? 'bg-green-500 text-white' : 'bg-blue-500 text-white'}`}>
             {type === 'success' ? '✓' : 'ℹ'}
          </div>
          <div>
            <div className="text-xs font-bold uppercase text-white/50">{type === 'success' ? 'Sucesso' : 'Info'}</div>
            <div className="font-bold text-white">{message}</div>
          </div>
       </div>
    </div>
  );
};

// --- LOGIN SCREEN ---

const LoginScreen = ({ onLogin, onRegister }: { onLogin: (cpf: string) => void, onRegister: (cpf: string) => void }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  
  // Login State
  const [cpf, setCpf] = useState('');
  const [password, setPassword] = useState('');
  
  // Register State
  const [regName, setRegName] = useState('');
  const [regCpf, setRegCpf] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPix, setRegPix] = useState(''); // Banking Data
  const [regPassword, setRegPassword] = useState('');

  const [loading, setLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (cpf.length < 3 || password.length < 3) {
      alert("Preencha os dados corretamente.");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onLogin(cpf);
    }, 1500);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName || !regCpf || !regPix || !regPassword) {
        alert("Preencha todos os campos obrigatórios.");
        return;
    }

    setLoading(true);

    // Save user data to LocalStorage (Simulating Backend)
    const userData = {
        name: regName,
        cpf: regCpf,
        email: regEmail,
        phone: regPhone,
        pix: regPix,
        password: regPassword,
        registeredAt: new Date().toISOString()
    };
    
    // Save to browser memory
    localStorage.setItem(`user_DATA_${regCpf}`, JSON.stringify(userData));

    setTimeout(() => {
        setLoading(false);
        onRegister(regCpf); // Trigger registration success flow with the new CPF
    }, 2000);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden bg-[#050208]">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20"></div>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-purple-900/20 to-black pointer-events-none"></div>

      <div className="max-w-md w-full glass-panel rounded-3xl p-8 relative z-10 shadow-2xl border-t border-white/10 max-h-[90vh] overflow-y-auto">
        <div className="text-center mb-6">
           <div className="w-16 h-16 mx-auto bg-gradient-to-br from-yellow-400 to-orange-600 rounded-2xl flex items-center justify-center shadow-[0_0_30px_rgba(234,179,8,0.5)] mb-4 rotate-3 transform hover:rotate-6 transition-transform">
              <span className="text-3xl">🐯</span>
           </div>
           <h1 className="text-2xl font-black text-white font-display italic tracking-wider">
            TIGER <span className="text-yellow-500">VIP</span>
          </h1>
          <p className="text-slate-400 text-xs uppercase tracking-widest mt-2">Plataforma Oficial</p>
        </div>

        {/* Toggle Mode */}
        <div className="flex bg-black/40 rounded-xl p-1 mb-6">
            <button 
                onClick={() => setIsRegistering(false)}
                className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase transition-all ${!isRegistering ? 'bg-slate-700 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`}
            >
                Entrar
            </button>
            <button 
                onClick={() => setIsRegistering(true)}
                className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase transition-all ${isRegistering ? 'bg-yellow-600 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`}
            >
                Cadastrar
            </button>
        </div>

        {!isRegistering ? (
            <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">CPF ou E-mail</label>
                <div className="relative">
                <input 
                    type="text" 
                    value={cpf}
                    onChange={e => setCpf(e.target.value)}
                    className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 pl-12 text-white focus:border-yellow-500 focus:bg-black/60 outline-none transition-all"
                    placeholder="Seu acesso"
                />
                <span className="absolute left-4 top-4 text-slate-500">👤</span>
                </div>
            </div>
            
            <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">Senha</label>
                <div className="relative">
                <input 
                    type="password" 
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 pl-12 text-white focus:border-yellow-500 focus:bg-black/60 outline-none transition-all"
                    placeholder="••••••••"
                />
                <span className="absolute left-4 top-4 text-slate-500">🔒</span>
                </div>
            </div>
            
            <button 
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-yellow-500 via-orange-500 to-yellow-500 bg-[length:200%_auto] hover:bg-right transition-all duration-500 text-black font-black text-lg py-4 rounded-xl shadow-lg mt-4 flex items-center justify-center"
            >
                {loading ? <span className="animate-spin mr-2">⏳</span> : 'ACESSAR AGORA'}
            </button>
            </form>
        ) : (
            <form onSubmit={handleRegister} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">Nome Completo</label>
                        <input type="text" value={regName} onChange={e => setRegName(e.target.value)} className="w-full bg-black/40 border border-slate-700 rounded-lg p-3 text-sm text-white focus:border-yellow-500 outline-none" placeholder="Nome" />
                    </div>
                    <div>
                        <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">CPF</label>
                        <input type="text" value={regCpf} onChange={e => setRegCpf(e.target.value)} className="w-full bg-black/40 border border-slate-700 rounded-lg p-3 text-sm text-white focus:border-yellow-500 outline-none" placeholder="000.000.000-00" />
                    </div>
                </div>

                <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">Chave Pix (Banco)</label>
                    <input type="text" value={regPix} onChange={e => setRegPix(e.target.value)} className="w-full bg-black/40 border border-slate-700 rounded-lg p-3 text-sm text-white focus:border-yellow-500 outline-none" placeholder="CPF, Email ou Telefone" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">Email</label>
                        <input type="email" value={regEmail} onChange={e => setRegEmail(e.target.value)} className="w-full bg-black/40 border border-slate-700 rounded-lg p-3 text-sm text-white focus:border-yellow-500 outline-none" placeholder="email@exemplo.com" />
                    </div>
                    <div>
                        <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">Celular</label>
                        <input type="text" value={regPhone} onChange={e => setRegPhone(e.target.value)} className="w-full bg-black/40 border border-slate-700 rounded-lg p-3 text-sm text-white focus:border-yellow-500 outline-none" placeholder="(00) 00000-0000" />
                    </div>
                </div>

                <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 ml-1">Senha</label>
                    <input type="password" value={regPassword} onChange={e => setRegPassword(e.target.value)} className="w-full bg-black/40 border border-slate-700 rounded-lg p-3 text-sm text-white focus:border-yellow-500 outline-none" placeholder="Senha segura" />
                </div>

                <button 
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-green-500 via-emerald-600 to-green-500 hover:bg-right transition-all text-white font-black text-sm md:text-lg py-3 rounded-xl shadow-lg mt-2 flex items-center justify-center uppercase"
                >
                    {loading ? <span className="animate-spin mr-2">⏳</span> : 'CRIAR CONTA GRÁTIS + BÔNUS DE R$20'}
                </button>
            </form>
        )}
        
        {/* Compliance Footer */}
        <div className="mt-6 pt-4 border-t border-white/5 text-center">
            <div className="flex justify-center gap-4 mb-4 grayscale opacity-60">
                <div className="border border-white/50 rounded-full w-8 h-8 flex items-center justify-center text-[10px] font-bold text-white">+18</div>
                <div className="text-[10px] border border-white/50 rounded px-1 flex items-center text-white">SSL SECURE</div>
            </div>
            <p className="text-[9px] text-slate-600 leading-tight">
                Plataforma regulamentada de acordo com a Lei Federal nº 14.790/2023. 
                Apostas esportivas e jogos online são proibidos para menores de 18 anos. 
                Jogue com responsabilidade.
            </p>
        </div>
      </div>
    </div>
  );
};

// --- WELCOME BONUS MODAL ---
const WelcomeBonusModal = ({ onClose, onRedeem }: { onClose: () => void, onRedeem: () => void }) => {
  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/90 backdrop-blur-md animate-[fadeIn_0.5s]">
       <div className="relative w-full max-w-sm bg-gradient-to-br from-yellow-600 via-orange-600 to-red-700 p-1 rounded-3xl shadow-2xl animate-[popIn_0.5s_cubic-bezier(0.175,0.885,0.32,1.275)]">
          <div className="bg-black/90 rounded-[20px] p-6 text-center relative overflow-hidden">
             {/* Confetti / Burst Effect */}
             <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-40 animate-pulse pointer-events-none"></div>
             
             <button onClick={onClose} className="absolute top-4 right-4 text-white/50 hover:text-white">✕</button>

             <div className="w-24 h-24 mx-auto bg-gradient-to-r from-yellow-300 to-yellow-600 rounded-full flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(253,224,71,0.5)] animate-bounce">
                <span className="text-4xl">🎁</span>
             </div>

             <h2 className="text-2xl font-black text-white italic mb-2">PARABÉNS!</h2>
             <p className="text-slate-300 text-sm mb-6">Você desbloqueou uma oferta exclusiva de boas-vindas.</p>

             <div className="bg-white/10 border border-white/20 rounded-xl p-4 mb-6">
                <div className="text-xs uppercase font-bold text-yellow-500 mb-1">Oferta Especial</div>
                <div className="text-xl font-black text-white">
                   DEPOSITE <span className="text-yellow-400">R$ 5</span><br/>
                   GANHE <span className="text-green-400">R$ 20</span> BÔNUS
                </div>
             </div>

             <button 
               onClick={onRedeem}
               className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white font-black text-lg py-4 rounded-xl shadow-lg hover:scale-105 transition-transform animate-pulse"
             >
                RESGATAR AGORA
             </button>
          </div>
       </div>
    </div>
  );
};

// --- PAYMENT MODAL ---
interface PaymentModalProps {
  type: 'deposit' | 'withdraw' | 'history';
  initialTab?: 'deposit' | 'withdraw' | 'history';
  onClose: () => void;
  transactions: Transaction[];
  onAddTransaction: (t: Transaction) => void;
  balance: number; // Added balance prop to display credits
}

const PaymentModal: React.FC<PaymentModalProps> = ({ type, initialTab, onClose, transactions, onAddTransaction, balance }) => {
  const [activeTab, setActiveTab] = useState<'deposit' | 'withdraw' | 'history'>(initialTab || type);
  const [amount, setAmount] = useState('');
  const [step, setStep] = useState<'select' | 'generating_qr' | 'waiting_payment' | 'payment_success' | 'scam_alert'>('select');
  const [loadingText, setLoadingText] = useState('');

  // Added "5" to options for the bonus offer
  const depositOptions = [5, 20, 30, 50, 100, 200, 500];

  const handleDepositSelect = (val: number | string) => {
    const numVal = parseFloat(val.toString());
    if (isNaN(numVal) || numVal <= 0) return;

    setAmount(val.toString());
    startProcessing('deposit', 'Criando QR Code Pix...');
  };

  const handleWithdrawRequest = () => {
    if (!amount || parseFloat(amount) <= 0) return;
    setStep('scam_alert');
  };

  const handlePayFee = () => {
    onAddTransaction({
      id: Math.random().toString(36).substr(2, 9),
      type: 'withdraw',
      amount: parseFloat(amount),
      date: new Date().toLocaleString('pt-BR'),
      status: 'pending'
    });
    // This is actually a deposit in disguise (SCAM SIMULATION)
    setAmount("20"); 
    startProcessing('deposit', 'Gerando Código de Liberação...');
  };

  const startProcessing = (transType: 'deposit' | 'withdraw', text: string) => {
    const currentAmount = parseFloat(amount);
    if(isNaN(currentAmount)) return;

    setStep('generating_qr');
    setLoadingText(text);

    // 1. Simulate QR Code Generation (2s)
    setTimeout(() => {
      // Open Mercado Pago (Simulation)
      const url = 'https://www.mercadopago.com.br/pix'; 
      window.open(url, '_blank');

      if (transType === 'deposit') {
          // 2. Switch to "Waiting for Bank" (Fake Webhook Listener)
          setStep('waiting_payment');
          
          // 3. Wait 30 seconds to simulate user paying and bank confirmation
          setTimeout(() => {
              // 4. SUCCESS!
              setStep('payment_success');
              audioManager.playCashSound(); // CHA-CHING!
              
              onAddTransaction({
                id: Math.random().toString(36).substr(2, 9),
                type: 'deposit',
                amount: currentAmount,
                date: new Date().toLocaleString('pt-BR'),
                status: 'completed'
              });

              // Close after celebration
              setTimeout(() => {
                  onClose();
              }, 4000);
          }, 30000); // 30 seconds wait time
      } else {
          onClose();
      }
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/80 backdrop-blur-sm animate-[fadeIn_0.3s_ease-out]">
      <div className="bg-[#0f172a] border-t md:border border-purple-500/30 w-full md:rounded-3xl md:max-w-md shadow-2xl relative overflow-hidden flex flex-col h-[85vh] md:h-[700px]">
        
        {/* Header */}
        <div className="p-4 border-b border-white/5 flex justify-between items-center bg-black/20">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span className="text-xl">🏦</span> Carteira Digital
            </h2>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10">✕</button>
        </div>

        {/* Tabs */}
        {step === 'select' && (
            <div className="flex p-2 gap-1 bg-black/40">
            {['deposit', 'withdraw', 'history'].map(tab => (
                <button 
                key={tab}
                onClick={() => { setActiveTab(tab as any); setStep('select'); }}
                className={`flex-1 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${activeTab === tab 
                    ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg' 
                    : 'text-slate-500 hover:bg-white/5'}`}
                >
                {tab === 'deposit' ? 'Depositar' : tab === 'withdraw' ? 'Sacar' : 'Extrato'}
                </button>
            ))}
            </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 relative">
          
          {activeTab === 'history' && step === 'select' && (
             <div className="space-y-3">
               {transactions.length === 0 ? (
                 <div className="text-center mt-20 opacity-50">
                    <div className="text-4xl mb-2">📜</div>
                    <p className="text-sm">Sem movimentações.</p>
                 </div>
               ) : (
                 transactions.slice().reverse().map(t => (
                   <div key={t.id} className="glass-panel p-4 rounded-xl flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${t.type === 'deposit' ? 'bg-green-500/20 text-green-500' : 'bg-orange-500/20 text-orange-500'}`}>
                           {t.type === 'deposit' ? '⬇' : '⬆'}
                        </div>
                        <div>
                           <div className="font-bold text-sm text-white">{t.type === 'deposit' ? 'Depósito Pix' : 'Saque Pix'}</div>
                           <div className="text-[10px] text-slate-500">{t.date}</div>
                        </div>
                      </div>
                      <div className="text-right">
                         <div className={`font-bold ${t.type === 'deposit' ? 'text-green-400' : 'text-white'}`}>
                            {t.type === 'deposit' ? '+' : '-'} R$ {Number(t.amount).toFixed(2)}
                         </div>
                         <div className="text-[9px] uppercase tracking-wide opacity-70">{t.status}</div>
                      </div>
                   </div>
                 ))
               )}
             </div>
          )}

          {activeTab === 'deposit' && step === 'select' && (
             <div className="space-y-6">
                <div className="grid grid-cols-3 gap-2">
                  {depositOptions.map(val => (
                    <button 
                      key={val}
                      onClick={() => handleDepositSelect(val)}
                      className="bg-[#1e293b] hover:bg-purple-900/30 border border-slate-700 hover:border-purple-500 p-3 rounded-xl flex flex-col items-center justify-center gap-1 transition-all group"
                    >
                      <span className="text-[10px] text-slate-400 group-hover:text-purple-300">Pacote</span>
                      <span className="text-lg font-bold text-white group-hover:scale-110 transition-transform">R$ {val}</span>
                      {val === 5 && <span className="text-[8px] bg-green-500/20 text-green-300 px-1.5 rounded-full">PROMO</span>}
                      {val >= 100 && <span className="text-[8px] bg-yellow-500/20 text-yellow-300 px-1.5 rounded-full">+ Bônus</span>}
                    </button>
                  ))}
                </div>
                <div className="relative">
                   <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-500">R$</div>
                   <input 
                      type="number" 
                      placeholder="Outro valor..."
                      className="w-full bg-black/50 border border-slate-700 rounded-xl p-4 pl-10 text-white outline-none focus:border-purple-500"
                      onChange={e => setAmount(e.target.value)}
                   />
                   <button 
                     onClick={() => handleDepositSelect(amount)}
                     className="absolute right-2 top-2 bottom-2 bg-purple-600 hover:bg-purple-500 text-white px-4 rounded-lg font-bold text-xs"
                   >
                     OK
                   </button>
                </div>
             </div>
          )}

          {activeTab === 'withdraw' && step === 'select' && (
             <div className="space-y-6 text-center">
                 <div className="py-8">
                    <p className="text-slate-400 text-xs uppercase mb-2">Saldo Disponível</p>
                    {/* Fixed Balance Display */}
                    <div className="text-4xl font-black text-white">R$ {balance.toFixed(2)}</div>
                 </div>
                 <div className="relative">
                    <label className="text-left block text-xs font-bold text-slate-500 mb-2 ml-1">Chave Pix</label>
                    <input type="text" placeholder="CPF, Email ou Telefone" className="w-full bg-black/50 border border-slate-700 rounded-xl p-4 text-white mb-4" />
                    
                    <label className="text-left block text-xs font-bold text-slate-500 mb-2 ml-1">Valor do Saque</label>
                    <input 
                      type="number" 
                      placeholder="0.00" 
                      className="w-full bg-black/50 border border-slate-700 rounded-xl p-4 text-white"
                      value={amount}
                      onChange={e => setAmount(e.target.value)}
                    />
                 </div>
                 <button onClick={handleWithdrawRequest} className="w-full bg-gradient-to-r from-orange-600 to-red-600 text-white font-bold py-4 rounded-xl shadow-lg hover:brightness-110">
                    SOLICITAR RETIRADA
                 </button>
             </div>
          )}
          
          {step === 'scam_alert' && (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-6">
                 <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center animate-pulse">
                    <span className="text-4xl">🔒</span>
                 </div>
                 <div>
                   <h3 className="text-xl font-bold text-white">Verificação Pendente</h3>
                   <p className="text-sm text-slate-400 mt-2 max-w-[250px] mx-auto">
                     Detectamos uma atividade incomum. Para sua segurança, realize um depósito de verificação.
                   </p>
                 </div>
                 <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 w-full">
                    <div className="text-xs text-slate-500 uppercase">Valor de desbloqueio</div>
                    <div className="text-2xl font-bold text-yellow-400">R$ 20,00</div>
                 </div>
                 <button onClick={handlePayFee} className="w-full bg-green-600 text-white font-bold py-4 rounded-xl shadow-[0_0_20px_rgba(22,163,74,0.3)] animate-bounce">
                    LIBERAR SAQUE AGORA
                 </button>
              </div>
          )}

          {step === 'generating_qr' && (
             <div className="flex flex-col items-center justify-center h-full">
                <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-white font-bold animate-pulse">{loadingText}</p>
             </div>
          )}

          {step === 'waiting_payment' && (
             <div className="flex flex-col items-center justify-center h-full text-center">
                 {/* Radar Animation */}
                 <div className="relative w-32 h-32 flex items-center justify-center mb-6">
                     <div className="absolute inset-0 bg-green-500/20 rounded-full animate-ping"></div>
                     <div className="absolute inset-0 bg-green-500/10 rounded-full animate-[ping_2s_infinite_0.5s]"></div>
                     <div className="w-16 h-16 bg-black border-2 border-green-500 rounded-full flex items-center justify-center z-10">
                         <span className="text-2xl animate-pulse">📡</span>
                     </div>
                 </div>
                 <h3 className="text-xl font-bold text-white mb-2">Aguardando Banco...</h3>
                 <p className="text-slate-400 text-sm max-w-[200px]">
                     Finalize o pagamento no aplicativo do seu banco. <br/>
                     <span className="text-yellow-500 text-xs">Tempo estimado: ~30s</span>
                 </p>
             </div>
          )}

          {step === 'payment_success' && (
             <div className="flex flex-col items-center justify-center h-full text-center animate-[popIn_0.5s_cubic-bezier(0.175,0.885,0.32,1.275)]">
                 <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mb-6 shadow-[0_0_50px_rgba(34,197,94,0.6)]">
                     <span className="text-5xl text-white font-black">✓</span>
                 </div>
                 <h2 className="text-3xl font-black text-white italic">PAGAMENTO<br/>APROVADO!</h2>
                 <div className="mt-4 bg-white/10 px-6 py-2 rounded-lg">
                    <span className="text-green-400 font-bold">+ R$ {parseFloat(amount).toFixed(2)}</span>
                 </div>
             </div>
          )}

        </div>
      </div>
    </div>
  );
};


// --- MAIN APP ---

const getRandomSymbol = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];

const generateInitialGrid = () => 
  Array(ROW_COUNT).fill(null).map(() => 
    Array(REEL_COUNT).fill(null).map(() => getRandomSymbol())
  );

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentCpf, setCurrentCpf] = useState<string | null>(null);
  const [showWelcomeBonus, setShowWelcomeBonus] = useState(false);
  
  // Logic State
  const [credits, setCredits] = useState<number>(INITIAL_CREDITS);
  const [betAmount, setBetAmount] = useState<number>(MIN_BET);
  const [grid, setGrid] = useState<SymbolDef[][]>(generateInitialGrid());
  const [gameState, setGameState] = useState<GameState>(GameState.IDLE);
  const [winAmount, setWinAmount] = useState<number>(0);
  const [freeSpinsRemaining, setFreeSpinsRemaining] = useState<number>(0);
  const [bonusMultiplier, setBonusMultiplier] = useState<number>(1);
  const [winningCells, setWinningCells] = useState<boolean[][]>(
    Array(ROW_COUNT).fill(Array(REEL_COUNT).fill(false))
  );
  const [winningLineIndices, setWinningLineIndices] = useState<number[]>([]);
  const [showWinOverlay, setShowWinOverlay] = useState(false);
  const [showTigerJumpScare, setShowTigerJumpScare] = useState(false);
  const [scattersCaught, setScattersCaught] = useState<boolean[][]>(
    Array(ROW_COUNT).fill(Array(REEL_COUNT).fill(false))
  );

  // Casino Features State
  const [level, setLevel] = useState(1);
  const [xp, setXp] = useState(0);
  const [showBalance, setShowBalance] = useState(true);
  const [toast, setToast] = useState<{msg: string, type: 'success' | 'info'} | null>(null);
  
  const [autoPlay, setAutoPlay] = useState(false);
  const [paymentModalType, setPaymentModalType] = useState<'deposit' | 'withdraw' | 'history' | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  // Handle Login / Load Credits
  const handleUserLogin = (cpf: string) => {
      setCurrentCpf(cpf);
      // Load credits from LocalStorage if exists
      const savedCredits = localStorage.getItem(`tiger_credits_${cpf}`);
      if (savedCredits) {
          setCredits(parseFloat(savedCredits));
      } else {
          setCredits(INITIAL_CREDITS); // Reset for new user
      }
      setIsLoggedIn(true);
  };

  // Save Credits whenever they change (Persist)
  useEffect(() => {
    if (currentCpf && isLoggedIn) {
        localStorage.setItem(`tiger_credits_${currentCpf}`, credits.toString());
    }
  }, [credits, currentCpf, isLoggedIn]);

  // Audio init
  const handleInteraction = () => {
    if (!hasInteracted) {
      audioManager.initialize();
      audioManager.startBGM();
      setHasInteracted(true);
    }
  };

  const toggleMute = () => {
    handleInteraction();
    const newMuteState = !isMuted;
    setIsMuted(newMuteState);
    audioManager.toggleMute(newMuteState);
  };

  const changeBet = (delta: number) => {
    setBetAmount(prev => {
      let newVal = prev + delta;
      if (newVal < MIN_BET) newVal = MIN_BET;
      if (newVal > MAX_BET) newVal = MAX_BET;
      return parseFloat(newVal.toFixed(2));
    });
  };

  const addXp = (amount: number) => {
    setXp(prev => {
      const newXp = prev + amount;
      const nextLevelXp = level * LEVEL_BASE_XP;
      if (newXp >= nextLevelXp) {
         setLevel(l => l + 1);
         return newXp - nextLevelXp;
      }
      return newXp;
    });
  };

  // Safe Transaction Handler
  const handleAddTransaction = useCallback((t: Transaction) => {
    setTransactions(prev => [...prev, t]);
    if (t.type === 'deposit' && t.status === 'completed') {
        const val = Number(t.amount);
        if (!isNaN(val) && val > 0) {
            setCredits(prev => {
                const current = Number(prev) || 0;
                return current + val;
            });
            setToast({ msg: `Depósito Recebido: +R$ ${val.toFixed(2)}`, type: 'success' });
        }
    }
  }, []);

  const checkWin = useCallback((currentGrid: SymbolDef[][], currentBet: number, currentBonusMult: number) => {
    let totalWin = 0;
    const newWinningCells = Array(ROW_COUNT).fill(null).map(() => Array(REEL_COUNT).fill(false));
    const winIndices: number[] = [];
    let hasWin = false;

    WINNING_LINES.forEach((line, index) => {
      const [a, b, c] = line; 
      const symA = currentGrid[a[0]][a[1]];
      const symB = currentGrid[b[0]][b[1]];
      const symC = currentGrid[c[0]][c[1]];

      if (symA.id !== 'scatter' && symA.id === symB.id && symB.id === symC.id) {
        hasWin = true;
        const multiplier = currentBet / MIN_BET;
        const lineWin = symA.value * multiplier * currentBonusMult; 
        totalWin += lineWin;
        
        newWinningCells[a[0]][a[1]] = true;
        newWinningCells[b[0]][b[1]] = true;
        newWinningCells[c[0]][c[1]] = true;
        winIndices.push(index);
      }
    });

    let scatterCount = 0;
    const newScattersCaught = Array(ROW_COUNT).fill(null).map(() => Array(REEL_COUNT).fill(false));
    currentGrid.forEach((row, rIdx) => {
      row.forEach((sym, cIdx) => {
        if (sym.id === 'scatter') {
          scatterCount++;
          newScattersCaught[rIdx][cIdx] = true;
        }
      });
    });

    const tigerPresent = currentGrid.some(row => row.some(s => s.id === 'tiger'));

    return { totalWin, newWinningCells, hasWin, winIndices, tigerPresent, scatterCount, newScattersCaught };
  }, []);

  const handleSpin = useCallback(() => {
    handleInteraction();
    
    if (freeSpinsRemaining === 0 && credits < betAmount) {
      setPaymentModalType('deposit');
      return;
    }
    if (gameState === GameState.SPINNING) return;

    audioManager.playSpinStart();
    setShowWinOverlay(false);
    setShowTigerJumpScare(false);
    setWinningLineIndices([]);
    setWinAmount(0);
    setWinningCells(Array(ROW_COUNT).fill(Array(REEL_COUNT).fill(false))); 
    setScattersCaught(Array(ROW_COUNT).fill(Array(REEL_COUNT).fill(false)));

    // XP for spinning
    addXp(XP_PER_SPIN);

    setTimeout(() => audioManager.playReelStop(), 1500); 
    setTimeout(() => audioManager.playReelStop(), 3000); 
    setTimeout(() => audioManager.playReelStop(), 4500); 

    if (freeSpinsRemaining === 0) {
       setCredits(prev => prev - betAmount);
       setBonusMultiplier(1);
    } else {
       setFreeSpinsRemaining(prev => prev - 1);
    }

    setGameState(GameState.SPINNING);

    const newGrid = Array(ROW_COUNT).fill(null).map(() => 
      Array(REEL_COUNT).fill(null).map(() => getRandomSymbol())
    );

    // 90% Win Chance Cheat (Subtle)
    if (Math.random() < 0.90) {
      const randomLineIndex = Math.floor(Math.random() * WINNING_LINES.length);
      const targetLine = WINNING_LINES[randomLineIndex];
      const winningSymbol = getRandomSymbol();
      if (winningSymbol.id !== 'scatter') {
          targetLine.forEach(([row, col]) => {
            newGrid[row][col] = winningSymbol;
          });
      }
    }

    setGrid(newGrid);

    setTimeout(() => {
      const { totalWin, newWinningCells, hasWin, winIndices, tigerPresent, scatterCount, newScattersCaught } = checkWin(newGrid, betAmount, bonusMultiplier);
      
      setWinningCells(newWinningCells);
      setWinningLineIndices(winIndices);
      
      if (scatterCount >= 3) {
        setScattersCaught(newScattersCaught);
        setFreeSpinsRemaining(prev => prev + FREE_SPINS_AWARD);
        setCredits(prev => prev + BONUS_CASH_PRIZE);
        setToast({ msg: `BÔNUS ATIVADO: +R$ ${BONUS_CASH_PRIZE.toFixed(2)}`, type: 'success' });
        audioManager.playWin(); 
      }

      if (tigerPresent) {
          setShowTigerJumpScare(true);
          audioManager.playTigerRoar();
          setTimeout(() => setShowTigerJumpScare(false), 2000);
      }

      if (hasWin) {
        setGameState(GameState.WIN);
        setWinAmount(totalWin);
        setCredits(prev => prev + totalWin);
        audioManager.playWin();
        addXp(XP_PER_WIN);
        
        if (freeSpinsRemaining > 0 || scatterCount >= 3) {
            setBonusMultiplier(prev => prev + 1);
        }
        
        setTimeout(() => {
             setShowWinOverlay(true);
             setTimeout(() => setShowWinOverlay(false), 4000);
        }, 2000); 

      } else {
        setGameState(GameState.LOSE);
        audioManager.playLose();
      }
      
    }, SPIN_DURATION);
    
    // Increased buffer by 500ms to allow "landing" animation to complete fully
    setTimeout(() => {
        if (gameState === GameState.SPINNING) {
             setGameState(GameState.IDLE);
        }
    }, SPIN_DURATION + 1500);

  }, [credits, betAmount, gameState, checkWin, hasInteracted, freeSpinsRemaining, bonusMultiplier]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (autoPlay && gameState !== GameState.SPINNING) {
      if (credits >= betAmount || freeSpinsRemaining > 0) {
        timer = setTimeout(() => {
          handleSpin();
        }, 6500); 
      } else {
        setAutoPlay(false);
      }
    }
    return () => clearTimeout(timer);
  }, [autoPlay, gameState, credits, betAmount, handleSpin, freeSpinsRemaining]);

  if (!isLoggedIn) return <LoginScreen 
      onLogin={handleUserLogin} 
      onRegister={(cpf) => {
        handleUserLogin(cpf);
        setShowWelcomeBonus(true);
      }}
  />;

  // --- DASHBOARD LAYOUT ---
  return (
    <div className="flex flex-col min-h-screen bg-[#050208] pb-20 md:pb-0 font-sans" onClick={() => !hasInteracted && handleInteraction()}>
      
      {/* GLOBAL NOTIFICATIONS */}
      {toast && <ToastNotification message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      {/* GLOBAL MODALS & OVERLAYS */}
      {showWelcomeBonus && (
        <WelcomeBonusModal 
           onClose={() => setShowWelcomeBonus(false)}
           onRedeem={() => {
              setShowWelcomeBonus(false);
              setPaymentModalType('deposit');
           }}
        />
      )}
      
      {paymentModalType && (
        <PaymentModal 
          type={paymentModalType} 
          initialTab={paymentModalType}
          onClose={() => setPaymentModalType(null)} 
          transactions={transactions}
          onAddTransaction={handleAddTransaction}
          balance={credits}
        />
      )}
      {showTigerJumpScare && <TigerJumpScare />}

      {/* CHAT WIDGET */}
      <ChatWidget />

      {/* TOP TICKER */}
      <WinnerTicker />

      {/* HEADER */}
      <header className="px-4 py-3 glass-panel border-b border-white/5 sticky top-0 z-40">
        <div className="flex justify-between items-center max-w-5xl mx-auto">
           {/* Left: User/Level */}
           <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 border border-white/20 shadow-lg flex items-center justify-center text-lg">
                 🦁
              </div>
              <LevelProgress level={level} xp={xp} />
           </div>

           {/* Right: Wallet */}
           <div className="flex items-center gap-3">
              <div 
                onClick={() => setPaymentModalType('deposit')}
                className="bg-slate-900/80 border border-yellow-500/30 rounded-full pl-4 pr-1 py-1 flex items-center gap-3 cursor-pointer hover:bg-slate-800 transition-colors"
              >
                  <div className="flex flex-col items-end leading-none">
                     <span className="text-[9px] text-yellow-500 font-bold uppercase tracking-wider">Saldo</span>
                     <div className="text-white font-bold font-mono">
                        {showBalance ? <CountUp value={credits} prefix="R$ " /> : 'R$ ****'}
                     </div>
                  </div>
                  <button 
                    onClick={(e) => { e.stopPropagation(); setShowBalance(!showBalance); }}
                    className="w-8 h-8 rounded-full bg-yellow-500 text-black flex items-center justify-center font-bold"
                  >
                    {showBalance ? '+' : '👁'}
                  </button>
              </div>
           </div>
        </div>
      </header>

      {/* MAIN GAME AREA */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 relative">
         
         <div className="w-full max-w-lg z-10">
            <JackpotDisplay />
            
            {/* Free Spins Banner */}
            {freeSpinsRemaining > 0 && (
                <div className="mb-4 bg-gradient-to-r from-blue-600 to-indigo-700 rounded-xl p-4 shadow-[0_0_30px_rgba(37,99,235,0.4)] flex justify-between items-center animate-pulse border border-blue-400">
                    <div>
                      <div className="text-xs uppercase font-bold text-blue-100">Modo Bônus</div>
                      <div className="text-2xl font-black text-white italic">RODADAS GRÁTIS</div>
                    </div>
                    <div className="text-right">
                       <div className="text-4xl font-black text-yellow-300 drop-shadow-md">{freeSpinsRemaining}</div>
                       <div className="text-[10px] text-blue-200 uppercase">Restantes</div>
                    </div>
                </div>
            )}

            {/* Game Grid Container */}
            <div className={`
               relative rounded-3xl p-1 shadow-2xl transition-all duration-500
               ${freeSpinsRemaining > 0 
                  ? 'bg-gradient-to-br from-blue-500 via-indigo-500 to-slate-900 shadow-[0_0_50px_rgba(59,130,246,0.4)]' 
                  : 'bg-gradient-to-br from-purple-600 via-pink-600 to-orange-500 shadow-[0_0_50px_rgba(168,85,247,0.3)]'}
            `}>
               <div className="bg-[#0f172a] rounded-[22px] p-4 relative overflow-hidden">
                  
                  {gameState === GameState.WIN && showWinOverlay && <WinEffect />}
                  
                  {/* Grid */}
                  <div className="flex flex-col gap-2 relative z-10">
                    <PaylineOverlay winningLineIndices={winningLineIndices} />
                    {grid.map((row, rowIndex) => (
                      <div key={rowIndex} className="flex justify-center gap-2">
                        {row.map((symbol, colIndex) => (
                          <Reel 
                            key={`${rowIndex}-${colIndex}`}
                            symbol={symbol}
                            isSpinning={gameState === GameState.SPINNING}
                            spinDuration={1500 * (colIndex + 1)} 
                            highlight={winningCells[rowIndex][colIndex] || scattersCaught[rowIndex][colIndex]}
                          />
                        ))}
                      </div>
                    ))}
                  </div>

                  {/* Epic Win Overlay */}
                  {showWinOverlay && (
                    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center pointer-events-none animate-[fadeIn_0.5s_ease-out] bg-black/60 backdrop-blur-sm rounded-[22px]">
                       <h2 className="text-5xl font-black text-white italic neon-text mb-2 animate-bounce">
                          {scattersCaught.some(r => r.some(Boolean)) ? "BÔNUS!" : "GANHO!"}
                       </h2>
                       <div className="text-6xl font-black text-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,0.8)]">
                         <CountUp value={winAmount} prefix="R$ " />
                       </div>
                    </div>
                  )}

               </div>
            </div>

            {/* Controls */}
            <div className="mt-6 flex flex-col gap-4">
               {/* Bet Selector */}
               <div className="flex justify-between items-center bg-slate-800/50 rounded-xl p-2 border border-white/5">
                  <button 
                    onClick={() => changeBet(-1)} 
                    disabled={gameState === GameState.SPINNING || freeSpinsRemaining > 0}
                    className="w-12 h-12 bg-slate-700 rounded-lg text-white font-bold hover:bg-slate-600 disabled:opacity-50"
                  >-</button>
                  <div className="text-center">
                     <div className="text-[10px] uppercase text-slate-400 font-bold">Aposta Total</div>
                     <div className="text-xl font-bold text-white">R$ {betAmount.toFixed(2)}</div>
                  </div>
                  <button 
                    onClick={() => changeBet(1)} 
                    disabled={gameState === GameState.SPINNING || freeSpinsRemaining > 0}
                    className="w-12 h-12 bg-slate-700 rounded-lg text-white font-bold hover:bg-slate-600 disabled:opacity-50"
                  >+</button>
               </div>

               {/* Action Buttons */}
               <div className="flex gap-3 h-20">
                  <button
                     onClick={(e) => { e.stopPropagation(); setAutoPlay(!autoPlay); handleInteraction(); }}
                     className={`w-24 rounded-2xl font-bold text-xs uppercase flex flex-col items-center justify-center border transition-all
                       ${autoPlay ? 'bg-red-900/50 border-red-500 text-red-200 animate-pulse' : 'bg-slate-800 border-slate-600 text-slate-400 hover:bg-slate-700'}
                     `}
                  >
                     <span className="text-2xl mb-1">🔄</span>
                     {autoPlay ? 'PARAR' : 'AUTO'}
                  </button>

                  <button 
                     onClick={(e) => { e.stopPropagation(); handleSpin(); }}
                     disabled={gameState === GameState.SPINNING}
                     className={`flex-1 rounded-2xl font-black text-2xl uppercase tracking-wider relative overflow-hidden shadow-2xl transition-all transform active:scale-95
                        ${freeSpinsRemaining > 0 
                           ? 'bg-gradient-to-b from-blue-400 to-blue-700 shadow-blue-900/50 border-t border-blue-300' 
                           : 'bg-gradient-to-b from-yellow-400 to-orange-600 shadow-orange-900/50 border-t border-yellow-200'}
                        ${gameState === GameState.SPINNING ? 'opacity-80 cursor-not-allowed grayscale' : ''}
                     `}
                  >
                     <div className="relative z-10 flex items-center justify-center gap-2 drop-shadow-md">
                        {gameState === GameState.SPINNING ? 'GIRANDO...' : freeSpinsRemaining > 0 ? `GRÁTIS (${freeSpinsRemaining})` : 'GIRAR'}
                     </div>
                     {/* Button Shine Animation */}
                     {gameState !== GameState.SPINNING && <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-12 animate-[shimmer_2s_infinite] pointer-events-none"></div>}
                  </button>
               </div>
            </div>
         </div>
      </main>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="fixed bottom-0 w-full glass-panel border-t border-white/10 flex justify-around p-2 md:hidden z-50 pb-safe">
         <button className="flex flex-col items-center p-2 text-yellow-500">
            <span className="text-xl">🏠</span>
            <span className="text-[10px] font-bold">Início</span>
         </button>
         <button onClick={() => setPaymentModalType('deposit')} className="flex flex-col items-center p-2 text-slate-400 hover:text-white">
            <span className="text-xl">👛</span>
            <span className="text-[10px] font-bold">Carteira</span>
         </button>
         <div className="relative -top-6">
            <button onClick={() => handleSpin()} className="w-16 h-16 rounded-full bg-gradient-to-r from-yellow-500 to-orange-500 flex items-center justify-center border-4 border-[#0f172a] shadow-lg shadow-yellow-500/30">
               <span className="text-2xl">🎰</span>
            </button>
         </div>
         <button className="flex flex-col items-center p-2 text-slate-400 hover:text-white">
            <span className="text-xl">💎</span>
            <span className="text-[10px] font-bold">VIP</span>
         </button>
         <button onClick={toggleMute} className="flex flex-col items-center p-2 text-slate-400 hover:text-white">
            <span className="text-xl">{isMuted ? '🔇' : '🔊'}</span>
            <span className="text-[10px] font-bold">Som</span>
         </button>
      </nav>

    </div>
  );
};

export default App;
