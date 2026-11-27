import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Store, Bike, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { usePreferences } from "@/lib/preferences";
import BrandMark from "@/components/BrandMark";
import PreferencesToggle from "@/components/PreferencesToggle";

export default function Espace() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { tr } = usePreferences();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await base44.auth.me();
        // L'administration est un espace à part : elle ne choisit ni rôle commerçant ni livreur.
        if (me.role === "admin") {
          navigate("/admin", { replace: true });
          return;
        }
        const wanted = params.get("role");
        if ((wanted === "commercant" || wanted === "livreur") && me.account_type !== wanted) {
          const updated = await base44.auth.updateMe({ account_type: wanted });
          if (!cancelled) setUser({ ...me, ...(updated || {}), account_type: wanted });
          return;
        }
        if (!cancelled) setUser(me);
      } catch (error) {
        const status = error?.status || error?.response?.status;
        if (status === 401) {
          base44.auth.redirectToLogin("/espace");
          return;
        }
        throw error;
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params]);

  useEffect(() => {
    if (!user?.account_type) return;
    if (user.account_type === "commercant") navigate("/commercant", { replace: true });
    if (user.account_type === "livreur") navigate("/livreur", { replace: true });
  }, [user, navigate]);

  const choose = async (role) => {
    setSaving(role);
    try {
      await base44.auth.updateMe({ account_type: role });
      window.location.href = role === "commercant" ? "/commercant" : "/livreur";
    } finally {
      setSaving("");
    }
  };

  if (loading || user?.account_type) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const options = [
    {
      role: "commercant",
      icon: Store,
      title: tr("Je suis commerçant", "I am a merchant"),
      text: tr(
        "Je vends mes produits et je confie la course à un livreur.",
        "I sell my products and hand the delivery over to a courier."
      ),
    },
    {
      role: "livreur",
      icon: Bike,
      title: tr("Je suis livreur", "I am a courier"),
      text: tr(
        "Je choisis les courses et les produits que je souhaite livrer.",
        "I pick the deliveries and products I want to deliver."
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-5">
        <BrandMark />
        <PreferencesToggle />
      </div>
      <main className="mx-auto w-full max-w-lg px-5 pb-16">
        <h1 className="mt-6 text-3xl font-semibold leading-tight">
          {tr("Choisissez votre espace", "Choose your space")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {tr(
            "Ce choix définit ce que vous pouvez faire dans Pléchap.",
            "This choice defines what you can do in Pléchap."
          )}
        </p>
        <div className="mt-6 space-y-3">
          {options.map(({ role, icon: Icon, title, text }) => (
            <button
              key={role}
              type="button"
              onClick={() => choose(role)}
              disabled={Boolean(saving)}
              className="soft-card flex w-full items-center gap-4 p-5 text-left transition-transform active:scale-[0.99] disabled:opacity-60"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                {saving === role ? <Loader2 className="h-5 w-5 animate-spin" /> : <Icon className="h-5 w-5" />}
              </span>
              <span className="min-w-0">
                <span className="block text-base font-semibold">{title}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{text}</span>
              </span>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}