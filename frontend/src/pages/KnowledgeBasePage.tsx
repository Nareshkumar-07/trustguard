import React, { useEffect, useState } from "react";
import { BookOpen, ExternalLink, Search } from "lucide-react";
import { api } from "../api";
import type { KnowledgeItem } from "../types";
import { DisclaimerBanner } from "../components/BadgesAndGauges";

export const KnowledgeBasePage: React.FC = () => {
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");

  useEffect(() => {
    api
      .getKnowledge(query, category)
      .then((res) => {
        setItems(res.items);
        setCategories(res.categories);
      })
      .catch(() => {});
  }, [query, category]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Curated Clinical Knowledge Base</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {items.length} structured clinical triage guidelines indexed in TrustGuard’s RAG vector store.
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guidelines, red flags, keywords..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item) => (
          <div
            key={item.doc_id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-blue-100 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                {item.doc_id}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {item.category}
              </span>
            </div>
            <h3 className="flex items-start gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              {item.title}
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{item.content}</p>
            <div className="flex flex-wrap gap-1.5">
              {item.keywords.slice(0, 6).map((kw) => (
                <span key={kw} className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                  {kw}
                </span>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-slate-800">
              <span>{item.source} ({item.effective_date})</span>
              <a
                href={item.source_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                Source <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        ))}
      </div>

      <DisclaimerBanner />
    </div>
  );
};
