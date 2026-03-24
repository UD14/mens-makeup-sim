"use client";

import { useState, useEffect, useRef } from "react";

type AnalysisResult = {
  skinTone: string;
  concerns: string[];
  eyebrowAdvice: string;
  recommendedItems: { name: string; type: string; reason: string }[];
  timestamp: number;
};

export default function MakeupPage() {
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [showSimulation, setShowSimulation] = useState(false);
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load history from Local Storage
  useEffect(() => {
    const saved = localStorage.getItem("makeup_analysis_history");
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }
  }, []);

  // Save history to Local Storage
  useEffect(() => {
    if (history.length > 0) {
      localStorage.setItem("makeup_analysis_history", JSON.stringify(history));
    }
  }, [history]);

  const [simulationStyle, setSimulationStyle] = useState({});

  useEffect(() => {
    if (showSimulation && result) {
      setSimulationStyle({
        filter: "brightness(1.04) contrast(1.02) saturate(1.1)",
        boxShadow: "inset 0 0 100px rgba(255,190,150,0.1)",
      });
    } else {
      setSimulationStyle({});
    }
  }, [showSimulation, result]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ae) => {
        setImage(ae.target?.result as string);
        setResult(null);
        setShowSimulation(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const startAnalysis = async () => {
    if (!image) return;
    setIsAnalyzing(true);
    
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Analysis failed");
      }

      const analysisRaw = await response.json();
      
      const newResult: AnalysisResult = {
        ...analysisRaw,
        timestamp: Date.now()
      };

      setResult(newResult);
      setHistory(prev => {
        const newHistory = [newResult, ...prev].slice(0, 10);
        return newHistory;
      });
    } catch (e) {
      console.error("Analysis error", e);
      alert(e instanceof Error ? e.message : "解析に失敗しました。APIキーを確認してください。");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-white selection:text-black">
      {/* Header */}
      <header className="fixed top-0 w-full p-6 flex justify-between items-center z-50 bg-black/50 backdrop-blur-md border-b border-white/10">
        <div className="text-xs tracking-widest text-white/40">ANTIGRAVITY PRESENTS</div>
        <h1 className="text-xl font-bold tracking-tighter">MEN'S MAKEUP SIM - BETA</h1>
        <div className="text-xs text-white/40">V1.0.0</div>
      </header>

      <main className="pt-32 pb-20 px-6 max-w-4xl mx-auto space-y-12">
        {/* Hero Section */}
        <section className="text-center space-y-4 animate-in">
          <h2 className="text-4xl md:text-6xl font-bold tracking-tight leading-none">
            未来の自分を、<br /><span className="text-white/20">今すぐプレビュー。</span>
          </h2>
          <p className="text-white/40 max-w-md mx-auto text-sm leading-relaxed">
            AIがあなたの顔を解析し、清潔感を引き出す「バレないメイク」を提案。
            シミュレーションで変化を体感しましょう。
          </p>
        </section>

        {/* Upload/Preview Area */}
        <section className="relative group animate-in" style={{ animationDelay: '0.2s' }}>
          <div className="aspect-[4/5] md:aspect-video rounded-2xl border-2 border-dashed border-white/10 bg-white/5 overflow-hidden flex items-center justify-center relative transition-all group-hover:border-white/20">
            {image ? (
              <div className="relative w-full h-full">
                <img 
                    src={image} 
                    className="w-full h-full object-cover transition-all duration-1000" 
                    style={simulationStyle}
                    alt="Profile" 
                />
                {showSimulation && (
                    <div className="absolute inset-0 bg-orange-200/5 mix-blend-soft-light pointer-events-none animate-pulse" />
                )}
                <div className="absolute bottom-4 left-4 right-4 flex gap-2">
                    <button 
                        onClick={() => setImage(null)}
                        className="flex-1 py-3 bg-black/60 backdrop-blur-md rounded-lg text-xs hover:bg-black/80 transition-all border border-white/10"
                    >
                        写真を撮り直す
                    </button>
                    {!result && (
                        <button 
                            onClick={startAnalysis}
                            disabled={isAnalyzing}
                            className="flex-[2] py-3 bg-white text-black rounded-lg font-bold text-xs hover:bg-white/90 transition-all disabled:opacity-50"
                        >
                            {isAnalyzing ? "解析中..." : "AI解析を開始"}
                        </button>
                    )}
                </div>
              </div>
            ) : (
                <div className="text-center space-y-4 cursor-pointer p-10" onClick={() => fileInputRef.current?.click()}>
                    <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                        <svg className="w-6 h-6 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                    </div>
                    <div>
                        <p className="text-sm font-bold">写真をアップロード</p>
                        <p className="text-[10px] text-white/20">またはドラッグ＆ドロップ</p>
                    </div>
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleImageUpload} 
                        className="hidden" 
                        accept="image/*" 
                    />
                </div>
            )}
          </div>
        </section>

        {/* Results Area */}
        {result && (
          <div className="grid md:grid-cols-2 gap-8 animate-in" style={{ animationDelay: '0.4s' }}>
            {/* Analysis Data */}
            <div className="space-y-8 bg-white/5 p-8 rounded-2xl border border-white/10">
              <div className="space-y-2">
                <h3 className="text-xs text-white/40 tracking-widest uppercase">Analysis Result</h3>
                <p className="text-2xl font-bold">{result.skinTone}</p>
              </div>

              <div className="space-y-4">
                <h4 className="text-xs font-bold border-b border-white/10 pb-2">気になるポイント</h4>
                <div className="flex flex-wrap gap-2">
                  {result.concerns.map(c => (
                    <span key={c} className="px-3 py-1 bg-white/10 rounded-full text-[10px]">{c}</span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                  <h4 className="text-xs font-bold border-b border-white/10 pb-2">眉のアドバイス</h4>
                  <p className="text-sm text-white/70 leading-relaxed italic">「{result.eyebrowAdvice}」</p>
              </div>
              
              <button 
                onClick={() => setShowSimulation(!showSimulation)}
                className={`w-full py-4 rounded-xl border transition-all font-bold ${showSimulation ? 'bg-white text-black border-white' : 'border-white/20 hover:border-white'}`}
              >
                {showSimulation ? "オリジナルを見る" : "シミュレーションを適用"}
              </button>
            </div>

            {/* Recommendations */}
            <div className="space-y-6">
                <h3 className="text-sm font-bold tracking-widest opacity-50 uppercase">Recommended Items</h3>
                <div className="space-y-4">
                  {result.recommendedItems.map((item, i) => (
                    <div key={i} className="p-4 bg-white/5 rounded-xl border border-white/5 hover:border-white/20 transition-all flex gap-4">
                        <div className="w-12 h-12 rounded bg-white/10 flex-shrink-0 flex items-center justify-center text-[10px] font-bold">
                            ITEM
                        </div>
                        <div className="space-y-1">
                            <p className="text-xs font-bold text-white/90">{item.name}</p>
                            <p className="text-[10px] text-white/40">{item.type} ・ {item.reason}</p>
                        </div>
                    </div>
                  ))}
                </div>
            </div>
          </div>
        )}

        {/* History Section */}
        {history.length > 0 && (
          <section className="pt-10 border-t border-white/5 animate-in" style={{ animationDelay: '0.6s' }}>
            <h3 className="text-[10px] tracking-[0.3em] text-white/20 mb-6 uppercase">History</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {history.map((h, i) => (
                <div key={i} className="bg-white/5 p-4 rounded-lg text-center space-y-2 hover:bg-white/10 transition-all cursor-pointer">
                  <div className="text-[10px] font-bold text-white/40">
                    {new Date(h.timestamp).toLocaleDateString()}
                  </div>
                  <div className="text-xs truncate">{h.skinTone}</div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="p-10 text-center opacity-20 text-[10px] tracking-widest">
        &copy; 2026 ANTIGRAVITY - ALL RIGHTS DISCARDED
      </footer>
    </div>
  );
}
