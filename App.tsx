
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Plus, Search, FileText, Settings, Archive, CheckCircle, Clock, Trash2, Printer, Download, Eye, ChevronRight, Menu, X, Filter, ShieldCheck, Camera, Image as ImageIcon } from 'lucide-react';
import { PVStatus, ProcesVerbal, PVItem, Party } from './types';
import { APP_CONFIG, PV_TYPES } from './constants';
import StatusBadge from './components/StatusBadge';
import SignaturePad from './components/SignaturePad';
import { exportToPDF } from './services/pdfService';

/**
 * Utility to compress and resize images for mobile performance.
 * This is crucial for iOS/Android to prevent localStorage quota errors.
 */
const compressImage = (base64: string, maxWidth = 800, quality = 0.6): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = base64;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = (maxWidth / width) * height;
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject('Could not get canvas context');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject('Image load error');
  });
};

const App: React.FC = () => {
  const [pvs, setPvs] = useState<ProcesVerbal[]>([]);
  const [view, setView] = useState<'list' | 'create' | 'view'>('list');
  const [selectedPV, setSelectedPV] = useState<ProcesVerbal | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<PVStatus | 'All'>('All');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Load initial data
  useEffect(() => {
    try {
      const saved = localStorage.getItem(APP_CONFIG.STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setPvs(parsed);
      }
    } catch (e) {
      console.error("Storage load error:", e);
    }
  }, []);

  // Sync data to localStorage
  useEffect(() => {
    try {
      if (pvs.length > 0) {
        localStorage.setItem(APP_CONFIG.STORAGE_KEY, JSON.stringify(pvs));
      }
    } catch (e) {
      if (e instanceof Error && e.name === 'QuotaExceededError') {
        alert("Memoria locală este plină. Te rugăm să ștergi procese-verbale vechi sau să reduci numărul de fotografii.");
      }
    }
  }, [pvs]);

  const filteredPVs = useMemo(() => {
    return pvs.filter(pv => {
      const matchesSearch = 
        (pv.number?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (pv.receiver?.name?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (pv.sender?.name?.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesStatus = filterStatus === 'All' || pv.status === filterStatus;
      return matchesSearch && matchesStatus;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [pvs, searchQuery, filterStatus]);

  const handleCreatePV = useCallback((newPV: ProcesVerbal) => {
    setPvs(prev => [newPV, ...prev]);
    setView('list');
  }, []);

  const getNextNumber = () => {
    const currentYear = new Date().getFullYear();
    const currentYearPVs = pvs.filter(pv => pv.number && pv.number.endsWith(`/${currentYear}`));
    let maxCounter = 0;
    currentYearPVs.forEach(pv => {
      const parts = pv.number.split('/');
      const counter = parseInt(parts[0]);
      if (!isNaN(counter) && counter > maxCounter) maxCounter = counter;
    });
    return `${maxCounter + 1}/${currentYear}`;
  };

  const handleSign = (id: string, partyType: 'sender' | 'receiver', signature: string) => {
    setPvs(prev => prev.map(p => {
      if (p.id === id) {
        const updatedSignatures = { ...p.signatures, [partyType]: signature };
        const allSigned = updatedSignatures.sender && updatedSignatures.receiver;
        return { 
          ...p, 
          signatures: updatedSignatures,
          status: allSigned ? PVStatus.SIGNED : p.status,
          audit: [...p.audit, { 
            action: `Semnat de către ${partyType === 'sender' ? 'Predator' : 'Primitor'}`,
            timestamp: new Date().toISOString(),
            user: 'Utilizator'
          }]
        };
      }
      return p;
    }));
  };

  const Sidebar = () => (
    <div className={`fixed inset-y-0 left-0 transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 md:static md:inset-0 z-50 w-64 bg-slate-900 text-slate-300 transition-transform duration-300 ease-in-out flex flex-col shadow-2xl`}>
      <div className="p-6 flex items-center gap-3 border-b border-slate-800">
        <div className="bg-amber-500 p-2 rounded-lg text-slate-900">
          <FileText size={24} />
        </div>
        <h1 className="text-xl font-bold text-white tracking-tight">E-PV Pro</h1>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        <button onClick={() => { setView('list'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${view === 'list' ? 'bg-slate-800 text-amber-400' : 'hover:bg-slate-800'}`}>
          <Clock size={20} /><span>Registru PV</span>
        </button>
        <button onClick={() => { setView('create'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${view === 'create' ? 'bg-slate-800 text-amber-400' : 'hover:bg-slate-800'}`}>
          <Plus size={20} /><span>Creează Nou</span>
        </button>
      </nav>
      <div className="p-4 border-t border-slate-800 text-[10px] text-slate-500 font-bold uppercase tracking-widest text-center">
        Highlight Agency v1.0
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 font-sans">
      <Sidebar />
      <div className="md:hidden bg-slate-900 text-white p-4 flex justify-between items-center sticky top-0 z-40">
        <div className="flex items-center gap-2 font-bold"><FileText size={20} className="text-amber-500" /> E-PV Pro</div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}><Menu size={24} /></button>
      </div>

      <main className="flex-1 overflow-auto p-4 md:p-8 scroll-smooth antialiased">
        {view === 'list' && (
          <div className="max-w-6xl mx-auto space-y-6">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight underline decoration-amber-500 decoration-8 underline-offset-[-2px]">REGISTRU LEGAL</h2>
                <p className="text-slate-500">Monitorizare procese-verbale și conformitate Highlight</p>
              </div>
              <button onClick={() => setView('create')} className="flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-900 px-8 py-3 rounded-2xl font-black shadow-xl transition-all transform hover:scale-105 active:scale-95">
                <Plus size={20} /><span>NOU PV</span>
              </button>
            </header>

            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input type="text" placeholder="Caută după nr. sau partener..." className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              </div>
            </div>

            <div className="grid gap-4">
              {filteredPVs.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200 text-slate-400">
                  <FileText size={48} className="mx-auto mb-4 opacity-20" />
                  <p className="font-bold">Nu există procese-verbale în registru.</p>
                </div>
              ) : filteredPVs.map(pv => (
                <div key={pv.id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-amber-400 hover:shadow-md transition-all">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-slate-100 rounded-2xl text-slate-900"><FileText size={24} /></div>
                    <div>
                      <div className="flex items-center gap-2"><span className="font-bold text-lg">PV #{pv.number}</span><StatusBadge status={pv.status} /></div>
                      <div className="text-sm text-slate-600 mt-1">
                        <span className="marker-highlight font-bold">Predator:</span> {pv.sender?.name || '(Nespecificat)'} <span className="mx-2 text-slate-300">|</span> <span className="marker-highlight font-bold">Primitor:</span> {pv.receiver?.name || '(Nespecificat)'}
                      </div>
                      <div className="text-xs text-slate-400 mt-2 flex items-center gap-1 font-medium"><Clock size={12} /> {new Date(pv.date).toLocaleDateString('ro-RO')}</div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => { setSelectedPV(pv); setView('view'); }} className="p-3 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"><Eye size={20} /></button>
                    <button onClick={() => exportToPDF(pv)} className="p-3 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"><Download size={20} /></button>
                    <button onClick={() => { if(confirm('Sigur dorești ștergerea acestui document?')) setPvs(prev => prev.filter(p => p.id !== pv.id)) }} className="p-3 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"><Trash2 size={20} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'create' && <PVEditor onSave={handleCreatePV} onCancel={() => setView('list')} initialNumber={getNextNumber()} />}
        {view === 'view' && selectedPV && (
          <PVDetails 
            pv={selectedPV} 
            onBack={() => setView('list')} 
            onSign={handleSign} 
            onFinalize={(id: string) => setPvs(prev => prev.map(p => p.id === id ? {...p, status: PVStatus.FINAL} : p))} 
          />
        )}
      </main>
    </div>
  );
};

const PVEditor: React.FC<{onSave: (pv: ProcesVerbal) => void, onCancel: () => void, initialNumber: string}> = ({onSave, onCancel, initialNumber}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    number: initialNumber, date: new Date().toISOString().split('T')[0], type: PV_TYPES[0],
    sName: 'Highlight Agency SRL', sCIF: 'RO24506936', sReg: '', sRep: '',
    rName: '', rCIF: '', rReg: '', rRep: ''
  });
  const [items, setItems] = useState<PVItem[]>([{ id: '1', description: '', quantity: 1, unit: 'buc', condition: 'Bună', observations: '' }]);
  const [images, setImages] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      setIsProcessing(true);
      const newImages: string[] = [];
      const fileArray = Array.from(files) as File[];
      
      for (const file of fileArray) {
        try {
          const base64 = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          });
          const compressed = await compressImage(base64);
          newImages.push(compressed);
        } catch (err) {
          console.error("Compression error:", err);
        }
      }
      setImages(prev => [...prev, ...newImages].slice(0, 10)); // Limit to 10
      setIsProcessing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      id: Date.now().toString(), number: formData.number, date: formData.date, type: formData.type,
      sender: { name: formData.sName, identity: formData.sCIF, regCom: formData.sReg, representative: formData.sRep, role: 'Predator' },
      receiver: { name: formData.rName, identity: formData.rCIF, regCom: formData.rReg, representative: formData.rRep, role: 'Primitor' },
      items, images, status: PVStatus.DRAFT, signatures: {}, audit: [{ action: 'Document creat', timestamp: new Date().toISOString(), user: 'Highlight User' }]
    });
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-5xl mx-auto space-y-8 pb-12">
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">NOU PROCES-VERBAL</h2>
          <p className="text-slate-500">Documentație Highlight Agency</p>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onCancel} className="px-6 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-xl transition-colors">ANULEAZĂ</button>
          <button type="submit" disabled={isProcessing} className={`bg-slate-900 text-white px-8 py-3 rounded-2xl font-black shadow-lg transform hover:scale-105 transition-all ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}>
            {isProcessing ? 'PROCESARE...' : 'SALVEAZĂ'}
          </button>
        </div>
      </header>

      <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm grid md:grid-cols-3 gap-6">
        <div><label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Număr PV</label><input className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20" value={formData.number} onChange={e => setFormData({...formData, number: e.target.value})} /></div>
        <div><label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Data Document</label><input type="date" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} /></div>
        <div><label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Tip Șablon</label><select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>{PV_TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
      </section>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h3 className="text-xl font-black marker-highlight inline-block">PREDATOR</h3>
          <div className="bg-white p-6 rounded-3xl border border-slate-200 space-y-4 shadow-sm">
            <input placeholder="Nume Companie" className="w-full p-3 border border-slate-100 rounded-xl bg-slate-50 font-bold" value={formData.sName} onChange={e => setFormData({...formData, sName: e.target.value})} />
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="CIF / CUI" className="w-full p-3 border border-slate-100 rounded-xl bg-slate-50" value={formData.sCIF} onChange={e => setFormData({...formData, sCIF: e.target.value})} />
              <input placeholder="Reg. Com." className="w-full p-3 border border-slate-100 rounded-xl bg-slate-50" value={formData.sReg} onChange={e => setFormData({...formData, sReg: e.target.value})} />
            </div>
            <input placeholder="Reprezentat prin" className="w-full p-3 border border-slate-100 rounded-xl bg-slate-50 italic" value={formData.sRep} onChange={e => setFormData({...formData, sRep: e.target.value})} />
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-xl font-black marker-highlight inline-block">PRIMITOR</h3>
          <div className="bg-white p-6 rounded-3xl border border-slate-200 space-y-4 shadow-sm">
            <input placeholder="Nume Companie / Client" className="w-full p-3 border border-slate-100 rounded-xl focus:border-amber-400" value={formData.rName} onChange={e => setFormData({...formData, rName: e.target.value})} />
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="CIF / CUI / CNP" className="w-full p-3 border border-slate-100 rounded-xl" value={formData.rCIF} onChange={e => setFormData({...formData, rCIF: e.target.value})} />
              <input placeholder="Reg. Com. (opțional)" className="w-full p-3 border border-slate-100 rounded-xl" value={formData.rReg} onChange={e => setFormData({...formData, rReg: e.target.value})} />
            </div>
            <input placeholder="Reprezentat prin" className="w-full p-3 border border-slate-100 rounded-xl" value={formData.rRep} onChange={e => setFormData({...formData, rRep: e.target.value})} />
          </div>
        </div>
      </div>

      <section className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex justify-between items-center mb-6"><h3 className="font-black text-lg">BUNURI ȘI OBIECTE</h3><button type="button" onClick={() => setItems([...items, {id: Date.now().toString(), description: '', quantity: 1, unit: 'buc', condition: 'Bună', observations: ''}])} className="text-xs font-black text-amber-600 tracking-widest hover:bg-amber-50 px-3 py-1 rounded-lg">+ ADAUGĂ RÂND</button></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b text-slate-400 text-[10px] font-black uppercase"><th className="p-3 text-left">Descriere Bun</th><th className="p-3 text-center w-24">Cantitate</th><th className="p-3 w-32">Stare</th><th></th></tr></thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id} className="border-b last:border-0 group">
                  <td className="p-3"><input className="w-full p-2 border-0 focus:bg-slate-50 rounded-xl" placeholder="Ex: Echipament video, mobilier..." value={item.description} onChange={e => setItems(items.map(i => i.id === item.id ? {...i, description: e.target.value} : i))} /></td>
                  <td className="p-3"><input type="number" className="w-full p-2 border-0 text-center font-bold" value={item.quantity} onChange={e => setItems(items.map(i => i.id === item.id ? {...i, quantity: parseInt(e.target.value) || 0} : i))} /></td>
                  <td className="p-3"><select className="w-full p-2 border-0 bg-transparent" value={item.condition} onChange={e => setItems(items.map(i => i.id === item.id ? {...i, condition: e.target.value} : i))}><option value="Nou">Nou</option><option value="Bună">Bună</option><option value="Uzată">Uzată</option><option value="Defect">Defect</option></select></td>
                  <td className="p-3 text-right"><button type="button" onClick={() => setItems(items.filter(i => i.id !== item.id))}><Trash2 size={16} className="text-slate-300 hover:text-red-500" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex justify-between items-center mb-6"><h3 className="font-black text-lg">ANEXĂ FOTO</h3><p className="text-xs text-slate-400">Imagini justificative ({images.length}/10)</p></div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {images.map((img, idx) => (
            <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden border bg-slate-100">
              <img src={img} className="w-full h-full object-cover" loading="lazy" />
              <button type="button" onClick={() => setImages(images.filter((_, i) => i !== idx))} className="absolute top-1 right-1 bg-black/50 p-1 rounded-lg text-white backdrop-blur-sm"><X size={14} /></button>
            </div>
          ))}
          {images.length < 10 && (
            <button type="button" onClick={() => fileInputRef.current?.click()} className="aspect-square rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 hover:border-amber-400 hover:text-amber-500 transition-all gap-2 bg-slate-50">
              <Camera size={24} />
              <span className="text-[10px] font-black uppercase">ADĂUGĂ FOTO</span>
            </button>
          )}
          <input type="file" accept="image/*" multiple hidden ref={fileInputRef} onChange={handleImageUpload} />
        </div>
      </section>
    </form>
  );
};

const PVDetails: React.FC<{pv: ProcesVerbal, onBack: () => void, onSign: (id: string, partyType: 'sender' | 'receiver', signature: string) => void, onFinalize: (id: string) => void}> = ({pv, onBack, onSign, onFinalize}) => {
  const [activeSigner, setActiveSigner] = useState<'sender' | 'receiver' | null>(null);
  const isLocked = pv.status === PVStatus.FINAL;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <header className="flex justify-between items-center">
        <button onClick={onBack} className="flex items-center gap-2 text-slate-500 font-black tracking-tighter hover:text-slate-900 transition-colors"><ChevronRight className="rotate-180" /> ÎNAPOI LA REGISTRU</button>
        <div className="flex gap-2">
          <button onClick={() => exportToPDF(pv)} className="bg-white border p-3 rounded-2xl shadow-sm hover:bg-slate-50 transition-colors"><Download size={20} /></button>
          {!isLocked && pv.status === PVStatus.SIGNED && <button onClick={() => onFinalize(pv.id)} className="bg-green-600 text-white px-6 py-3 rounded-2xl font-black shadow-lg">FINALIZEAZĂ PV</button>}
        </div>
      </header>

      <div className="bg-white p-8 md:p-12 rounded-[2.5rem] border border-slate-200 shadow-2xl space-y-10 relative overflow-hidden">
        {/* Background Logo Watermark */}
        <div className="pv-watermark">HIGHLIGHT</div>
        
        {isLocked && <div className="absolute top-8 right-[-40px] bg-red-100 text-red-600 px-12 py-1 rotate-45 font-black uppercase text-[10px] tracking-[0.2em] border-y border-red-200 opacity-50">FINALIZAT</div>}
        
        <div className="text-center relative z-10">
          <h1 className="text-3xl font-black tracking-tighter text-slate-900">PROCES-VERBAL DE PREDARE-PRIMIRE</h1>
          <p className="font-bold text-slate-400 mt-2">Document Nr. {pv.number} / Data {new Date(pv.date).toLocaleDateString('ro-RO')}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-12 py-8 border-y border-slate-100 relative z-10">
          <div><h4 className="marker-highlight font-black text-sm mb-3">PREDATOR</h4><p className="font-black text-xl text-slate-900">{pv.sender?.name || '(Nespecificat)'}</p><p className="text-sm font-bold text-slate-500 mt-1">{pv.sender?.identity || '-'} <span className="mx-2">|</span> {pv.sender?.regCom || 'Fără Reg. Com.'}</p></div>
          <div><h4 className="marker-highlight font-black text-sm mb-3">PRIMITOR</h4><p className="font-black text-xl text-slate-900">{pv.receiver?.name || '(Nespecificat)'}</p><p className="text-sm font-bold text-slate-500 mt-1">{pv.receiver?.identity || '-'} <span className="mx-2">|</span> {pv.receiver?.regCom || 'Fără Reg. Com.'}</p></div>
        </div>

        <div className="space-y-4 relative z-10">
          <h4 className="font-black text-slate-900 text-sm uppercase tracking-widest">Lista Bunuri</h4>
          <table className="w-full border-collapse border border-slate-100 rounded-2xl overflow-hidden bg-white/60 backdrop-blur-sm">
            <thead className="bg-slate-50/80"><tr><th className="border-b p-3 text-left text-[10px] font-black uppercase text-slate-400">Nr.</th><th className="border-b p-3 text-left text-[10px] font-black uppercase text-slate-400">Descriere Bun</th><th className="border-b p-3 text-center text-[10px] font-black uppercase text-slate-400">Stare</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{pv.items.map((item, idx) => (<tr key={item.id}><td className="p-3 text-center text-slate-400 font-bold">{idx + 1}</td><td className="p-3 font-bold text-slate-800">{item.description || 'Nespecificat'} ({item.quantity} {item.unit})</td><td className="p-3 text-center"><span className="px-3 py-1 bg-slate-100/80 rounded-full text-xs font-black">{item.condition}</span></td></tr>))}</tbody>
          </table>
        </div>

        {pv.images && pv.images.length > 0 && (
          <div className="space-y-4 relative z-10">
            <h4 className="font-black text-slate-900 text-sm uppercase tracking-widest">Anexa Foto</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {pv.images.map((img, idx) => (<img key={idx} src={img} className="rounded-2xl border aspect-square object-cover shadow-sm bg-slate-50" loading="lazy" alt={`Anexa ${idx + 1}`} />))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-12 pt-12 border-t border-slate-100 relative z-10">
          <div className="text-center">
            <p className="text-[10px] font-black text-slate-400 uppercase mb-4 tracking-widest">Semnătură PREDATOR</p>
            <div className="h-32 bg-slate-50/50 border-2 border-dashed rounded-3xl flex items-center justify-center cursor-pointer hover:border-amber-400 transition-all group backdrop-blur-sm" onClick={() => !isLocked && !pv.signatures.sender && setActiveSigner('sender')}>
              {pv.signatures.sender ? <img src={pv.signatures.sender} className="max-h-full mix-blend-multiply" alt="Semnatura Predator" /> : <span className="text-[10px] text-amber-600 font-black group-hover:scale-110 transition-transform">SEMNEAZĂ DOCUMENT</span>}
            </div>
            <p className="mt-2 text-xs font-bold text-slate-500 italic">{pv.sender?.representative || pv.sender?.name || '(Nespecificat)'}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] font-black text-slate-400 uppercase mb-4 tracking-widest">Semnătură PRIMITOR</p>
            <div className="h-32 bg-slate-50/50 border-2 border-dashed rounded-3xl flex items-center justify-center cursor-pointer hover:border-amber-400 transition-all group backdrop-blur-sm" onClick={() => !isLocked && !pv.signatures.receiver && setActiveSigner('receiver')}>
              {pv.signatures.receiver ? <img src={pv.signatures.receiver} className="max-h-full mix-blend-multiply" alt="Semnatura Primitor" /> : <span className="text-[10px] text-amber-600 font-black group-hover:scale-110 transition-transform">SEMNEAZĂ DOCUMENT</span>}
            </div>
            <p className="mt-2 text-xs font-bold text-slate-500 italic">{pv.receiver?.representative || pv.receiver?.name || '(Nespecificat)'}</p>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2 justify-center pt-8 relative z-10">
           <div className="flex items-center gap-2 text-[10px] text-slate-400 font-black uppercase tracking-[0.2em]"><ShieldCheck size={14} className="text-green-500" /> VALIDAT CONFORM LEGII 455/2001</div>
           <p className="text-[8px] text-slate-300 font-bold uppercase tracking-widest">Generat digital prin Highlight Agency Platform</p>
        </div>
      </div>

      {activeSigner && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-md transition-opacity">
          <div className="w-full max-w-md bg-white rounded-[2.5rem] p-8 shadow-2xl transform transition-transform animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-6"><h3 className="font-black text-xl tracking-tight">AUTENTIFICARE SEMNĂTURĂ</h3><button onClick={() => setActiveSigner(null)} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X /></button></div>
            <SignaturePad label={`Semnătură ${activeSigner === 'sender' ? 'Predator' : 'Primitor'}`} onSave={(sig) => { onSign(pv.id, activeSigner, sig); setActiveSigner(null); }} />
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
