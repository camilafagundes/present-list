import { signOutAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

/**
 * Botao de logout: submete uma Server Action (sem JS no cliente).
 */
export function AdminLogoutButton() {
  return (
    <form action={signOutAction}>
      <Button type="submit" variant="outline" size="sm">
        Sair
      </Button>
    </form>
  );
}
