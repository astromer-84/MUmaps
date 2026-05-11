import Link from "next/link";
import { createSite } from "@/actions/sites";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function NewSitePage() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New site</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Address is geocoded on save (Nominatim).
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
          <CardDescription>Required: name.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={createSite} className="space-y-4">
            <div className="grid gap-1">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="type">Type</Label>
              <select
                id="type"
                name="type"
                className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
              >
                <option value="pit">pit</option>
                <option value="dump">dump</option>
                <option value="jobsite">jobsite</option>
                <option value="yard">yard</option>
                <option value="shop">shop</option>
                <option value="other">other</option>
              </select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="status">Status</Label>
              <select
                id="status"
                name="status"
                className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
              >
                <option value="active">active</option>
                <option value="inactive">inactive</option>
                <option value="pending">pending</option>
              </select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="address">Address</Label>
              <Input id="address" name="address" />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input id="tags" name="tags" placeholder="downtown, scale" />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" rows={4} />
            </div>
            <div className="flex gap-2">
              <Button type="submit">Save</Button>
              <Button variant="outline" asChild>
                <Link href="/sites">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
