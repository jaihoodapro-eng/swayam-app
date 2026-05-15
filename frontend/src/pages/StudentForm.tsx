import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Upload, CheckCircle2, AlertCircle, Loader2, GraduationCap, ChevronRight, Pencil } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';

export default function StudentForm() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editToken = searchParams.get('token');

  const [campaign, setCampaign] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);
  const [savedToken, setSavedToken] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    studentName: '',
    studentEmail: '',
    rollNo: '',
    course: 'MCA',
    enrolledSwayam: 'true',
  });
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchCampaign();
    checkExistingSubmission();
  }, [campaignId, editToken]);

  const checkExistingSubmission = () => {
    const token = localStorage.getItem(`editToken_${campaignId}`);
    if (token && !editToken) {
      setSavedToken(token);
    }
  };

  const handleResponseChange = (label: string, value: string) => {
    setResponses({ ...responses, [label]: value });
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles && acceptedFiles[0]) {
      const file = acceptedFiles[0];
      setScreenshot(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false
  });

  const fetchCampaign = async () => {
    try {
      const campaignRes = await axios.get(`http://localhost:5000/api/campaigns/${campaignId}`);
      const data = campaignRes.data;
      setCampaign(data);
      
      // Initialize responses with empty strings for custom fields
      if (data.customFields && Array.isArray(data.customFields)) {
        const initialResponses: Record<string, string> = {};
        data.customFields.forEach((field: any) => {
          initialResponses[field.label] = '';
        });
        setResponses(initialResponses);
      }

      // If token exists, fetch submission data
      if (editToken) {
        try {
          const subRes = await axios.get(`http://localhost:5000/api/submissions/edit/${editToken}`);
          const sub = subRes.data;
          setFormData({
            studentName: sub.studentName,
            studentEmail: sub.studentEmail || '',
            rollNo: sub.rollNo || '',
            course: sub.course || 'MCA',
            enrolledSwayam: sub.enrolledSwayam ? 'true' : 'false',
          });
          setResponses(sub.responses || {});
          if (sub.screenshotUrl) {
            setPreviewUrl(`http://localhost:5000${sub.screenshotUrl}`);
          }
          setIsEditMode(true);
        } catch (err: any) {
          toast.error(err.response?.data?.error || 'Invalid edit token.');
          navigate(`/submit/${campaignId}`);
        }
      }
      
      // Expert Check: Deadline validation
      if (data.deadline && new Date() > new Date(data.deadline)) {
        setError('This enrollment campaign has reached its deadline and is no longer accepting submissions.');
      }
    } catch (err) {
      setError('Invalid campaign link or campaign not found.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (campaign.showScreenshot !== false && !screenshot && !previewUrl) {
      toast.error('Please upload a screenshot of your enrollment.');
      return;
    }

    setSubmitting(true);
    const data = new FormData();
    data.append('campaignId', campaignId!);
    data.append('studentName', formData.studentName);
    data.append('studentEmail', formData.studentEmail);
    data.append('rollNo', formData.rollNo);
    data.append('course', formData.course);
    data.append('enrolledSwayam', formData.enrolledSwayam);
    data.append('responses', JSON.stringify(responses));
    if (screenshot) data.append('screenshot', screenshot);

    try {
      let res;
      if (isEditMode) {
        res = await axios.put(`http://localhost:5000/api/submissions/edit/${editToken}`, data, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Updated successfully!');
      } else {
        res = await axios.post('http://localhost:5000/api/submissions', data, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Submitted successfully!');
        if (res.data.editToken) {
          localStorage.setItem(`editToken_${campaignId}`, res.data.editToken);
        }
      }
      navigate('/success', { 
        state: { 
          customMessage: res.data.customSuccessMessage || campaign.customSuccessMessage,
          editToken: isEditMode ? editToken : res.data.editToken,
          campaignId
        } 
      });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-brand-600" size={48} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center bg-white p-12 rounded-[2.5rem] shadow-2xl max-w-md border border-slate-100"
        >
          <div className="bg-red-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="h-10 w-10 text-red-500" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-4">Link Expired</h2>
          <p className="text-slate-500 font-medium leading-relaxed">{error}</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_bottom_right,_var(--tw-gradient-stops))] from-brand-100 via-slate-50 to-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-6">
        {savedToken && !isEditMode && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-brand-600 text-white p-6 rounded-[2rem] shadow-xl flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4">
              <div className="bg-white/20 p-3 rounded-2xl">
                <CheckCircle2 size={24} />
              </div>
              <div>
                <p className="font-black text-lg">You've already submitted!</p>
                <p className="text-brand-100 font-medium text-sm">Need to make a change? You can edit your previous response.</p>
              </div>
            </div>
            <button 
              onClick={() => navigate(`/submit/${campaignId}?token=${savedToken}`)}
              className="bg-white text-brand-600 px-6 py-3 rounded-xl font-black text-sm hover:bg-brand-50 transition-all shadow-lg whitespace-nowrap"
            >
              Edit Response
            </button>
          </motion.div>
        )}

        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-[3rem] shadow-2xl shadow-brand-100/50 overflow-hidden border border-white"
        >
          <div className="bg-brand-600 px-10 py-14 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-48 h-48 bg-brand-400/20 rounded-full blur-2xl" />
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                   <div className="bg-white/20 backdrop-blur-md p-2 rounded-xl">
                     <GraduationCap className="h-6 w-6 text-white" />
                   </div>
                   <span className="text-sm font-black uppercase tracking-[0.2em] opacity-80">
                     {isEditMode ? 'Edit Mode' : 'Enrollment Portal'}
                   </span>
                </div>
                {isEditMode && (
                  <div className="bg-white/20 backdrop-blur-md px-4 py-1.5 rounded-full flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Live Editing</span>
                  </div>
                )}
              </div>
              <h2 className="text-4xl font-black tracking-tight leading-tight">{campaign.title}</h2>
              <p className="mt-4 text-brand-100 text-lg font-medium max-w-md">
                {isEditMode 
                  ? "Update your details below. Your previous information has been pre-filled for your convenience."
                  : (campaign.description || 'Please provide your details and upload the enrollment proof below.')
                }
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-10 space-y-8">
          <div className="grid grid-cols-1 gap-8">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Full Name</label>
              <input
                type="text"
                required
                className="input-field py-4 px-5 text-lg font-medium"
                placeholder="Enter your full name"
                value={formData.studentName}
                onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
                Institutional Email {campaign.isEmailRequired && <span className="text-red-500 font-bold">*</span>}
              </label>
              <input
                type="email"
                required={campaign.isEmailRequired}
                className="input-field py-4 px-5 text-lg font-medium"
                placeholder="Enter your university email"
                value={formData.studentEmail}
                onChange={(e) => setFormData({ ...formData, studentEmail: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {campaign.showRollNo && (
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Roll Number</label>
                  <input
                    type="text"
                    required
                    className="input-field py-4 px-5 font-bold"
                    placeholder="e.g. 24-MCA-001"
                    value={formData.rollNo}
                    onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })}
                  />
                </div>
              )}
              {campaign.showCourse && (
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Select Course</label>
                  <div className="relative">
                    <select
                      className="input-field py-4 px-5 font-bold appearance-none bg-white pr-10"
                      value={formData.course}
                      onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                    >
                      <option value="MCA">MCA</option>
                      <option value="M.Sc Computer Science">M.Sc Computer Science</option>
                      <option value="M.Sc (DSML)">M.Sc (DSML)</option>
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                      <ChevronRight className="rotate-90 h-5 w-5" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Dynamic Custom Fields */}
          {campaign.customFields && campaign.customFields.length > 0 && (
            <div className="pt-6 border-t border-slate-100 space-y-8">
              <div className="flex items-center gap-2">
                 <div className="h-1 w-8 bg-brand-600 rounded-full" />
                 <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Additional Information</h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {campaign.customFields.map((field: any, index: number) => (
                  <div key={index} className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">
                      {field.label} {field.required && <span className="text-red-500 font-bold">*</span>}
                    </label>
                    <input
                      type={field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : 'text'}
                      required={field.required}
                      className="input-field py-4 px-5 font-bold"
                      placeholder={`Enter ${field.label.toLowerCase()}`}
                      value={responses[field.label] || ''}
                      onChange={(e) => handleResponseChange(field.label, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">SWAYAM Enrollment Status</label>
            <div className="grid grid-cols-2 gap-4">
              <label className={`flex items-center justify-center gap-3 cursor-pointer p-5 border-2 rounded-2xl transition-all ${
                formData.enrolledSwayam === 'true' 
                ? 'border-brand-600 bg-brand-50 text-brand-700 shadow-md shadow-brand-100' 
                : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
              }`}>
                <input
                  type="radio"
                  name="enrolled"
                  value="true"
                  checked={formData.enrolledSwayam === 'true'}
                  onChange={(e) => setFormData({ ...formData, enrolledSwayam: e.target.value })}
                  className="hidden"
                />
                <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                  formData.enrolledSwayam === 'true' ? 'border-brand-600' : 'border-slate-300'
                }`}>
                  {formData.enrolledSwayam === 'true' && <div className="w-2.5 h-2.5 bg-brand-600 rounded-full" />}
                </span>
                <span className="text-lg font-bold">Yes, Enrolled</span>
              </label>

              <label className={`flex items-center justify-center gap-3 cursor-pointer p-5 border-2 rounded-2xl transition-all ${
                formData.enrolledSwayam === 'false' 
                ? 'border-brand-600 bg-brand-50 text-brand-700 shadow-md shadow-brand-100' 
                : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
              }`}>
                <input
                  type="radio"
                  name="enrolled"
                  value="false"
                  checked={formData.enrolledSwayam === 'false'}
                  onChange={(e) => setFormData({ ...formData, enrolledSwayam: e.target.value })}
                  className="hidden"
                />
                <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                  formData.enrolledSwayam === 'false' ? 'border-brand-600' : 'border-slate-300'
                }`}>
                  {formData.enrolledSwayam === 'false' && <div className="w-2.5 h-2.5 bg-brand-600 rounded-full" />}
                </span>
                <span className="text-lg font-bold">No, Not Yet</span>
              </label>
            </div>
          </div>

          {campaign.showScreenshot !== false && (
            <div className="space-y-3">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Upload Screenshot Proof</label>
              <div
                {...getRootProps()}
                className={`border-4 border-dashed rounded-[2rem] p-10 text-center cursor-pointer transition-all ${
                  isDragActive 
                  ? 'border-brand-600 bg-brand-50/50 scale-[1.02]' 
                  : previewUrl 
                  ? 'border-brand-400 bg-brand-50 shadow-inner' 
                  : 'border-slate-100 bg-slate-50 hover:border-brand-300 hover:bg-brand-50/30'
                }`}
              >
                <input {...getInputProps()} />
                <AnimatePresence mode="wait">
                  {previewUrl ? (
                    <motion.div 
                      key="preview"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="space-y-4"
                    >
                      <div className="relative inline-block">
                         <img src={previewUrl} alt="Preview" className="max-h-64 mx-auto rounded-2xl shadow-2xl border-4 border-white" />
                         <div className="absolute -top-3 -right-3 bg-green-500 text-white p-2 rounded-full shadow-lg">
                            <CheckCircle2 size={20} />
                         </div>
                      </div>
                      <p className="text-brand-600 font-bold flex items-center justify-center gap-2">
                        <Upload size={18} />
                        {isDragActive ? 'Drop to replace' : 'Click or drag to replace image'}
                      </p>
                    </motion.div>
                  ) : (
                    <motion.div 
                      key="empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="py-6 space-y-4"
                    >
                      <div className="bg-white w-20 h-20 rounded-3xl shadow-lg shadow-slate-200 flex items-center justify-center mx-auto mb-4">
                        <Upload className={`h-10 w-10 transition-colors ${isDragActive ? 'text-brand-700' : 'text-brand-600'}`} />
                      </div>
                      <div>
                        <p className="text-xl font-black text-slate-900">
                          {isDragActive ? 'Drop it here!' : 'Drag & drop enrollment screenshot'}
                        </p>
                        <p className="text-slate-500 font-medium mt-1">or click to browse from your device</p>
                      </div>
                      <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Supports PNG, JPG (Max 10MB)</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`btn-primary w-full py-5 text-xl font-black shadow-xl relative overflow-hidden group mt-4 ${
              isEditMode ? 'shadow-green-100' : 'shadow-brand-200'
            }`}
          >
            <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out" />
            {submitting ? (
              <div className="flex items-center gap-3">
                <Loader2 className="animate-spin" size={24} strokeWidth={3} />
                {isEditMode ? 'Updating...' : 'Processing...'}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {isEditMode ? 'Update My Response' : 'Submit Enrollment Details'}
                {isEditMode ? <Pencil size={24} strokeWidth={3} /> : <ChevronRight size={24} strokeWidth={3} />}
              </div>
            )}
          </button>
        </form>
        
        <div className="bg-slate-50 px-10 py-6 text-center border-t border-slate-100">
           <p className="text-slate-400 text-xs font-bold uppercase tracking-widest italic">
             {isEditMode ? 'Updating existing submission securely' : 'Confidential Data Submission Protected by SEMS'}
           </p>
        </div>
      </motion.div>
      
      <div className="text-center mt-12">
        <p className="text-slate-400 text-sm font-medium">Powered by SWAYAM Enrollment Management System</p>
      </div>
    </div>
  </div>
  );
}
