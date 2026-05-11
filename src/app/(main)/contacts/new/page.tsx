import Link from "next/link";
import { createContact } from "@/actions/contacts";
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

export default function NewContactPage() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New contact</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
          <CardDescription>Phone helps dedupe on import.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={createContact} className="space-y-4">
            <div className="grid gap-1">
              <Label htmlFor="company">Company</Label>
              <Input id="company" name="company" />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="role">Role</Label>
              <select
                id="role"
                name="role"
                className="h-10 rounded-md border border-zinc-300 bg-transparent px-2 dark:border-zinc-700"
              >
                {["trucking", "broker", "operator", "customer", "other"].map(
                  (r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  )
                )}
              </select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="truckCount">Truck count</Label>
              <Input id="truckCount" name="truckCount" type="number" min={0} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="equipment">Equipment</Label>
              <Textarea id="equipment" name="equipment" rows={2} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="hourlyRate">Hourly rate</Label>
              <Input id="hourlyRate" name="hourlyRate" />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" rows={3} />
            </div>
            <div className="flex gap-2">
              <Button type="submit">Save</Button>
              <Button variant="outline" asChild>
                <Link href="/contacts">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
