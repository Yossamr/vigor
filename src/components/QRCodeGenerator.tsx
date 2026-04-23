import React, { useState, useRef } from 'react';
import Barcode from 'react-barcode';
import { GlassCard } from './ui/GlassCard';
import { Download, Barcode as BarcodeIcon, Settings2, CheckCircle2, X, AlertCircle } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

const toEnglishDigits = (str: string) => {
  const arabicNumbers = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return str.replace(/[٠-٩]/g, w => arabicNumbers.indexOf(w).toString());
};

export function QRCodeGenerator() {
  const [batchSize, setBatchSize] = useState<number>(30);
  const lastSequence = useAppStore(state => state.barcodeSequence);
  const barcodePrefix = useAppStore(state => state.barcodePrefix) || 'GYM-';
  const updateSequence = useAppStore(state => state.updateBarcodeSequence);
  const updatePrefix = useAppStore(state => state.updateBarcodePrefix);
  const changeCount = useAppStore(state => state.barcodeSequenceChangeCount);
  const incrementChangeCount = useAppStore(state => state.incrementBarcodeSequenceChangeCount);
  
  const [generatedCodes, setGeneratedCodes] = useState<string[]>([]);
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [newPrefixBuffer, setNewPrefixBuffer] = useState<string>('');
  const [newSequenceBuffer, setNewSequenceBuffer] = useState<string>('');
  const [passwordBuffer, setPasswordBuffer] = useState<string>('');
  const [settingsError, setSettingsError] = useState<string>('');
  
  const PASSWORDS = ['5276', '52769', '527694', '5276943', '52769438', '527694381'];
  
  const qrGridRef = useRef<HTMLDivElement>(null);
  
  const handleOpenSettings = () => {
    setNewPrefixBuffer(barcodePrefix);
    setNewSequenceBuffer(lastSequence.toString());
    setPasswordBuffer('');
    setSettingsError('');
    setIsSettingsOpen(true);
  };

  const handleSaveSettings = () => {
    setSettingsError('');
    const newSeq = parseInt(toEnglishDigits(newSequenceBuffer));
    const newPre = newPrefixBuffer.trim() === '' ? 'GYM-' : newPrefixBuffer.trim().toUpperCase();
    
    if (isNaN(newSeq) || newSeq < 0) {
      setSettingsError('يرجى إدخال رقم صحيح للمعرف.');
      return;
    }

    if (changeCount === 0) {
       // Free change
       updateSequence(newSeq);
       if(updatePrefix) updatePrefix(newPre);
       incrementChangeCount();
       setIsSettingsOpen(false);
       return;
    }

    if (changeCount > PASSWORDS.length) {
       setSettingsError('لقد استنفذت الحد الأقصى لتغيير المعرف. يجب التواصل مع الإدارة.');
       return;
    }

    const expectedPassword = PASSWORDS[changeCount - 1];
    if (passwordBuffer !== expectedPassword) {
       setSettingsError('رمز التأكيد غير صحيح.');
       return;
    }

    // Success
    updateSequence(newSeq);
    if(updatePrefix) updatePrefix(newPre);
    incrementChangeCount();
    setIsSettingsOpen(false);
  };

  const handleGenerate = () => {
    if (batchSize <= 0) return;
    const codes = [];
    for (let i = 1; i <= batchSize; i++) {
      codes.push(`${barcodePrefix}${lastSequence + i}`);
    }
    setGeneratedCodes(codes);
  };

  const handleDownload = () => {
    if (!qrGridRef.current) return;
    
    // Get the Barcode grid HTML
    const svgHTML = qrGridRef.current.innerHTML;
    
    // Construct a standalone printable HTML file
    const htmlContent = `
      <!DOCTYPE html>
      <html lang="en" dir="ltr">
      <head>
        <meta charset="UTF-8">
        <title>VIGOR GYM Member Cards</title>
        <style>
          @page { size: A4; margin: 0; }
          body { 
            font-family: Arial, sans-serif; 
            padding: 10mm; 
            background: white; 
            color: black; 
            margin: 0;
            -webkit-print-color-adjust: exact;
          }
          .header { 
            margin-bottom: 10mm; 
            border-bottom: 2px solid black; 
            padding-bottom: 5mm; 
            display: flex; 
            justify-content: space-between; 
            align-items: flex-end; 
          }
          .header h1 { margin: 0; font-size: 24pt; font-weight: bold; letter-spacing: -0.5px; }
          .header p { margin: 0; font-size: 14pt; font-weight: bold; }
          
          /* Grid layout */
          .qr-grid { 
            display: grid; 
            grid-template-columns: repeat(3, 1fr); 
            gap: 15mm 10mm; 
          }
          .qr-item { 
            display: flex; 
            flex-direction: column; 
            align-items: center; 
            justify-content: center; 
            text-align: center; 
            page-break-inside: avoid; 
            border: 1px dashed #ccc; 
            padding: 8mm 4mm; 
            border-radius: 8px;
          }
          .qr-item svg {
            width: 100%;
            height: auto;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>VIGOR GYM Member Cards</h1>
          <p>Batch: ${barcodePrefix}${lastSequence + 1} to ${barcodePrefix}${lastSequence + batchSize}</p>
        </div>
        <div class="qr-grid">
          ${svgHTML}
        </div>
        <script>
          window.onload = () => {
            setTimeout(() => {
              window.print();
            }, 500);
          }
        </script>
      </body>
      </html>
    `;

    try {
      // Create a Blob with the HTML content
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      
      // Create a hidden download link
      const link = document.createElement('a');
      link.href = url;
      link.download = `VIGOR-GYM-CARDS-${lastSequence + 1}-to-${lastSequence + batchSize}.html`;
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      // Simulate Database sequence update
      setTimeout(() => {
        updateSequence(lastSequence + batchSize);
        setGeneratedCodes([]); 
        setBatchSize(0);
      }, 1000);
    } catch (e) {
      console.error("Download failed", e);
      alert("حدث خطأ أثناء تحميل الملف. برجاء المحاولة مرة أخرى.");
    }
  };

  return (
    <>
      <GlassCard className="flex flex-col h-full bg-gradient-to-br from-white/5 to-[#b4ff00]/5 border-[#b4ff00]/20">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BarcodeIcon className="w-5 h-5 text-[#b4ff00]" /> 
              مولد باركود العضوية
            </h3>
            <p className="text-xs text-gray-400 mt-1 font-bold">إصدار بطاقات تسلسلية جديدة فارغة</p>
          </div>
          <button 
            onClick={handleOpenSettings}
            className="p-2 bg-black/30 hover:bg-white/10 rounded-xl border border-white/5 hover:border-white/20 transition-all cursor-pointer"
            title="تعديل المعرف التسلسلي"
          >
            <Settings2 className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="flex-1 flex flex-col justify-center space-y-6">
          <div className="grid grid-cols-2 gap-4">
            {/* Current Sequence Display */}
            <div className="bg-black/40 rounded-xl p-4 border border-white/5 text-right flex flex-col justify-center transition-all">
              <p className="text-[10px] uppercase tracking-widest text-gray-500 mb-1 font-bold">آخر معرف تم طباعته</p>
              <p className="text-xl font-mono font-bold text-white" dir="ltr">{barcodePrefix}{lastSequence}</p>
            </div>
            
            {/* Batch Size Input */}
            <div className="bg-black/40 rounded-xl p-4 border border-white/5 relative focus-within:border-[#b4ff00]/50 transition-colors text-right">
              <label className="text-[10px] uppercase tracking-widest text-gray-500 mb-1 block font-bold">عدد البطاقات بالدفعة</label>
              <input 
                type="text"
                value={batchSize || ''}
                onChange={(e) => {
                  const val = toEnglishDigits(e.target.value);
                  const num = parseInt(val);
                  if (!isNaN(num) && num >= 0 && num <= 500) {
                    setBatchSize(num);
                  } else if (e.target.value === '') {
                    setBatchSize(0);
                  }
                }}
                className="w-full bg-transparent text-xl font-bold text-[#b4ff00] outline-none text-left"
                dir="ltr"
              />
            </div>
          </div>

          <button 
            onClick={handleGenerate}
            disabled={batchSize <= 0}
            className="w-full py-4 bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-xl font-bold uppercase tracking-widest text-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border-dashed"
          >
            تجهيز الدفعة للطباعة
          </button>

          {generatedCodes.length > 0 && (
            <div className="bg-[#b4ff00]/10 border border-[#b4ff00]/30 rounded-xl p-4 flex flex-col gap-4">
              <div className="flex items-center gap-3 text-right">
                <CheckCircle2 className="w-6 h-6 text-[#b4ff00]" />
                <div className="flex-1">
                    <p className="text-sm font-bold text-white">تم الإنشاء وجاهز للتحميل</p>
                    <p className="text-xs text-[#b4ff00] font-mono text-left w-full mt-1" dir="ltr">{barcodePrefix}{lastSequence + 1} - {barcodePrefix}{lastSequence + batchSize}</p>
                </div>
              </div>
              
              <button 
                onClick={handleDownload}
                className="w-full py-3 bg-[#b4ff00] hover:bg-[#c9ff33] text-black rounded-lg font-bold flex items-center justify-center gap-2 uppercase tracking-wide text-xs transition-colors shadow-[0_0_15px_rgba(180,255,0,0.3)] cursor-pointer"
              >
                <Download className="w-4 h-4" /> تنزيل ملف البطاقات وطباعته
              </button>
            </div>
          )}
        </div>
      </GlassCard>

      <>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4">
            <div className="w-full max-w-sm bg-[#111] border border-white/10 rounded-2xl p-6 shadow-2xl relative">
              <button 
                onClick={() => setIsSettingsOpen(false)}
                className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-col items-center mb-6">
                <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-full flex items-center justify-center mb-3">
                  <Settings2 className="w-6 h-6 text-[#b4ff00]" />
                </div>
                <h3 className="text-lg font-bold text-white">إعدادات المعرف التسلسلي</h3>
                <p className="text-xs text-gray-400 mt-1 text-center">
                  التغيير متاح مجاناً لأول مرة فقط.<br/>
                  التبديلات القادمة تتطلب رمز الحماية.
                </p>
              </div>

              {settingsError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl flex items-start gap-2 mb-4">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="text-xs font-bold">{settingsError}</p>
                </div>
              )}

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block font-bold">المقطع النصي (مثال: GYM-)</label>
                    <input 
                      type="text" 
                      dir="ltr"
                      value={newPrefixBuffer}
                      onChange={e => setNewPrefixBuffer(e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white font-mono focus:border-[#b4ff00]/50 outline-none text-left"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block font-bold">الرقم التسلسلي</label>
                    <input 
                      type="text" 
                      dir="ltr"
                      value={newSequenceBuffer}
                      onChange={e => setNewSequenceBuffer(e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white font-mono focus:border-[#b4ff00]/50 outline-none text-left"
                    />
                  </div>
                </div>

                {changeCount > 0 && changeCount <= PASSWORDS.length && (
                  <div>
                    <label className="text-xs text-[#b4ff00] mb-1.5 block font-bold">رمز الحماية للمحاولة رقم {changeCount + 1}</label>
                    <input 
                      type="password" 
                      dir="ltr"
                      value={passwordBuffer}
                      onChange={e => setPasswordBuffer(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-black/50 border border-[#b4ff00]/30 rounded-xl px-4 py-3 text-white font-mono focus:border-[#b4ff00] outline-none text-left"
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-6 border-t border-white/10 pt-6">
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold transition-colors cursor-pointer text-xs"
                >
                  إلغاء
                </button>
                <button 
                  onClick={handleSaveSettings}
                  className="flex-1 py-3 bg-[#b4ff00] hover:bg-[#c9ff33] text-black rounded-xl font-bold transition-colors cursor-pointer text-xs"
                >
                  حفظ التعديلات
                </button>
              </div>
            </div>
          </div>
        )}
      </>
      
      {/* Hidden area to render Barcodes so we can extract their SVG markup for the download file */}
      <div className="hidden">
        <div ref={qrGridRef}>
          {generatedCodes.map((code) => (
            <div key={code} className="qr-item">
              <Barcode 
                value={code} 
                width={2} 
                height={60} 
                fontSize={16} 
                margin={10} 
                background="transparent"
                displayValue={true} 
              />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
