import React, { useState, useRef, useEffect } from 'react';
import { generateChatResponse, analyzeImage, generateSpeech, generateComponentLayout } from '../services/geminiService';
import { AiMessage } from '../types';
import { useEditorStore } from '../store/editorStore';

export const AiAssistant: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'vision' | 'tts'>('chat');
  const { addCustomElement, activePageId, project } = useEditorStore();
  
  // Chat State
  const [messages, setMessages] = useState<AiMessage[]>([
    { id: '1', role: 'model', text: 'Hi! I am your Codiium AI Assistant. Ask me to "Generate a Pricing Table" or general questions.', timestamp: Date.now() }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Vision State
  const [visionFile, setVisionFile] = useState<File | null>(null);
  const [visionPreview, setVisionPreview] = useState<string | null>(null);
  const [visionPrompt, setVisionPrompt] = useState('');
  const [visionResult, setVisionResult] = useState('');

  // TTS State
  const [ttsText, setTtsText] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: AiMessage = { id: Date.now().toString(), role: 'user', text: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      // Simple intent detection for "Generate"
      if (userMsg.text.toLowerCase().startsWith('generate')) {
        const prompt = userMsg.text.replace(/generate/i, '').trim();
        const layout = await generateComponentLayout(prompt);
        
        if (layout) {
          // Add to root of active page
          const activePage = project?.pages.find(p => p.id === activePageId);
          if (activePage) {
             addCustomElement(activePage.rootElement.id, layout);
             setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: `I've added the "${prompt}" section to your canvas!`, timestamp: Date.now() }]);
          } else {
             setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Error: No active page found.", timestamp: Date.now() }]);
          }
        } else {
          setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Sorry, I couldn't generate that layout. Try being more specific.", timestamp: Date.now() }]);
        }
      } else {
        // Normal chat
        const history = messages.map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
        }));
        const responseText = await generateChatResponse(history, userMsg.text);
        setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: responseText, timestamp: Date.now() }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Error connecting to AI.", timestamp: Date.now() }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setVisionFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setVisionPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyzeImage = async () => {
    if (!visionPreview || isLoading) return;
    setIsLoading(true);
    setVisionResult('');
    try {
      // remove data:image/...;base64, prefix
      const base64Data = visionPreview.split(',')[1];
      const result = await analyzeImage(base64Data, visionPrompt);
      setVisionResult(result);
    } catch (e) {
      setVisionResult("Error analyzing image.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleTTS = async () => {
    if (!ttsText.trim() || isLoading) return;
    setIsLoading(true);
    setAudioUrl(null);
    try {
      const arrayBuffer = await generateSpeech(ttsText);
      if (arrayBuffer) {
        playAudioBuffer(arrayBuffer);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const playAudioBuffer = async (buffer: ArrayBuffer) => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const dataInt16 = new Int16Array(buffer);
      const sampleRate = 24000;
      const numChannels = 1;
      const audioBuffer = audioContext.createBuffer(numChannels, dataInt16.length, sampleRate);
      
      const channelData = audioBuffer.getChannelData(0);
      for (let i = 0; i < dataInt16.length; i++) {
        channelData[i] = dataInt16[i] / 32768.0;
      }
      
      const source = audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContext.destination);
      source.start();
    } catch (e) {
      console.error("Audio Playback Error", e);
    }
  };

  return (
    <>
      {/* Floating Action Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full shadow-lg flex items-center justify-center text-white hover:scale-110 transition-transform z-50"
      >
        <span className="material-icons">{isOpen ? 'close' : 'auto_awesome'}</span>
      </button>

      {/* Main Modal */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-96 h-[600px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col z-50 overflow-hidden">
          {/* Header */}
          <div className="bg-gray-50 border-b p-4 flex justify-between items-center">
            <h3 className="font-semibold text-gray-800 flex items-center gap-2">
              <span className="material-icons text-purple-600 text-sm">auto_awesome</span>
              Codiium AI
            </h3>
            <div className="flex gap-2">
               <button onClick={() => setActiveTab('chat')} className={`p-1 rounded ${activeTab === 'chat' ? 'bg-purple-100 text-purple-600' : 'text-gray-400'}`}>
                 <span className="material-icons text-sm">chat</span>
               </button>
               <button onClick={() => setActiveTab('vision')} className={`p-1 rounded ${activeTab === 'vision' ? 'bg-purple-100 text-purple-600' : 'text-gray-400'}`}>
                 <span className="material-icons text-sm">image</span>
               </button>
               <button onClick={() => setActiveTab('tts')} className={`p-1 rounded ${activeTab === 'tts' ? 'bg-purple-100 text-purple-600' : 'text-gray-400'}`}>
                 <span className="material-icons text-sm">mic</span>
               </button>
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-4 bg-white">
            
            {/* --- CHAT TAB --- */}
            {activeTab === 'chat' && (
              <div className="flex flex-col h-full">
                <div className="flex-1 space-y-4 mb-4">
                  {messages.map(msg => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] p-3 rounded-lg text-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-gray-100 text-gray-800 rounded-bl-none'}`}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-gray-100 p-3 rounded-lg rounded-bl-none text-gray-500 text-sm italic">
                        Thinking...
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
                <div className="mt-auto flex gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Ask AI or type 'Generate ...'"
                    className="flex-1 border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button onClick={handleSendMessage} className="bg-indigo-600 text-white p-2 rounded-md hover:bg-indigo-700">
                    <span className="material-icons text-sm">send</span>
                  </button>
                </div>
              </div>
            )}

            {/* --- VISION TAB --- */}
            {activeTab === 'vision' && (
              <div className="flex flex-col gap-4 h-full">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center text-gray-500 cursor-pointer hover:bg-gray-50 relative">
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                  {visionPreview ? (
                    <img src={visionPreview} alt="Preview" className="max-h-40 rounded" />
                  ) : (
                    <>
                      <span className="material-icons text-4xl mb-2">cloud_upload</span>
                      <span className="text-xs">Upload Image</span>
                    </>
                  )}
                </div>
                
                <textarea
                  value={visionPrompt}
                  onChange={(e) => setVisionPrompt(e.target.value)}
                  placeholder="Ask something about the image..."
                  className="w-full border rounded-md p-2 text-sm h-20 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                
                <button 
                  onClick={handleAnalyzeImage}
                  disabled={!visionPreview || isLoading}
                  className="w-full bg-purple-600 text-white py-2 rounded-md text-sm font-medium hover:bg-purple-700 disabled:opacity-50"
                >
                  {isLoading ? 'Analyzing...' : 'Analyze Image'}
                </button>

                {visionResult && (
                  <div className="bg-gray-50 p-3 rounded border text-sm text-gray-700 mt-2 h-full overflow-y-auto">
                    {visionResult}
                  </div>
                )}
              </div>
            )}

            {/* --- TTS TAB --- */}
            {activeTab === 'tts' && (
              <div className="flex flex-col gap-4 h-full">
                <p className="text-sm text-gray-500">Enter text to generate speech using Gemini.</p>
                <textarea
                  value={ttsText}
                  onChange={(e) => setTtsText(e.target.value)}
                  placeholder="Text to speak..."
                  className="w-full border rounded-md p-2 text-sm h-32 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                 <button 
                  onClick={handleTTS}
                  disabled={!ttsText || isLoading}
                  className="w-full bg-pink-600 text-white py-2 rounded-md text-sm font-medium hover:bg-pink-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <span className="material-icons">record_voice_over</span>
                  {isLoading ? 'Generating...' : 'Generate Speech'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};