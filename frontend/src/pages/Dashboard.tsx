import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Users, Calendar, ArrowRight, LogOut, Copy, BarChart3, GraduationCap, Clock, Trash2, Pencil, QrCode, Download, X, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeCanvas } from 'qrcode.react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import toast from 'react-hot-toast';

interface Campaign {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  deadline?: string | null;
  _count?: {
    submissions: number;
  };
}

const CampaignSkeleton = () => (
  <div className="card border-none ring-1 ring-slate-200 flex flex-col h-full bg-white relative overflow-hidden animate-pulse">
    <div className="absolute top-0 right-0 p-4">
      <div className="h-6 w-16 bg-slate-100 rounded-full" />
    </div>
    <div className="mb-6 space-y-3">
      <div className="h-7 w-3/4 bg-slate-200 rounded-lg" />
      <div className="space-y-2">
        <div className="h-4 w-full bg-slate-100 rounded-md" />
        <div className="h-4 w-5/6 bg-slate-100 rounded-md" />
      </div>
    </div>
    <div className="flex items-center gap-4 mb-8">
      <div className="h-8 w-24 bg-slate-50 rounded-lg" />
      <div className="h-8 w-24 bg-slate-50 rounded-lg" />
    </div>
    <div className="mt-auto space-y-3">
      <div className="h-12 w-full bg-slate-200 rounded-xl" />
      <div className="flex gap-2">
        <div className="h-12 flex-1 bg-slate-100 rounded-xl" />
        <div className="h-12 w-12 bg-slate-100 rounded-xl" />
      </div>
    </div>
  </div>
);

export default function Dashboard() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [analyticsData, setAnalyticsData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [qrModalCampaign, setQrModalCampaign] = useState<Campaign | null>(null);

  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const qrRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    fetchCampaigns();
    fetchAnalytics();
  }, []);

  const fetchCampaigns = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('http://localhost:5000/api/campaigns', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCampaigns(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('http://localhost:5000/api/analytics/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAnalyticsData(res.data);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"? This will also delete all associated submissions and cannot be undone.`)) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/campaigns/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCampaigns(campaigns.filter(c => c.id !== id));
      toast.success('Campaign deleted successfully');
    } catch (err) {
      console.error('Failed to delete campaign:', err);
      toast.error('Failed to delete campaign');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
    toast.success('Logged out successfully');
  };

  const copyLink = (id: string) => {
    const url = `${window.location.origin}/submit/${id}`;
    navigator.clipboard.writeText(url);
    toast.success('Link copied to clipboard');
  };

  const downloadQR = () => {
    if (!qrRef.current || !qrModalCampaign) return;
    const canvas = qrRef.current;
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = `qr-code-${qrModalCampaign.title.toLowerCase().replace(/\s+/g, '-')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navbar */}
      <nav className="sticky top-0 z-40 w-full bg-white/70 backdrop-blur-xl border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <div className="flex items-center gap-3">
              <div className="bg-brand-600 p-2 rounded-xl shadow-lg shadow-brand-100">
                <GraduationCap className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-black text-slate-900 tracking-tight">SEMS <span className="text-brand-600 font-medium">Portal</span></span>
            </div>
            
            <div className="flex items-center gap-6">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-sm font-bold text-slate-900">{user.name}</span>
                <span className="text-xs text-slate-500 font-medium">{user.email}</span>
              </div>
              <div className="h-10 w-px bg-slate-200" />
              <button
                onClick={handleLogout}
                className="group flex items-center gap-2 text-slate-500 hover:text-red-600 font-bold transition-all"
              >
                <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8 flex-1 w-full">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h2 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Dashboard</h2>
            <p className="text-slate-500 font-medium text-lg">Manage your enrollment campaigns and track progress.</p>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <Link
              to="/create-campaign"
              className="btn-primary"
            >
              <Plus size={22} strokeWidth={3} />
              Create Campaign
            </Link>
          </motion.div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
           <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="card flex items-center gap-5 border-l-4 border-l-brand-600"
           >
              <div className="bg-brand-50 p-4 rounded-2xl">
                <BarChart3 className="h-8 w-8 text-brand-600" />
              </div>
              <div>
                <p className="text-slate-500 text-sm font-bold uppercase tracking-wider">Active Campaigns</p>
                <p className="text-3xl font-black text-slate-900">{campaigns.length}</p>
              </div>
           </motion.div>
           
           <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="card flex items-center gap-5 border-l-4 border-l-accent"
           >
              <div className="bg-orange-50 p-4 rounded-2xl">
                <Users className="h-8 w-8 text-accent" />
              </div>
              <div>
                <p className="text-slate-500 text-sm font-bold uppercase tracking-wider">Total Submissions</p>
                <p className="text-3xl font-black text-slate-900">
                  {campaigns.reduce((acc, c) => acc + (c._count?.submissions || 0), 0)}
                </p>
              </div>
           </motion.div>

           {/* Quick Analytics Insight */}
           <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="card bg-brand-600 text-white flex items-center gap-5"
           >
              <div className="bg-white/20 p-4 rounded-2xl">
                <TrendingUp className="h-8 w-8 text-white" />
              </div>
              <div>
                <p className="text-brand-100 text-sm font-bold uppercase tracking-wider">Growth Trend</p>
                <p className="text-3xl font-black">
                  {analyticsData.length > 0 ? analyticsData.reduce((acc, curr) => acc + curr.count, 0) : 0}
                  <span className="text-sm font-medium ml-2 text-brand-200">New / 7d</span>
                </p>
              </div>
           </motion.div>
        </div>

        {/* Analytics Chart Section */}
        {analyticsData.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white p-8 rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-100 mb-12"
          >
            <div className="flex items-center justify-between mb-8">
               <div>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">Enrollment Trends</h3>
                  <p className="text-slate-500 text-sm font-medium">Daily submission volume across all active campaigns</p>
               </div>
               <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-xl">
                  <div className="w-3 h-3 bg-brand-500 rounded-full" />
                  <span className="text-xs font-black text-slate-600 uppercase tracking-widest">Submissions</span>
               </div>
            </div>
            
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analyticsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 'bold' }}
                    tickFormatter={(str) => {
                      const d = new Date(str);
                      return d.toLocaleDateString(undefined, { weekday: 'short' });
                    }}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 'bold' }}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                    labelFormatter={(label) => new Date(label).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="count" 
                    stroke="#6366f1" 
                    strokeWidth={4} 
                    fillOpacity={1} 
                    fill="url(#colorCount)" 
                    animationDuration={2000}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        )}

        {/* Campaigns List */}
        {loading ? (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <CampaignSkeleton key={i} />
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-24 bg-white/50 border-2 border-dashed border-slate-200 rounded-[3rem]"
          >
            <div className="inline-flex p-6 bg-slate-100 rounded-full mb-6">
              <Plus className="h-12 w-12 text-slate-400" />
            </div>
            <h3 className="text-2xl font-black text-slate-900 mb-2">No active campaigns</h3>
            <p className="text-slate-500 max-w-sm mx-auto mb-8 font-medium">Create your first campaign to start collecting SWAYAM enrollment data from students.</p>
            <Link to="/create-campaign" className="btn-primary inline-flex">
              Start Now
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence>
              {campaigns.map((campaign, index) => (
                <motion.div
                  key={campaign.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="card group border-none ring-1 ring-slate-200 hover:ring-brand-500 flex flex-col h-full bg-white relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 p-4 flex items-center gap-2">
                     <div className="flex items-center gap-1.5 mr-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => navigate(`/edit-campaign/${campaign.id}`)}
                          className="p-2 bg-white shadow-sm border border-slate-100 rounded-lg text-slate-400 hover:text-brand-600 hover:border-brand-100 transition-all"
                          title="Edit Campaign"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(campaign.id, campaign.title)}
                          className="p-2 bg-white shadow-sm border border-slate-100 rounded-lg text-slate-400 hover:text-red-500 hover:border-red-100 transition-all"
                          title="Delete Campaign"
                        >
                          <Trash2 size={14} />
                        </button>
                     </div>

                     {campaign.deadline && new Date() > new Date(campaign.deadline) ? (
                        <span className="bg-red-50 text-red-700 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full">
                          Expired
                        </span>
                     ) : (
                        <span className="bg-brand-50 text-brand-700 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full">
                          Active
                        </span>
                     )}
                  </div>

                  <div className="mb-6">
                    <h3 className="text-xl font-black text-slate-900 mb-3 group-hover:text-brand-600 transition-colors line-clamp-1">{campaign.title}</h3>
                    <p className="text-slate-500 text-sm font-medium line-clamp-2 min-h-[2.5rem]">
                      {campaign.description || 'Manage student enrollments for this session.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-400 font-bold mb-8 flex-wrap">
                    <span className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg">
                      <Calendar size={14} />
                      {new Date(campaign.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                    <span className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg">
                      <Users size={14} />
                      {campaign._count?.submissions || 0} Submissions
                    </span>
                    {campaign.deadline && (
                      <span className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg ${new Date() > new Date(campaign.deadline) ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'}`}>
                        <Clock size={14} />
                        {new Date() > new Date(campaign.deadline) ? 'Closed' : 'Ends'}: {new Date(campaign.deadline).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  <div className="mt-auto space-y-3">
                    <Link
                      to={`/submissions/${campaign.id}`}
                      className="btn-primary w-full py-3"
                    >
                      View Submissions
                      <ArrowRight size={18} />
                    </Link>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => copyLink(campaign.id)}
                        className="flex items-center justify-center gap-2 flex-1 py-3 text-sm font-bold text-slate-600 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-all border border-transparent hover:border-brand-100"
                      >
                        <Copy size={18} />
                        Copy Link
                      </button>
                      <button
                        onClick={() => setQrModalCampaign(campaign)}
                        className="flex items-center justify-center p-3 text-slate-600 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-all border border-transparent hover:border-brand-100"
                        title="Show QR Code"
                      >
                        <QrCode size={18} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>

      <footer className="mt-auto py-8 border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-slate-400 text-sm font-medium">© 2026 SEMS - SWAYAM Enrollment Management System</p>
        </div>
      </footer>

      {/* QR Code Modal */}
      <AnimatePresence>
        {qrModalCampaign && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setQrModalCampaign(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-[2.5rem] shadow-2xl p-8 w-full max-w-sm overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-6">
                <button
                  onClick={() => setQrModalCampaign(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="text-center space-y-6 pt-4">
                <div className="space-y-2">
                  <div className="bg-brand-50 w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <QrCode className="text-brand-600" size={24} />
                  </div>
                  <h3 className="text-xl font-black text-slate-900 line-clamp-1">{qrModalCampaign.title}</h3>
                  <p className="text-slate-500 text-sm font-medium">Scan this QR code to access the form</p>
                </div>

                <div className="bg-slate-50 p-6 rounded-[2rem] border-2 border-dashed border-slate-200 inline-block mx-auto">
                  <QRCodeCanvas
                    ref={qrRef}
                    value={`${window.location.origin}/submit/${qrModalCampaign.id}`}
                    size={200}
                    level="H"
                    includeMargin={true}
                    className="rounded-xl"
                  />
                </div>

                <button
                  onClick={downloadQR}
                  className="btn-primary w-full py-4 rounded-2xl shadow-xl shadow-brand-100"
                >
                  <Download size={20} />
                  Download PNG
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
