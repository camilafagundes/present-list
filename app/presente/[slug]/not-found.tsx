import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GiftNotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-4xl flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-bold">Presente não encontrado</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        O presente que você procura não existe, foi removido ou não está mais
        disponível.
      </p>
      <Button asChild>
        <Link href="/">Voltar à lista</Link>
      </Button>
    </main>
  );
}
