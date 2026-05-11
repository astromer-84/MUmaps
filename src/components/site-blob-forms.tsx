"use client";

import { useState, useTransition } from "react";
import { uploadSiteDocument, uploadSitePhoto } from "@/actions/uploads";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SiteBlobForms({ siteId }: { siteId: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form
        className="space-y-2 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
        onSubmit={(e) => {
          e.preventDefault();
          setMsg(null);
          const fd = new FormData(e.currentTarget);
          start(async () => {
            const res = await uploadSitePhoto(siteId, fd);
            if ("error" in res && res.error) setMsg(res.error);
            else setMsg("Photo uploaded.");
            e.currentTarget.reset();
          });
        }}
      >
        <p className="font-medium">Photo</p>
        <div className="grid gap-1">
          <Label htmlFor={`ph-${siteId}`}>File</Label>
          <Input
            id={`ph-${siteId}`}
            name="file"
            type="file"
            accept="image/*"
            required
          />
        </div>
        <div className="grid gap-1">
          <Label htmlFor={`cap-${siteId}`}>Caption</Label>
          <Input id={`cap-${siteId}`} name="caption" />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Uploading…" : "Upload photo"}
        </Button>
      </form>

      <form
        className="space-y-2 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
        onSubmit={(e) => {
          e.preventDefault();
          setMsg(null);
          const fd = new FormData(e.currentTarget);
          start(async () => {
            const res = await uploadSiteDocument(siteId, fd);
            if ("error" in res && res.error) setMsg(res.error);
            else setMsg("Document uploaded.");
            e.currentTarget.reset();
          });
        }}
      >
        <p className="font-medium">Document</p>
        <div className="grid gap-1">
          <Label htmlFor={`doc-${siteId}`}>File</Label>
          <Input id={`doc-${siteId}`} name="file" type="file" required />
        </div>
        <div className="grid gap-1">
          <Label htmlFor={`lbl-${siteId}`}>Label</Label>
          <select
            id={`lbl-${siteId}`}
            name="label"
            className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
          >
            <option value="permit">permit</option>
            <option value="insurance">insurance</option>
            <option value="cert">cert</option>
            <option value="other">other</option>
          </select>
        </div>
        <div className="grid gap-1">
          <Label htmlFor={`exp-${siteId}`}>Expires (optional)</Label>
          <Input id={`exp-${siteId}`} name="expiresOn" type="date" />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Uploading…" : "Upload document"}
        </Button>
      </form>
      {msg ? <p className="text-sm text-zinc-600 md:col-span-2">{msg}</p> : null}
    </div>
  );
}
