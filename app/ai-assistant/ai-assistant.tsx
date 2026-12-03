"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";

type Message = { role: "user" | "assistant"; content: string };
type EngineStatus = {
  engine: "generative" | "data";
  provider?: "groq" | "gemini" | "openrouter" | "data";
  model: string | null;
  message: string;
  webSearch?: boolean;
  fallbackUsed?: boolean;
};

const suggestions = [
  { title: "Ringkasan organisasi", prompt: "Buat ringkasan kondisi personel dan unit organisasi yang tersedia." },
  { title: "Kegiatan terbaru", prompt: "Tampilkan kegiatan terbaru beserta status dan hal yang perlu ditindaklanjuti." },
  { title: "Status laporan", prompt: "Ringkas laporan yang masih perlu ditinjau dan tindak lanjutnya." },
  { title: "Kesiapan saksi", prompt: "Apa yang dibutuhkan agar pemantauan saksi dan TPS berjalan secara riil?" },
];

function renderInlineMarkdown(value: string): ReactNode[] {
  const pattern = /(\\[[^\\]]+\\]\\(https?:\\/\\/[^\\s)]+\\)|`[^`]+`|\\*\\*[^*]+\\*\\*|\\*[^*]+\\*)/g;
  const parts = value.split(pattern);
  return parts.map((part, index) => {
    const link = /^\\[([^\\]]+)\\]\\((https?:\\/\\/[^\\s)]+)\\)$/.exec(part);
    if (link) {
      return <a key={index} href={link[2]} target="_blank" rel="noopener noreferrer" className="font-medium text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900">{link[1]}</a>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index} className="rounded bg-slate-100 px-1 py-0.5 text-[0.92em] text-[#8a6500]">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function normalizeAssistantMarkdown(content: string) {
  return content
    .replace(/\\r\\n?/g, "\\n")
    .replace(/<br\\s*\\/?>/gi, "\\n")
    .replace(/<\\/p>\\s*<p[^>]*>/gi, "\\n\\n")
    // Some model responses flatten Markdown tables into one line: | row | | row |.
    // Split only adjacent row-boundary pipes; ordinary cell separators remain unchanged.
    .replace(/\\|\\s*\\|/g, "|\\n|")
    .replace(/&nbsp;/gi, " ");
}

function isMarkdownTableRow(line: string) {
  const value = line.trim();
  return value.startsWith("|") && value.includes("|", 1);
}

function isMarkdownTableDivider(line: string) {
  return /^\\|?\\s*:?-{3,}:?\\s*(\\|\\s*:?-{3,}:?\\s*)+\\|?$/.test(line.trim());
}

function splitMarkdownTableRow(line: string) {
  return line.trim().replace(/^\\|/, "").replace(/\\|$/, "").split("|").map((cell) => cell.trim());
}

function AssistantMarkdown({ content }: { content: string }) {
  const lines = normalizeAssistantMarkdown(content).split("\\n");
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) { index += 1; continue; }

    // Markdown tables: the separator row distinguishes header from body.
    if (isMarkdownTableRow(line) && index + 1 < lines.length &&
        (isMarkdownTableRow(lines[index + 1]) || isMarkdownTableDivider(lines[index + 1]))) {
      const tableLines: string[] = [];
      while (index < lines.length && isMarkdownTableRow(lines[index])) {
        tableLines.push(lines[index]);
        index += 1;
      }

      const hasHeader = tableLines.length > 1 && isMarkdownTableDivider(tableLines[1]);
      const rows = tableLines.map(splitMarkdownTableRow);
      const header = hasHeader ? rows[0] : [];
      const body = hasHeader ? rows.slice(2) : rows;

      blocks.push(
        <div key={blocks.length} className="my-3 max-w-full overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-[360px] border-collapse text-left text-xs sm:text-sm">
            {hasHeader && (
              <thead className="bg-slate-50 text-slate-800">
                <tr>{header.map((cell, cellIndex) => (
                  <th key={cellIndex} className="border-b border-slate-200 px-3 py-2 font-semibold">{renderInlineMarkdown(cell)}</th>
                ))}</tr>
              </thead>
            )}
            <tbody>
              {body.map((row, rowIndex) => (
                <tr key={rowIndex} className={rowIndex % 2 === 0 ? "bg-white" : "bg-slate-50/70"}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="border-b border-slate-100 px-3 py-2 align-top">{renderInlineMarkdown(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    const heading = /^(#{1,3})\\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const className = level === 1 ? "mt-3 text-base font-bold text-[#10213d]" : level === 2 ? "mt-3 text-sm font-bold text-[#10213d]" : "mt-2 text-sm font-semibold text-slate-800";
      blocks.push(<div key={blocks.length} className={className}>{renderInlineMarkdown(heading[2])}</div>);
      index += 1;
      continue;
    }

    if (/^([-*_])\\1{2,}$/.test(line)) {
      blocks.push(<hr key={blocks.length} className="my-3 border-slate-200" />);
      index += 1;
      continue;
    }

    if (/^[-*]\\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\\s*[-*]\\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\\s*[-*]\\s+/, ""));
        index += 1;
      }
      blocks.push(<ul key={blocks.length} className="my-2 list-disc space-y-1 pl-5">{items.map((item, itemIndex) => <li key={itemIndex} className="pl-1">{renderInlineMarkdown(item)}</li>)}</ul>);
      continue;
    }

    if (/^\\d+[.)]\\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\\s*\\d+[.)]\\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\\s*\\d+[.)]\\s+/, ""));
        index += 1;
      }
      blocks.push(<ol key={blocks.length} className="my-2 list-decimal space-y-1 pl-5">{items.map((item, itemIndex) => <li key={itemIndex} className="pl-1">{renderInlineMarkdown(item)}</li>)}</ol>);
      continue;
    }

    if (/^>\\s?/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^\\s*>\\s?/.test(lines[index])) {
        quote.push(lines[index].replace(/^\\s*>\\s?/, ""));
        index += 1;
      }
      blocks.push(<blockquote key={blocks.length} className="my-2 border-l-2 border-[#d3b452] pl-3 text-slate-600">{quote.map((item, itemIndex) => <p key={itemIndex}>{renderInlineMarkdown(item)}</p>)}</blockquote>);
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length && lines[index].trim() &&
      !/^(#{1,3}\\s+|[-*]\\s+|\\d+[.)]\\s+|>\\s?|([-*_])\\2{2,})/.test(lines[index].trim()) &&
      !isMarkdownTableRow(lines[index])) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    blocks.push(<p key={blocks.length} className="my-2 whitespace-pre-wrap leading-6">{renderInlineMarkdown(paragraph.join(" "))}</p>);
  }

  return <div className="text-sm leading-6">{blocks}</div>;
}

export function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [engine, setEngine] = useState<EngineStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/assistant", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Status asisten tidak dapat dibaca.");
        if (active) setEngine(payload as EngineStatus);
      })
      .catch((issue) => {
        if (active) setError(issue instanceof Error ? issue.message : "Status asisten tidak dapat dibaca.");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(text = input) {
    const prompt = text.trim();
    if (!prompt || loading) return;
    const next = [...messages, { role: "user" as const, content: prompt }];
    setMessages(next);
    setInput("");
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-10) }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Asisten tidak dapat menjawab.");
      setMessages((current) => [...current, { role: "assistant", content: payload.reply }]);
      setEngine((current) => ({
        engine: payload.engine || current?.engine || "data",
        model: payload.model || current?.model || null,
        provider: payload.provider || current?.provider || "data",
        webSearch: Boolean(payload.webSearch),
        fallbackUsed: Boolean(payload.fallbackUsed),
        message: payload.engine === "generative" ? "Model AI generatif aktif." : "Asisten Data aktif.",
      }));
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Pesan gagal dikirim.");
      setMessages((current) => current.filter((message, index) => !(index === current.length - 1 && message.role === "user" && message.content === prompt)));
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }

  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  function startNewConversation() {
    setMessages([]);
    setInput("");
    setError("");
    inputRef.current?.focus();
  }

  const generative = engine?.engine === "generative";

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6">
      <section className="relative overflow-hidden rounded-[26px] bg-[#10213d] p-6 text-white shadow-xl shadow-slate-900/10 md:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border-[36px] border-white/[0.035]" />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-[10px] font-extrabold uppercase tracking-[.22em] text-[#f0cb68]">BSNPG Intelligence Layer</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">AI Assistant</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">Asisten kerja untuk membaca data personel, organisasi, kegiatan, laporan, dan dokumen BSNPG ONE.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className={"inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold " + (generative ? "border-emerald-300/30 bg-emerald-300/10 text-emerald-100" : "border-amber-300/30 bg-amber-300/10 text-amber-100")}>
              <span className={"h-2 w-2 rounded-full " + (generative ? "bg-emerald-300" : "bg-amber-300")} />
              {engine
                ? (generative
                    ? (engine.provider === "groq"
                    ? "Groq GPT-OSS aktif"
                    : engine.provider === "gemini"
                      ? "Gemini 3.8 Flash" + (engine.fallbackUsed ? " · Cadangan" : "")
                      : "OpenRouter aktif")
                    : "Asisten Data aktif")
                : "Memeriksa koneksi..."}
            </span>
            <button type="button" onClick={startNewConversation} className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10">＋ Percakapan baru</button>
          </div>
        </div>
      </section>

      {!generative && engine && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <strong>Mode Asisten Data.</strong> Asisten membaca data Supabase sesuai hak akses akun. Untuk AI generatif, administrator perlu memasang setidaknya satu API Key provider di Railway Variables. Jangan masukkan kunci API ke percakapan.
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="flex min-h-[620px] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div><h2 className="text-sm font-bold text-[#10213d]">Percakapan</h2><p className="mt-1 text-[11px] text-slate-400">Jawaban mengikuti data dan akses akun yang sedang masuk.</p></div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">BSNPG ONE</span>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-[#fafbfe] p-4 md:p-6" aria-live="polite">
            {messages.length === 0 ? (
              <div className="flex min-h-[440px] flex-col items-center justify-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#10213d] text-2xl text-[#f4c542] shadow-lg shadow-slate-900/10">✦</div>
                <h3 className="mt-5 text-lg font-bold text-[#10213d]">Apa yang perlu dianalisis?</h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">Tanyakan data personel, struktur organisasi, kegiatan, laporan, atau dokumen. Snapshot database diambil setiap kali Anda mengirim pertanyaan.</p>
                <div className="mt-6 grid w-full max-w-2xl gap-2 sm:grid-cols-2">
                  {suggestions.map((item) => (
                    <button key={item.title} type="button" onClick={() => void sendMessage(item.prompt)} disabled={loading} className="rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-[#d5b34f] hover:shadow-sm disabled:opacity-50">
                      <span className="block text-xs font-bold text-[#10213d]">{item.title}</span>
                      <span className="mt-1 block text-xs leading-5 text-slate-500">{item.prompt}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : messages.map((message, index) => (
              <div key={index} className={"flex " + (message.role === "user" ? "justify-end" : "justify-start")}>
                <div className={"max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm md:max-w-[85%] " + (message.role === "user" ? "rounded-br-md bg-[#10213d] text-white" : "rounded-bl-md border border-slate-200 bg-white text-slate-700")}>
                  <div className={"mb-2 text-[9px] font-extrabold uppercase tracking-[.16em] " + (message.role === "user" ? "text-slate-300" : "text-[#b18a1b]")}>{message.role === "user" ? "Anda" : "BSNPG AI"}</div>
                  <div className="break-words">{message.role === "assistant" ? <AssistantMarkdown content={message.content} /> : <p className="whitespace-pre-wrap">{message.content}</p>}</div>
                </div>
              </div>
            ))}
            {loading && <div className="flex justify-start"><div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm"><span className="inline-flex items-center gap-2"><span className="h-2 w-2 animate-pulse rounded-full bg-[#ba8d17]" />Memeriksa sumber dan menyusun jawaban...</span></div></div>}
          </div>

          {error && <div role="alert" className="mx-4 mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 md:mx-6">{error}</div>}
          <form onSubmit={submit} className="border-t border-slate-100 bg-white p-4 md:p-5">
            <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm focus-within:border-[#c4a13a] focus-within:ring-2 focus-within:ring-amber-100">
              <textarea ref={inputRef} rows={2} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={keyDown} placeholder="Tulis pertanyaan tentang BSNPG ONE..." className="max-h-36 min-h-[48px] min-w-0 flex-1 resize-y border-0 bg-transparent px-2 py-2 text-sm outline-none focus:ring-0" />
              <button type="submit" disabled={!input.trim() || loading} className="shrink-0 rounded-xl bg-[#10213d] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#1b355d] disabled:cursor-not-allowed disabled:opacity-40">Kirim ↑</button>
            </div>
            <p className="mt-2 text-[10px] text-slate-400">Enter untuk mengirim · Shift + Enter untuk baris baru · Asisten hanya membaca dan menganalisis data.</p>
          </form>
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#b18a1b]">Kemampuan</p>
            <h3 className="mt-2 text-base font-bold text-[#10213d]">Asisten operasional</h3>
            <ul className="mt-4 space-y-3 text-xs leading-5 text-slate-600">
              <li>✓ Ringkasan personel dan unit organisasi</li>
              <li>✓ Status kegiatan dan laporan</li>
              <li>✓ Pencarian metadata dokumen</li>
              <li>✓ Rekomendasi tindak lanjut dari data yang terbaca</li>
              <li className="text-amber-700">! Data saksi/TPS riil belum tersedia</li>
            </ul>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#b18a1b]">Prinsip keamanan</p>
            <p className="mt-2 text-xs leading-5 text-slate-500">Data diambil di server menggunakan sesi login dan mengikuti aturan akses Supabase. Snapshot tidak menyertakan nama, jabatan individu, nomor telepon, atau email personel. Gemini Free hanya dipakai untuk pertanyaan umum dan hanya menerima pertanyaan terakhir; Google dapat menggunakan konten Free Tier untuk peningkatan produk. Jangan masukkan data rahasia atau pribadi. Kunci model hanya dibaca di server.</p>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-[#10213d] p-5 text-white">
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#f0cb68]">Sumber jawaban</p>
            <p className="mt-2 text-sm font-semibold">{engine?.provider === "groq"
              ? (engine.model === "openai/gpt-oss-20b"
                  ? "Groq · GPT-OSS 20B" + (engine.fallbackUsed ? " · Cadangan" : "")
                  : (engine.webSearch ? "Groq · GPT-OSS 120B · Web Search" : "Groq · GPT-OSS 120B"))
              : engine?.provider === "gemini"
                ? "Gemini · 3.8 Flash" + (engine.fallbackUsed ? " · Cadangan" : "")
                : engine?.provider === "openrouter" ? "OpenRouter" : "Knowledge Base BSNPG"}</p>
            <p className="mt-2 text-xs leading-5 text-slate-300">{engine?.provider === "gemini"
              ? "Provider cadangan untuk pertanyaan umum. Tidak ada pencarian web, riwayat percakapan, atau snapshot internal yang dikirim ke Gemini Free."
              : "Pertanyaan tentang tokoh, fakta publik, sejarah, dan regulasi dapat memakai pencarian web melalui Groq. Data operasional tetap memakai snapshot Supabase sesuai hak akses akun."}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
