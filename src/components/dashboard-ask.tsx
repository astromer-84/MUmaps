"use client";

import { useState, useTransition } from "react";
import { askOperationsAssistant } from "@/actions/ai-ask";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function DashboardAsk() {
  const [q, setQ] = useState("");
  const [out, setOut] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function run() {
    setErr(null);
    setOut(null);
    start(async () => {
      const res = await askOperationsAssistant(q);
      if ("error" in res) {
        if (res.error === "missing_ai_key") {
          setErr("Add OPENAI_API_KEY or AI_GATEWAY_API_KEY to .env.local.");
        } else {
          setErr(res.error ?? "Request failed");
        }
        return;
      }
      setOut(res.answer);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ask (AI)</CardTitle>
        <CardDescription>
          Uses your saved sites and materials (first 40 sites). Configure an AI
          key to enable.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Textarea
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Example: Which pits list 3/4 crushed stone under $20/ton?"
          rows={3}
        />
        <Button type="button" disabled={pending || !q.trim()} onClick={run}>
          {pending ? "Thinking…" : "Ask"}
        </Button>
        {err ? (
          <p className="text-sm text-red-600 dark:text-red-400">{err}</p>
        ) : null}
        {out ? (
          <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3 text-sm whitespace-pre-wrap dark:border-zinc-800 dark:bg-zinc-900">
            {out}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
