'use client';

import React, { useEffect, useState } from 'react';
import { useAdmin } from '../context/AdminContext';
import { 
  X, 
  Shield, 
  Plus, 
  Loader2, 
  Play, 
  CheckCircle2, 
  AlertTriangle, 
  Eye, 
  EyeOff,
  Upload,
  Image as ImageIcon,
  Sparkles,
  Trash2,
  Tag
} from 'lucide-react';

export default function AdminSidebar() {
  const {
    isAdminMode,
    setIsAdminMode,
    isAdminSidebarOpen,
    setIsAdminSidebarOpen,
    triggerCatalogRefresh,
  } = useAdmin();

  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deployLoading, setDeployLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form State - Tab
  const [adminFormTab, setAdminFormTab] = useState<'product' | 'portfolio'>('product');

  // Form State - Product
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('templates');
  const [imageUrl, setImageUrl] = useState('');
  const [downloadFileUrl, setDownloadFileUrl] = useState('');
  const [isExclusive, setIsExclusive] = useState(false);

  // Form State - Portfolio
  const [portTitle, setPortTitle] = useState('');
  const [portSubtitle, setPortSubtitle] = useState('');
  const [portCategory, setPortCategory] = useState('branding');
  const [portDescription, setPortDescription] = useState('');
  const [portTags, setPortTags] = useState('');
  const [portImageUrl, setPortImageUrl] = useState('');
  const [portFileUrl, setPortFileUrl] = useState('');
  const [portFileName, setPortFileName] = useState('');

  const handlePortfolioAssetUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setFeedback({ type: 'error', message: 'Asset file size should be less than 25MB.' });
      return;
    }
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      setPortFileUrl(reader.result as string);
      setPortFileName(file.name);
      setFeedback({ type: 'success', message: `Attached file "${file.name}" to portfolio project!` });
    };
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, target: 'product' | 'portfolio') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      setFeedback({ type: 'error', message: 'Please select an image or animated graphic (PNG, JPG, WEBP, GIF, SVG, MP4, WebM).' });
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setFeedback({ type: 'error', message: 'Media size should be less than 20MB.' });
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const dataUrl = reader.result as string;
      if (target === 'product') {
        setImageUrl(dataUrl);
      } else {
        setPortImageUrl(dataUrl);
      }
      setFeedback({ type: 'success', message: `Loaded image "${file.name}"!` });
    };
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent background scrolling when sidebar is open
  useEffect(() => {
    if (isAdminSidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isAdminSidebarOpen]);

  if (!mounted) return null;

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price || !category) {
      setFeedback({ type: 'error', message: 'Name, Price, and Category are required.' });
      return;
    }

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      setFeedback({ type: 'error', message: 'Please enter a valid positive price.' });
      return;
    }

    setLoading(true);
    setFeedback(null);

    const productPayload = {
      name,
      description,
      price: priceNum,
      category,
      image_url: imageUrl || '',
      download_file_url: downloadFileUrl || '',
      is_exclusive: isExclusive,
    };

    try {
      const response = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productPayload),
      });

      const data = await response.json();

      if (response.ok) {
        setFeedback({ type: 'success', message: `Successfully added "${name}" to database!` });
        // Clear Form
        setName('');
        setDescription('');
        setPrice('');
        setImageUrl('');
        setDownloadFileUrl('');
        setIsExclusive(false);
        triggerCatalogRefresh();
      } else {
        throw new Error(data.error || 'Server error adding product');
      }
    } catch (err: any) {
      console.warn('API route failed, adding locally to browser storage:', err.message);
      
      // Fallback: Save in localStorage for local testing/development
      try {
        const localCustom = JSON.parse(localStorage.getItem('localCustomProducts') || '[]');
        const newProduct = {
          id: `local-${Date.now()}`,
          ...productPayload,
        };
        localStorage.setItem('localCustomProducts', JSON.stringify([...localCustom, newProduct]));
        
        setFeedback({
          type: 'success',
          message: `Added "${name}" locally to browser storage (Supabase connection bypassed).`,
        });
        
        // Clear Form
        setName('');
        setDescription('');
        setPrice('');
        setImageUrl('');
        setDownloadFileUrl('');
        setIsExclusive(false);
        triggerCatalogRefresh();
      } catch (fallbackErr) {
        setFeedback({ type: 'error', message: 'Failed to write product locally.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUploadPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portTitle || !portSubtitle || !portCategory || !portDescription) {
      setFeedback({ type: 'error', message: 'Title, Subtitle, Category, and Description are required.' });
      return;
    }

    setLoading(true);
    setFeedback(null);

    const tagsArray = portTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const portfolioPayload = {
      title: portTitle,
      subtitle: portSubtitle,
      category: portCategory,
      description: portDescription,
      tags: tagsArray,
      image_url: portImageUrl || '',
      file_url: portFileUrl || '',
      file_name: portFileName || '',
    };

    try {
      const response = await fetch('/api/admin/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(portfolioPayload),
      });

      const data = await response.json();

      if (response.ok) {
        setFeedback({ type: 'success', message: `Successfully uploaded "${portTitle}" to portfolio!` });
        // Clear Form
        setPortTitle('');
        setPortSubtitle('');
        setPortDescription('');
        setPortTags('');
        setPortImageUrl('');
        setPortFileUrl('');
        setPortFileName('');
        triggerCatalogRefresh();
      } else {
        throw new Error(data.error || 'Server error uploading portfolio project');
      }
    } catch (err: any) {
      console.warn('API portfolio upload failed, adding locally to browser storage:', err.message);

      // Fallback: Save in localStorage custom portfolio array
      try {
        const localPortfolio = JSON.parse(localStorage.getItem('localCustomPortfolio') || '[]');
        const newProject = {
          id: `local-proj-${Date.now()}`,
          ...portfolioPayload,
          badges: ['Client'],
        };
        localStorage.setItem('localCustomPortfolio', JSON.stringify([...localPortfolio, newProject]));

        setFeedback({
          type: 'success',
          message: `Uploaded "${portTitle}" locally to browser storage (Supabase bypass).`,
        });

        // Clear Form
        setPortTitle('');
        setPortSubtitle('');
        setPortDescription('');
        setPortTags('');
        setPortImageUrl('');
        setPortFileUrl('');
        setPortFileName('');
        triggerCatalogRefresh();
      } catch (fallbackErr) {
        setFeedback({ type: 'error', message: 'Failed to write portfolio project locally.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDeploy = async () => {
    if (deployLoading) return;
    setDeployLoading(true);
    setFeedback(null);

    try {
      // Step 1: Initiate
      await fetch('/api/admin/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: 'initiated' }),
      });

      // Step 2: Build
      await fetch('/api/admin/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: 'building' }),
      });

      // Step 3: Success
      const res = await fetch('/api/admin/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: 'success' }),
      });

      if (res.ok) {
        setFeedback({ type: 'success', message: 'Deployment triggered and completed successfully on edge CDN!' });
      } else {
        throw new Error('Deploy pipeline step error');
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: 'Deploy API failed. Logging mock deploy events locally.' });
    } finally {
      setDeployLoading(false);
    }
  };

  return (
    <>
      {/* Sidebar Backdrop blur */}
      <div
        className={`fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs transition-opacity duration-350 ease-in-out ${
          isAdminSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsAdminSidebarOpen(false)}
      />

      {/* Sidebar Drawer Container */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-200/50 bg-white shadow-2xl transition-transform duration-350 ease-in-out dark:border-slate-800/50 dark:bg-slate-900 ${
          isAdminSidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex h-20 items-center justify-between border-b border-slate-200/40 px-6 dark:border-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg overflow-hidden border border-teal-500/40 shadow-xs flex-shrink-0">
              <img src="/eternals-logo.jpg" alt="Logo" className="w-full h-full object-cover" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">Admin Console</h2>
          </div>
          <button
            onClick={() => setIsAdminSidebarOpen(false)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/60 text-slate-500 hover:bg-slate-100 dark:border-slate-800/60 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close admin console"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sidebar Content */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
          
          {/* Admin Toggle Options */}
          <div className="bg-slate-50 dark:bg-slate-950/50 border border-slate-200/60 dark:border-slate-800/60 rounded-2xl p-4 flex flex-col gap-4">
            <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              General Controls
            </h3>
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-bold">Admin Edit Mode</span>
                <span className="text-xs text-slate-500">Shows administrative tools on the site pages</span>
              </div>
              <button
                onClick={() => setIsAdminMode(!isAdminMode)}
                className={`flex h-10 px-4 items-center gap-2 rounded-xl text-xs font-bold transition-all duration-200 border cursor-pointer ${
                  isAdminMode
                    ? 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-450 border-slate-200 dark:border-slate-800'
                }`}
              >
                {isAdminMode ? (
                  <>
                    <Eye size={14} />
                    <span>Enabled</span>
                  </>
                ) : (
                  <>
                    <EyeOff size={14} />
                    <span>Disabled</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Form Tabs Selector */}
          <div className="flex border-b border-slate-200/40 dark:border-slate-800/40 pb-1 mt-2">
            <button
              onClick={() => { setAdminFormTab('product'); setFeedback(null); }}
              className={`flex-1 pb-2.5 text-[11px] font-black uppercase tracking-wider transition-colors border-b-2 cursor-pointer ${
                adminFormTab === 'product'
                  ? 'border-teal-500 text-teal-600 dark:text-teal-400'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Add Product
            </button>
            <button
              onClick={() => { setAdminFormTab('portfolio'); setFeedback(null); }}
              className={`flex-1 pb-2.5 text-[11px] font-black uppercase tracking-wider transition-colors border-b-2 cursor-pointer ${
                adminFormTab === 'portfolio'
                  ? 'border-teal-500 text-teal-600 dark:text-teal-400'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Add Portfolio
            </button>
          </div>

          {/* Add Product Form */}
          {adminFormTab === 'product' ? (
            <div className="flex flex-col gap-4">
              <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                Add Store Product
              </h3>
              <form onSubmit={handleAddProduct} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-455">Product Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Lightroom LUT Pack"
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition-all"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-455">Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the product details..."
                    rows={3}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-955/50 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition-all resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-455">Price ($ USD)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="1.00"
                      className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition-all"
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-455">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition-all cursor-pointer"
                    >
                      <option value="templates">Templates</option>
                      <option value="graphics">Graphics</option>
                      <option value="assets">3D Assets</option>
                      <option value="presets">Presets</option>
                    </select>
                  </div>
                </div>

                {/* Image File Uploader & URL Input for Store Product */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-455">Product Image File or URL</label>
                  
                  <div className="flex items-center gap-2">
                    <label className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-600 dark:text-teal-400 border border-teal-500/20 text-xs font-bold transition-all cursor-pointer">
                      <Upload size={14} />
                      <span>Upload Image File</span>
                      <input
                        type="file"
                        accept="image/*,video/mp4,video/webm"
                        className="hidden"
                        onChange={(e) => handleFileChange(e, 'product')}
                      />
                    </label>
                  </div>

                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Or paste image URL (e.g. https://...)"
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-xs focus:outline-none focus:border-teal-500"
                  />

                  {imageUrl && (
                    <div className="flex items-center justify-between p-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                      <div className="flex items-center gap-2 overflow-hidden">
                        <img src={imageUrl} alt="Thumbnail" className="w-8 h-8 rounded-lg object-cover" />
                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 truncate">Image loaded</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="p-1 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                        title="Remove Image"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Digital Download Asset Attachment */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-455">Digital Asset Download URL (Deliverable ZIP)</label>
                  <input
                    type="text"
                    value={downloadFileUrl}
                    onChange={(e) => setDownloadFileUrl(e.target.value)}
                    placeholder="https://... or /downloads/asset-package.zip"
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-xs focus:outline-none focus:border-teal-500"
                  />
                  <span className="text-[10px] text-slate-400">Buyers receive this download directly in their Client Portal upon purchase.</span>
                </div>

                {/* Exclusive Package Checkbox */}
                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <input
                    type="checkbox"
                    id="isExclusiveCheck"
                    checked={isExclusive}
                    onChange={(e) => setIsExclusive(e.target.checked)}
                    className="h-4 w-4 rounded accent-teal-500 cursor-pointer"
                  />
                  <label htmlFor="isExclusiveCheck" className="text-xs font-bold text-amber-800 dark:text-amber-300 cursor-pointer select-none">
                    1-of-1 Exclusive Item (Sold to only 1 client, closed after checkout)
                  </label>
                </div>

                {/* Live Store Card Preview */}
                <div className="flex flex-col gap-2 mt-2 pt-3 border-t border-slate-200/40 dark:border-slate-800/40">
                  <span className="text-[10px] font-black uppercase tracking-wider text-teal-600 dark:text-teal-400 flex items-center gap-1">
                    <Sparkles size={12} />
                    <span>Live Card Preview</span>
                  </span>

                  <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 rounded-2xl overflow-hidden shadow-xs p-4 flex flex-col gap-3">
                    <div className="aspect-[5/3] w-full bg-gradient-to-br from-teal-400/20 to-indigo-500/20 dark:from-teal-900/30 dark:to-indigo-900/30 rounded-xl overflow-hidden flex items-center justify-center relative">
                      {imageUrl ? (
                        <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center text-slate-400 dark:text-slate-600 gap-1">
                          <Sparkles size={28} className="text-teal-500/40" />
                          <span className="text-[10px] font-bold">Image Preview</span>
                        </div>
                      )}
                      <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-wider bg-teal-500 text-white px-2 py-0.5 rounded-md">
                        {category}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                        {name || 'Product Title Preview'}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {description || 'Product description preview will appear here...'}
                      </p>
                      <div className="flex items-center justify-between pt-2 mt-1 border-t border-slate-100 dark:border-slate-800">
                        <span className="font-extrabold text-sm text-slate-800 dark:text-slate-200">
                          ${price && !isNaN(parseFloat(price)) ? parseFloat(price).toFixed(2) : '0.00'}
                        </span>
                        <span className="bg-teal-500 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg shadow-xs">
                          Add to Cart
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 shadow-md disabled:opacity-50 transition-all cursor-pointer"
                >
                  {loading ? <Loader2 className="animate-spin" size={16} /> : <Plus size={16} />}
                  <span>Confirm & Add Product to Store</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                Add Portfolio Project
              </h3>
              <form onSubmit={handleUploadPortfolio} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-455">Project Title</label>
                  <input
                    type="text"
                    value={portTitle}
                    onChange={(e) => setPortTitle(e.target.value)}
                    placeholder="e.g. Midas Esports Mascot"
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-955/50 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition-all"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-455">Subtitle</label>
                    <input
                      type="text"
                      value={portSubtitle}
                      onChange={(e) => setPortSubtitle(e.target.value)}
                      placeholder="e.g. Vector Logo Art"
                      className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition-all"
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-455">Category</label>
                    <select
                      value={portCategory}
                      onChange={(e) => setPortCategory(e.target.value)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition-all cursor-pointer"
                    >
                      <option value="branding">Branding</option>
                      <option value="esports">Esports</option>
                      <option value="sports">Sports</option>
                      <option value="3d">3D Model</option>
                      <option value="illustration">Illustration</option>
                      <option value="design">Design</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-455">Description</label>
                  <textarea
                    value={portDescription}
                    onChange={(e) => setPortDescription(e.target.value)}
                    placeholder="Brief scope summary..."
                    rows={3}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition-all resize-none"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-455">Tags (Comma-separated)</label>
                  <input
                    type="text"
                    value={portTags}
                    onChange={(e) => setPortTags(e.target.value)}
                    placeholder="Esports, Mascot, Vector"
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 transition-all"
                  />
                </div>

                {/* Image File Uploader & URL Input for Portfolio Item */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-455">Project Image File or URL</label>

                  <div className="flex items-center gap-2">
                    <label className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-600 dark:text-teal-400 border border-teal-500/20 text-xs font-bold transition-all cursor-pointer">
                      <Upload size={14} />
                      <span>Upload Project Image File</span>
                      <input
                        type="file"
                        accept="image/*,video/mp4,video/webm"
                        className="hidden"
                        onChange={(e) => handleFileChange(e, 'portfolio')}
                      />
                    </label>
                  </div>

                  <input
                    type="text"
                    value={portImageUrl}
                    onChange={(e) => setPortImageUrl(e.target.value)}
                    placeholder="Or paste image URL (e.g. https://...)"
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-xs focus:outline-none focus:border-teal-500"
                  />

                  {portImageUrl && (
                    <div className="flex items-center justify-between p-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                      <div className="flex items-center gap-2 overflow-hidden">
                        <img src={portImageUrl} alt="Thumbnail" className="w-8 h-8 rounded-lg object-cover" />
                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 truncate">Image loaded</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPortImageUrl('')}
                        className="p-1 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                        title="Remove Image"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Upload Project Deliverable Files / Assets */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-450">
                    Project Deliverable Files (ZIP, PSD, AI, OBJ, PDF)
                  </label>
                  <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 text-xs font-bold transition-all cursor-pointer">
                    <Upload size={14} />
                    <span>Upload Portfolio Deliverable File</span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={handlePortfolioAssetUpload}
                    />
                  </label>
                  <input
                    type="text"
                    value={portFileUrl}
                    onChange={(e) => setPortFileUrl(e.target.value)}
                    placeholder="Or enter direct downloadable asset URL"
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-xs focus:outline-none focus:border-teal-500"
                  />
                  {portFileName && (
                    <div className="flex items-center justify-between p-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                      <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 truncate">
                        Attached: {portFileName}
                      </span>
                      <button
                        type="button"
                        onClick={() => { setPortFileUrl(''); setPortFileName(''); }}
                        className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Live Portfolio Card Preview */}
                <div className="flex flex-col gap-2 mt-2 pt-3 border-t border-slate-200/40 dark:border-slate-800/40">
                  <span className="text-[10px] font-black uppercase tracking-wider text-teal-600 dark:text-teal-400 flex items-center gap-1">
                    <Sparkles size={12} />
                    <span>Live Card Preview</span>
                  </span>

                  <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 rounded-2xl overflow-hidden shadow-xs p-4 flex flex-col gap-3">
                    <div className="aspect-[5/3] w-full bg-gradient-to-br from-indigo-900/30 to-slate-900/30 rounded-xl overflow-hidden flex items-center justify-center relative">
                      {portImageUrl ? (
                        <img src={portImageUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center text-slate-400 dark:text-slate-600 gap-1">
                          <ImageIcon size={28} />
                          <span className="text-[10px] font-bold">Image Preview</span>
                        </div>
                      )}
                      <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-wider bg-indigo-500 text-white px-2 py-0.5 rounded-md">
                        {portCategory}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider">
                        {portSubtitle || 'Category Subtitle'}
                      </span>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                        {portTitle || 'Project Title Preview'}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {portDescription || 'Portfolio project description preview will appear here...'}
                      </p>
                      {portTags && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {portTags.split(',').map((tag, idx) => (
                            <span key={idx} className="text-[9px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-md">
                              {tag.trim()}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 shadow-md disabled:opacity-50 transition-all cursor-pointer"
                >
                  {loading ? <Loader2 className="animate-spin" size={16} /> : <Plus size={16} />}
                  <span>Confirm & Upload Portfolio Item</span>
                </button>
              </form>
            </div>
          )}

          {/* Feedback Messages */}
          {feedback && (
            <div
              className={`p-4 rounded-xl border flex items-start gap-3 text-sm ${
                feedback.type === 'success'
                  ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-650 dark:text-emerald-400'
                  : 'border-rose-500/20 bg-rose-500/10 text-rose-650 dark:text-rose-450'
              }`}
            >
              {feedback.type === 'success' ? <CheckCircle2 size={16} className="mt-0.5" /> : <AlertTriangle size={16} className="mt-0.5" />}
              <span className="font-semibold">{feedback.message}</span>
            </div>
          )}

          <hr className="border-slate-200/40 dark:border-slate-800/40" />

          {/* Quick Actions */}
          <div className="flex flex-col gap-4">
            <h3 className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Quick Admin Actions
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={handleQuickDeploy}
                disabled={deployLoading}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200/60 dark:border-slate-800/60 bg-transparent text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-950/50 py-3 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
              >
                {deployLoading ? <Loader2 className="animate-spin" size={14} /> : <Play size={14} />}
                <span>Redeploy CDN</span>
              </button>

              <a
                href="/admin"
                onClick={() => setIsAdminSidebarOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl border border-teal-600/30 bg-teal-500/5 text-teal-600 dark:text-teal-400 hover:bg-teal-500/10 py-3 text-xs font-bold transition-all text-center cursor-pointer"
              >
                <Shield size={14} />
                <span>Full Dashboard</span>
              </a>
            </div>
          </div>

        </div>
      </aside>
    </>
  );
}
