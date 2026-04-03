import React, { useState, useEffect, useRef, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';

// --- Icons ---
const Icons = {
  Star: ({ className, size = 16 }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  Volume2: ({ size = 20 }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
    </svg>
  ),
  VolumeX: ({ size = 20 }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>
    </svg>
  ),
  Send: ({ size = 18 }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  MoveRight: ({ size = 18 }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="13 5 18 10 13 15"/><line x1="6" y1="10" x2="18" y2="10"/>
    </svg>
  ),
  Edit3: ({ size = 14 }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
    </svg>
  ),
  Eraser: ({ size = 16 }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.9-9.9c1-1 2.5-1 3.4 0l4.4 4.4c1 1 1 2.5 0 3.4L10.5 21z"/><path d="M19 16H9"/>
    </svg>
  )
};

// --- Firebase Initialization ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'morse-collab-app';

const MorseTree = ({ isActive }) => {
  const nodeClass = isActive ? "bg-yellow-400 text-black shadow-[0_0_15px_rgba(234,179,8,0.6)] border-yellow-300" : "bg-[#1c1c1e] text-neutral-500 border-neutral-800";
  const lineStroke = isActive ? "#eab308" : "#262626";

  const gridData = [
    ['O', 'M', 'T', 'STAR', 'E', 'I', 'S', 'H'],
    ['Q', 'G', '|', null, '|', 'U', 'V', null],
    [null, 'Z', '|', null, '|', 'F', null, null],
    ['Y', 'K', 'N', null, 'A', 'R', 'L', null],
    [null, 'C', '|', null, '|', null, null, null],
    [null, 'X', 'D', null, 'W', 'P', null, null],
    [null, null, 'B', null, 'J', null, null, null],
  ];

  const ditLetters = ['E', 'I', 'S', 'H', 'G', 'Z', 'K', 'C', 'N', 'D', 'B', 'R', 'L', 'F', 'P'];
  const dahLetters = ['O', 'M', 'T', 'Q', 'U', 'V', 'Y', 'A', 'W', 'X', 'J'];

  // Helper to get center of a grid cell
  const getCellCenter = (row, col) => ({
    x: (col * (100 / 8)) + (100 / 16),
    y: (row * (100 / 7)) + (100 / 14)
  });

  // Decide line endpoints based on tree logic
  const connections = [
    // Top Row (Baseline)
    { from: [0, 3], to: [0, 2] }, // Star to T
    { from: [0, 2], to: [0, 1] }, // T to M
    { from: [0, 1], to: [0, 0] }, // M to O
    { from: [0, 3], to: [0, 4] }, // Star to E
    { from: [0, 4], to: [0, 5] }, // E to I
    { from: [0, 5], to: [0, 6] }, // I to S
    { from: [0, 6], to: [0, 7] }, // S to H

    // Left Logic Trunks
    { from: [0, 2], to: [3, 2] }, // T down to N
    { from: [3, 2], to: [3, 1] }, // N left to K
    { from: [3, 1], to: [3, 0] }, // K left to Y
    { from: [3, 1], to: [4, 1] }, // K down to C
    { from: [3, 2], to: [5, 2] }, // N down to D
    { from: [5, 2], to: [5, 1] }, // D left to X
    { from: [5, 2], to: [6, 2] }, // D down to B
    { from: [0, 1], to: [1, 1] }, // M down to G
    { from: [1, 1], to: [1, 0] }, // G left to Q
    { from: [1, 1], to: [2, 1] }, // G down to Z

    // Right Logic Trunks
    { from: [0, 4], to: [3, 4] }, // E down to A
    { from: [3, 4], to: [3, 5] }, // A right to R
    { from: [3, 5], to: [3, 6] }, // R right to L
    { from: [3, 4], to: [5, 4] }, // A down to W
    { from: [5, 4], to: [5, 5] }, // W right to P
    { from: [5, 4], to: [6, 4] }, // W down to J
    { from: [0, 5], to: [1, 5] }, // I down to U
    { from: [1, 5], to: [2, 5] }, // U down to F
    { from: [0, 6], to: [1, 6] }, // S down to V
  ];

  return (
    <div className="flex flex-col items-center bg-[#09090b] p-6 rounded-2xl border border-white/5 shadow-2xl w-full max-w-xl">
      <div className="flex items-center gap-2 mb-8 opacity-40">
        <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-yellow-400 animate-pulse shadow-[0_0_8px_#facc15]' : 'bg-neutral-800'}`}></div>
        <span className="text-[10px] font-black tracking-[0.5em] text-neutral-400 uppercase">Comm Array v6.1</span>
      </div>

      <div className="relative w-full aspect-[4/3.5] select-none">
        {/* Connection Layer (SVG) */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none z-0">
          <g stroke={lineStroke} strokeWidth="1" strokeLinecap="round" className="transition-colors duration-200">
            {connections.map((conn, idx) => {
              const start = getCellCenter(conn.from[0], conn.from[1]);
              const end = getCellCenter(conn.to[0], conn.to[1]);
              return (
                <line 
                  key={idx} 
                  x1={start.x} y1={start.y} 
                  x2={end.x} y2={end.y} 
                />
              );
            })}
          </g>
        </svg>

        {/* Grid Layer */}
        <div className="grid grid-cols-8 grid-rows-7 gap-x-2 gap-y-4 w-full h-full relative z-10">
          {gridData.map((row, rIdx) => (
            row.map((cell, cIdx) => {
              if (cell === null) return <div key={`${rIdx}-${cIdx}`} />;

              if (cell === '|') {
                return (
                  <div key={`${rIdx}-${cIdx}`} className="h-full flex justify-center py-2">
                    <div className={`w-0.5 h-full opacity-40 ${isActive ? 'bg-yellow-500/50' : 'bg-neutral-800'}`}></div>
                  </div>
                );
              }

              if (cell === 'STAR') {
                return (
                  <div key={`${rIdx}-${cIdx}`} className="flex items-center justify-center">
                    <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${nodeClass}`}>
                      <Icons.Star size={14} className={isActive ? "text-black" : "text-neutral-600"} />
                    </div>
                  </div>
                );
              }

              const isDit = ditLetters.includes(cell);
              const isDah = dahLetters.includes(cell);

              return (
                <div key={`${rIdx}-${cIdx}`} className="flex items-center justify-center">
                  <div className={`flex items-center justify-center border-2 transition-all font-black text-xs 
                    ${isDit ? 'w-8 h-8 rounded-full' : 'w-10 h-7 rounded-md'} 
                    ${nodeClass}`}>
                    {cell}
                  </div>
                </div>
              );
            })
          ))}
        </div>
      </div>

      <div className="mt-8 flex justify-between w-full px-6 text-[9px] font-black text-neutral-600 uppercase tracking-widest">
        <span>&larr; Dah Step</span>
        <span>Dit Step &rarr;</span>
      </div>
    </div>
  );
};

const SendChart = () => {
  const morse = {
    A: "• —", B: "— • • •", C: "— • — •", D: "— • •", E: "•", F: "• • — •", G: "— — •", H: "• • • •",
    I: "• •", J: "• — — —", K: "— • —", L: "• — • •", M: "— —", N: "— •", O: "— — —", P: "• — — •",
    Q: "— — • —", R: "• — •", S: "• • •", T: "—", U: "• • —", V: "• • • —", W: "• — —", X: "— • • —",
    Y: "— • — —", Z: "— — • •"
  };
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 bg-[#0a0a0c] rounded-xl border border-white/5 h-96 overflow-y-auto shadow-inner">
      {Object.entries(morse).map(([char, code]) => (
        <div key={char} className="flex justify-between items-center p-3 bg-[#131315] rounded-lg border border-white/5 shadow-sm transition-colors hover:border-neutral-700">
          <span className="font-black text-neutral-200 text-base">{char}</span>
          <span className="font-mono text-yellow-500/90 font-bold tracking-widest text-xs">{code}</span>
        </div>
      ))}
    </div>
  );
};

const App = () => {
  const [user, setUser] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [remoteSignal, setRemoteSignal] = useState(false);
  const [view, setView] = useState('send');
  const [notes, setNotes] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  
  const audioCtx = useRef(null);
  const oscillator = useRef(null);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Auth Error:", err);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  const startTone = useCallback(() => {
    if (isMuted) return;
    if (!audioCtx.current) {
      audioCtx.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (oscillator.current) return;
    oscillator.current = audioCtx.current.createOscillator();
    const gainNode = audioCtx.current.createGain();
    oscillator.current.type = 'sine';
    oscillator.current.frequency.setValueAtTime(600, audioCtx.current.currentTime);
    gainNode.gain.setValueAtTime(0.06, audioCtx.current.currentTime);
    oscillator.current.connect(gainNode);
    gainNode.connect(audioCtx.current.destination);
    oscillator.current.start();
  }, [isMuted]);

  const stopTone = useCallback(() => {
    if (oscillator.current) {
      try { oscillator.current.stop(); oscillator.current.disconnect(); } catch (e) {}
      oscillator.current = null;
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    const signalDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'signals', 'global_state');
    const unsubscribe = onSnapshot(signalDocRef, (snapshot) => {
      const data = snapshot.data();
      if (data) {
        const active = data.active === true;
        setRemoteSignal(active);
        if (active && data.senderId !== user.uid) startTone();
        else if (!active) stopTone();
      }
    });
    return () => unsubscribe();
  }, [user, startTone, stopTone]);

  const updateSignal = async (active) => {
    if (!user) return;
    setIsSending(active);
    if (active) startTone(); else stopTone();
    try {
      const signalDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'signals', 'global_state');
      await setDoc(signalDocRef, {
        active,
        senderId: user.uid,
        timestamp: serverTimestamp()
      });
    } catch (err) {
      console.error("Signal Error:", err);
    }
  };

  const handleMouseDown = () => updateSignal(true);
  const handleMouseUp = () => updateSignal(false);
  const handleTouchStart = (e) => { e.preventDefault(); updateSignal(true); };
  const handleTouchEnd = (e) => { e.preventDefault(); updateSignal(false); };

  return (
    <div className="min-h-screen bg-[#050507] text-neutral-400 font-sans p-4 md:p-8 select-none overflow-x-hidden">
      <div className="max-w-xl mx-auto flex flex-col gap-6 h-full">
        
        <header className="flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <h1 className="text-sm font-black tracking-[0.3em] flex items-center gap-2 text-white/80">
               MORSE COMMAND
            </h1>
            <div className="flex gap-2">
              <button 
                onClick={() => setIsMuted(!isMuted)}
                className={`p-2 rounded-lg transition border ${isMuted ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'bg-green-500/10 text-green-500 border-green-500/20'}`}
              >
                {isMuted ? <Icons.VolumeX size={16} /> : <Icons.Volume2 size={16} />}
              </button>
              <div className="px-3 py-1 bg-black/40 rounded-lg text-[9px] font-mono flex items-center gap-2 border border-white/5">
                <span className={`w-1.5 h-1.5 rounded-full ${user ? 'bg-green-500 shadow-[0_0_8px_#22c55e]' : 'bg-red-500'}`}></span>
                {user ? user.uid.slice(0, 6) : 'OFFLINE'}
              </div>
            </div>
          </div>

          <div className="flex bg-black/40 p-1 rounded-xl border border-white/5 shadow-inner">
            <button 
              onClick={() => setView('send')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg transition-all text-[9px] tracking-widest font-black ${view === 'send' ? 'bg-[#1c1c1f] text-yellow-500 border border-white/5' : 'text-neutral-600'}`}
            >
               SEND CHART
            </button>
            <button 
              onClick={() => setView('receive')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg transition-all text-[9px] tracking-widest font-black ${view === 'receive' ? 'bg-[#1c1c1f] text-yellow-500 border border-white/5' : 'text-neutral-600'}`}
            >
               RECEIVE GRID
            </button>
          </div>
        </header>

        <main className="flex-1 flex justify-center items-start">
          {view === 'send' ? <SendChart /> : <MorseTree isActive={remoteSignal || isSending} />}
        </main>

        <section className="relative">
          <div className="flex items-center justify-between mb-2">
            <label className="text-[9px] font-black text-neutral-600 flex items-center gap-2 tracking-[0.4em] uppercase">
               LOG BUFFER
            </label>
            <button onClick={() => setNotes('')} className="text-neutral-800 hover:text-red-500 transition px-2">
              <Icons.Eraser size={14} />
            </button>
          </div>
          <textarea 
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="AWAITING SIGNAL..."
            className="w-full h-20 p-4 rounded-xl bg-black/40 border border-white/5 focus:border-yellow-500/20 focus:ring-0 resize-none font-mono text-base shadow-inner text-yellow-500/70 placeholder:text-neutral-900"
          />
        </section>

        <section className="pb-8">
          <div className="relative">
            <div className={`absolute -inset-6 rounded-full transition-all duration-75 ${remoteSignal ? 'bg-yellow-500/5 animate-pulse' : 'bg-transparent'}`}></div>
            <button 
              onMouseDown={handleMouseDown}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className={`relative w-full h-24 rounded-2xl text-xl font-black tracking-[0.6em] transition-all active:scale-95 shadow-2xl flex items-center justify-center overflow-hidden border
                ${isSending 
                  ? 'bg-yellow-500 text-black border-yellow-300' 
                  : remoteSignal 
                    ? 'bg-yellow-400 text-black border-yellow-200 shadow-[0_0_20px_rgba(234,179,8,0.2)]' 
                    : 'bg-[#0a0a0c] text-neutral-800 border-white/5 shadow-black/60'
                }`}
            >
              <div className="relative z-10 pointer-events-none uppercase">
                {isSending ? 'TX' : remoteSignal ? 'RX' : 'SIGNAL'}
              </div>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default App;
