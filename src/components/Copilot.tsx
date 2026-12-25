import { useState, useEffect, useRef } from 'react';
import { X, Send, Sparkles, AlertCircle, ThumbsUp, ThumbsDown, BookOpen } from 'lucide-react';
import { api } from '../api';

interface Message {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  fuente?: string;
  conocimientoId?: number;
  aprendible?: boolean;
  preguntaOriginal?: string;
  votado?: 'up' | 'down';
  timestamp: Date;
}

export function Copilot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [sugerencias, setSugerencias] = useState<string[]>([]);
  const [teachTarget, setTeachTarget] = useState<string | null>(null);
  const [teachAnswer, setTeachAnswer] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: '¡Hola! Soy **Datrah Copilot**. Respondo al instante sobre tus ventas, F29, flujo de caja, sueldos, MSP y normativa chilena, y aprendo de cada nueva consulta.',
      fuente: 'SISTEMA',
      timestamp: new Date()
    }
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const copilotRef = useRef<HTMLDivElement>(null);

  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const initialMouse = useRef({ x: 0, y: 0 });
  const initialPos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (isOpen && sugerencias.length === 0) {
      api.getSugerenciasCopilot().then(setSugerencias).catch(() => {});
    }
  }, [isOpen, sugerencias.length]);

  useEffect(() => {
    if (copilotRef.current && window.innerWidth >= 768) {
      copilotRef.current.style.transform = `translate(${position.x}px, ${position.y}px)`;
    } else if (copilotRef.current) {
      copilotRef.current.style.transform = 'none';
    }
  }, [position, isOpen]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (window.innerWidth < 768) return;
    if (!(e.target as HTMLElement).closest('.copilot-header')) return;
    setIsDragging(true);
    initialMouse.current = { x: e.clientX, y: e.clientY };
    initialPos.current = { ...position };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || window.innerWidth < 768) return;
    setPosition({
      x: initialPos.current.x + (e.clientX - initialMouse.current.x),
      y: initialPos.current.y + (e.clientY - initialMouse.current.y)
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    try { (e.target as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, isOpen, teachTarget]);

  const sendQuestion = async (texto: string) => {
    const clean = texto.trim();
    if (!clean) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: clean,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);
    setTeachTarget(null);

    try {
      const res = await api.consultarCopilot(clean);
      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: res.respuesta,
          fuente: res.fuente,
          conocimientoId: res.conocimientoId,
          aprendible: res.aprendible,
          preguntaOriginal: res.preguntaOriginal,
          timestamp: new Date()
        }
      ]);
    } catch (error) {
      console.error('Copilot fetch error:', error);
      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: 'No pude conectarme al servidor de Datrah Core ERP. Verifica tu sesión e intenta nuevamente.',
          timestamp: new Date()
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleVotar = async (msgId: string, conocimientoId: number, util: boolean) => {
    try {
      await api.votarCopilot(conocimientoId, util);
      setMessages(prev => prev.map(m => (m.id === msgId ? { ...m, votado: util ? 'up' : 'down' } : m)));
    } catch {}
  };

  const handleGuardarEnsenanza = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teachTarget || !teachAnswer.trim()) return;
    try {
      const saved = await api.enseniarCopilot(teachTarget, teachAnswer.trim());
      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 2).toString(),
          sender: 'ai',
          text: `¡Aprendido! Guardé esta respuesta en mi memoria (#${saved.id}) para responderla al instante la próxima vez.`,
          fuente: 'APRENDIDA',
          timestamp: new Date()
        }
      ]);
      setTeachTarget(null);
      setTeachAnswer('');
      api.getSugerenciasCopilot().then(setSugerencias).catch(() => {});
    } catch {
      setTeachTarget(null);
    }
  };

  return (
    <>
      {!isOpen && (
        <div
          className="fixed z-40 transition-all"
          style={{
            bottom: 'calc(20px + env(safe-area-inset-bottom, 0px))',
            right: 'calc(16px + env(safe-area-inset-right, 0px))'
          }}
        >
          <button
            onClick={() => {
              setPosition({ x: 0, y: 0 });
              setIsOpen(true);
            }}
            className="w-14 h-14 rounded-full flex items-center justify-center bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-500 border border-white/20 shadow-[0_8px_28px_rgba(56,189,248,0.4)] relative group cursor-pointer active:scale-95 transition-transform"
            title="Abrir Datrah Copilot"
            aria-label="Abrir Asistente Copilot"
          >
            <span className="absolute -top-0.5 -right-0.5 bg-emerald-400 rounded-full w-3 h-3 animate-ping"></span>
            <span className="absolute -top-0.5 -right-0.5 bg-emerald-400 rounded-full w-3 h-3 border-2 border-[#090d16]"></span>
            <Sparkles size={22} className="text-white group-hover:scale-110 transition-transform" />
          </button>
        </div>
      )}

      {isOpen && (
        <div
          className="copilot-modal-wrapper"
          onClick={(e) => {
            if (e.target === e.currentTarget && window.innerWidth < 768) {
              setIsOpen(false);
            }
          }}
        >
          <div
            ref={copilotRef}
            className="copilot-window shadow-2xl flex flex-col"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            <div
              className="copilot-mobile-handle block md:hidden cursor-pointer"
              onClick={() => setIsOpen(false)}
              role="button"
              tabIndex={0}
              aria-label="Cerrar Copilot"
            >
              <div className="copilot-drag-pill" />
            </div>

            <div className="p-4 flex items-center justify-between copilot-header select-none">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-[#4f46e5] flex items-center justify-center shadow-lg shadow-primary/30">
                  <Sparkles size={20} className="text-white" />
                </div>
                <div>
                  <h3 className="m-0 text-white font-semibold text-[16px] tracking-wide flex items-center gap-2">
                    Copilot
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">IA + Ley CL</span>
                  </h3>
                  <p className="m-0 text-muted text-[12px] mt-1">Aprende con cada consulta</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="bg-transparent border-none p-2 hover:bg-white/10 rounded-full text-muted hover:text-white transition-colors flex items-center justify-center cursor-pointer"
                title="Cerrar"
                aria-label="Cerrar Copilot"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 copilot-body">
              <div className="flex flex-col gap-4">
                {messages.map(msg => (
                  <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[88%] rounded-2xl p-3 shadow-sm backdrop-blur-md ${msg.sender === 'user' ? 'bg-gradient-to-r from-primary to-[#4f46e5] text-white rounded-tr-sm' : 'bg-white/5 border border-white/10 text-white/90 rounded-tl-sm'}`}>
                      {msg.sender === 'ai' && (
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="flex items-center gap-1.5 text-[11px] font-medium text-primary uppercase tracking-wider">
                            <Sparkles size={12} /> Copilot
                          </span>
                          {msg.fuente && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-white/70">{msg.fuente}</span>
                          )}
                        </div>
                      )}
                      <p className="m-0 copilot-msg-text whitespace-pre-line">
                        {msg.text.split('**').map((chunk, i) => (
                          i % 2 === 1 ? <strong key={i}>{chunk}</strong> : chunk
                        ))}
                      </p>

                      {msg.sender === 'ai' && msg.conocimientoId && (
                        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-white/10">
                          <span className="text-[10px] text-white/50">¿Fue útil?</span>
                          <button
                            type="button"
                            disabled={!!msg.votado}
                            onClick={() => handleVotar(msg.id, msg.conocimientoId!, true)}
                            className={`p-1 rounded border-0 cursor-pointer ${msg.votado === 'up' ? 'bg-emerald-500/30 text-emerald-300' : 'bg-white/5 text-white/60 hover:text-white'}`}
                            title="Útil"
                          >
                            <ThumbsUp size={12} />
                          </button>
                          <button
                            type="button"
                            disabled={!!msg.votado}
                            onClick={() => handleVotar(msg.id, msg.conocimientoId!, false)}
                            className={`p-1 rounded border-0 cursor-pointer ${msg.votado === 'down' ? 'bg-rose-500/30 text-rose-300' : 'bg-white/5 text-white/60 hover:text-white'}`}
                            title="Mejorar"
                          >
                            <ThumbsDown size={12} />
                          </button>
                        </div>
                      )}

                      {msg.sender === 'ai' && msg.aprendible && msg.preguntaOriginal && (
                        <button
                          type="button"
                          onClick={() => setTeachTarget(msg.preguntaOriginal!)}
                          className="mt-2 btn btn-secondary btn-sm flex items-center gap-1.5 text-xs"
                        >
                          <BookOpen size={12} /> Enseñar al Copilot
                        </button>
                      )}

                      <div className={`text-right mt-2 text-[10px] ${msg.sender === 'user' ? 'text-white/70' : 'text-white/40'}`}>
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                ))}

                {teachTarget && (
                  <form onSubmit={handleGuardarEnsenanza} className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 flex flex-col gap-2">
                    <span className="text-xs font-semibold text-sky-300">Enseñar respuesta para: "{teachTarget}"</span>
                    <textarea
                      rows={2}
                      className="form-control text-xs"
                      placeholder="Escribe la respuesta oficial que Copilot recordará..."
                      value={teachAnswer}
                      onChange={(e) => setTeachAnswer(e.target.value)}
                      required
                    />
                    <div className="flex justify-end gap-2">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTeachTarget(null)}>Cancelar</button>
                      <button type="submit" className="btn btn-primary btn-sm">Guardar en Memoria</button>
                    </div>
                  </form>
                )}

                {isTyping && (
                  <div className="flex justify-start">
                    <div className="bg-white/5 border border-white/10 text-white/90 rounded-2xl rounded-tl-sm p-3 max-w-[85%]">
                      <div className="flex gap-2">
                        <div className="w-2 h-2 bg-primary rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-primary rounded-full animate-bounce delay-150"></div>
                        <div className="w-2 h-2 bg-primary rounded-full animate-bounce delay-300"></div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {sugerencias.length > 0 && (
              <div className="px-3 pt-2 flex gap-1.5 overflow-x-auto no-scrollbar">
                {sugerencias.slice(0, 3).map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendQuestion(s)}
                    className="text-[11px] whitespace-nowrap px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 cursor-pointer shrink-0"
                  >
                    {s.length > 36 ? s.slice(0, 36) + '...' : s}
                  </button>
                ))}
              </div>
            )}

            <div className="p-4 copilot-footer">
              <div className="relative flex items-center bg-white/5 border border-white/10 rounded-full px-4 focus-within:border-primary/50 focus-within:bg-white/10 transition-all shadow-inner">
                <input
                  type="text"
                  placeholder="Pregunta sobre F29, sueldos, stock o ley CL..."
                  className="bg-transparent border-none text-white text-[14px] w-full copilot-input outline-none placeholder:text-muted"
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') sendQuestion(inputValue);
                  }}
                />
                <button
                  onClick={() => sendQuestion(inputValue)}
                  disabled={!inputValue.trim()}
                  className="absolute right-6 w-8 h-8 flex items-center justify-center rounded-full bg-primary text-white disabled:opacity-30 disabled:bg-white/10 transition-all border-none"
                  title="Enviar mensaje"
                >
                  <Send size={14} className={inputValue.trim() ? 'ml-[-2px]' : ''} />
                </button>
              </div>
              <div className="text-center mt-2">
                <span className="text-[10px] text-white/40 flex items-center justify-center gap-1.5">
                  <AlertCircle size={10} /> Orientación operativa ERP + normativa chilena.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
