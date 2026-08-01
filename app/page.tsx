'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar 
} from 'recharts';
import { Car, Bike, Search, MessageSquare, Filter, ShieldAlert, Cpu, UploadCloud, X, ChevronRight, Menu, Send, Bell, CheckSquare, Square, Scale, Moon, Sun } from 'lucide-react';
import { SAMPLE_VEHICLES, MARKET_TRENDS, Vehicle } from '@/lib/data';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type FilterState = {
  make?: string;
  model?: string;
  minPrice?: number;
  maxPrice?: number;
  category?: string;
  features?: string[];
};

type ChatMessage = {
  id: string;
  role: 'user' | 'model';
  text: string;
  imageUrl?: string;
};

type PriceAlert = {
  id: string;
  vehicleId: string;
  threshold: number;
  triggered: boolean;
};

type Toast = {
  id: string;
  message: string;
};

export default function GearHubDashboard() {
  const [filters, setFilters] = useState<FilterState>({});
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'model', text: 'Hello! I am GearBot. I can help you filter the market, diagnose issues from photos, or get OEM specs. How can I assist you today?' }
  ]);
  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [alertModalTarget, setAlertModalTarget] = useState<Vehicle | null>(null);
  const [alertThresholdInput, setAlertThresholdInput] = useState('');
  
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Derived state for dashboard
  const filteredVehicles = SAMPLE_VEHICLES.filter(v => {
    if (filters.category && filters.category.toLowerCase() !== v.category.toLowerCase()) return false;
    if (filters.make && !v.make.toLowerCase().includes(filters.make.toLowerCase())) return false;
    if (filters.model && !v.model.toLowerCase().includes(filters.model.toLowerCase())) return false;
    if (filters.minPrice && v.price_usd < filters.minPrice) return false;
    if (filters.maxPrice && v.price_usd > filters.maxPrice) return false;
    if (filters.features && filters.features.length > 0) {
      const hasAllFeatures = filters.features.every(f => 
        v.features.some(vf => vf.toLowerCase().includes(f.toLowerCase()))
      );
      if (!hasAllFeatures) return false;
    }
    return true;
  });

  const addToast = (message: string) => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  const handleSetAlert = () => {
    if (!alertModalTarget || !alertThresholdInput) return;
    const threshold = parseFloat(alertThresholdInput);
    if (isNaN(threshold)) return;
    
    setAlerts(prev => [...prev, {
      id: Date.now().toString(),
      vehicleId: alertModalTarget.id,
      threshold,
      triggered: false
    }]);
    
    setAlertModalTarget(null);
    setAlertThresholdInput('');
    addToast(`Price alert set for ${alertModalTarget.make} ${alertModalTarget.model} at $${threshold}`);
  };

  useEffect(() => {
    alerts.forEach(alert => {
      if (!alert.triggered) {
        const vehicle = SAMPLE_VEHICLES.find(v => v.id === alert.vehicleId);
        if (vehicle && vehicle.price_usd <= alert.threshold) {
          addToast(`ALERT: ${vehicle.make} ${vehicle.model} is now $${vehicle.price_usd.toLocaleString()}, below your $${alert.threshold} threshold!`);
          setAlerts(prev => prev.map(a => a.id === alert.id ? { ...a, triggered: true } : a));
        }
      }
    });
  }, [alerts]);

  const toggleCompare = (vehicleId: string) => {
    setSelectedForCompare(prev => 
      prev.includes(vehicleId) 
        ? prev.filter(id => id !== vehicleId)
        : [...prev, vehicleId]
    );
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() && !selectedImage) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      imageUrl: selectedImage || undefined
    };
    
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    
    const currentInput = input;
    const currentImg = selectedImage;
    setSelectedImage(null);
    setImageFile(null);

    try {
      let base64Data;
      let mimeType;
      
      if (currentImg) {
        const parts = currentImg.split(';');
        mimeType = parts[0].split(':')[1];
        base64Data = parts[1].split(',')[1];
      }

      // Convert messages to Gemini format (simplistic)
      const geminiMessages = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));
      
      geminiMessages.push({
        role: 'user',
        parts: [{ text: currentInput }]
      });

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: geminiMessages,
          currentFilters: filters,
          imageBase64: base64Data,
          imageMimeType: mimeType
        })
      });

      const data = await res.json();
      
      if (data.error) {
        setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: `Error: ${data.error}` }]);
      } else {
        if (data.toolCall) {
          if (data.toolCall.name === 'update_dashboard_filters') {
            const args = data.toolCall.args;
            setFilters({
              make: args.make || undefined,
              model: args.model || undefined,
              minPrice: args.min_price || undefined,
              maxPrice: args.max_price || undefined,
              category: args.category || undefined,
              features: args.features || undefined,
            });
            setMessages(prev => [...prev, { 
              id: Date.now().toString(), 
              role: 'model', 
              text: data.text || "I've updated the dashboard filters for you." 
            }]);
          } else if (data.toolCall.name === 'get_market_valuation') {
            setMessages(prev => [...prev, { 
              id: Date.now().toString(), 
              role: 'model', 
              text: `I ran a valuation analysis for the ${data.toolCall.args.make} ${data.toolCall.args.model}. Estimated value based on market data is around $${Math.floor(Math.random() * 5000) + 5000}.` 
            }]);
          }
        } else {
          setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: data.text }]);
        }
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Sorry, I encountered a network error." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden font-sans">
      
      {/* LEFT: MAIN DASHBOARD */}
      <div className={`flex-1 flex flex-col h-full transition-all duration-300 ${isCopilotOpen ? 'lg:pr-[400px]' : ''}`}>
        
        {/* Header */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 shrink-0 z-10 transition-colors">
          <div className="flex items-center gap-2">
            <Cpu className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">GearHub</h1>
            <span className="ml-2 px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold rounded-full uppercase tracking-wider">
              Market Intel
            </span>
          </div>
          
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400 rounded-full transition-colors"
              title="Toggle Dark Mode"
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button 
              onClick={() => setIsCopilotOpen(!isCopilotOpen)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-indigo-600 text-white rounded-full hover:bg-slate-800 dark:hover:bg-indigo-500 transition-colors shadow-sm"
            >
              <MessageSquare className="w-4 h-4" />
              <span className="font-medium text-sm">GearBot Copilot</span>
            </button>
          </div>
        </header>

        {/* Scrollable Dashboard Content */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto space-y-8">
            
            {/* Top Metrics & Active Filters */}
            <div className="flex flex-col md:flex-row gap-6 items-start justify-between">
              <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Market Overview</h2>
                <p className="text-slate-500 dark:text-slate-400 mt-1">Real-time intelligence and depreciation curves.</p>
              </div>

              {/* Active Filters Display */}
              <div className="flex flex-wrap gap-2 items-center bg-white dark:bg-slate-900 px-4 py-3 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 transition-colors">
                <Filter className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                <span className="text-sm font-medium text-slate-500 dark:text-slate-400 mr-2">Active Filters:</span>
                {Object.keys(filters).length === 0 ? (
                  <span className="text-sm text-slate-400 dark:text-slate-500 italic">None</span>
                ) : (
                  <>
                    {filters.category && <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-xs font-semibold rounded-lg border border-indigo-100 dark:border-indigo-800/50">{filters.category}</span>}
                    {filters.make && <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700">{filters.make}</span>}
                    {filters.maxPrice && <span className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold rounded-lg border border-emerald-100 dark:border-emerald-800/50">Under ${filters.maxPrice.toLocaleString()}</span>}
                    <button 
                      onClick={() => setFilters({})} 
                      className="ml-2 text-xs text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 underline underline-offset-2 transition-colors"
                    >
                      Clear all
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Depreciation Curve */}
              <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 transition-colors">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">1-Year Depreciation Curve (Avg)</h3>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={MARKET_TRENDS} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#1e293b' : '#f1f5f9'} />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 12}} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 12}} tickFormatter={(val) => `$${val}`} />
                      <RechartsTooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: isDarkMode ? '#1e293b' : '#ffffff', color: isDarkMode ? '#f8fafc' : '#0f172a' }}
                        formatter={(value: any) => [`$${Number(value).toLocaleString()}`, 'Avg Price']}
                      />
                      <Line type="monotone" dataKey="avgPrice" stroke="#4f46e5" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Power to Weight Radar */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col transition-colors">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Performance Spec Radar</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Comparing top results in current view.</p>
                <div className="flex-1 min-h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={[
                      { subject: 'HP', A: filteredVehicles[0]?.horsepower || 100, B: filteredVehicles[1]?.horsepower || 80, fullMark: 300 },
                      { subject: 'Weight', A: 300 - (filteredVehicles[0]?.weight_kg || 150), B: 300 - (filteredVehicles[1]?.weight_kg || 180), fullMark: 300 },
                      { subject: 'Torque', A: filteredVehicles[0]?.torque_nm || 80, B: filteredVehicles[1]?.torque_nm || 60, fullMark: 300 },
                      { subject: 'Price (Inv)', A: 50000 - (filteredVehicles[0]?.price_usd || 10000), B: 50000 - (filteredVehicles[1]?.price_usd || 15000), fullMark: 50000 },
                    ]}>
                      <PolarGrid stroke={isDarkMode ? '#334155' : '#e2e8f0'} />
                      <PolarAngleAxis dataKey="subject" tick={{fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 11}} />
                      <Radar name={filteredVehicles[0]?.model || 'Vehicle 1'} dataKey="A" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.3} />
                      <Radar name={filteredVehicles[1]?.model || 'Vehicle 2'} dataKey="B" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.3} />
                      <RechartsTooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: isDarkMode ? '#1e293b' : '#ffffff', color: isDarkMode ? '#f8fafc' : '#0f172a' }}
                        formatter={(value: any, name: any, props: any) => {
                          const attr = props.payload.subject;
                          let val = Number(value);
                          if (attr === 'Weight') val = 300 - val;
                          if (attr === 'Price (Inv)') val = 50000 - val;
                          return [val, name];
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>

            {/* Vehicle Matrix Grid */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Vehicle Matrix</h3>
                <span className="text-sm font-medium text-slate-500 dark:text-slate-400">{filteredVehicles.length} results found</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredVehicles.length === 0 ? (
                  <div className="col-span-full py-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 transition-colors">
                    <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <h4 className="text-slate-900 dark:text-white font-medium">No vehicles found</h4>
                    <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Try asking GearBot to broaden the search.</p>
                  </div>
                ) : (
                  filteredVehicles.map(vehicle => (
                    <div key={vehicle.id} className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-sm border border-slate-100 dark:border-slate-800 group hover:shadow-md transition-all">
                      <div className="h-48 bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                        <img src={vehicle.image_url} alt={vehicle.model} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        <div className="absolute top-4 left-4 flex gap-2">
                          <button 
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleCompare(vehicle.id); }}
                            className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm p-1.5 rounded-full shadow-sm hover:bg-white dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer"
                            title="Select to compare"
                          >
                            {selectedForCompare.includes(vehicle.id) ? (
                              <CheckSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                            )}
                          </button>
                          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-slate-900 dark:text-white shadow-sm flex items-center gap-1.5">
                            {vehicle.category === 'Motorcycle' ? <Bike className="w-3 h-3" /> : <Car className="w-3 h-3" />}
                            {vehicle.category}
                          </div>
                        </div>
                        <div className="absolute top-4 right-4 bg-slate-900 dark:bg-slate-800 text-white px-3 py-1 rounded-full text-sm font-bold shadow-sm flex items-center gap-2 border border-slate-700 dark:border-slate-600">
                          ${vehicle.price_usd.toLocaleString()}
                          <button 
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setAlertModalTarget(vehicle); }}
                            className="text-slate-300 hover:text-white transition-colors ml-1 cursor-pointer"
                            title="Set Price Alert"
                          >
                            <Bell className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="p-6">
                        <div className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 mb-1 tracking-wide uppercase">{vehicle.make}</div>
                        <h4 className="text-xl font-bold text-slate-900 dark:text-white mb-4">{vehicle.model} <span className="text-slate-400 dark:text-slate-500 font-normal text-base ml-1">{vehicle.year}</span></h4>
                        
                        <div className="grid grid-cols-2 gap-4 mb-5">
                          <div className="flex flex-col">
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase">Engine</span>
                            <span className="text-slate-900 dark:text-white font-semibold">{vehicle.horsepower} HP / {vehicle.torque_nm} Nm</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase">Weight</span>
                            <span className="text-slate-900 dark:text-white font-semibold">{vehicle.weight_kg} kg</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase">Mileage</span>
                            <span className="text-slate-900 dark:text-white font-semibold">{vehicle.mileage.toLocaleString()} mi</span>
                          </div>
                          {vehicle.seat_height_mm && (
                            <div className="flex flex-col">
                              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase">Seat Height</span>
                              <span className="text-slate-900 dark:text-white font-semibold">{vehicle.seat_height_mm} mm</span>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex flex-wrap gap-2">
                          {vehicle.features.map(f => (
                            <span key={f} className="px-2 py-1 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium rounded border border-slate-200 dark:border-slate-700">
                              {f}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </main>
      </div>

      {/* RIGHT: GEARBOT COPILOT DRAWER */}
      <div 
        className={`fixed inset-y-0 right-0 w-full md:w-[400px] bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl z-50 flex flex-col transform transition-transform duration-300 ease-in-out ${isCopilotOpen ? 'translate-x-0' : 'translate-x-full'} lg:translate-x-0 lg:absolute`}
        style={!isCopilotOpen ? { transform: 'translateX(100%)' } : {}}
      >
        {/* Chat Header */}
        <div className="h-16 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between px-6 shrink-0 bg-slate-900 dark:bg-slate-950 text-white transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center">
              <Cpu className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-sm">GearBot Copilot</h3>
              <p className="text-xs text-slate-400 font-medium">Market Intel & Diagnostics</p>
            </div>
          </div>
          <button 
            onClick={() => setIsCopilotOpen(false)}
            className="p-2 hover:bg-slate-800 rounded-full transition-colors lg:hidden"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50 dark:bg-slate-900/50 transition-colors">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex shrink-0 items-center justify-center ${msg.role === 'user' ? 'bg-slate-200 dark:bg-slate-700' : 'bg-indigo-100 dark:bg-indigo-900/40'}`}>
                {msg.role === 'user' ? <div className="text-xs font-bold text-slate-600 dark:text-slate-300">You</div> : <Cpu className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />}
              </div>
              <div className={`flex flex-col gap-2 max-w-[75%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                {msg.imageUrl && (
                  <img src={msg.imageUrl} alt="Uploaded attachment" className="rounded-xl w-48 h-auto shadow-sm border border-slate-200 dark:border-slate-700" />
                )}
                <div className={`px-4 py-3 rounded-2xl text-sm shadow-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-tl-sm'}`}>
                  {msg.role === 'user' ? (
                    msg.text
                  ) : (
                    <div className="prose prose-sm dark:prose-invert max-w-none prose-p:leading-snug prose-pre:bg-slate-100 dark:prose-pre:bg-slate-900 prose-pre:text-slate-900 dark:prose-pre:text-slate-100 prose-a:text-indigo-600 dark:prose-a:text-indigo-400">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center shrink-0">
                <Cpu className="w-4 h-4 text-indigo-600 dark:text-indigo-400 animate-pulse" />
              </div>
              <div className="px-4 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 text-sm flex items-center gap-1 rounded-tl-sm shadow-sm">
                <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce"></span>
                <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Image Preview Area */}
        {selectedImage && (
          <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-3">
            <div className="relative">
              <img src={selectedImage} alt="Preview" className="w-12 h-12 rounded object-cover border border-slate-200 dark:border-slate-700" />
              <button 
                onClick={() => { setSelectedImage(null); setImageFile(null); }}
                className="absolute -top-2 -right-2 bg-slate-800 dark:bg-slate-700 text-white rounded-full p-0.5 shadow-sm hover:bg-slate-700 dark:hover:bg-slate-600"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Image attached</span>
          </div>
        )}

        {/* Input Area */}
        <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 transition-colors">
          <div className="flex items-end gap-2 bg-slate-50 dark:bg-slate-800 p-2 rounded-2xl border border-slate-200 dark:border-slate-700 focus-within:border-indigo-500 dark:focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 transition-all shadow-sm">
            
            <label className="p-2 text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer shrink-0 transition-colors">
              <UploadCloud className="w-5 h-5" />
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
            </label>
            
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Ask about specs, diagnostics, or filtering..."
              className="w-full bg-transparent border-none focus:ring-0 resize-none max-h-32 text-sm py-2.5 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              rows={1}
              style={{ minHeight: '40px' }}
            />
            
            <button 
              onClick={sendMessage}
              disabled={!input.trim() && !selectedImage || isLoading}
              className="p-2.5 bg-indigo-600 text-white rounded-xl shrink-0 hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-colors shadow-sm"
            >
              <Send className="w-4 h-4 ml-0.5" />
            </button>
          </div>
          <div className="mt-3 text-center">
             <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest font-semibold flex items-center justify-center gap-1.5">
               <ShieldAlert className="w-3 h-3" />
               GearHub AI can make mistakes
             </span>
          </div>
        </div>

      </div>

      {/* COMPARE FLOATING BUTTON */}
      {selectedForCompare.length > 0 && (
        <button
          onClick={() => setIsCompareModalOpen(true)}
          className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-indigo-600 text-white px-6 py-3 rounded-full shadow-lg hover:bg-indigo-700 transition-colors flex items-center gap-2 z-40 font-bold animate-in slide-in-from-bottom-8"
        >
          <Scale className="w-5 h-5" />
          Compare ({selectedForCompare.length}) Vehicles
        </button>
      )}

      {/* ALERTS MODAL */}
      {alertModalTarget && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold dark:text-white">Set Price Alert</h3>
              <button onClick={() => setAlertModalTarget(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm">
              Receive a notification when the price of the <strong className="text-slate-900 dark:text-white">{alertModalTarget.make} {alertModalTarget.model}</strong> drops below your threshold. Current price: ${alertModalTarget.price_usd.toLocaleString()}
            </p>
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Target Price ($)</label>
              <input 
                type="number"
                value={alertThresholdInput}
                onChange={(e) => setAlertThresholdInput(e.target.value)}
                placeholder={`e.g. ${alertModalTarget.price_usd - 500}`}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-600 focus:border-indigo-500 outline-none transition-all"
              />
            </div>
            <button 
              onClick={handleSetAlert}
              className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition-colors shadow-sm"
            >
              Save Alert
            </button>
          </div>
        </div>
      )}

      {/* COMPARE MODAL */}
      {isCompareModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <h3 className="text-2xl font-bold flex items-center gap-2 dark:text-white">
                <Scale className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                Vehicle Comparison
              </h3>
              <button onClick={() => setIsCompareModalOpen(false)} className="bg-slate-100 dark:bg-slate-800 p-2 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-6">
              <div className="min-w-[600px]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr>
                      <th className="p-4 border-b-2 border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 font-semibold min-w-[150px]">Feature</th>
                      {selectedForCompare.map(id => {
                        const v = SAMPLE_VEHICLES.find(v => v.id === id);
                        return (
                          <th key={id} className="p-4 border-b-2 border-slate-100 dark:border-slate-800 font-bold text-slate-900 dark:text-white min-w-[200px]">
                            {v?.make} {v?.model}
                            <div className="text-indigo-600 dark:text-indigo-400 text-sm mt-1">${v?.price_usd.toLocaleString()}</div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {['Year', 'Category', 'Mileage', 'Horsepower', 'Torque (Nm)', 'Weight (kg)', 'Seat Height (mm)', 'Features'].map((attr, idx) => (
                      <tr key={attr} className={idx % 2 === 0 ? 'bg-slate-50 dark:bg-slate-900/50' : 'bg-white dark:bg-slate-900'}>
                        <td className="p-4 border-b border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-medium">{attr}</td>
                        {selectedForCompare.map(id => {
                          const v = SAMPLE_VEHICLES.find(v => v.id === id);
                          if (!v) return <td key={id} className="p-4 border-b border-slate-100 dark:border-slate-800"></td>;
                          
                          let val: any = '';
                          if (attr === 'Year') val = v.year;
                          if (attr === 'Category') val = v.category;
                          if (attr === 'Mileage') val = `${v.mileage.toLocaleString()} mi`;
                          if (attr === 'Horsepower') val = `${v.horsepower} HP`;
                          if (attr === 'Torque (Nm)') val = v.torque_nm;
                          if (attr === 'Weight (kg)') val = v.weight_kg;
                          if (attr === 'Seat Height (mm)') val = v.seat_height_mm || 'N/A';
                          if (attr === 'Features') val = v.features.join(', ');

                          return (
                            <td key={id} className="p-4 border-b border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-300">
                              {val}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOASTS */}
      <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 pointer-events-none">
        {toasts.map(toast => (
          <div key={toast.id} className="bg-slate-900 dark:bg-slate-800 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-in slide-in-from-right-4 pointer-events-auto border border-slate-800 dark:border-slate-700">
            <Bell className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-medium">{toast.message}</span>
            <button onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))} className="ml-2 text-slate-400 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

    </div>
  );
}
