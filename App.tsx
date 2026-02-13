
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";

// --- 常數與設定 ---

interface Fortune {
  title: string;
  poem: string;
  interpretation: string;
  award: string;
  recommendation: string;
  code: string;
}

interface FortuneRecord extends Fortune {
  timestamp: number;
  rank: string;
}

enum GameState {
  START,
  ANIMATING,
  RESULT,
  ERROR
}

// 獎項配置與中獎機率區間 (加權)
const RANK_CONFIG: Record<string, { award: string; code: string; range: [number, number] }> = {
  "【大吉】": { award: "獲得 $168 護掌金", code: "MUZNY168", range: [0, 1] },      // 1%
  "【上吉】": { award: "獲得 $88 桃花金", code: "MUZNY088", range: [1, 6] },      // 5%
  "【上上】": { award: "獲得 $88 淨化金", code: "MUZNY88", range: [6, 15] },     // 9%
  "【中吉】": { award: "獲得 滿千折百 優惠券", code: "MUZNY100", range: [15, 40] }, // 25%
  "【吉】":   { award: "獲得 全館 95 折 平安券", code: "MUZNY95", range: [40, 100] }, // 60%
};

// --- 子組件 ---

const StartScreen: React.FC<{ onStart: () => void, hasDrawn: boolean }> = ({ onStart, hasDrawn }) => (
  <div className="flex flex-col items-center text-center p-8 bg-cream-bg rounded-3xl shadow-2xl border-4 border-newyear-red red-envelope-shadow">
    <div className="mb-4 text-newyear-red text-7xl animate-float">🐎</div>
    <h1 className="text-4xl font-black text-newyear-red mb-2 tracking-widest font-serif">
      新春求好籤
    </h1>
    <h2 className="text-xl font-bold text-newyear-gold mb-10 font-serif">
      AI 靈師為您開運
    </h2>
    
    <div className="relative mb-12">
      <div className="text-9xl filter drop-shadow-xl">🏮</div>
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-5xl mt-2">🧧</div>
    </div>

    <div className="mb-10">
      <p className="text-gray-700 leading-relaxed px-4 text-lg">
        馬年大吉大利，<br/>抽取最高 <span className="text-newyear-red font-bold text-2xl">$168</span> 開運金
      </p>
      <p className="text-red-500 text-xs mt-4 font-bold bg-red-50 py-2 px-4 rounded-full inline-block border border-red-100">
        ※ 靈籤誠心，每人限求一籤 ※
      </p>
    </div>

    <button 
      onClick={onStart}
      className={`w-full text-white font-black py-5 px-8 rounded-full text-xl shadow-xl transition-all transform hover:scale-105 border-b-8 active:border-b-0 active:translate-y-1 ${
        hasDrawn ? 'bg-newyear-gold border-yellow-800' : 'bg-newyear-red animate-pulse-slow border-red-900'
      }`}
    >
      {hasDrawn ? '查看我的靈籤' : '立即求籤'} <i className={`fas ${hasDrawn ? 'fa-eye' : 'fa-hand-sparkles'} ml-3`}></i>
    </button>
  </div>
);

const AnimationScreen: React.FC = () => {
  const [msgIndex, setMsgIndex] = useState(0);
  const messages = ["正在召喚 2026 神獸...", "讀取馬年星象氣運...", "靈師正在為您點亮明燈...", "感應寵物與主人的緣分..."];

  useEffect(() => {
    const timer = setInterval(() => setMsgIndex(prev => (prev + 1) % messages.length), 800);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center p-10 h-[500px]">
      <div className="text-center relative">
        <div className="relative w-64 h-80 flex flex-col items-center justify-center mb-12">
          <div className="absolute top-[-30px] left-1/2 text-8xl animate-hand-pick z-50 select-none">🤚</div>
          <div className="relative w-44 h-52 animate-shake">
            <div className="absolute -top-24 left-0 right-0 flex justify-center items-end space-x-[-10px] z-10">
              <div className="w-4 h-48 bg-yellow-300 border-2 border-amber-900 rounded-full animate-stick-rise relative z-20">
                <div className="absolute top-2 left-1/2 -translate-x-1/2 w-2 h-10 bg-red-600 rounded-sm"></div>
              </div>
            </div>
            <div className="absolute inset-0 bg-newyear-red border-4 border-newyear-gold rounded-b-3xl rounded-t-xl z-30 flex items-center justify-center shadow-2xl">
               <div className="w-24 h-24 border-2 border-newyear-gold rounded-full flex items-center justify-center bg-red-800">
                  <span className="text-newyear-gold font-black text-5xl font-serif">籤</span>
               </div>
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <h3 className="text-newyear-red text-2xl font-black tracking-[0.3em] font-serif">{messages[msgIndex]}</h3>
          <div className="flex justify-center space-x-1">
            <div className="w-2 h-2 bg-newyear-gold rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
            <div className="w-2 h-2 bg-newyear-gold rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            <div className="w-2 h-2 bg-newyear-gold rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ResultScreen: React.FC<{ fortune: FortuneRecord }> = ({ fortune }) => {
  const [copied, setCopied] = useState(false);
  const isSpecial = fortune.title.includes('上吉') || fortune.title.includes('上上');

  const handleCopy = () => {
    navigator.clipboard.writeText(fortune.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="animate-draw flex flex-col items-center p-4">
      <div className="bg-white w-full rounded-2xl shadow-2xl overflow-hidden border-2 border-newyear-gold relative">
        <div className="bg-newyear-red text-white py-5 px-6 text-center shadow-md">
          <h2 className="text-3xl font-black tracking-widest font-serif">{fortune.title}</h2>
        </div>
        
        <div className="p-6 fortune-paper">
          <div className="mb-8 p-6 border-2 border-newyear-gold bg-red-50 relative rounded-lg">
             <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-newyear-gold text-white text-xs px-3 py-1 rounded-full shadow-sm">
              馬年開運籤詩
            </div>
            <div className="text-center italic text-xl font-bold text-newyear-red leading-loose whitespace-pre-line font-serif py-2">
              {fortune.poem}
            </div>
          </div>

          <div className="mb-6 bg-orange-50 p-5 rounded-xl border-l-8 border-newyear-gold text-sm text-gray-700 leading-relaxed shadow-sm">
            <h5 className="font-bold text-newyear-red mb-2 flex items-center">
              <i className="fas fa-scroll mr-2"></i> 【靈師解籤】
            </h5>
            {fortune.interpretation}
          </div>

          <div className="mb-6 bg-yellow-50 p-6 rounded-2xl border-2 border-dashed border-newyear-gold shadow-inner">
            <h5 className="text-center font-black text-newyear-red mb-4 text-xl font-serif">
              🏮 寵物開運紅包 🏮
            </h5>
            <div className="text-center text-3xl font-black text-red-600 mb-4 drop-shadow-sm">
              {fortune.award}
            </div>
            <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-newyear-gold mb-2 shadow-sm">
              <code className="text-gray-600 font-mono font-bold text-lg">{fortune.code}</code>
              <button 
                onClick={handleCopy}
                className={`px-4 py-2 rounded-lg font-bold transition-all shadow-sm ${copied ? 'bg-green-500 text-white' : 'bg-newyear-gold text-white hover:bg-yellow-600'}`}
              >
                {copied ? <i className="fas fa-check"></i> : '複製'}
              </button>
            </div>
            {isSpecial && (
              <div className="text-center text-xs text-red-600 font-black mt-3 animate-pulse">
                🧧 消費滿 999 元即可折抵 🧧
              </div>
            )}
          </div>

          <div className="text-xs text-gray-600 italic bg-gray-50 p-3 rounded-lg border border-gray-100">
            <span className="font-bold text-newyear-red"><i className="fas fa-lightbulb mr-1"></i> 木酢推薦：</span>
            {fortune.recommendation}
          </div>
        </div>
      </div>

      <button 
        onClick={() => window.open('https://lihi.cc/apXps', '_blank')} 
        className="w-full mt-8 bg-newyear-red text-white font-black py-5 rounded-full shadow-2xl hover:scale-105 transition-all text-xl border-b-4 border-red-900 active:border-b-0 active:translate-y-1"
      >
        前往木酢達人購物 <i className="fas fa-shopping-cart ml-2"></i>
      </button>

      <p className="mt-8 text-gray-400 text-xs tracking-widest">© 2026 木酢達人 - AI 祝您馬到成功</p>
    </div>
  );
};

// --- 主應用 ---

export default function App() {
  const [state, setState] = useState<GameState>(GameState.START);
  const [fortune, setFortune] = useState<FortuneRecord | null>(null);

  useEffect(() => {
    // 檢查 localStorage 是否已有抽籤紀錄 (防重抽)
    const saved = localStorage.getItem('muzaku_pet_fortune_2026');
    if (saved) {
      try {
        setFortune(JSON.parse(saved));
        setState(GameState.RESULT);
      } catch (e) {
        localStorage.removeItem('muzaku_pet_fortune_2026');
      }
    }
  }, []);

  const generateAIFortune = async (rank: string) => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const config = RANK_CONFIG[rank];
    
    const prompt = `你是一位精通寵物心理與傳統命理的「木酢靈師」。
    請為一位飼主生成 2026 馬年的「寵物開運靈籤」。
    目前的籤種級別是：${rank}
    
    請包含以下內容並嚴格以 JSON 格式輸出：
    1. title: 籤種完整標題 (例如：${rank} 踏踏聚寶籤)
    2. poem: 四句七言籤詩 (內容須優雅、結合馬年、寵物習性與吉兆)
    3. interpretation: 解籤語 (約 80-100 字，幽默溫馨地將寵物行為連結到飼主新年的財運、事業或人緣)
    4. recommendation: 一款木酢達人具代表性產品的推薦語 (例如：清潔慕斯、洗毛精、除臭噴霧、護肉墊膏)
    
    請確保內容符合「木酢達人」天然、純粹、愛護環境與寵物的形象。`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              poem: { type: Type.STRING },
              interpretation: { type: Type.STRING },
              recommendation: { type: Type.STRING },
            },
            required: ["title", "poem", "interpretation", "recommendation"]
          }
        }
      });

      const data = JSON.parse(response.text);
      const newRecord: FortuneRecord = {
        ...data,
        award: config.award,
        code: config.code,
        rank: rank,
        timestamp: Date.now()
      };
      
      localStorage.setItem('muzaku_pet_fortune_2026', JSON.stringify(newRecord));
      setFortune(newRecord);
      setState(GameState.RESULT);
    } catch (error) {
      console.error("AI Generation Error:", error);
      setState(GameState.ERROR);
    }
  };

  const startDraw = useCallback(() => {
    if (fortune) {
      setState(GameState.RESULT);
      return;
    }

    setState(GameState.ANIMATING);
    
    // 加權機率邏輯
    const r = Math.random() * 100;
    let rank = "【吉】";
    for (const [key, config] of Object.entries(RANK_CONFIG)) {
      if (r >= config.range[0] && r < config.range[1]) {
        rank = key;
        break;
      }
    }

    // 延遲一段時間模擬抽籤動畫過程
    setTimeout(() => {
      generateAIFortune(rank);
    }, 3000);
  }, [fortune]);

  return (
    <div className="relative w-full max-w-md mx-auto py-4">
      <div className="fixed top-4 left-4 text-3xl opacity-10 pointer-events-none">🧧</div>
      <div className="fixed top-20 right-8 text-4xl opacity-10 pointer-events-none">🍊</div>
      <div className="fixed bottom-20 left-8 text-4xl opacity-10 pointer-events-none">🐎</div>

      <main className="px-2">
        {state === GameState.START && <StartScreen onStart={startDraw} hasDrawn={!!fortune} />}
        {state === GameState.ANIMATING && <AnimationScreen />}
        {state === GameState.RESULT && fortune && <ResultScreen fortune={fortune} />}
        {state === GameState.ERROR && (
          <div className="text-center p-12 bg-white rounded-3xl border-4 border-red-500 shadow-2xl">
            <div className="text-6xl mb-6">🏮</div>
            <h2 className="text-2xl font-black text-red-600 mb-4 font-serif">氣場擾動...</h2>
            <p className="text-gray-600 mb-8 leading-relaxed">神獸正在休息，目前感應較弱。<br/>請稍後再試，或重新整理頁面。</p>
            <button 
              onClick={() => setState(GameState.START)} 
              className="bg-newyear-red text-white font-bold px-10 py-3 rounded-full shadow-lg"
            >
              重新感應
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
