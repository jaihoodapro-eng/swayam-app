import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, PlusCircle, Layout, Type, FileText, Calendar, Users, XCircle, Pencil } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

export default function CreateCampaign() {
  const { campaignId } = useParams();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isEmailRequired, setIsEmailRequired] = useState(true);
  const [showRollNo, setShowRollNo] = useState(true);
  const [showCourse, setShowCourse] = useState(true);
  const [showScreenshot, setShowScreenshot] = useState(true);
  const [allowDuplicates, setAllowDuplicates] = useState(false);
  const [customSuccessMessage, setCustomSuccessMessage] = useState('');
  const [deadline, setDeadline] = useState('');
  const [customFields, setCustomFields] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (campaignId) {
      fetchCampaign();
    }
  }, [campaignId]);

  const fetchCampaign = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`http://localhost:5000/api/campaigns/${campaignId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = res.data;
      setTitle(data.title);
      setDescription(data.description || '');
      setIsEmailRequired(data.isEmailRequired);
      setShowRollNo(data.showRollNo);
      setShowCourse(data.showCourse);
      setShowScreenshot(data.showScreenshot);
      setAllowDuplicates(data.allowDuplicates);
      setCustomSuccessMessage(data.customSuccessMessage || '');
      setDeadline(data.deadline ? data.deadline.substring(0, 16) : '');
      setCustomFields(data.customFields || []);
    } catch (err) {
      console.error('Failed to fetch campaign:', err);
      toast.error('Error loading campaign data');
    }
  };

  const addField = () => {
    setCustomFields([...customFields, { label: '', type: 'text', required: true }]);
  };

  const removeField = (index: number) => {
    setCustomFields(customFields.filter((_, i) => i !== index));
  };

  const updateField = (index: number, key: string, value: any) => {
    const updated = [...customFields];
    updated[index][key] = value;
    setCustomFields(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const data = { 
        title, 
        description, 
        isEmailRequired, 
        showRollNo,
        showCourse,
        showScreenshot,
        allowDuplicates,
        customSuccessMessage,
        deadline: deadline || null,
        customFields
      };

      if (campaignId) {
        await axios.put(
          `http://localhost:5000/api/campaigns/${campaignId}`,
          data,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success('Campaign updated successfully');
      } else {
        await axios.post(
          'http://localhost:5000/api/campaigns',
          data,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success('Campaign created successfully');
      }
      navigate('/dashboard');
    } catch (err: any) {
      console.error(err);
      const data = err.response?.data;
      const errorMessage = data 
        ? `${data.error || ''} ${data.message || ''} ${data.code ? `(Code: ${data.code})` : ''}`.trim()
        : err.message || 'Unknown error';
      toast.error(`Failed to save campaign: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const Toggle = ({ label, value, onChange, icon: Icon }: any) => (
    <div 
      onClick={() => onChange(!value)}
      className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all ${
        value 
        ? 'bg-brand-50 border-brand-200 text-brand-700' 
        : 'bg-slate-50 border-slate-200 text-slate-400'
      }`}
    >
      <div className="flex items-center gap-3">
        {Icon && <Icon size={18} />}
        <span className="font-bold text-sm">{label}</span>
      </div>
      <div className={`w-10 h-5 rounded-full relative transition-colors ${value ? 'bg-brand-600' : 'bg-slate-300'}`}>
        <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${value ? 'right-0.5' : 'left-0.5'}`} />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <motion.button
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-slate-500 hover:text-brand-600 font-bold mb-8 transition-colors group"
        >
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          Back to Dashboard
        </motion.button>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-[3rem] shadow-2xl shadow-slate-200 overflow-hidden border border-slate-100"
        >
          <div className="p-10 bg-brand-600 text-white relative overflow-hidden">
             <div className="absolute top-0 right-0 -mr-12 -mt-12 w-48 h-48 bg-white/10 rounded-full blur-2xl" />
             <div className="relative z-10 flex items-center gap-4">
                <div className="bg-white/20 backdrop-blur-md p-3 rounded-2xl">
                   {campaignId ? <Pencil size={32} strokeWidth={2.5} /> : <PlusCircle size={32} strokeWidth={2.5} />}
                </div>
                <div>
                   <h2 className="text-3xl font-black tracking-tight">{campaignId ? 'Edit Campaign' : 'Expert Form Builder'}</h2>
                   <p className="text-brand-100 font-medium">{campaignId ? 'Modify your enrollment collection process.' : 'Design your custom enrollment collection process.'}</p>
                </div>
             </div>
          </div>

          <form onSubmit={handleSubmit} className="p-10 space-y-10">
            {/* Basic Info */}
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                    <Type size={14} className="text-brand-600" />
                    Campaign Title
                  </label>
                  <input
                    type="text"
                    required
                    className="input-field py-4 px-5 text-lg font-bold"
                    placeholder="e.g., SWAYAM Enrollment July 2026"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                    <Calendar size={14} className="text-brand-600" />
                    Submission Deadline
                  </label>
                  <input
                    type="datetime-local"
                    className="input-field py-4 px-5 font-bold"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                  <FileText size={14} className="text-brand-600" />
                  Instructions for Students
                </label>
                <textarea
                  className="input-field py-4 px-5 h-24 resize-none font-medium leading-relaxed"
                  placeholder="Provide any specific instructions or requirements for the students here..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>

            {/* Form Builder Configuration */}
            <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                   <Layout size={18} className="text-brand-600" />
                   <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest">Configure Student Form</h4>
                </div>
                <span className="text-[10px] font-black text-brand-600 bg-brand-100 px-3 py-1 rounded-full uppercase tracking-widest">Interactive Builder</span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <Toggle label="Email Required" value={isEmailRequired} onChange={setIsEmailRequired} icon={Layout} />
                <Toggle label="Show Roll No" value={showRollNo} onChange={setShowRollNo} icon={Type} />
                <Toggle label="Show Course" value={showCourse} onChange={setShowCourse} icon={Layout} />
                <Toggle label="Show Image Upload" value={showScreenshot} onChange={setShowScreenshot} icon={PlusCircle} />
                <Toggle label="Allow Duplicates" value={allowDuplicates} onChange={setAllowDuplicates} icon={Users} />
              </div>

              <div className="pt-4 border-t border-slate-200 mt-4 space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Custom Success Message (Optional)</label>
                  <input
                    type="text"
                    className="input-field py-3 px-4 text-sm font-medium"
                    placeholder="e.g., Thank you! Please join our WhatsApp group: bit.ly/group"
                    value={customSuccessMessage}
                    onChange={(e) => setCustomSuccessMessage(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Custom Dynamic Fields Engine */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                   <PlusCircle size={18} className="text-brand-600" />
                   <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest">Dynamic Field Configuration</h4>
                </div>
                <button 
                  type="button"
                  onClick={addField}
                  className="flex items-center gap-2 text-xs font-black text-white bg-brand-600 px-4 py-2 rounded-xl hover:bg-brand-700 transition-all shadow-lg shadow-brand-100"
                >
                  <PlusCircle size={14} />
                  ADD FIELD CONFIGURATION
                </button>
              </div>

              {customFields.length === 0 ? (
                <div className="p-10 border-2 border-dashed border-slate-200 rounded-[2rem] text-center bg-slate-50/50">
                  <p className="text-slate-400 font-bold text-sm italic">No custom fields added yet. Collect extra data like Phone No, Semester, etc.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {customFields.map((field, index) => (
                    <motion.div 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      key={index} 
                      className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm flex flex-col md:flex-row gap-4 items-end md:items-center group hover:border-brand-200 transition-all"
                    >
                      <div className="flex-1 space-y-2 w-full">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1.5">
                           Field Label
                           <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          className="input-field py-3 px-4 text-sm font-bold"
                          placeholder="e.g., Phone Number"
                          value={field.label}
                          onChange={(e) => updateField(index, 'label', e.target.value)}
                        />
                      </div>
                      
                      <div className="w-full md:w-48 space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Type</label>
                        <select
                          className="input-field py-3 px-4 text-sm font-bold appearance-none bg-slate-50 border-none"
                          value={field.type}
                          onChange={(e) => updateField(index, 'type', e.target.value)}
                        >
                          <option value="text">Short Text</option>
                          <option value="number">Number</option>
                          <option value="email">Email</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-4">
                        <div 
                          onClick={() => updateField(index, 'required', !field.required)}
                          className={`flex items-center gap-2 px-4 py-3 rounded-2xl border cursor-pointer transition-all ${
                            field.required ? 'bg-orange-50 border-orange-200 text-orange-600' : 'bg-slate-50 border-slate-200 text-slate-400'
                          }`}
                        >
                          <span className="text-[10px] font-black uppercase tracking-widest">Required</span>
                          <div className={`w-8 h-4 rounded-full relative transition-colors ${field.required ? 'bg-orange-500' : 'bg-slate-300'}`}>
                             <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${field.required ? 'right-0.5' : 'left-0.5'}`} />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeField(index)}
                          className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all"
                        >
                          <XCircle size={20} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-5 text-xl font-black shadow-xl shadow-brand-200 transition-all relative group overflow-hidden"
            >
               <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
               <div className="relative z-10 flex items-center gap-2">
                 <Save size={24} strokeWidth={2.5} />
                 {loading ? (campaignId ? 'Saving...' : 'Launching...') : (campaignId ? 'Save Changes' : 'Activate Campaign')}
               </div>
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
