import React, { useState, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  FileAudio, 
  Upload, 
  Loader2, 
  CheckCircle2, 
  AlertCircle, 
  Copy, 
  Download,
  Mic,
  MicOff,
  Play,
  Pause,
  Trash2,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { transcribeAudio } from './services/gemini';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface TranscriptLine {
  timestamp?: string;
  speaker: string;
  content: string;
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState<string>("");
  const [format, setFormat] = useState<'text' | 'srt'>('text');
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const onDrop = useCallback((acceptedFiles: File[], fileRejections: any[]) => {
    if (fileRejections.length > 0) {
      const rejection = fileRejections[0];
      if (rejection.errors[0]?.code === 'file-too-large') {
        setError("檔案太大，請上傳 99MB 以下的音檔");
      } else {
        setError("請上傳有效的音檔格式 (MP3, WAV, M4A 等)");
      }
      return;
    }

    const selectedFile = acceptedFiles[0];
    if (selectedFile && selectedFile.type.startsWith('audio/')) {
      setFile(selectedFile);
      setError(null);
      setTranscript("");
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.mp3', '.wav', '.m4a', '.aac', '.ogg']
    },
    multiple: false,
    maxSize: 99 * 1024 * 1024 // 99MB
  } as any);

  const handleTranscribe = async () => {
    if (!file) return;

    setIsTranscribing(true);
    setError(null);
    setProgress(10);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        setProgress(30);
        
        try {
          const result = await transcribeAudio(base64, file.type, format);
          setTranscript(result || "未能生成逐字稿。");
          setProgress(100);
        } catch (err: any) {
          setError(err.message || "轉錄過程中發生錯誤，請稍後再試。");
        } finally {
          setIsTranscribing(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError("讀取檔案時發生錯誤。");
      setIsTranscribing(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(transcript);
    // Could add a toast here
  };

  const downloadTranscript = () => {
    const element = document.createElement("a");
    const mimeType = format === 'srt' ? 'text/plain' : 'text/plain';
    const extension = format === 'srt' ? 'srt' : 'txt';
    const fileData = new Blob([transcript], { type: mimeType });
    element.href = URL.createObjectURL(fileData);
    element.download = `transcript_${file?.name || 'meeting'}.${extension}`;
    document.body.appendChild(element);
    element.click();
  };

  const reset = () => {
    setFile(null);
    setTranscript("");
    setError(null);
    setProgress(0);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] selection:bg-emerald-100">
      {/* Header */}
      <header className="border-b border-black/5 bg-white/80 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-white">
              <Mic size={18} />
            </div>
            <h1 className="font-serif italic text-xl font-bold tracking-tight">Verbatim</h1>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono uppercase tracking-widest opacity-50">
            <span>AI Powered</span>
            <span className="w-1 h-1 bg-black rounded-full"></span>
            <span>Meeting Transcriber</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Left Column: Controls */}
          <div className="lg:col-span-4 space-y-8">
            <section>
              <h2 className="text-sm font-mono uppercase tracking-widest opacity-50 mb-4">01. Upload Audio</h2>
              <div 
                {...getRootProps()} 
                className={cn(
                  "border-2 border-dashed rounded-2xl p-8 transition-all duration-300 cursor-pointer flex flex-col items-center justify-center text-center gap-4",
                  isDragActive ? "border-emerald-500 bg-emerald-50/50" : "border-black/10 hover:border-black/20 bg-white",
                  file ? "border-emerald-500/30 bg-emerald-50/10" : ""
                )}
              >
                <input {...getInputProps()} />
                <div className={cn(
                  "w-12 h-12 rounded-full flex items-center justify-center transition-colors",
                  file ? "bg-emerald-100 text-emerald-600" : "bg-gray-100 text-gray-400"
                )}>
                  {file ? <CheckCircle2 size={24} /> : <Upload size={24} />}
                </div>
                <div>
                  <p className="font-medium">{file ? file.name : "拖放音檔至此"}</p>
                  <p className="text-xs opacity-50 mt-1">支援 MP3, WAV, M4A (最大 99MB)</p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-sm font-mono uppercase tracking-widest opacity-50 mb-4">02. Output Format</h2>
              <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
                <button
                  onClick={() => setFormat('text')}
                  className={cn(
                    "flex-1 py-2 text-xs font-medium rounded-lg transition-all",
                    format === 'text' ? "bg-white shadow-sm text-emerald-600" : "text-gray-500 hover:text-gray-700"
                  )}
                >
                  逐字稿 (TXT)
                </button>
                <button
                  onClick={() => setFormat('srt')}
                  className={cn(
                    "flex-1 py-2 text-xs font-medium rounded-lg transition-all",
                    format === 'srt' ? "bg-white shadow-sm text-emerald-600" : "text-gray-500 hover:text-gray-700"
                  )}
                >
                  字幕 (SRT)
                </button>
              </div>
            </section>

            <section>
              <h2 className="text-sm font-mono uppercase tracking-widest opacity-50 mb-4">03. Actions</h2>
              <div className="space-y-3">
                <button
                  onClick={handleTranscribe}
                  disabled={!file || isTranscribing}
                  className={cn(
                    "w-full py-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2",
                    !file || isTranscribing 
                      ? "bg-gray-100 text-gray-400 cursor-not-allowed" 
                      : "bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/20 active:scale-[0.98]"
                  )}
                >
                  {isTranscribing ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />
                      正在整理逐字稿...
                    </>
                  ) : (
                    <>
                      <Play size={18} fill="currentColor" />
                      開始轉錄
                    </>
                  )}
                </button>

                {transcript && (
                  <button
                    onClick={reset}
                    className="w-full py-4 rounded-xl font-medium border border-black/10 hover:bg-white transition-all flex items-center justify-center gap-2 text-gray-600"
                  >
                    <Trash2 size={18} />
                    清除並重新開始
                  </button>
                )}
              </div>
            </section>

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-red-50 border border-red-100 rounded-xl flex gap-3 text-red-600 text-sm"
              >
                <AlertCircle size={18} className="shrink-0" />
                <p>{error}</p>
              </motion.div>
            )}

            {isTranscribing && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-mono opacity-50">
                  <span>Progress</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-1 w-full bg-gray-200 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-emerald-500"
                  />
                </div>
                <p className="text-[10px] text-center opacity-40 italic">
                  AI 正在深度分析音檔內容，這可能需要幾分鐘...
                </p>
              </div>
            )}
          </div>

          {/* Right Column: Transcript Display */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-3xl border border-black/5 shadow-sm min-h-[600px] flex flex-col overflow-hidden">
              <div className="px-8 py-6 border-b border-black/5 flex items-center justify-between bg-white/50 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                  <h2 className="font-serif italic text-lg">Transcript</h2>
                </div>
                
                {transcript && (
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={copyToClipboard}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
                      title="複製到剪貼簿"
                    >
                      <Copy size={18} />
                    </button>
                    <button 
                      onClick={downloadTranscript}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
                      title="下載文字檔"
                    >
                      <Download size={18} />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex-1 p-8 transcript-container overflow-y-auto">
                <AnimatePresence mode="wait">
                  {transcript ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="prose prose-slate max-w-none"
                    >
                      <div className="space-y-6">
                        {format === 'srt' ? (
                          <pre className="text-xs font-mono text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded-xl border border-black/5">
                            {transcript}
                          </pre>
                        ) : (
                          transcript.split('\n').map((line, i) => {
                            if (!line.trim()) return null;
                            
                            // Simple parsing for speaker and content
                            const speakerMatch = line.match(/^(\[.*?\]\s*)?(.*?)\s*[:：]\s*(.*)/);
                            
                            if (speakerMatch) {
                              const [_, timestamp, speaker, content] = speakerMatch;
                              return (
                                <div key={i} className="group">
                                  <div className="flex items-baseline gap-4">
                                    <div className="w-24 shrink-0">
                                      <span className="text-[10px] font-mono uppercase tracking-tighter text-emerald-600 block mb-1">
                                        {timestamp || <Clock size={10} className="inline mr-1" />}
                                      </span>
                                      <span className="font-bold text-sm text-gray-900">
                                        {speaker}
                                      </span>
                                    </div>
                                    <div className="flex-1 text-gray-700 leading-relaxed text-sm border-l-2 border-transparent group-hover:border-emerald-100 pl-4 transition-colors">
                                      {content}
                                    </div>
                                  </div>
                                </div>
                              );
                            }
                            
                            return (
                              <p key={i} className="text-gray-700 leading-relaxed text-sm pl-28">
                                {line}
                              </p>
                            );
                          })
                        )}
                      </div>
                    </motion.div>
                  ) : isTranscribing ? (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-30 gap-4">
                      <Loader2 size={48} className="animate-spin" />
                      <p className="font-serif italic text-xl">Analyzing audio patterns...</p>
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-20 gap-4">
                      <FileAudio size={64} strokeWidth={1} />
                      <p className="font-serif italic text-xl">上傳音檔以開始轉錄</p>
                      <p className="text-xs font-mono uppercase tracking-widest">No data available</p>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-black/5 text-center">
        <p className="text-xs font-mono uppercase tracking-widest opacity-30">
          Built with Gemini 2.5 Flash & React
        </p>
      </footer>
    </div>
  );
}
