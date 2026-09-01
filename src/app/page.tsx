"use client";

import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { calculateBotMood, getBotResponse, BOT_PERSONAS, PREDEFINED_PROMPTS, checkOfflineStatus } from "../lib/botLogic";

// ── Bot Personas & Initial Data ──────────────────────────────────────────────
const INITIAL_BOTS = [
  {
    id: "aarav", src: "/aarav.png", name: "Aarav", 
    left: 16, bottom: 20, scale: 0.85,
    status: 'focused', statusText: 'Focusing (Calculus)',
    about: "The Disciplined Achiever. Serious, goal-driven, and disciplined.",
    subjects: "Math, Physics, Engineering",
    studyHoursToday: 0, dailyLimit: 14,
    focusProb: 0.98, breakProb: 0.05,
    weeklyTotal: 0,
    coins: 0, bondLevel: 1, bondXP: 0, distractImmune: 0
  },
  {
    id: "meera", src: "/meera.png", name: "Meera", 
    left: 29, bottom: 18, scale: 0.90,
    status: 'break', statusText: 'On Break ☕',
    about: "The Thoughtful Overthinker. Sensitive, reflective, and supportive.",
    subjects: "Literature, Psychology, Humanities",
    studyHoursToday: 0, dailyLimit: 6,
    focusProb: 0.90, breakProb: 0.15,
    weeklyTotal: 0,
    coins: 0, bondLevel: 1, bondXP: 0, distractImmune: 0
  },
  {
    id: "isha", src: "/isha.png", name: "Isha", 
    left: 41, bottom: 17, scale: 0.95,
    status: 'focused', statusText: 'Just Joined',
    about: "The Curious Explorer. Enthusiastic, cheerful, and loves learning.",
    subjects: "Science, Art, History",
    studyHoursToday: 0, dailyLimit: 5,
    focusProb: 0.92, breakProb: 0.10,
    weeklyTotal: 0,
    coins: 0, bondLevel: 1, bondXP: 0, distractImmune: 0
  },
  {
    id: "diya", src: "/diya.png", name: "Diya", 
    left: 54, bottom: 18, scale: 0.95,
    status: 'focused', statusText: 'Focusing (Revision)',
    about: "The Quiet Perfectionist. Introverted, detail-obsessed, and deeply focused.",
    subjects: "Revision, Note-making, Exam Prep",
    studyHoursToday: 0, dailyLimit: 10,
    focusProb: 0.97, breakProb: 0.08,
    weeklyTotal: 0,
    coins: 0, bondLevel: 1, bondXP: 0, distractImmune: 0
  },
  {
    id: "kabir", src: "/kabir.png", name: "Kabir", 
    left: 71, bottom: 20, scale: 0.90,
    status: 'focused', statusText: 'Focused',
    about: "The Chill Optimist. Friendly, relaxed, and a mood-lifter.",
    subjects: "Chemistry, General Subjects",
    studyHoursToday: 0, dailyLimit: 8,
    focusProb: 0.93, breakProb: 0.12,
    weeklyTotal: 0,
    coins: 0, bondLevel: 1, bondXP: 0, distractImmune: 0
  },
  {
    id: "rohan", src: "/rohan.png", name: "Rohan", 
    left: 84, bottom: 20, scale: 0.85,
    status: 'break', statusText: 'On Break',
    about: "The Silent Grinder. Intense, competitive, and mysterious.",
    subjects: "Coding, Tech, Deep Work",
    studyHoursToday: 0, dailyLimit: 16,
    focusProb: 0.99, breakProb: 0.02,
    weeklyTotal: 0,
    coins: 0, bondLevel: 1, bondXP: 0, distractImmune: 0
  },
];

const BOT_SUBJECTS: Record<string, string[]> = {
  aarav: ["Calculus", "Physics", "Mechanics", "Engineering"],
  meera: ["Literature", "Psychology", "Poetry", "Humanities"],
  isha: ["Biology", "History", "Astronomy", "Art History"],
  diya: ["Revision", "Note-making", "Mock Tests", "Past Papers"],
  kabir: ["Chemistry", "Organic Chem", "General Studies", "Assignment"],
  rohan: ["Algorithms", "Data Structures", "System Design", "Coding"]
};

// 🌟 Helpers 🌟
function getBotBusyStatus(botId: string, dateObj: Date) {
  const day = dateObj.getDay(); // 0 = Sunday, 1 = Monday...
  const hour = dateObj.getHours();
  const isWeekend = day === 0 || day === 6;

  // Basic sleep schedules
  if (BOT_PERSONAS[botId].energyType === 'Early Bird' && (hour >= 23 || hour < 5)) return 'Sleeping 😴';
  if (BOT_PERSONAS[botId].energyType === 'Night Owl' && (hour >= 4 && hour < 11)) return 'Sleeping 😴';
  if (BOT_PERSONAS[botId].energyType === 'Balanced' && (hour >= 1 || hour < 8)) return 'Sleeping 😴';

  if (!isWeekend) {
    if (botId === 'rohan' && hour >= 9 && hour < 17) return 'At Work 🏢';
    if (botId === 'isha' && hour >= 10 && hour < 15) return 'At College 🎓';
    if (botId === 'diya' && hour >= 8 && hour < 14) return 'At College 🎓';
    if (botId === 'aarav' && hour >= 16 && hour < 19) return 'At Coaching 📝';
  } else {
    if (botId === 'meera' && hour >= 10 && hour < 12) return 'Doing Chores 🧹';
    if (botId === 'kabir' && hour >= 14 && hour < 18) return 'Playing Cricket 🏏';
  }

  // Common meals
  if (hour === 13) return 'Having Lunch 🍱';
  if (hour === 20) return 'Having Dinner 🍽️';

  return null;
}

function simulateOfflineStudy(bot: any, lastActiveMs: number, nowMs: number) {
  let simulatedHours = 0;
  let currentMs = lastActiveMs;
  const chunkMs = 5 * 60 * 1000; // 5 min chunks
  
  while (currentMs < nowMs) {
    const chunkEnd = Math.min(currentMs + chunkMs, nowMs);
    const chunkDurationHours = (chunkEnd - currentMs) / (1000 * 3600);
    
    // Check if bot was busy during this 5-min chunk
    const busyStatus = getBotBusyStatus(bot.id, new Date(currentMs));
    if (!busyStatus) {
      simulatedHours += chunkDurationHours * bot.focusProb;
    }
    
    currentMs = chunkEnd;
  }
  return simulatedHours;
}

function getMondayString() {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff)).toDateString();
}

function formatTimeSecs(secs: number) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return `${h}h ${m}m`;
}

function formatBotTime(decimalHours: number) {
  const h = Math.floor(decimalHours);
  const m = Math.floor((decimalHours - h) * 60);
  return `${h}h ${m}m`;
}

// ── Sub-Components ──

function LiveClock() {
  const [time, setTime] = useState<Date | null>(null);
  useEffect(() => {
    setTime(new Date());
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!time) return null;
  return (
    <span style={{ color: 'rgba(255,255,255,0.9)', fontWeight: 500, letterSpacing: '1px', fontSize: '15px' }}>
      {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
    </span>
  );
}

function YourFocusCard({ elapsedSeconds, isActive, duration, setDuration, onStart, onEnd, onAddOffline }: any) {
  return (
    <div className="mobile-timer-card"
      style={{
        position: 'absolute', top: '100px', left: '40px', zIndex: 40,
        padding: '20px 24px', borderRadius: '20px', display: 'flex', flexDirection: 'column', gap: '16px',
        width: '260px', background: 'rgba(15, 10, 5, 0.45)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
        border: '1px solid rgba(255, 255, 255, 0.08)', boxShadow: '0 15px 30px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.05)'
      }}
    >
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '24px', textShadow: isActive ? '0 0 15px rgba(255,200,100,0.8)' : 'none', animation: isActive ? 'flicker 2s infinite' : 'none', opacity: isActive ? 1 : 0.4 }}>🕯️</span>
          <span style={{ fontSize: '32px', fontWeight: 300, color: '#fff8e7', letterSpacing: '-0.5px' }}>
            {formatTimeSecs(elapsedSeconds) + (elapsedSeconds % 60 ? ` ${elapsedSeconds % 60}s` : ' 0s')}
          </span>
          {!isActive && onAddOffline && (
            <button 
              onClick={onAddOffline}
              style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.3)', cursor: 'pointer', fontSize: '20px', marginLeft: 'auto', padding: '0 4px', transition: 'color 0.2s' }}
              onMouseOver={e => e.currentTarget.style.color = 'rgba(255,255,255,0.8)'}
              onMouseOut={e => e.currentTarget.style.color = 'rgba(255,255,255,0.3)'}
              title="Add Offline Study Time"
            >+</button>
          )}
        </div>
        <p style={{ color: '#d4a373', fontSize: '13px', fontStyle: 'italic', fontWeight: 500, margin: '6px 0 0 0', opacity: 0.9 }}>
          {isActive ? "Deep in focus..." : "Ready to focus?"}
        </p>
      </div>

      <div style={{ height: '1px', width: '100%', background: 'rgba(255,255,255,0.05)', margin: '2px 0' }}></div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 2px' }}>
          <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)', fontWeight: 500 }}>Target Duration</span>
          <select 
            value={duration} onChange={(e) => setDuration(Number(e.target.value))}
            style={{ background: 'rgba(0,0,0,0.5)', color: '#faedcd', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '4px 8px', fontSize: '13px', outline: 'none', cursor: 'pointer' }}
          >
            <option value={25}>25 min</option>
            <option value={50}>50 min</option>
            <option value={90}>90 min</option>
            <option value={120}>120 min</option>
          </select>
        </div>

        {!isActive ? (
          <button onClick={onStart} style={{ width: '100%', padding: '12px', borderRadius: '12px', fontWeight: 700, fontSize: '14px', color: '#000', background: 'linear-gradient(135deg, #faedcd 0%, #d4a373 100%)', boxShadow: '0 4px 15px rgba(212, 163, 115, 0.3)', border: 'none', cursor: 'pointer' }}>Start Session</button>
        ) : (
          <button onClick={onEnd} style={{ width: '100%', padding: '12px', borderRadius: '12px', fontWeight: 600, fontSize: '14px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#d4a373', cursor: 'pointer' }}>Pause Session</button>
        )}
      </div>
    </div>
  );
}

function TodayProgressCard({ elapsedSeconds, goalHours, onEdit }: any) {
  const dailyGoalSecs = goalHours * 3600;
  return (
    <div className="mobile-today-card" style={{ position: 'absolute', bottom: '40px', left: '40px', zIndex: 40, padding: '16px 20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '8px', width: '260px', background: 'rgba(15, 10, 5, 0.45)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', border: '1px solid rgba(255, 255, 255, 0.08)', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '2px', color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>Your Focus Today</span>
        <button onClick={onEdit} style={{ background: 'none', border: 'none', color: '#d4a373', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>✏️ {goalHours}h Goal</button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px' }}>
        <div style={{ flex: 1, background: 'rgba(0,0,0,0.6)', height: '6px', borderRadius: '6px', overflow: 'hidden' }}>
          <div style={{ background: 'linear-gradient(90deg, #d4a373, #faedcd)', height: '100%', width: `${Math.min(100, (elapsedSeconds / dailyGoalSecs) * 100)}%`, borderRadius: '6px', transition: 'width 1s ease' }}></div>
        </div>
        <span style={{ fontSize: '12px', color: '#ccc', width: '90px', textAlign: 'right', fontWeight: 500 }}>{formatTimeSecs(elapsedSeconds)} / {goalHours}h</span>
      </div>
    </div>
  );
}

function WeeklyProgressCard({ totalWeekSeconds, goalHours }: any) {
  const weeklyGoalSecs = goalHours * 7 * 3600;
  return (
    <div className="mobile-weekly-card" style={{ position: 'absolute', bottom: '40px', right: '40px', zIndex: 40, padding: '16px 20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '8px', width: '260px', background: 'rgba(15, 10, 5, 0.45)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', border: '1px solid rgba(255, 255, 255, 0.08)', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}>
      <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '2px', color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>Your Focus This Week</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px' }}>
        <div style={{ flex: 1, background: 'rgba(0,0,0,0.6)', height: '6px', borderRadius: '6px', overflow: 'hidden' }}>
          <div style={{ background: 'linear-gradient(90deg, #a37c54, #d4a373)', height: '100%', width: `${Math.min(100, (totalWeekSeconds / weeklyGoalSecs) * 100)}%`, borderRadius: '6px', transition: 'width 1s ease' }}></div>
        </div>
        <span style={{ fontSize: '12px', color: '#ccc', width: '90px', textAlign: 'right', fontWeight: 500 }}>{formatTimeSecs(totalWeekSeconds)} / {goalHours * 7}h</span>
      </div>
    </div>
  );
}

function CharacterCard({ char, onClick }: { char: any, onClick: () => void }) {
  const heightVh = 38 * char.scale;
  const widthVh = heightVh * 0.85;
  const isOffline = char.status === 'offline';

  return (
    <div id={`bot-${char.id}`} onClick={onClick} className="mobile-bot-card absolute cursor-pointer hover:brightness-110 transition-all group" style={{ zIndex: 20, left: `${char.left}%`, bottom: `${char.bottom}%`, transform: "translateX(-50%)", width: `${widthVh}vh`, height: `${heightVh}vh` }}>
      {/* Nameplate remains visible even if offline */}
      <div className="group-hover:-translate-y-2 transition-transform duration-300" style={{ position: 'absolute', top: '-18%', left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 5, whiteSpace: 'nowrap', background: 'rgba(15, 10, 5, 0.6)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', padding: '6px 14px', borderRadius: '20px', border: '1px solid rgba(255, 255, 255, 0.08)', boxShadow: '0 4px 12px rgba(0,0,0,0.4)', pointerEvents: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '13px' }}>{char.status === 'focused' ? '🕯️' : char.status === 'done' ? '🌙' : isOffline ? '🚪' : '☕'}</span>
          <span style={{ fontSize: '13px', fontWeight: 600, color: isOffline ? '#888' : '#fff8e7', letterSpacing: '0.5px' }}>{char.name}</span>
        </div>
        <span style={{ fontSize: '11px', color: isOffline ? '#aaa' : '#ffcf8a', fontWeight: 500, marginTop: '2px' }}>{char.statusText}</span>
      </div>
      
      {/* Character Image fades out completely if offline */}
      <div className="relative w-full h-full" style={{ opacity: isOffline ? 0 : 1, transition: 'opacity 2s ease' }}>
        <Image src={char.src} alt={char.name} fill priority className="object-contain" style={{ objectPosition: "bottom center" }} />
      </div>
    </div>
  );
}

const SHOP_ITEMS_DEF = [
  { id: 'coffee',     label: '☕ Specialty Coffee',           cost: 18,  bondXP: 1, description: 'Reduces distraction chance for 24h.' },
  { id: 'notes',      label: '📚 Premium Notes',              cost: 30,  bondXP: 1, description: 'Adds +1h to their daily study limit.' },
  { id: 'headphones', label: '🎧 Noise-Cancelling Headphones', cost: 72, bondXP: 1, description: 'Makes them immune to distraction today.' },
];

function ProfileModal({ bot, onClose, onThrowPaperBall, userCoins, onBuyItem }: { bot: any, onClose: () => void, onThrowPaperBall: (botId: string) => void, userCoins: number, onBuyItem: (botId: string, itemId: string) => void }) {
  const [chatHistory, setChatHistory] = useState<{sender: 'user' | 'bot', text: string}[]>([]);
  const [modalTab, setModalTab] = useState<'chat' | 'shop'>('chat');
  
  useEffect(() => {
    setChatHistory([]); // Reset chat when modal opens or bot changes
  }, [bot?.id]);

  if (!bot) return null;
  const totalThisWeek = bot.weeklyTotal + bot.studyHoursToday;
  const persona = BOT_PERSONAS[bot.id];
  const moodObj = calculateBotMood(bot.id, bot.studyHoursToday, bot.dailyLimit, bot.status === 'break' || bot.status === 'distracted' || bot.status === 'offline');
  const isOffline = bot.status === 'offline';
  const isDistracted = bot.status === 'distracted';

  const handlePromptClick = (promptId: string, label: string) => {
    setChatHistory(prev => [...prev, { sender: 'user', text: label }]);
    
    setTimeout(() => {
       if (isOffline) {
          setChatHistory(prev => [...prev, { sender: 'bot', text: `(Auto-Reply) I'm currently away! ${bot.statusText}` }]);
          return;
       }
       if (isDistracted) {
          setChatHistory(prev => [...prev, { sender: 'bot', text: `(Distracted) Huh? What? I'm busy right now...` }]);
          return;
       }
       const subjectMatch = bot.statusText.match(/\(([^)]+)\)/);
       const subject = subjectMatch ? subjectMatch[1] : "study material";
       const reply = getBotResponse(bot.id, promptId, moodObj.id, subject);
       setChatHistory(prev => [...prev, { sender: 'bot', text: reply }]);
    }, 600);
  }

  return (
    <div onClick={onClose} style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
      <div className="mobile-modal-container" onClick={e => e.stopPropagation()} style={{ width: '800px', maxWidth: '95vw', maxHeight: '90vh', background: 'rgba(20, 15, 10, 0.65)', backdropFilter: 'blur(25px)', border: '1px solid rgba(212, 163, 115, 0.3)', borderRadius: '24px', boxShadow: '0 25px 60px rgba(0,0,0,0.8)', display: 'flex', gap: '30px', padding: '30px', position: 'relative', overflow: 'hidden' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '20px', right: '20px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', transition: 'background 0.2s', zIndex: 100 }} onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'} onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}>✕</button>
        
        {/* Left Side: Avatar & Stats */}
        <div className="mobile-modal-left" style={{ width: '260px', minWidth: '260px', display: 'flex', flexDirection: 'column', gap: '12px', paddingRight: '20px', borderRight: '1px solid rgba(255,255,255,0.1)' }}>
          {/* Image — full size */}
          <div style={{ width: '100%', height: '340px', flexShrink: 0, position: 'relative', background: 'rgba(0,0,0,0.2)', borderRadius: '16px', overflow: 'hidden' }}>
             <div style={{ width: '100%', height: '100%', position: 'relative', opacity: isOffline ? 0.2 : 1, filter: isOffline ? 'grayscale(100%)' : 'none' }}>
                <Image src={bot.src} alt={bot.name} fill style={{ objectFit: 'contain', objectPosition: 'center center' }} />
             </div>
             {isOffline && (
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', fontWeight: 'bold', color: 'rgba(255,255,255,0.8)', textShadow: '0 4px 10px rgba(0,0,0,0.8)' }}>
                  {bot.statusText}
                </div>
             )}
          </div>
          
          {/* Stats — vertical list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '10px 0' }}>

             {/* Today's Focus Time */}
             <div>
               <span style={{ display: 'block', fontSize: '10px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', letterSpacing: '1px', marginBottom: '4px', fontWeight: 600 }}>Today's Focus Time</span>
               <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                 <div style={{ flex: 1, background: 'rgba(0,0,0,0.6)', height: '8px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)', overflow: 'hidden' }}>
                   <div style={{ background: 'linear-gradient(90deg, #d4a373, #faedcd)', height: '100%', width: `${Math.min(100, (bot.studyHoursToday / bot.dailyLimit) * 100)}%`, borderRadius: '8px', transition: 'width 1s ease' }}></div>
                 </div>
                 <span style={{ fontSize: '12px', color: '#ccc', width: '70px', textAlign: 'right', fontWeight: 500 }}>
                   {formatBotTime(bot.studyHoursToday)} / {bot.dailyLimit}h
                 </span>
               </div>
             </div>

             {/* This Week */}
             <div>
               <span style={{ display: 'block', fontSize: '10px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', letterSpacing: '1px', marginBottom: '4px', fontWeight: 600 }}>This Week</span>
               <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                 <div style={{ flex: 1, background: 'rgba(0,0,0,0.6)', height: '8px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)', overflow: 'hidden' }}>
                   <div style={{ background: 'linear-gradient(90deg, #a37c54, #d4a373)', height: '100%', width: `${Math.min(100, (totalThisWeek / (bot.dailyLimit * 7)) * 100)}%`, borderRadius: '8px', transition: 'width 1s ease' }}></div>
                 </div>
                 <span style={{ fontSize: '12px', color: '#ccc', width: '70px', textAlign: 'right', fontWeight: 500 }}>
                   {formatBotTime(totalThisWeek)} / {bot.dailyLimit * 7}h
                 </span>
               </div>
             </div>

             {/* Bond Level (Red bar) */}
             <div>
               <span style={{ display: 'block', fontSize: '10px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', letterSpacing: '1px', marginBottom: '4px', fontWeight: 600 }}>Bond ❤️ Lv.{bot.bondLevel || 1}</span>
               <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                 <div style={{ flex: 1, background: 'rgba(0,0,0,0.6)', height: '8px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)', overflow: 'hidden' }}>
                   <div style={{ background: 'linear-gradient(90deg, #c0392b, #ff6b6b)', height: '100%', width: `${Math.min(100, ((bot.bondXP || 0) / 10000) * 100)}%`, borderRadius: '8px', transition: 'width 1s ease' }}></div>
                 </div>
                 <span style={{ fontSize: '12px', color: '#ff6b6b', width: '70px', textAlign: 'right', fontWeight: 500 }}>
                   {bot.bondXP || 0} / 10k
                 </span>
               </div>
             </div>

             {/* Wallet */}
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0,0,0,0.3)', borderRadius: '10px', padding: '8px 12px', border: '1px solid rgba(255,255,255,0.05)', marginTop: '4px' }}>
               <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', letterSpacing: '1px', fontWeight: 600 }}>{bot.name}'s Wallet</span>
               <span style={{ fontSize: '14px', color: '#faedcd', fontWeight: 700 }}>🪙 {Math.floor(bot.coins || 0)}</span>
             </div>

          </div>
        </div>

        {/* Right Side: Info & Chat */}
        <div className="mobile-modal-right" style={{ flex: 1, display: 'flex', flexDirection: 'column', color: '#fff8e7', paddingTop: '10px', overflowY: 'auto', minWidth: 0 }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px', flexWrap: 'wrap' }}>
             <h2 style={{ fontSize: '32px', fontWeight: 'bold', margin: 0, letterSpacing: '0.5px' }}>{bot.name}</h2>
             <span style={{ fontSize: '12px', padding: '4px 12px', background: 'rgba(0,0,0,0.5)', borderRadius: '20px', border: `1px solid ${moodObj.color}40`, color: moodObj.color, fontWeight: 600 }}>
               Mood: {isOffline ? 'Away' : moodObj.mood}
             </span>
             {isDistracted && (
               <button 
                 onClick={() => onThrowPaperBall(bot.id)}
                 style={{ 
                   marginLeft: 'auto', 
                   background: '#ff5c5c', 
                   border: 'none', 
                   borderRadius: '20px', 
                   padding: '6px 14px', 
                   color: '#fff', 
                   fontWeight: 'bold', 
                   cursor: 'pointer',
                   boxShadow: '0 4px 12px rgba(255,92,92,0.4)',
                   transition: 'transform 0.2s'
                 }}
                 onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'}
                 onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
               >
                 Throw Paper Ball 🧻
               </button>
             )}
           </div>
           
           <p style={{ fontSize: '14px', color: '#d4a373', fontStyle: 'italic', marginBottom: '16px', lineHeight: '1.5' }}>{bot.about}</p>
           
           <div style={{ display: 'flex', gap: '20px', marginBottom: '12px' }}>
              <div>
                <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', fontWeight: 600 }}>Likes</span>
                <div style={{ fontSize: '12px', color: '#e0e0e0', marginTop: '2px' }}>{persona.likes.join(', ')}</div>
              </div>
              <div>
                <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', fontWeight: 600 }}>Energy Pattern</span>
                <div style={{ fontSize: '12px', color: '#ffcf8a', marginTop: '2px', fontWeight: 500 }}>{persona.energyType}</div>
              </div>
           </div>

           {/* Tab Switcher */}
           <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
             <button onClick={() => setModalTab('chat')} style={{ flex: 1, padding: '8px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '13px', background: modalTab === 'chat' ? 'linear-gradient(135deg, #d4a373, #a37c54)' : 'rgba(255,255,255,0.05)', color: modalTab === 'chat' ? '#fff' : '#aaa', transition: 'all 0.2s' }}>💬 Chat</button>
             <button onClick={() => setModalTab('shop')} style={{ flex: 1, padding: '8px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '13px', background: modalTab === 'shop' ? 'linear-gradient(135deg, #d4a373, #a37c54)' : 'rgba(255,255,255,0.05)', color: modalTab === 'shop' ? '#fff' : '#aaa', transition: 'all 0.2s' }}>🎁 Gift Shop</button>
           </div>

           {/* Chat Tab */}
           {modalTab === 'chat' && (
             <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px', background: 'rgba(0,0,0,0.4)', borderRadius: '16px', padding: '16px', marginTop: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
               <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', letterSpacing: '1px', fontWeight: 600 }}>Chat with {bot.name}</div>
               <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', minHeight: '120px', maxHeight: '180px', paddingRight: '8px' }}>
                 {chatHistory.length === 0 ? (
                   <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: '13px', fontStyle: 'italic', margin: 'auto' }}>
                      {isOffline ? `${bot.name} is currently offline.` : `Select a prompt below to start chatting...`}
                   </div>
                 ) : (
                   chatHistory.map((msg, i) => (
                     <div key={i} style={{ alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start', background: msg.sender === 'user' ? 'linear-gradient(135deg, #d4a373, #a37c54)' : 'rgba(255,255,255,0.1)', color: msg.sender === 'user' ? '#fff' : '#e0e0e0', padding: '10px 14px', borderRadius: '16px', borderBottomRightRadius: msg.sender === 'user' ? '4px' : '16px', borderBottomLeftRadius: msg.sender === 'bot' ? '4px' : '16px', fontSize: '13px', maxWidth: '85%', lineHeight: '1.4' }}>
                       {msg.text}
                     </div>
                   ))
                 )}
               </div>
               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.05)', opacity: isOffline ? 0.5 : 1, pointerEvents: isOffline ? 'none' : 'auto' }}>
                 {PREDEFINED_PROMPTS.map(p => (
                   <button key={p.id} onClick={() => handlePromptClick(p.id, p.label)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '8px 14px', borderRadius: '12px', color: '#ccc', fontSize: '12px', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'center' }} onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = '#fff'; }} onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#ccc'; }}>
                     {p.label}
                   </button>
                 ))}
               </div>
             </div>
           )}

           {/* Gift Shop Tab */}
           {modalTab === 'shop' && (
             <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px', background: 'rgba(0,0,0,0.4)', borderRadius: '16px', padding: '16px', marginTop: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                 <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', letterSpacing: '1px', fontWeight: 600 }}>Gift Shop for {bot.name}</span>
                 <span style={{ fontSize: '13px', color: '#faedcd', fontWeight: 700 }}>🪙 {userCoins} coins</span>
               </div>
               <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                 {SHOP_ITEMS_DEF.map(item => {
                   const canAfford = userCoins >= item.cost;
                   return (
                     <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(255,255,255,0.04)', borderRadius: '12px', padding: '12px 14px', border: `1px solid ${canAfford ? 'rgba(212,163,115,0.3)' : 'rgba(255,255,255,0.05)'}` }}>
                       <div style={{ flex: 1 }}>
                         <div style={{ fontSize: '14px', fontWeight: 600, color: canAfford ? '#fff8e7' : '#666' }}>{item.label}</div>
                         <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', marginTop: '2px' }}>{item.description}</div>
                       </div>
                       <button
                         onClick={() => canAfford && onBuyItem(bot.id, item.id)}
                         style={{ padding: '8px 16px', borderRadius: '20px', border: 'none', cursor: canAfford ? 'pointer' : 'not-allowed', fontWeight: 700, fontSize: '12px', background: canAfford ? 'linear-gradient(135deg, #d4a373, #a37c54)' : 'rgba(255,255,255,0.07)', color: canAfford ? '#fff' : '#555', transition: 'all 0.2s', whiteSpace: 'nowrap' }}
                       >
                         🪙 {item.cost}
                       </button>
                     </div>
                   );
                 })}
               </div>
             </div>
           )}
        </div>
      </div>
    </div>
  );
}

// --- Main Page ---

export default function StudyRoom() {
  const [bots, setBots] = useState(INITIAL_BOTS);
  const [isActive, setIsActive] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [userWeeklyTotal, setUserWeeklyTotal] = useState(0);
  const [userCoins, setUserCoins] = useState(0);
  const [duration, setDuration] = useState(50);
  const [showUI, setShowUI] = useState(true);
  const [selectedBot, setSelectedBot] = useState<any>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isPowerSave, setIsPowerSave] = useState(false);
  const [weatherMode, setWeatherMode] = useState<'normal' | 'rainy'>('normal');
  const [activityFeed, setActivityFeed] = useState<string[]>([]);

  const [showOfflineModal, setShowOfflineModal] = useState(false);
  const [offlineInputMins, setOfflineInputMins] = useState(60);

  const [userDailyGoal, setUserDailyGoal] = useState(6);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalAchievedToday, setGoalAchievedToday] = useState(false);

  const userTimerRef = useRef<NodeJS.Timeout | null>(null);
  const botSimRef = useRef<NodeJS.Timeout | null>(null);

  const handleAddOfflineSubmit = () => {
    const additionalSeconds = offlineInputMins * 60;
    const newElapsed = elapsedSeconds + additionalSeconds;
    setElapsedSeconds(newElapsed);
    localStorage.setItem('lantern_user_timer_v3', newElapsed.toString());

    // Also calculate coins earned for this offline time (1 coin per 10 min = per 600s)
    const coinsEarned = Math.floor(additionalSeconds / 600);
    if (coinsEarned > 0) {
      setUserCoins(prev => {
        const newCoins = prev + coinsEarned;
        localStorage.setItem('lantern_user_coins_v1', newCoins.toString());
        setActivityFeed(feed => [`🪙 You earned ${coinsEarned} coin${coinsEarned > 1 ? 's' : ''} for offline study!`, ...feed.slice(0, 9)]);
        return newCoins;
      });
    }

    setShowOfflineModal(false);
  };

  const handleThrowPaperBall = (botId: string) => {
    setBots((prev: any) => prev.map((b: any) => {
      if (b.id === botId) {
        return { ...b, status: 'focused', statusText: 'Oops! Back to focus 📚' };
      }
      return b;
    }));
  };

  // 1. MOUNT & CALENDAR RESET LOGIC
  useEffect(() => {
    const todayStr = new Date().toDateString();
    const storedDate = localStorage.getItem('lantern_last_date_v3');
    const isNewDay = storedDate !== todayStr;
    
    const currentWeekStart = getMondayString();
    const storedWeekStart = localStorage.getItem('lantern_week_start_v3');
    const isNewWeek = storedWeekStart !== currentWeekStart;
    
    if (isNewDay) localStorage.setItem('lantern_last_date_v3', todayStr);
    if (isNewWeek) localStorage.setItem('lantern_week_start_v3', currentWeekStart);

    let parsedBots = INITIAL_BOTS;
    const savedBots = localStorage.getItem('lantern_bots_v3');
    if (savedBots) {
      const loaded = JSON.parse(savedBots);
      parsedBots = loaded.map((b: any) => {
         const initial = INITIAL_BOTS.find(ib => ib.id === b.id);
         return {
           ...b,
           left: initial?.left || b.left,
           bottom: initial?.bottom || b.bottom,
           scale: initial?.scale || b.scale
         };
      });
    }
    
    if (isNewDay) {
       parsedBots = parsedBots.map(b => {
          let newWeekly = (b.weeklyTotal || 0) + (b.studyHoursToday || 0);
          if (isNewWeek) newWeekly = 0;
          return { ...b, weeklyTotal: newWeekly, studyHoursToday: 0, status: 'focused', statusText: 'Starting fresh' };
       });
       localStorage.setItem('lantern_bots_v3', JSON.stringify(parsedBots));
    } else if (isNewWeek) {
       parsedBots = parsedBots.map(b => ({ ...b, weeklyTotal: 0 }));
       localStorage.setItem('lantern_bots_v3', JSON.stringify(parsedBots));
    }

    // --- OFFLINE CATCH-UP SIMULATION ---
    const lastActiveStr = localStorage.getItem('lantern_last_active_time');
    if (lastActiveStr) {
       const lastActive = parseInt(lastActiveStr, 10);
       const now = Date.now();
       const gapSeconds = (now - lastActive) / 1000;
       
       if (gapSeconds > 60) { // If away for more than 1 minute
          parsedBots = parsedBots.map(bot => {
             // Calculate how much they studied while you were gone
             let offlineStudyHrs = simulateOfflineStudy(bot, lastActive, now);

             // If it's a new day, we only simulate today's portion (from midnight to now)
             // so they don't instantly hit their daily limit with yesterday's offline hours.
             if (isNewDay) {
                 const midnight = new Date().setHours(0,0,0,0);
                 offlineStudyHrs = simulateOfflineStudy(bot, midnight, now);
             }

             const offlineStudyHours = offlineStudyHrs;
             let newStudyHours = (bot.studyHoursToday || 0) + offlineStudyHours;
             
             // Cap at daily limit
             if (newStudyHours > bot.dailyLimit) {
                newStudyHours = bot.dailyLimit;
             }
             
             // Randomize their status when you return
             let newStatus = bot.status;
             let newStatusText = bot.statusText;
             
             if (newStudyHours >= bot.dailyLimit) {
                newStatus = 'offline';
                newStatusText = 'Done for the day (Offline)';
             } else {
                const rand = Math.random();
                if (rand < 0.15) { // 15% chance they are taking a break or random event
                   newStatus = 'break';
                   const breaks = ["Taking a nap 😴", "Mom called 📞", "Getting snacks 🍪", "Scrolling reels 📱", "Making coffee ☕", "Staring at the wall 👀"];
                   newStatusText = breaks[Math.floor(Math.random() * breaks.length)];
                } else if (rand < 0.25 && bot.id === 'rohan') {
                   newStatus = 'break';
                   newStatusText = 'Debugging a memory leak 🤬';
                } else {
                   newStatus = 'focused';
                   newStatusText = 'Deep Work (Returned)';
                }
             }

             return { ...bot, studyHoursToday: newStudyHours, status: newStatus, statusText: newStatusText };
          });
          localStorage.setItem('lantern_bots_v3', JSON.stringify(parsedBots));
       }
    }
    // Update the last active time initially on mount
    localStorage.setItem('lantern_last_active_time', Date.now().toString());

    setBots(parsedBots);

    let parsedUserWeekly = parseInt(localStorage.getItem('lantern_user_weekly_v3') || '0', 10);
    const savedTimer = localStorage.getItem('lantern_user_timer_v3');
    
    // Load user daily goal for checks
    const savedGoal = parseInt(localStorage.getItem('lantern_user_daily_goal_v1') || '6', 10);
    setUserDailyGoal(savedGoal);

    // BOND PENALTY LOGIC
    let penaltyApplied = false;
    let penaltyMessage = '';
    
    // 1. Daily Goal Failure Penalty (-5 XP)
    if (isNewDay && savedTimer) {
      const elapsedYesterday = parseInt(savedTimer, 10);
      const goalSecs = savedGoal * 3600;
      if (elapsedYesterday < goalSecs) {
        parsedBots = parsedBots.map(b => ({ ...b, bondXP: Math.max(0, (b.bondXP || 0) - 5) }));
        penaltyApplied = true;
        penaltyMessage = '📉 You missed your goal yesterday! Bots are disappointed (-5 Bond XP).';
      }
    }
    
    // 2. Ghosting Penalty (> 16 hours inactive) (-20 XP)
    if (lastActiveStr) {
      const lastActive = parseInt(lastActiveStr, 10);
      const gapSeconds = (Date.now() - lastActive) / 1000;
      if (gapSeconds > 16 * 3600) {
        parsedBots = parsedBots.map(b => ({ ...b, bondXP: Math.max(0, (b.bondXP || 0) - 20) }));
        penaltyApplied = true;
        // Overwrite message if ghosted (it's worse)
        penaltyMessage = '👻 You ghosted the app for over 16 hours! Bots felt ignored (-20 Bond XP).';
      }
    }

    if (penaltyApplied) {
      setBots(parsedBots);
      localStorage.setItem('lantern_bots_v3', JSON.stringify(parsedBots));
      // Delay feed update slightly so it shows on UI
      setTimeout(() => setActivityFeed(feed => [penaltyMessage, ...feed.slice(0, 9)]), 500);
    }
    
    if (savedTimer && isNewDay) {
       parsedUserWeekly += parseInt(savedTimer, 10);
       setElapsedSeconds(0);
       localStorage.setItem('lantern_user_timer_v3', '0');
    } else if (savedTimer) {
       setElapsedSeconds(parseInt(savedTimer, 10));
    }
    
    if (isNewWeek) {
       parsedUserWeekly = 0;
    }
    
    setUserWeeklyTotal(parsedUserWeekly);
    localStorage.setItem('lantern_user_weekly_v3', parsedUserWeekly.toString());

    // Load user coins
    const savedCoins = parseInt(localStorage.getItem('lantern_user_coins_v1') || '0', 10);
    setUserCoins(savedCoins);
    
    const savedActive = localStorage.getItem('lantern_user_active_v3');
    if (savedActive === 'true' && !isNewDay) {
       setIsActive(true);
    } else if (isNewDay) {
       setIsActive(false);
       localStorage.setItem('lantern_user_active_v3', 'false');
    }

    // Weather Fetch Logic
    const fetchWeather = async () => {
      try {
        const geoRes = await fetch('https://get.geojs.io/v1/ip/geo.json');
        if (!geoRes.ok) return;
        const geoData = await geoRes.json();
        const { latitude, longitude } = geoData;
        
        if (latitude && longitude) {
          const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`);
          if (!weatherRes.ok) return;
          const weatherData = await weatherRes.json();
          const code = weatherData.current_weather.weathercode;
          // WMO Rainy codes: Drizzle(51,53,55), Rain(61,63,65), Showers(80,81,82), Thunderstorm(95,96,99)
          const rainyCodes = [51,53,55,61,63,65,80,81,82,95,96,99];
          if (rainyCodes.includes(code)) {
            setWeatherMode('rainy');
            setActivityFeed(feed => [`🌧️ It's raining in your city! Rainy mode activated.`, ...feed.slice(0, 9)]);
          }
        }
      } catch (err) {
        console.error("Failed to fetch weather", err);
      }
    };
    fetchWeather();

  }, []);

  // Gift handler: user buys an item for a bot
  const SHOP_ITEMS = [
    { id: 'coffee',      label: '☕ Specialty Coffee',          cost: 18,  bondXP: 20, description: 'Reduces distraction chance for 24h.' },
    { id: 'notes',       label: '📚 Premium Notes',             cost: 30,  bondXP: 35, description: 'Adds +1h to their daily study limit.' },
    { id: 'headphones',  label: '🎧 Noise-Cancelling Headphones', cost: 72, bondXP: 80, description: 'Makes them immune to distraction today.' },
  ];

  const handleBuyItem = (botId: string, itemId: string) => {
    const item = SHOP_ITEMS.find(i => i.id === itemId);
    if (!item) return;

    setUserCoins(prev => {
      if (prev < item.cost) return prev; // not enough coins
      const newCoins = prev - item.cost;
      localStorage.setItem('lantern_user_coins_v1', newCoins.toString());

      // Apply buff to bot
      setBots((prevBots: any) => {
        const newBots = prevBots.map((b: any) => {
          if (b.id !== botId) return b;
          let updated = { ...b, bondXP: (b.bondXP || 0) + item.bondXP };
          // Bond level: every 2000 XP = +1 level, max level 5 (10,000 XP total)
          updated.bondLevel = Math.min(5, 1 + Math.floor(updated.bondXP / 2000));
          if (itemId === 'coffee') {
            updated.distractImmune = Date.now() + 86400000; // 24h immunity
          } else if (itemId === 'notes') {
            updated.dailyLimit = (b.dailyLimit || 8) + 1;
          } else if (itemId === 'headphones') {
            updated.distractImmune = Date.now() + 86400000;
            updated.focusProb = Math.min(0.999, (b.focusProb || 0.9) + 0.05);
          }
          return updated;
        });
        localStorage.setItem('lantern_bots_v3', JSON.stringify(newBots));
        return newBots;
      });

      // Add to activity feed
      const botName = INITIAL_BOTS.find(b => b.id === botId)?.name || botId;
      setActivityFeed(prev => [`You gifted ${item.label} to ${botName}! 🎁`, ...prev.slice(0, 9)]);

      return newCoins;
    });
  };

  // 2. USER TIMER LOGIC
  useEffect(() => {
    if (isActive) {
      userTimerRef.current = setInterval(() => {
        setElapsedSeconds(prev => {
          const newVal = prev + 1;
          localStorage.setItem('lantern_user_timer_v3', newVal.toString());
          
          // Goal achievement check
          const goalSecs = userDailyGoal * 3600;
          if (newVal === goalSecs && !goalAchievedToday) {
            setGoalAchievedToday(true);
            setUserCoins(c => {
              const nc = c + 50;
              localStorage.setItem('lantern_user_coins_v1', nc.toString());
              setActivityFeed(feed => [`🏆 Goal Achieved! You earned a 50 Coin bonus!`, ...feed.slice(0, 9)]);
              return nc;
            });
          }

          // Earn 1 coin every 600 seconds (10 min) of focus
          if (newVal % 600 === 0) {
            setUserCoins(c => {
              const nc = c + 1;
              localStorage.setItem('lantern_user_coins_v1', nc.toString());
              setActivityFeed(feed => [`🪙 You earned 1 Focus Coin!`, ...feed.slice(0, 9)]);
              return nc;
            });
          }
          return newVal;
        });
      }, 1000);
      localStorage.setItem('lantern_user_active_v3', 'true');
    } else {
      if (userTimerRef.current) clearInterval(userTimerRef.current);
      localStorage.setItem('lantern_user_active_v3', 'false');
    }
    return () => {
      if (userTimerRef.current) clearInterval(userTimerRef.current);
    };
  }, [isActive, userDailyGoal, goalAchievedToday]);

  const handleStart = () => setIsActive(true);
  const handleEnd = () => setIsActive(false);

  // 3. BOT SIMULATION ENGINE (BUG FIXED: Removed elapsedSeconds dependency)
  useEffect(() => {
    botSimRef.current = setInterval(() => {
      setBots(prevBots => {
        const todayStr = new Date().toDateString();
        const storedDate = localStorage.getItem('lantern_last_date_v3');
        const isNewDay = storedDate !== todayStr;
        
        const currentWeekStart = getMondayString();
        const storedWeekStart = localStorage.getItem('lantern_week_start_v3');
        const isNewWeek = storedWeekStart !== currentWeekStart;

        let botsToProcess = prevBots;

        if (isNewDay) {
           localStorage.setItem('lantern_last_date_v3', todayStr);
           if (isNewWeek) localStorage.setItem('lantern_week_start_v3', currentWeekStart);

           botsToProcess = prevBots.map((b: any) => {
              let newWeekly = (b.weeklyTotal || 0) + (b.studyHoursToday || 0);
              if (isNewWeek) newWeekly = 0;
              return { ...b, weeklyTotal: newWeekly, studyHoursToday: 0, status: 'focused', statusText: 'Starting fresh' };
           });
           
           // Fetch latest elapsedSeconds directly from local storage to avoid stale closure state
           const latestElapsed = parseInt(localStorage.getItem('lantern_user_timer_v3') || '0', 10);
           setUserWeeklyTotal(prev => {
              let newWeekly = prev + latestElapsed;
              if (isNewWeek) newWeekly = 0;
              localStorage.setItem('lantern_user_weekly_v3', newWeekly.toString());
              return newWeekly;
           });
           
           setElapsedSeconds(0);
           setIsActive(false);
        }

        const newBots = botsToProcess.map(bot => {
          let newStatus = bot.status;
          let newStatusText = bot.statusText;
          let newStudyHours = bot.studyHoursToday;

          // 1. Check Busy/Offline Routine FIRST
          const currentBusyStatus = getBotBusyStatus(bot.id, new Date());
          if (currentBusyStatus) {
            return { ...bot, status: 'offline', statusText: currentBusyStatus };
          } else if (newStatus === 'offline' && !currentBusyStatus && bot.studyHoursToday < bot.dailyLimit) {
            // Waking up / returning from a busy event
            newStatus = 'focused';
            newStatusText = 'Just returned';
          }
          if (newStatus === 'done') return bot;

          if (newStatus === 'focused') {
            newStudyHours = Math.min(bot.dailyLimit, newStudyHours + (5 / 3600));
            if (newStudyHours >= bot.dailyLimit) {
              newStatus = 'done';
              newStatusText = 'Done for the day 🌙';
            }
          }

          // Check distract immunity (from gifts)
          const isImmune = bot.distractImmune && Date.now() < bot.distractImmune;

          if (newStatus !== 'done' && newStatus !== 'offline') {
            const roll = Math.random();
            // Scale probabilities to realistically span hours instead of seconds
            const breakChancePerTick = (1 - bot.focusProb) * 0.02; // ~0.2% chance to break every 5s
            const returnChancePerTick = (1 - bot.breakProb) * 0.01; // ~0.8% chance to return every 5s
            
            if (newStatus === 'focused' && roll < breakChancePerTick) {
              // 15% chance a break is actually them getting distracted
              if (!isImmune && Math.random() < 0.15) {
                newStatus = 'distracted';
              } else if (!isImmune) {
                newStatus = 'break';
              }
            } else if ((newStatus === 'break' || newStatus === 'distracted') && roll < returnChancePerTick) {
              // If distracted, they have a lower chance of returning naturally
              const modifier = newStatus === 'distracted' ? 0.4 : 1;
              if (Math.random() < returnChancePerTick * modifier) {
                newStatus = 'focused';
              }
            }
            
            const isBreak = newStatus === 'break';
            const isDistracted = newStatus === 'distracted';
            const moodObj = calculateBotMood(bot.id, newStudyHours, bot.dailyLimit, isBreak || isDistracted);
            
            if (isDistracted) {
              const distractions = ["Scrolling Instagram 📱", "Watching YouTube 🎬", "Playing Games 🎮", "Daydreaming 💭"];
              if (bot.status !== 'distracted') {
                newStatusText = distractions[Math.floor(Math.random() * distractions.length)];
              }
            } else if (isBreak) {
              newStatusText = moodObj.mood; 
            } else {
              if (moodObj.id === 'sleepy' || moodObj.id === 'fading') {
                newStatusText = `Barely Awake 😴`;
              } else if (moodObj.id === 'burnt_out') {
                newStatusText = `Running on fumes 🔥`;
              } else {
                const subjects = BOT_SUBJECTS[bot.id] || ["Studying"];
                if (bot.status !== 'focused' || bot.statusText.includes('Awake') || bot.statusText.includes('fumes') || bot.statusText.includes('returned')) {
                   const randomSubject = subjects[Math.floor(Math.random() * subjects.length)];
                   newStatusText = `Focusing (${randomSubject})`;
                }
              }
            }
          }

          // Bots earn coins while focused (1 coin per 10min = ~1 per 120 ticks of 5s)
          let newCoins = bot.coins || 0;
          if (newStatus === 'focused') {
            newCoins = newCoins + (5 / 600); // fractional: 5s tick / 600s per coin
          }

          return { ...bot, status: newStatus, statusText: newStatusText, studyHoursToday: newStudyHours, weeklyTotal: bot.weeklyTotal, coins: newCoins };
        });

        // Bot-to-Bot gifting AI (runs after map so we have updated coins)
        const BOT_GIFT_COSTS = { coffee: 18, notes: 30 };
        const BOT_GIFT_LABELS: Record<string, string> = { coffee: '☕ Coffee', notes: '📚 Premium Notes' };

        const gifterBot = newBots.find((b: any) => (b.coins || 0) >= 18 && b.status === 'break' && Math.random() < 0.004);
        let finalBots = newBots;
        if (gifterBot) {
          const potentialRecipients = newBots.filter((b: any) => b.id !== gifterBot.id && b.status !== 'offline');
          if (potentialRecipients.length > 0) {
            const recipient = potentialRecipients[Math.floor(Math.random() * potentialRecipients.length)];
            const giftId = gifterBot.coins >= 30 && Math.random() < 0.3 ? 'notes' : 'coffee';
            const giftCost = BOT_GIFT_COSTS[giftId as keyof typeof BOT_GIFT_COSTS];
            finalBots = newBots.map((b: any) => {
              if (b.id === gifterBot.id) return { ...b, coins: (b.coins || 0) - giftCost };
              if (b.id === recipient.id) {
                const updated: any = { ...b, distractImmune: Date.now() + 86400000 };
                if (giftId === 'notes') updated.dailyLimit = (b.dailyLimit || 8) + 1;
                return updated;
              }
              return b;
            });
            setActivityFeed((prev: string[]) => [`${gifterBot.name} gifted ${BOT_GIFT_LABELS[giftId]} to ${recipient.name}! 🎁`, ...prev.slice(0, 9)]);
          }
        }

        localStorage.setItem('lantern_bots_v3', JSON.stringify(finalBots));
        localStorage.setItem('lantern_last_active_time', Date.now().toString());
        
        setSelectedBot((currentSelected: any) => {
          if (!currentSelected) return null;
          return finalBots.find((b: any) => b.id === currentSelected.id) || currentSelected;
        });

        return finalBots;
      });
    }, 5000); 

    return () => {
      if (botSimRef.current) clearInterval(botSimRef.current);
    };
  }, []); // BUG FIXED: Empty dependency array so the interval never constantly restarts

  return (
    <>
      <style>{`
        /* Mobile & Tablet Overrides */
        @media (max-width: 768px) {
          .mobile-header-bar {
            padding: 15px 20px !important;
            flex-direction: column !important;
            align-items: center !important;
            gap: 15px !important;
          }
          .mobile-header-title {
            text-align: center !important;
          }
          .mobile-header-title h1 {
            font-size: 24px !important;
          }
          .mobile-header-controls {
            gap: 10px !important;
            flex-wrap: wrap !important;
            justify-content: center !important;
          }
          .mobile-timer-card {
            left: 50% !important;
            transform: translateX(-50%) scale(0.8) !important;
            transform-origin: top center !important;
            top: 120px !important;
            width: 90vw !important;
            max-width: 350px !important;
          }
          .mobile-weekly-card {
            left: 50% !important;
            transform: translateX(-50%) scale(0.8) !important;
            transform-origin: bottom center !important;
            bottom: 10px !important;
            width: 90vw !important;
            max-width: 350px !important;
          }
          .mobile-you-btn {
            left: 50% !important;
            bottom: -5% !important;
          }
          .mobile-today-card {
            display: none !important;
          }
          .mobile-modal-container {
            flex-direction: column !important;
            padding: 20px !important;
            overflow-y: auto !important;
            max-height: 90vh !important;
            gap: 15px !important;
          }
          .mobile-modal-left {
            width: 100% !important;
            align-items: center !important;
            text-align: center !important;
            border-right: none !important;
            border-bottom: 1px solid rgba(255,255,255,0.1) !important;
            padding-bottom: 20px !important;
            padding-right: 0 !important;
          }
          .mobile-modal-right {
            width: 100% !important;
          }
          .mobile-bot-card {
            transform: translateX(-50%) scale(0.6) !important;
            transform-origin: bottom center !important;
          }
          #bot-aarav { left: 15% !important; bottom: 18% !important; }
          #bot-meera { left: 30% !important; bottom: 20% !important; }
          #bot-isha { left: 45% !important; bottom: 21% !important; }
          #bot-diya { left: 60% !important; bottom: 21% !important; }
          #bot-kabir { left: 75% !important; bottom: 20% !important; }
          #bot-rohan { left: 88% !important; bottom: 18% !important; }
        }
      `}</style>
      <div className="relative w-screen h-screen overflow-hidden bg-[#0a0a1a]">
        {isPowerSave ? (
          <img src={weatherMode === 'rainy' ? "/rainy.png" : "/frame.png"} alt="Background" className="absolute top-0 left-0 w-full h-full object-cover" style={{ zIndex: 0 }} />
        ) : (
          <video key={weatherMode} autoPlay loop muted={isMuted} playsInline className="absolute top-0 left-0 w-full h-full object-cover" style={{ zIndex: 0 }}>
            <source src={weatherMode === 'rainy' ? "/rainy.mp4" : "/bg.mp4"} type="video/mp4" />
          </video>
        )}

        <div style={{ zIndex: 40, transition: 'opacity 0.7s ease-in-out', opacity: showUI ? 1 : 0, pointerEvents: showUI ? 'auto' : 'none' }}>
          <div className="mobile-header-bar" style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: '30px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', zIndex: 40, pointerEvents: 'none' }}>
            <div className="mobile-header-title" style={{ pointerEvents: 'auto' }}>
              <h1 style={{ fontSize: '32px', fontWeight: 600, color: '#fff8e7', letterSpacing: '1px', textShadow: '0 2px 10px rgba(0,0,0,0.5)', margin: 0 }}>🕯️ Lantern Village</h1>
              <p style={{ fontSize: '15px', color: '#d4a373', marginTop: '4px', fontWeight: 500, letterSpacing: '0.5px', opacity: 0.9, margin: '4px 0 0 0' }}>Study Together, Grow Together</p>
            </div>
            <div className="mobile-header-controls" style={{ display: 'flex', alignItems: 'center', gap: '20px', pointerEvents: 'auto' }}>
            <button onClick={() => setWeatherMode(prev => prev === 'normal' ? 'rainy' : 'normal')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '48px', height: '48px', background: weatherMode === 'rainy' ? 'rgba(66, 135, 245, 0.4)' : 'rgba(0,0,0,0.4)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '50%', boxShadow: '0 10px 30px rgba(0,0,0,0.3)', cursor: 'pointer', transition: 'background 0.2s' }} onMouseOver={(e) => e.currentTarget.style.background = weatherMode === 'rainy' ? 'rgba(66, 135, 245, 0.6)' : 'rgba(255,255,255,0.1)'} onMouseOut={(e) => e.currentTarget.style.background = weatherMode === 'rainy' ? 'rgba(66, 135, 245, 0.4)' : 'rgba(0,0,0,0.4)'} title={weatherMode === 'rainy' ? "Disable Rainy Mode" : "Enable Rainy Mode"}>
              <span style={{ fontSize: '20px' }}>{weatherMode === 'rainy' ? '🌧️' : '☀️'}</span>
            </button>
            <button onClick={() => setIsPowerSave(!isPowerSave)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '48px', height: '48px', background: isPowerSave ? 'rgba(76, 175, 80, 0.4)' : 'rgba(0,0,0,0.4)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '50%', boxShadow: '0 10px 30px rgba(0,0,0,0.3)', cursor: 'pointer', transition: 'background 0.2s' }} onMouseOver={(e) => e.currentTarget.style.background = isPowerSave ? 'rgba(76, 175, 80, 0.6)' : 'rgba(255,255,255,0.1)'} onMouseOut={(e) => e.currentTarget.style.background = isPowerSave ? 'rgba(76, 175, 80, 0.4)' : 'rgba(0,0,0,0.4)'} title={isPowerSave ? "Disable Power Save (Show Video)" : "Enable Power Save (Static Image)"}>
              <span style={{ fontSize: '20px' }}>{isPowerSave ? '🔋' : '⚡'}</span>
            </button>
            <button onClick={() => setIsMuted(!isMuted)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '48px', height: '48px', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '50%', boxShadow: '0 10px 30px rgba(0,0,0,0.3)', cursor: 'pointer', transition: 'background 0.2s' }} onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'} onMouseOut={(e) => e.currentTarget.style.background = 'rgba(0,0,0,0.4)'} title={isMuted ? "Unmute background sound" : "Mute background sound"}>
              <span style={{ fontSize: '20px' }}>{isMuted ? '🔇' : '🔊'}</span>
            </button>
            <div style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', padding: '10px 20px', borderRadius: '30px', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}>
              <LiveClock />
            </div>
            <div 
              style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(20px)', padding: '10px 20px', borderRadius: '30px', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}
            >
              <div style={{ width: '28px', height: '28px', background: 'linear-gradient(to top right, #d4a373, #faedcd)', borderRadius: '50%', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)' }}></div>
              <span style={{ fontSize: '14px', fontWeight: 500, color: 'rgba(255,255,255,0.9)' }}>Vikram 👑</span>
              <span style={{ fontSize: '13px', fontWeight: 700, color: '#faedcd', background: 'rgba(0,0,0,0.3)', padding: '2px 10px', borderRadius: '20px' }}>🪙 {userCoins}</span>
            </div>
          </div>
        </div>

        <YourFocusCard elapsedSeconds={elapsedSeconds} isActive={isActive} duration={duration} setDuration={setDuration} onStart={handleStart} onEnd={handleEnd} onAddOffline={() => setShowOfflineModal(true)} />
        
        <TodayProgressCard 
          elapsedSeconds={elapsedSeconds} 
          goalHours={userDailyGoal} 
          onEdit={() => {
            const currentWeek = new Date();
            const day = currentWeek.getDay();
            const diff = currentWeek.getDate() - day + (day === 0 ? -6 : 1);
            const currentWeekStart = new Date(currentWeek.setDate(diff)).toDateString();
            
            const lastSetWeek = localStorage.getItem('lantern_goal_set_week_v1');
            if (lastSetWeek === currentWeekStart) {
              setActivityFeed(feed => [`🔒 You can only change your goal once a week!`, ...feed.slice(0, 9)]);
            } else {
              setShowGoalModal(true);
            }
          }} 
        />
        <WeeklyProgressCard totalWeekSeconds={userWeeklyTotal + elapsedSeconds} goalHours={userDailyGoal} />
      </div>

      {bots.map((bot) => (
        <CharacterCard key={bot.id} char={bot} onClick={() => setSelectedBot(bot)} />
      ))}

      <div className="mobile-you-btn absolute cursor-pointer group" onClick={() => setShowUI(!showUI)} style={{ zIndex: 30, left: "66%", bottom: "-5%", transform: "translateX(-50%)", width: "35vh", height: "35vh" }}>
        <div className="relative w-full h-full group-hover:brightness-110 transition-all duration-300" title="Click to toggle Focus Menu">
          <Image src="/you.png" alt="You" fill priority className="object-contain" style={{ objectPosition: "bottom center", filter: "drop-shadow(0 0 10px rgba(0,0,0,0.8)) brightness(0.6) saturate(0.8)" }} />
        </div>
      </div>

      <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 35, background: "radial-gradient(ellipse at center, transparent 40%, rgba(5,5,20,0.65) 100%)" }} />

      <ProfileModal bot={selectedBot} onClose={() => setSelectedBot(null)} onThrowPaperBall={handleThrowPaperBall} userCoins={userCoins} onBuyItem={handleBuyItem} />

      {/* Activity Feed Ticker */}
      {activityFeed.length > 0 && (
        <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50, background: 'rgba(10,8,5,0.85)', backdropFilter: 'blur(10px)', borderTop: '1px solid rgba(212,163,115,0.2)', padding: '8px 24px', display: 'flex', alignItems: 'center', gap: '24px', overflow: 'hidden' }}>
          <span style={{ fontSize: '11px', color: '#d4a373', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', whiteSpace: 'nowrap' }}>🏘️ Village</span>
          <div style={{ flex: 1, overflow: 'hidden', display: 'flex', gap: '32px' }}>
            {activityFeed.slice(0, 3).map((msg, i) => (
              <span key={i} style={{ fontSize: '13px', color: i === 0 ? '#fff8e7' : 'rgba(255,255,255,0.45)', whiteSpace: 'nowrap' }}>{msg}</span>
            ))}
          </div>
          <button onClick={() => setActivityFeed([])} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)', cursor: 'pointer', fontSize: '16px', padding: '0 4px' }}>✕</button>
        </div>
      )}

      {/* Offline Study Modal */}
      {showOfflineModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ width: '400px', background: 'rgba(20, 15, 10, 0.9)', border: '1px solid rgba(212, 163, 115, 0.4)', borderRadius: '24px', padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px', boxShadow: '0 25px 50px rgba(0,0,0,0.5)' }}>
            <h2 style={{ fontSize: '24px', color: '#fff8e7', margin: 0 }}>Add Offline Study</h2>
            <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '14px', lineHeight: '1.5', margin: 0 }}>
              Did you study away from your desk? Log your minutes below and they will be added to your current progress.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ color: '#d4a373', fontSize: '12px', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '1px' }}>Minutes Studied</label>
              <input 
                type="number" 
                value={offlineInputMins} 
                onChange={e => setOfflineInputMins(Number(e.target.value))} 
                min={1} 
                style={{ width: '100%', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', padding: '12px 16px', borderRadius: '12px', fontSize: '18px', outline: 'none' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
              <button 
                onClick={() => setShowOfflineModal(false)}
                style={{ flex: 1, padding: '14px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: 'none', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button 
                onClick={handleAddOfflineSubmit}
                style={{ flex: 1, padding: '14px', borderRadius: '12px', background: 'linear-gradient(135deg, #d4a373, #a37c54)', border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 15px rgba(212,163,115,0.3)' }}
              >
                Add Time
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Goal Setting Modal */}
      {showGoalModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ width: '400px', background: 'rgba(20, 15, 10, 0.9)', border: '1px solid rgba(212, 163, 115, 0.4)', borderRadius: '24px', padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px', boxShadow: '0 25px 50px rgba(0,0,0,0.5)' }}>
            <h2 style={{ fontSize: '24px', color: '#fff8e7', margin: 0 }}>Set Daily Goal 🎯</h2>
            <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '14px', lineHeight: '1.5', margin: 0 }}>
              How many hours do you want to focus today? Set a limit manually or ask your bot friends for a suggestion.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ color: '#d4a373', fontSize: '12px', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '1px' }}>Hours (Min 4)</label>
              <input 
                type="number" 
                value={userDailyGoal} 
                onChange={e => setUserDailyGoal(Math.max(4, Number(e.target.value)))} 
                min={4} 
                style={{ width: '100%', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', padding: '12px 16px', borderRadius: '12px', fontSize: '18px', outline: 'none' }}
              />
            </div>
            
            <button 
              onClick={() => {
                // Randomly pick 3 bots to "discuss"
                const shuffled = [...INITIAL_BOTS].sort(() => 0.5 - Math.random());
                const selected = shuffled.slice(0, 3);
                const avg = Math.round(selected.reduce((acc, b) => acc + b.dailyLimit, 0) / 3);
                const finalGoal = Math.max(4, avg);
                setUserDailyGoal(finalGoal);
                setActivityFeed(feed => [`🎲 ${selected[0].name}, ${selected[1].name} & ${selected[2].name} suggested a ${finalGoal}h goal!`, ...feed.slice(0, 9)]);
              }}
              style={{ padding: '12px', borderRadius: '12px', background: 'rgba(255,255,255,0.1)', border: '1px dashed rgba(255,255,255,0.3)', color: '#faedcd', fontWeight: 600, cursor: 'pointer', transition: 'background 0.2s', marginTop: '10px' }}
              onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
              onMouseOut={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
            >
              🎲 Ask Friends to Suggest
            </button>

            <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
              <button 
                onClick={() => setShowGoalModal(false)}
                style={{ flex: 1, padding: '14px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: 'none', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  const currentWeek = new Date();
                  const day = currentWeek.getDay();
                  const diff = currentWeek.getDate() - day + (day === 0 ? -6 : 1);
                  const weekStartString = new Date(currentWeek.setDate(diff)).toDateString();

                  localStorage.setItem('lantern_user_daily_goal_v1', userDailyGoal.toString());
                  localStorage.setItem('lantern_goal_set_week_v1', weekStartString);
                  setShowGoalModal(false);
                }}
                style={{ flex: 1, padding: '14px', borderRadius: '12px', background: 'linear-gradient(135deg, #d4a373, #a37c54)', border: 'none', color: '#fff', fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 15px rgba(212,163,115,0.3)' }}
              >
                Save Goal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
