import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background p-6 text-center">
      <p className="text-5xl font-bold">404</p>
      <p className="text-muted-foreground">This page is not part of the document.</p>
      <Link href="/">
        <Button>Back to the editor</Button>
      </Link>
    </main>
  );
}
