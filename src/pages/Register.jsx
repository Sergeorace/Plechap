import React, { useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Lock, Loader2, Store, Bike, UserPlus, ArrowLeft } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import AuthLayout from "@/components/AuthLayout";
import GoogleIcon from "@/components/GoogleIcon";
import { toast } from "@/components/ui/use-toast";
import { safeReturnTo } from "@/lib/authReturnTo";
import { continueMfa } from "@/lib/authMfa";
import { usePreferences } from "@/lib/preferences";
import { callTrackard } from "@/api/trackard";

const emptyForm = {
  email: "",
  password: "",
  confirmPassword: "",
  display_name: "",
  phone: "",
  shop_name: "",
  zone: "",
  vehicle: "",
};

export default function Register() {
  const { tr } = usePreferences();
  const [role, setRole] = useState("");
  const [step, setStep] = useState("role");
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!role) {
      setError(tr("Choisissez d'abord votre rôle.", "Choose your role first."));
      return;
    }
    if (role === "commercant" && !form.shop_name.trim()) {
      setError(tr("Le nom de la boutique est obligatoire.", "Shop name is required."));
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError(tr("Les deux mots de passe ne correspondent pas", "The two passwords do not match"));
      return;
    }
    setLoading(true);
    try {
      await base44.auth.register({ email: form.email, password: form.password });
      setStep("otp");
    } catch (err) {
      setError(tr("La création du compte a échoué", "Account creation failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setError("");
    setLoading(true);
    // Espace attribué d'office par le rôle choisi : aucune validation administrative préalable.
    const space = role === "commercant" ? "/commercant" : "/livreur";
    try {
      const result = await base44.auth.verifyOtp({ email: form.email, otpCode });
      if (result?.mfa_required) {
        await continueMfa(result, space);
        return;
      }
      if (result?.access_token) {
        base44.auth.setToken(result.access_token);
      }
      const profile = {
        account_type: role,
        display_name: form.display_name || (role === "commercant" ? form.shop_name : ""),
        phone: form.phone,
        ...(role === "commercant" ? { shop_name: form.shop_name } : {}),
        ...(role === "livreur" ? { zone: form.zone, vehicle: form.vehicle } : {}),
      };
      let profiled = true;
      try {
        await base44.auth.updateMe(profile);
        if (role === "livreur") {
          await callTrackard("courier_register", {
            full_name: form.display_name,
            phone: form.phone,
            zone: form.zone,
            vehicle: form.vehicle,
          });
        }
      } catch (profileError) {
        // Le compte existe déjà et la session est ouverte : on ne bloque pas l'accès.
        profiled = false;
      }
      window.location.href = profiled ? space : `/espace?role=${role}`;
    } catch (err) {
      setError(tr("Code de vérification invalide", "Invalid verification code"));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    try {
      await base44.auth.resendOtp(form.email);
      toast({
        title: tr("Code envoyé", "Code sent"),
        description: tr("Consultez votre e-mail pour le nouveau code.", "Check your email for the new code."),
      });
    } catch (err) {
      setError(tr("Impossible de renvoyer le code", "Could not resend the code"));
    }
  };

  const handleGoogle = () => {
    const dest = role === "commercant" || role === "livreur" ? `/espace?role=${role}` : safeReturnTo();
    base44.auth.loginWithProvider("google", dest);
  };

  if (step === "otp") {
    return (
      <AuthLayout
        icon={Mail}
        title={tr("Vérifiez votre e-mail", "Check your email")}
        subtitle={tr(`Code envoyé à ${form.email}`, `Code sent to ${form.email}`)}
      >
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>
        )}
        <div className="flex justify-center mb-6">
          <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode} autoFocus autoComplete="one-time-code">
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
        </div>
        <Button className="w-full h-12 font-medium" onClick={handleVerify} disabled={loading || otpCode.length < 6}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {tr("Vérification…", "Verifying…")}
            </>
          ) : (
            tr("Vérifier", "Verify")
          )}
        </Button>
        <p className="text-center text-sm text-muted-foreground mt-4">
          {tr("Code non reçu ?", "No code?")}{" "}
          <button onClick={handleResend} className="text-primary font-medium hover:underline">
            {tr("Renvoyer", "Resend")}
          </button>
        </p>
      </AuthLayout>
    );
  }

  if (step === "role") {
    const options = [
      {
        value: "commercant",
        icon: Store,
        title: tr("Je suis commerçant", "I am a merchant"),
        text: tr("Je vends mes produits et je confie la course à un livreur.", "I sell my products and hand the delivery to a courier."),
      },
      {
        value: "livreur",
        icon: Bike,
        title: tr("Je suis livreur", "I am a courier"),
        text: tr("Je choisis les courses et les produits que je livre.", "I choose the deliveries and products I run."),
      },
    ];

    return (
      <AuthLayout
        icon={UserPlus}
        title={tr("Créer un compte", "Create an account")}
        subtitle={tr("Votre rôle se choisit ici, une fois pour toutes", "Your role is chosen here, once and for all")}
        footer={
          <>
            {tr("Déjà inscrit ?", "Already have an account?")}{" "}
            <Link to="/login" className="text-primary font-medium hover:underline">
              {tr("Se connecter", "Sign in")}
            </Link>
          </>
        }
      >
        <div className="space-y-3">
          {options.map(({ value, icon: Icon, title, text }) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setRole(value);
                setStep("details");
              }}
              className="flex w-full items-center gap-4 rounded-2xl border border-border p-4 text-left transition-colors hover:border-primary/60 hover:bg-muted/40"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{title}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{text}</span>
              </span>
            </button>
          ))}
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      icon={role === "commercant" ? Store : Bike}
      title={role === "commercant" ? tr("Compte commerçant", "Merchant account") : tr("Compte livreur", "Courier account")}
      subtitle={tr("Renseignez vos informations", "Fill in your details")}
      footer={
        <>
          {tr("Déjà inscrit ?", "Already have an account?")}{" "}
          <Link to="/login" className="text-primary font-medium hover:underline">
            {tr("Se connecter", "Sign in")}
          </Link>
        </>
      }
    >
      <button
        type="button"
        onClick={() => setStep("role")}
        className="mb-5 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> {tr("Changer de rôle", "Change role")}
      </button>

      <Button variant="outline" className="w-full h-12 text-sm font-medium mb-5" onClick={handleGoogle}>
        <GoogleIcon className="w-5 h-5 mr-2" />
        {tr("Continuer avec Google", "Continue with Google")}
      </Button>

      {error && <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        {role === "commercant" ? (
          <div className="space-y-2">
            <Label htmlFor="shop_name">{tr("Nom de la boutique *", "Shop name *")}</Label>
            <Input
              id="shop_name"
              placeholder={tr("Ex : Ama Mode", "E.g. Ama Fashion")}
              value={form.shop_name}
              onChange={set("shop_name")}
              className="h-12"
              required
            />
            <p className="text-xs text-muted-foreground">
              {tr("Ce nom sera affiché sur votre boutique et sur le marché.", "This name is shown on your shop and on the market.")}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="display_name">{tr("Nom complet", "Full name")}</Label>
            <Input id="display_name" value={form.display_name} onChange={set("display_name")} className="h-12" required />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="phone">{tr("Téléphone", "Phone")}</Label>
          <Input id="phone" type="tel" placeholder="+228 90 00 00 00" value={form.phone} onChange={set("phone")} className="h-12" required />
        </div>

        {role === "livreur" ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="zone">{tr("Zone", "Zone")}</Label>
              <Input id="zone" placeholder="Adidogomé" value={form.zone} onChange={set("zone")} className="h-12" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="vehicle">{tr("Véhicule", "Vehicle")}</Label>
              <Input id="vehicle" placeholder="Yamaha 125" value={form.vehicle} onChange={set("vehicle")} className="h-12" />
            </div>
          </div>
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="email">{tr("E-mail", "Email")}</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={set("email")}
              className="pl-10 h-12"
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">{tr("Mot de passe", "Password")}</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              value={form.password}
              onChange={set("password")}
              className="pl-10 h-12"
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirm">{tr("Confirmer le mot de passe", "Confirm password")}</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="confirm"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              value={form.confirmPassword}
              onChange={set("confirmPassword")}
              className="pl-10 h-12"
              required
            />
          </div>
        </div>

        <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {tr("Création du compte…", "Creating account…")}
            </>
          ) : (
            tr("Créer mon compte", "Create my account")
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}