import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AnimatePresence, motion } from "framer-motion";
import { HERO_IMAGES } from "@/lib/showcase";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

const CAPTIONS = ["Balloon installations", "Bridal florals", "Backdrops & setups", "Curated gift sets", "Surprise setups"];

/** Left side: the Atelier's work, changing slowly. */
function Gallery() {
  const [i, setI] = useState(0);
  const slides = HERO_IMAGES.slice(0, 8);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 4500);
    return () => clearInterval(t);
  }, [slides.length]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-900">
      <AnimatePresence>
        <motion.img
          key={i}
          src={slides[i].src}
          alt=""
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.6, ease: "easeOut" }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/20" />
      <div className="absolute inset-x-10 bottom-10 flex items-end justify-between text-white">
        <div>
          <p className="font-brand text-5xl leading-none">Nhyira's</p>
          <p className="mt-2 text-sm text-white/80">{CAPTIONS[i % CAPTIONS.length]}</p>
        </div>
        <div className="flex gap-1.5">
          {slides.map((_, n) => (
            <span key={n} className={`h-1 rounded-full transition-all duration-500 ${n === i ? "w-6 bg-white" : "w-1.5 bg-white/40"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminLogin() {
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    document.documentElement.classList.add("admin-theme");
    return () => document.documentElement.classList.remove("admin-theme");
  }, []);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginForm) => {
    setIsLoading(true);
    setError(null);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    setIsLoading(false);

    if (signInError) {
      setError(signInError.message ?? "Invalid email or password");
      return;
    }

    setLocation("/admin/dashboard");
  };

  const field = "h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm shadow-none placeholder:text-slate-400 focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/20";

  return (
    <div className="flex min-h-screen bg-white">
      <div className="relative hidden lg:block lg:w-[58%]">
        <Gallery />
      </div>

      <div className="flex w-full items-center justify-center px-6 py-14 lg:w-[42%]">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-sm">
          <p className="font-brand text-5xl leading-none text-gold">Nhyira's</p>
          <h1 className="mt-8 text-2xl font-medium tracking-tight text-ink">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-500">Sign in to manage your portfolio and enquiries.</p>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="mt-8 space-y-5">
              <FormField
                control={form.control}
                name="email"
                render={({ field: f }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-slate-700">Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="you@example.com" {...f} className={field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field: f }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-slate-700">Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...f} className={field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                disabled={isLoading}
                className="h-12 w-full rounded-xl bg-ink text-sm font-medium text-white transition-colors hover:bg-gold"
              >
                {isLoading ? "Signing in…" : "Sign in"}
              </Button>
              {error && <p className="text-center text-xs text-red-500">{error}</p>}
            </form>
          </Form>
          <p className="mt-8 text-center text-xs text-slate-400">Admin access only. Accounts are added by the Atelier.</p>
        </motion.div>
      </div>
    </div>
  );
}
