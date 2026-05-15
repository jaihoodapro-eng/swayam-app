import { CheckCircle2, Share2, Copy, Check, Pencil, Mail } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState } from 'react';
import toast from 'react-hot-toast';

export default function Success() {
  const location = useLocation();
  const { customMessage, editToken, campaignId } = location.state || {};
  const [copied, setCopied] = useState(false);

  const editLink = editToken ? `${window.location.origin}/submit/${campaignId}?token=${editToken}` : '';

  const copyEditLink = () => {
    if (!editLink) return;
    navigator.clipboard.writeText(editLink);
    setCopied(true);
    toast.success('Edit link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-green-100 via-slate-50 to-white p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="text-center bg-white p-12 rounded-[3rem] shadow-2xl shadow-green-100 max-w-lg w-full border border-white relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-2 bg-green-500" />
        
        <div className="flex justify-center mb-8">
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.2 }}
            className="bg-green-50 p-6 rounded-[2rem] shadow-inner"
          >
            <CheckCircle2 className="h-20 w-20 text-green-500" strokeWidth={2.5} />
          </motion.div>
        </div>
        
        <h2 className="text-4xl font-black text-slate-900 tracking-tight mb-4">Submission Received!</h2>
        <p className="text-slate-500 text-lg font-medium leading-relaxed mb-8">
          {customMessage || "Your SWAYAM enrollment details and proof have been securely transmitted to your teacher. Great job!"}
        </p>
        
        {editLink && (
          <div className="mb-8 p-6 bg-brand-50 rounded-[2rem] border border-brand-100 text-left">
            <div className="flex items-center gap-3 mb-3">
              <div className="bg-brand-600 p-2 rounded-lg text-white">
                <Pencil size={16} />
              </div>
              <p className="text-sm font-black text-slate-900 uppercase tracking-wider">Edit Your Response</p>
            </div>
            <p className="text-xs text-slate-500 font-medium mb-4">
              Use this unique link to update your submission if you made a mistake. Do not share this link with others.
            </p>
            <div className="flex gap-2">
              <input 
                readOnly 
                value={editLink} 
                className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-500 truncate"
              />
              <button 
                onClick={copyEditLink}
                className="bg-white border border-slate-200 hover:border-brand-300 hover:text-brand-600 p-2 rounded-xl transition-all shadow-sm"
              >
                {copied ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-4">
           {editLink && (
             <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100 flex items-center gap-4 text-left">
                <div className="bg-white p-3 rounded-xl shadow-sm text-blue-600">
                   <Mail size={24} />
                </div>
                <div>
                   <p className="text-sm font-black text-slate-900">Confirmation Sent!</p>
                   <p className="text-xs text-slate-500 font-medium">We've sent a copy of your edit link to your institutional email. Please check your inbox.</p>
                </div>
             </div>
           )}

           <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-4 text-left">
              <div className="bg-white p-3 rounded-xl shadow-sm text-brand-600">
                 <Share2 size={24} />
              </div>
              <div>
                 <p className="text-sm font-black text-slate-900">What's next?</p>
                 <p className="text-xs text-slate-500 font-medium">Your teacher will review your submission soon. You can now close this tab safely.</p>
              </div>
           </div>
        </div>

        <div className="mt-10 pt-8 border-t border-slate-50">
           <p className="text-slate-400 text-xs font-black uppercase tracking-[0.2em]">Verified by SEMS Infrastructure</p>
        </div>
      </motion.div>
    </div>
  );
}
