import { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Image as ImageIcon, CheckCircle, XCircle, Search, Filter, Download, GraduationCap, Calendar, User, BookOpen, Clock, Mail, ArrowUpDown, ArrowUp, ArrowDown, Trash2, Pencil, Save, Plus, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';

interface Submission {
  id: string;
  studentName: string;
  studentEmail: string | null;
  rollNo: string;
  course: string;
  enrolledSwayam: boolean;
  screenshotUrl: string;
  submittedAt: string;
  responses: any;
  teacherNotes: any;
}

export default function Submissions() {
  const { campaignId } = useParams();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [campaign, setCampaign] = useState<any>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCourse, setFilterCourse] = useState('All');
  const [loading, setLoading] = useState(true);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [editingSubmission, setEditingSubmission] = useState<Submission | null>(null);
  const [editFormData, setEditFormData] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchSubmissions();
    fetchCampaign();
  }, [campaignId]);

  const fetchSubmissions = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`http://localhost:5000/api/submissions/${campaignId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSubmissions(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load submissions');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete the submission from "${name}"? This cannot be undone.`)) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/submissions/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSubmissions(submissions.filter(s => s.id !== id));
      toast.success('Submission deleted successfully');
    } catch (err) {
      toast.error('Failed to delete submission');
    }
  };

  const handleEditClick = (sub: Submission) => {
    setEditingSubmission(sub);
    setEditFormData({
      studentName: sub.studentName,
      studentEmail: sub.studentEmail || '',
      rollNo: sub.rollNo,
      course: sub.course,
      enrolledSwayam: sub.enrolledSwayam ? 'true' : 'false',
      responses: { ...(sub.responses || {}) },
      teacherNotes: { ...(sub.teacherNotes || {}) }
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubmission) return;

    try {
      const token = localStorage.getItem('token');
      const res = await axios.put(`http://localhost:5000/api/submissions/${editingSubmission.id}/teacher-edit`, 
        { ...editFormData },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setSubmissions(submissions.map(s => s.id === editingSubmission.id ? res.data : s));
      setEditingSubmission(null);
      toast.success('Submission updated successfully');
    } catch (err) {
      toast.error('Failed to update submission');
    }
  };

  const addInternalNote = () => {
    const key = window.prompt('Enter Note/Mark Title (e.g. Internal Marks, Verified By):');
    if (!key) return;
    const value = window.prompt(`Enter value for "${key}":`);
    if (value === null) return;

    setEditFormData({
      ...editFormData,
      teacherNotes: {
        ...editFormData.teacherNotes,
        [key]: value
      }
    });
  };

  const fetchCampaign = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/campaigns/${campaignId}`);
      setCampaign(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleExport = () => {
    const exportData = filteredSubmissions.map(sub => {
      const baseData: any = {
        'Student Name': sub.studentName,
        'Institutional Email': sub.studentEmail || 'N/A',
        'Roll Number': sub.rollNo,
        'Course': sub.course,
        'Status': sub.enrolledSwayam ? 'Enrolled' : 'Not Enrolled',
        'Date Submitted': new Date(sub.submittedAt).toLocaleDateString(),
        'Time Submitted': new Date(sub.submittedAt).toLocaleTimeString(),
      };

      // Add custom fields to export
      if (campaign?.customFields) {
        campaign.customFields.forEach((field: any) => {
          baseData[field.label] = sub.responses?.[field.label] || 'N/A';
        });
      }

      // Add Teacher Notes (Internal Data)
      if (sub.teacherNotes) {
        Object.entries(sub.teacherNotes).forEach(([key, value]) => {
          baseData[`Internal: ${key}`] = value;
        });
      }

      baseData['Image URL'] = sub.screenshotUrl ? `http://localhost:5000${sub.screenshotUrl}` : 'No Image';
      
      return baseData;
    });

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Submissions');
    XLSX.writeFile(workbook, `${(campaign?.title || 'Campaign').replace(/\s+/g, '_')}_Submissions.xlsx`);
  };

  const filteredSubmissions = submissions.filter(sub => {
    const matchesSearch = sub.studentName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          sub.rollNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (sub.studentEmail && sub.studentEmail.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCourse = filterCourse === 'All' || sub.course === filterCourse;
    return matchesSearch && matchesCourse;
  }).sort((a, b) => {
    if (!sortConfig) return 0;
    
    const { key, direction } = sortConfig;
    let aValue: any = (a as any)[key];
    let bValue: any = (b as any)[key];

    // Handle nested responses and notes
    if (key.startsWith('responses.')) {
      const field = key.split('.')[1];
      aValue = a.responses?.[field] || '';
      bValue = b.responses?.[field] || '';
    } else if (key.startsWith('teacherNotes.')) {
      const field = key.split('.')[1];
      aValue = a.teacherNotes?.[field] || '';
      bValue = b.teacherNotes?.[field] || '';
    }

    if (aValue < bValue) return direction === 'asc' ? -1 : 1;
    if (aValue > bValue) return direction === 'asc' ? 1 : -1;
    return 0;
  });

  // Expert: Calculate all unique teacher note keys across all submissions for dynamic columns
  const allNoteKeys = Array.from(
    new Set(
      submissions.flatMap(s => s.teacherNotes ? Object.keys(s.teacherNotes) : [])
    )
  );

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <motion.button
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-slate-500 hover:text-brand-600 font-bold mb-8 transition-colors group"
        >
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          Back to Dashboard
        </motion.button>

        <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200 overflow-hidden border border-slate-100">
          {/* Header */}
          <div className="p-10 border-b border-slate-50 bg-gradient-to-r from-white to-slate-50/50">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                   <div className="bg-brand-100 p-1.5 rounded-lg text-brand-600">
                      <GraduationCap size={18} />
                   </div>
                   <span className="text-xs font-black text-brand-600 uppercase tracking-widest">Campaign Submissions</span>
                </div>
                <h2 className="text-4xl font-black text-slate-900 tracking-tight">{campaign?.title}</h2>
                <div className="flex items-center gap-4 mt-3">
                  <span className="text-slate-500 font-bold flex items-center gap-1.5">
                    <User size={16} className="text-brand-400" />
                    {submissions.length} Students Total
                  </span>
                  <div className="h-1 w-1 bg-slate-300 rounded-full" />
                  <span className="text-slate-500 font-bold flex items-center gap-1.5">
                    <CheckCircle size={16} className="text-green-500" />
                    {submissions.filter(s => s.enrolledSwayam).length} Enrolled
                  </span>
                </div>
              </div>
              
              <button onClick={handleExport} className="btn-secondary bg-brand-600 text-white hover:bg-brand-700 border-none shadow-lg shadow-brand-100">
                <Download size={18} />
                Export to Excel
              </button>
            </div>
          </div>

          {/* Controls */}
          <div className="p-8 bg-slate-50/50 border-b border-slate-100 flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text"
                placeholder="Search by student name or roll number..."
                className="input-field !pl-12 bg-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="relative w-full md:w-64">
               <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
               <select
                 className="input-field !pl-12 bg-white appearance-none pr-10"
                 value={filterCourse}
                 onChange={(e) => setFilterCourse(e.target.value)}
               >
                 <option value="All">All Courses</option>
                 <option value="MCA">MCA Only</option>
                 <option value="M.Sc Computer Science">M.Sc CS Only</option>
                 <option value="M.Sc (DSML)">M.Sc DSML Only</option>
               </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 text-slate-400 uppercase text-[10px] font-black tracking-[0.2em] border-b border-slate-100">
                  <th className="px-10 py-5 cursor-pointer hover:text-brand-600 transition-colors group" onClick={() => handleSort('studentName')}>
                    <div className="flex items-center gap-2">
                      Student Information
                      {sortConfig?.key === 'studentName' ? (
                        sortConfig.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                      ) : (
                        <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-100" />
                      )}
                    </div>
                  </th>
                  <th className="px-10 py-5 cursor-pointer hover:text-brand-600 transition-colors group" onClick={() => handleSort('rollNo')}>
                    <div className="flex items-center gap-2">
                      Roll Number
                      {sortConfig?.key === 'rollNo' ? (
                        sortConfig.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                      ) : (
                        <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-100" />
                      )}
                    </div>
                  </th>
                  <th className="px-10 py-5 cursor-pointer hover:text-brand-600 transition-colors group" onClick={() => handleSort('course')}>
                    <div className="flex items-center gap-2">
                      Course
                      {sortConfig?.key === 'course' ? (
                        sortConfig.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                      ) : (
                        <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-100" />
                      )}
                    </div>
                  </th>
                  
                  {/* Dynamic Headers (Student Fields) */}
                  {campaign?.customFields?.map((field: any, idx: number) => (
                    <th key={idx} className="px-10 py-5 cursor-pointer hover:text-brand-600 transition-colors group" onClick={() => handleSort(`responses.${field.label}`)}>
                      <div className="flex items-center gap-2">
                        {field.label}
                        {sortConfig?.key === `responses.${field.label}` ? (
                          sortConfig.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                        ) : (
                          <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-100" />
                        )}
                      </div>
                    </th>
                  ))}

                  {/* Dynamic Headers (Internal Teacher Notes) */}
                  {allNoteKeys.map((key, idx) => (
                    <th key={`note-${idx}`} className="px-10 py-5 cursor-pointer hover:text-amber-600 transition-colors group bg-amber-50/30" onClick={() => handleSort(`teacherNotes.${key}`)}>
                      <div className="flex items-center gap-2">
                        <span className="text-amber-700">{key}</span>
                        {sortConfig?.key === `teacherNotes.${key}` ? (
                          sortConfig.direction === 'asc' ? <ArrowUp size={12} className="text-amber-600" /> : <ArrowDown size={12} className="text-amber-600" />
                        ) : (
                          <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-100 text-amber-400" />
                        )}
                      </div>
                    </th>
                  ))}

                  <th className="px-10 py-5 text-center">Status</th>
                  <th className="px-10 py-5 text-center">Enrollment Proof</th>
                  <th className="px-10 py-5 cursor-pointer hover:text-brand-600 transition-colors group" onClick={() => handleSort('submittedAt')}>
                    <div className="flex items-center gap-2">
                      Date Submitted
                      {sortConfig?.key === 'submittedAt' ? (
                        sortConfig.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                      ) : (
                        <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-100" />
                      )}
                    </div>
                  </th>
                  <th className="px-10 py-5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredSubmissions.map((sub, index) => (
                  <motion.tr 
                    key={sub.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="group hover:bg-brand-50/30 transition-all duration-300"
                  >
                    <td className="px-10 py-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 group-hover:bg-brand-100 group-hover:text-brand-600 transition-colors">
                           <User size={20} />
                        </div>
                        <div className="flex flex-col">
                           <span className="font-black text-slate-900 group-hover:text-brand-700 transition-colors">{sub.studentName}</span>
                           <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                              <Mail size={10} />
                              {sub.studentEmail || 'No Email Provided'}
                           </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-10 py-6">
                      <code className="bg-slate-100 text-slate-600 px-2 py-1 rounded font-bold text-sm">
                        {sub.rollNo}
                      </code>
                    </td>
                    <td className="px-10 py-6">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 text-xs rounded-lg font-black tracking-wide">
                        <BookOpen size={12} />
                        {sub.course}
                      </span>
                    </td>

                    {/* Dynamic Cells (Student Fields) */}
                    {campaign?.customFields?.map((field: any, idx: number) => (
                      <td key={idx} className="px-10 py-6">
                        <span className="text-sm font-bold text-slate-700">
                          {sub.responses?.[field.label] || <span className="text-slate-300 italic">N/A</span>}
                        </span>
                      </td>
                    ))}

                    {/* Dynamic Cells (Internal Teacher Notes) */}
                    {allNoteKeys.map((key, idx) => (
                      <td key={`note-${idx}`} className="px-10 py-6 bg-amber-50/10">
                        <span className="text-sm font-black text-amber-600">
                          {sub.teacherNotes?.[key] || <span className="text-amber-200 italic font-medium">--</span>}
                        </span>
                      </td>
                    ))}

                    <td className="px-10 py-6 text-center">
                      {sub.enrolledSwayam ? (
                        <div className="inline-flex items-center gap-1.5 text-green-600 font-black text-xs bg-green-50 px-3 py-1.5 rounded-full">
                          <CheckCircle size={14} strokeWidth={3} />
                          ENROLLED
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 text-red-500 font-black text-xs bg-red-50 px-3 py-1.5 rounded-full">
                          <XCircle size={14} strokeWidth={3} />
                          PENDING
                        </div>
                      )}
                    </td>
                    <td className="px-10 py-6 text-center">
                      {sub.screenshotUrl ? (
                        <button
                          onClick={() => setSelectedImage(`http://localhost:5000${sub.screenshotUrl}`)}
                          className="inline-flex items-center gap-2 text-brand-600 hover:text-white hover:bg-brand-600 px-4 py-2 rounded-xl border border-brand-200 transition-all font-bold text-xs"
                        >
                          <ImageIcon size={16} />
                          VIEW PROOF
                        </button>
                      ) : (
                        <span className="text-slate-300 font-black text-xs tracking-widest italic">NO IMAGE</span>
                      )}
                    </td>
                    <td className="px-10 py-6">
                      <div className="flex flex-col text-slate-400">
                         <span className="text-sm font-bold text-slate-600 flex items-center gap-1.5">
                            <Calendar size={14} />
                            {new Date(sub.submittedAt).toLocaleDateString()}
                         </span>
                         <span className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5">
                            <Clock size={12} />
                            {new Date(sub.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                         </span>
                      </div>
                    </td>
                    <td className="px-10 py-6 text-center">
                       <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleEditClick(sub)}
                            className="p-2 bg-slate-50 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-all"
                            title="Edit / Review"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(sub.id, sub.studentName)}
                            className="p-2 bg-slate-50 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                       </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredSubmissions.length === 0 && !loading && (
            <div className="text-center py-32">
              <div className="bg-slate-50 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
                 <Search size={40} className="text-slate-300" />
              </div>
              <h3 className="text-2xl font-black text-slate-900 mb-2">No matching records</h3>
              <p className="text-slate-500 font-medium">Try adjusting your search or filters to find what you're looking for.</p>
            </div>
          )}
          
          {loading && (
             <div className="flex flex-col items-center justify-center py-32 gap-4">
               <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} className="h-12 w-12 border-4 border-slate-100 border-t-brand-600 rounded-full" />
               <p className="text-slate-500 font-black">Syncing data...</p>
             </div>
          )}
        </div>
      </div>

      {/* Premium Image Modal */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/95 backdrop-blur-xl flex items-center justify-center p-6 z-50"
            onClick={() => setSelectedImage(null)}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="max-w-5xl w-full flex flex-col items-center gap-6" 
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full flex justify-between items-center text-white px-4">
                 <div className="flex items-center gap-3">
                    <div className="bg-brand-600 p-2 rounded-xl">
                       <ImageIcon size={20} />
                    </div>
                    <span className="text-lg font-black tracking-tight">Enrollment Proof Verification</span>
                 </div>
                 <button
                   onClick={() => setSelectedImage(null)}
                   className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl transition-all"
                 >
                   <XCircle size={24} />
                 </button>
              </div>
              
              <div className="relative group overflow-hidden rounded-[2.5rem] border-8 border-white shadow-2xl">
                 <img src={selectedImage} alt="Screenshot" className="max-w-full max-h-[70vh] object-contain" />
              </div>
              
              <div className="flex gap-4">
                 <button onClick={() => window.open(selectedImage, '_blank')} className="btn-primary px-8">
                    Open in New Tab
                 </button>
                 <button onClick={() => setSelectedImage(null)} className="btn-secondary px-8 bg-transparent text-white border-white/20 hover:bg-white/10">
                    Close Preview
                 </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Submission Modal */}
      <AnimatePresence>
        {editingSubmission && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingSubmission(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="bg-brand-600 p-8 text-white flex justify-between items-center">
                 <div className="flex items-center gap-4">
                    <div className="bg-white/20 p-3 rounded-2xl">
                       <Pencil size={24} />
                    </div>
                    <div>
                       <h3 className="text-xl font-black">Review & Edit Submission</h3>
                       <p className="text-brand-100 text-sm font-medium">Update details or add internal marks.</p>
                    </div>
                 </div>
                 <button onClick={() => setEditingSubmission(null)} className="p-2 hover:bg-white/10 rounded-xl transition-all">
                    <X size={24} />
                 </button>
              </div>

              <form onSubmit={handleEditSubmit} className="overflow-y-auto p-8 space-y-8">
                {/* Section: Student Info */}
                <div className="space-y-6">
                   <div className="flex items-center gap-2">
                      <div className="h-1 w-6 bg-brand-600 rounded-full" />
                      <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Student Information</h4>
                   </div>
                   
                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Name</label>
                        <input
                          type="text"
                          className="input-field py-2.5 px-4 text-sm font-bold bg-slate-50 border-transparent focus:bg-white"
                          value={editFormData.studentName}
                          onChange={(e) => setEditFormData({ ...editFormData, studentName: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Email</label>
                        <input
                          type="email"
                          className="input-field py-2.5 px-4 text-sm font-bold bg-slate-50 border-transparent focus:bg-white"
                          value={editFormData.studentEmail}
                          onChange={(e) => setEditFormData({ ...editFormData, studentEmail: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Roll No</label>
                        <input
                          type="text"
                          className="input-field py-2.5 px-4 text-sm font-bold bg-slate-50 border-transparent focus:bg-white"
                          value={editFormData.rollNo}
                          onChange={(e) => setEditFormData({ ...editFormData, rollNo: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">Course</label>
                        <select
                          className="input-field py-2.5 px-4 text-sm font-bold bg-slate-50 border-transparent focus:bg-white"
                          value={editFormData.course}
                          onChange={(e) => setEditFormData({ ...editFormData, course: e.target.value })}
                        >
                          <option value="MCA">MCA</option>
                          <option value="M.Sc Computer Science">M.Sc Computer Science</option>
                          <option value="M.Sc (DSML)">M.Sc (DSML)</option>
                        </select>
                      </div>
                   </div>
                </div>

                {/* Section: Internal Marks / Notes */}
                <div className="space-y-6 pt-8 border-t border-slate-100">
                   <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                         <div className="h-1 w-6 bg-amber-500 rounded-full" />
                         <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Internal Data & Marks</h4>
                      </div>
                      <button 
                        type="button"
                        onClick={addInternalNote}
                        className="text-[10px] font-black bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg hover:bg-brand-600 hover:text-white transition-all flex items-center gap-1"
                      >
                         <Plus size={12} />
                         ADD NEW FIELD
                      </button>
                   </div>

                   <div className="space-y-3">
                      {Object.entries(editFormData.teacherNotes || {}).map(([key, value]: any, idx) => (
                        <div key={idx} className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                           <div className="flex-1">
                              <p className="text-[10px] font-black text-slate-400 uppercase mb-1">{key}</p>
                              <input
                                type="text"
                                className="w-full bg-transparent border-none p-0 text-sm font-bold text-slate-900 focus:ring-0"
                                value={value}
                                onChange={(e) => {
                                  const newNotes = { ...editFormData.teacherNotes, [key]: e.target.value };
                                  setEditFormData({ ...editFormData, teacherNotes: newNotes });
                                }}
                              />
                           </div>
                           <button 
                             type="button"
                             onClick={() => {
                               const newNotes = { ...editFormData.teacherNotes };
                               delete newNotes[key];
                               setEditFormData({ ...editFormData, teacherNotes: newNotes });
                             }}
                             className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                           >
                              <Trash2 size={16} />
                           </button>
                        </div>
                      ))}
                      {Object.keys(editFormData.teacherNotes || {}).length === 0 && (
                        <p className="text-sm text-slate-400 italic text-center py-4">No internal marks or notes added yet.</p>
                      )}
                   </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button type="submit" className="btn-primary flex-1 py-4 text-sm font-black rounded-2xl shadow-xl shadow-brand-100">
                    <Save size={18} />
                    Save All Changes
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setEditingSubmission(null)}
                    className="btn-secondary px-8 text-sm font-black rounded-2xl border-slate-200"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
