import React, { useEffect, useRef, useState } from 'react';
import { Send, Bot, User, Sparkles, Info, Zap } from 'lucide-react';
import { api } from '../api';

const QUICK_PROMPTS = [
  'Who is at high risk?', 'Which subject has the lowest average?',
  'How accurate is the ML model?', 'Show cohort overview',
];

export default function ChatbotPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! I am the EduPulse Academic Advisor. I can answer questions about your cohort, at-risk students, ML model metrics, subject performance, and individual student profiles.\n\nI am currently running in Rule-Based Mode — grounded in your live SQLite records.',
      suggestions: QUICK_PROMPTS,
    },
  ]);
  const [input, setInput]       = useState('');
  const [sending, setSending]   = useState(false);
  const [error, setError]       = useState('');
  const [providerInfo, setInfo] = useState({ configured: false, provider: 'Rule-Based Assistant (Demo Mode)' });
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  useEffect(() => {
    api.health().then(r => setInfo({ configured: r.llm_configured, provider: r.chat_provider })).catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (textToSend) => {
    const msg = (textToSend ?? input).trim();
    if (!msg || sending) return;
    setInput('');
    setError('');
    setMessages(p => [...p, { role: 'user', text: msg }]);
    setSending(true);
    try {
      const res = await api.sendChat(msg);
      setInfo({ configured: !res.is_demo_mode, provider: res.provider });
      setMessages(p => [...p, { role: 'assistant', text: res.reply, suggestions: res.suggestions || [], provider: res.provider }]);
    } catch (e) {
      setError(e.message);
      setMessages(p => [...p, { role: 'assistant', text: `⚠ Could not reach the assistant: ${e.message}` }]);
    } finally {
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  return (
    <div className="max-w-3xl mx-auto animate-fade-up">
      <div className="bg-white dark:bg-navy-900 border border-slate-100 dark:border-navy-800 rounded-2xl shadow-card overflow-hidden flex flex-col"
        style={{ height: 'calc(100vh - 10rem)' }}>

        {/* Header */}
        <div className="shrink-0 px-5 py-3.5 border-b border-slate-100 dark:border-navy-800 bg-slate-50/60 dark:bg-navy-800/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-violet-sm">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">Academic Advisor</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Grounded in live SQLite cohort &amp; ML metrics</p>
            </div>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold
            ${providerInfo.configured
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'}`}>
            <Info className="w-3.5 h-3.5" /> {providerInfo.provider}
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}
          {messages.map((m, idx) => (
            <div key={idx} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-up`}>
              {m.role === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-violet-600/15 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4" />
                </div>
              )}

              <div className={`max-w-[80%] ${m.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-2`}>
                <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line
                  ${m.role === 'user'
                    ? 'bg-violet-600 text-white rounded-br-sm shadow-violet-sm'
                    : 'bg-slate-100 dark:bg-navy-800 text-slate-800 dark:text-slate-100 rounded-bl-sm'}`}>
                  {m.text}
                </div>

                {m.suggestions && m.suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {m.suggestions.map((s) => (
                      <button key={s} onClick={() => sendMessage(s)}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-700
                          text-xs font-medium text-violet-600 dark:text-violet-300 hover:border-violet-500 hover:bg-violet-600/5 transition-all duration-150">
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {m.role === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-navy-800 text-white flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold">
                  EP
                </div>
              )}
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-violet-600/15 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-violet-500 animate-pulse" />
              </div>
              <div className="bg-slate-100 dark:bg-navy-800 rounded-2xl rounded-bl-sm px-4 py-3">
                <div className="flex gap-1">
                  {[0,1,2].map(i => (
                    <span key={i} className="w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick prompts */}
        {messages.length <= 1 && (
          <div className="shrink-0 px-5 pb-2 flex flex-wrap gap-1.5 border-t border-slate-100 dark:border-navy-800 pt-2.5">
            {QUICK_PROMPTS.map((q) => (
              <button key={q} onClick={() => sendMessage(q)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-navy-700
                  text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 transition-all">
                <Zap className="w-3 h-3 text-violet-500" /> {q}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <form onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
          className="shrink-0 p-4 border-t border-slate-100 dark:border-navy-800 flex gap-2.5 bg-white dark:bg-navy-900">
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask about at-risk students, ML model accuracy, specific student profiles…"
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700
              bg-slate-50 dark:bg-navy-800 text-sm focus:outline-none focus:border-violet-500
              focus:ring-1 focus:ring-violet-500/30 transition-colors"
          />
          <button type="submit" disabled={sending || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold
              inline-flex items-center gap-1.5 shadow-violet-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
