
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Home, StickyNote, Clock, User, Settings, LogOut, Sun, Moon, Calendar as CalendarIcon, 
  MoreVertical, MessageSquare, Mail, X, Cloud, CloudCheck, CloudOff, RefreshCw
} from 'lucide-react';
import HomeView from './components/HomeView';
import NotesView from './components/NotesView';
import AlarmsView from './components/AlarmsView';
import ToolsView from './components/ToolsView';
import SettingsView from './components/SettingsView';
import SmartTaskModal from './components/SmartTaskModal';
import CelebrationOverlay from './components/CelebrationOverlay';
import LoginView from './components/LoginView';
import { Task, Language, ThemeConfig, Priority } from './types';
import { translations } from './translations';
import { syncToCloud } from './services/googleSheetService';

const APP_THEMES: ThemeConfig[] = [
  { id: 'slate', name: 'Deep Space', background: '#020617', accent: '#38bdf8', isDark: true },
  { id: 'midnight', name: 'Midnight', background: '#0f172a', accent: '#818cf8', isDark: true },
  { id: 'emerald', name: 'Emerald', background: '#064e3b', accent: '#34d399', isDark: true },
  { id: 'rose', name: 'Rose Petal', background: '#4c0519', accent: '#fb7185', isDark: true },
  { id: 'violet', name: 'Royal Violet', background: '#2e1065', accent: '#a78bfa', isDark: true },
  { id: 'ocean', name: 'Ocean Depth', background: '#0c4a6e', accent: '#0ea5e9', isDark: true },
  { id: 'sunset', name: 'Sunset Glow', background: '#451a03', accent: '#f97316', isDark: true },
  { id: 'zinc', name: 'Industrial Zinc', background: '#09090b', accent: '#71717a', isDark: true },
  { id: 'pure-white', name: 'Snowy Peak', background: '#ffffff', accent: '#0f172a', isDark: false },
  { id: 'sky', name: 'Clear Sky', background: '#f0f9ff', accent: '#0284c7', isDark: false },
];

const TaskifyLogo = ({ color }: { color: string }) => (
  <svg width="42" height="42" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="filter drop-shadow-[0_0_10px_rgba(0,0,0,0.3)]">
    <defs>
      <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={color} />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0.5" />
      </linearGradient>
    </defs>
    <path d="M50 10C27.9086 10 10 27.9086 10 50C10 72.0914 27.9086 90 50 90C72.0914 90 90 72.0914 90 50C90 27.9086 72.0914 10 50 10Z" stroke="url(#logoGrad)" strokeWidth="4" strokeLinecap="round" strokeDasharray="10 10" />
    <path d="M30 50L45 65L75 35" stroke={color} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M50 20V30M50 70V80M20 50H30M70 50H80" stroke={color} strokeWidth="4" strokeLinecap="round" />
  </svg>
);

const App: React.FC = () => {
  // Forced Logout: Always start as false for testing
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [currentView, setCurrentView] = useState<'home' | 'notes' | 'alarms' | 'calendar' | 'profile'>('home');
  const [language, setLanguage] = useState<Language>('bn');
  const [currentThemeId, setCurrentThemeId] = useState('slate');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [celebration, setCelebration] = useState<string | null>(null);
  const [profile, setProfile] = useState({
    name: 'ব্যবহারকারী',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    bio: 'Elite Navigator',
    goal: 'Excellence'
  });

  const currentTheme = useMemo(() => 
    APP_THEMES.find(t => t.id === currentThemeId) || APP_THEMES[0], 
    [currentThemeId]
  );

  // Immediate Cloud Recovery upon login
  const recoverCloudData = async (email: string) => {
    if (!email || email === 'local_user') return;
    setIsCloudSyncing(true);
    try {
      const cloudData = await syncToCloud({ action: 'fetch', userEmail: email });
      if (cloudData && Array.isArray(cloudData)) {
        const cloudTasks = cloudData
          .filter((d: any) => d.DataType === 'task')
          .map((t: any) => ({
            id: t.ExtraData ? JSON.parse(t.ExtraData).id : crypto.randomUUID(),
            name: t.Title,
            priority: t.ExtraData ? JSON.parse(t.ExtraData).priority : Priority.MEDIUM,
            completed: t.Content === 'completed',
            deadline: t.DateTime ? new Date(t.DateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '09:00',
            category: 'General',
            subTasks: [],
            aiTips: 'ক্লাউড থেকে উদ্ধার করা হয়েছে।',
            createdAt: new Date(t.DateTime).getTime()
          }));
        setTasks(cloudTasks);
      }
    } catch (err) {
      console.error("Recovery failed", err);
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const handleLogin = (email: string) => {
    setUserEmail(email);
    setIsLoggedIn(true);
    if (email !== 'local_user') {
      recoverCloudData(email);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUserEmail('');
    setTasks([]);
  };

  const handleAddTask = async (task: Task) => {
    const updatedTasks = editingTask 
      ? tasks.map(t => t.id === task.id ? task : t)
      : [task, ...tasks];
    
    setTasks(updatedTasks);
    setShowModal(false);
    setEditingTask(null);

    if (userEmail && userEmail !== 'local_user') {
      setIsCloudSyncing(true);
      await syncToCloud({
        action: 'save',
        userEmail,
        DataType: 'task',
        Title: task.name,
        Content: task.completed ? 'completed' : 'pending',
        DateTime: new Date().toISOString(),
        ExtraData: JSON.stringify({ id: task.id, priority: task.priority })
      });
      setIsCloudSyncing(false);
    }
  };

  const toggleTask = async (id: string) => {
    const updatedTasks = tasks.map(t => {
      if (t.id === id && !t.completed) {
        setCelebration(t.name + " " + (language === 'bn' ? "সম্পন্ন!" : "Done!"));
      }
      return t.id === id ? { ...t, completed: !t.completed } : t;
    });
    setTasks(updatedTasks);

    const task = updatedTasks.find(t => t.id === id);
    if (task && userEmail && userEmail !== 'local_user') {
      setIsCloudSyncing(true);
      await syncToCloud({
        action: 'save',
        userEmail,
        DataType: 'task',
        Title: task.name,
        Content: task.completed ? 'completed' : 'pending',
        DateTime: new Date().toISOString(),
        ExtraData: JSON.stringify({ id: task.id, priority: task.priority })
      });
      setIsCloudSyncing(false);
    }
  };

  if (!isLoggedIn) {
    return <LoginView onLogin={handleLogin} />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'home': return <HomeView tasks={tasks} onToggle={toggleTask} onDelete={(id) => setTasks(prev => prev.filter(t => t.id !== id))} onEdit={(t) => { setEditingTask(t); setShowModal(true); }} onOpenAdd={() => setShowModal(true)} onReorder={setTasks} />;
      case 'notes': return <NotesView theme={currentTheme.isDark ? 'dark' : 'light'} userEmail={userEmail} />;
      case 'alarms': return <AlarmsView theme={currentTheme.isDark ? 'dark' : 'light'} userEmail={userEmail} />;
      case 'calendar': return <ToolsView userEmail={userEmail} />;
      case 'profile': return (
        <SettingsView 
          theme={currentTheme.isDark ? 'dark' : 'light'} 
          tasks={tasks} 
          onUpdateProfile={setProfile} 
          onClearData={() => {setTasks([]); window.location.reload();}} 
          onSelectTheme={(config) => setCurrentThemeId(config.id)} 
          allThemes={APP_THEMES} 
          currentThemeConfig={currentTheme} 
          voiceEnabled={false} 
          onToggleVoice={() => {}} 
          profile={profile} 
          language={language} 
          onLanguageChange={setLanguage} 
          avatars={[]}
          onLogout={handleLogout}
        />
      );
      default: return <HomeView tasks={tasks} onToggle={toggleTask} onDelete={(id) => {}} onEdit={(t) => {}} onOpenAdd={() => setShowModal(true)} onReorder={setTasks} />;
    }
  };

  const NavItem = ({ icon: Icon, view }: { icon: any, view: typeof currentView }) => (
    <button 
      onClick={() => setCurrentView(view)} 
      className={`relative flex flex-col items-center justify-center p-4 transition-all duration-300 ${currentView === view ? 'scale-125' : 'opacity-40 hover:opacity-100'}`}
      style={{ color: currentView === view ? currentTheme.accent : currentTheme.isDark ? '#94a3b8' : '#475569' }}
    >
      <Icon className="w-7 h-7" strokeWidth={currentView === view ? 2.5 : 2} />
      {currentView === view && (
        <span className="absolute -bottom-1 w-1.5 h-1.5 rounded-full shadow-lg animate-pulse" style={{ backgroundColor: currentTheme.accent }} />
      )}
    </button>
  );

  return (
    <div className="min-h-screen transition-colors duration-700" style={{ backgroundColor: currentTheme.background, color: currentTheme.isDark ? '#ffffff' : '#0f172a' }}>
      <div className="max-w-md mx-auto min-h-screen pb-32 pt-6 px-6 relative">
        {celebration && <CelebrationOverlay message={celebration} onComplete={() => setCelebration(null)} />}
        
        <header className="flex justify-between items-center mb-10 relative z-[600]">
          <div className="flex items-center gap-3">
            <TaskifyLogo color={currentTheme.accent} />
            <div>
              <h1 className="text-2xl font-black italic tracking-tighter leading-none" style={{ color: currentTheme.isDark ? '#fff' : '#000' }}>Taskify</h1>
              <div className="flex items-center gap-1.5 opacity-60">
                <p className="text-[7px] font-black uppercase tracking-[0.3em]">Cloud Testing v5.0</p>
                <div className="w-1 h-1 rounded-full bg-slate-500" />
                <div className="flex items-center gap-1">
                   {isCloudSyncing ? <RefreshCw className="w-2.5 h-2.5 animate-spin text-sky-400" /> : <CloudCheck className="w-2.5 h-2.5 text-emerald-400" />}
                   <span className="text-[6px] font-black uppercase tracking-widest">{userEmail.split('@')[0]}</span>
                </div>
              </div>
            </div>
          </div>
          
          <button 
            onClick={() => setCurrentView('profile')}
            className="p-1 rounded-full border-2 border-white/10 hover:border-indigo-500 transition-all"
          >
            <img src={profile.avatar} alt="Profile" className="w-9 h-9 rounded-full object-cover" />
          </button>
        </header>

        {isCloudSyncing && (
           <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[2000] pointer-events-none">
              <div className="bg-white/10 backdrop-blur-xl text-white border border-white/10 px-4 py-2 rounded-full flex items-center gap-3 shadow-2xl animate-in slide-in-from-top duration-300">
                 <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-400" />
                 <span className="text-[8px] font-black uppercase tracking-[0.2em]">ক্লাউড সিঙ্ক হচ্ছে...</span>
              </div>
           </div>
        )}

        <main className="animate-in fade-in slide-in-from-bottom-6 duration-700">
          {renderView()}
        </main>

        <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[85%] max-w-sm h-22 glass rounded-[3rem] flex items-center justify-around z-[500] border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.6)] px-4">
          <NavItem icon={Home} view="home" />
          <NavItem icon={StickyNote} view="notes" />
          <NavItem icon={CalendarIcon} view="calendar" />
          <NavItem icon={Clock} view="alarms" />
        </nav>

        {showModal && (
          <SmartTaskModal 
            task={editingTask} 
            onClose={() => { setShowModal(false); setEditingTask(null); }} 
            onAdd={handleAddTask} 
            theme={currentTheme.isDark ? 'dark' : 'light'} 
            language={language} 
          />
        )}
      </div>
    </div>
  );
};

export default App;
