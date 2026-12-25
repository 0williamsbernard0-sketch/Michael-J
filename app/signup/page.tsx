"use client";
import { useState } from "react";
import Link from "next/link";
import Nav from "@/components/Nav";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import { PLAN_PRICES, PlanKey } from "@/lib/promo";

type PaymentMethod = "nowpayments" | "paysafecard" | "paystack";
type VoucherCurrency = "USD" | "EUR";

interface VoucherDraft {
  key: string; // local-only id for React keys / removal, not sent to the server
  currency: VoucherCurrency;
  amount: string;
  pin: string;
  voucherImage: File | null;
  receiptImage: File | null;
}

function newVoucher(): VoucherDraft {
  return {
    key: Math.random().toString(36).slice(2),
    currency: "USD",
    amount: "",
    pin: "",
    voucherImage: null,
    receiptImage: null,
  };
}

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [plan, setPlan] = useState<PlanKey>("basic");
  const basePrice = PLAN_PRICES[plan];

  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{ code: string; price: number } | null>(null);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const price = promo?.price ?? basePrice;

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("nowpayments");
  const [vouchers, setVouchers] = useState<VoucherDraft[]>([newVoucher()]);
  const [submittedPaysafe, setSubmittedPaysafe] = useState(false);

  const selectPlan = (p: PlanKey) => {
    if (p === plan) return;
    setPlan(p);
    // A promo code is only valid for the plan it was applied under.
    setPromo(null);
    setPromoMsg(null);
  };

  const addVoucher = () => {
    if (vouchers.length >= 10) return;
    setVouchers((prev) => [...prev, newVoucher()]);
  };
  const removeVoucher = (key: string) => {
    setVouchers((prev) => (prev.length > 1 ? prev.filter((v) => v.key !== key) : prev));
  };
  const updateVoucher = (key: string, patch: Partial<VoucherDraft>) => {
    setVouchers((prev) => prev.map((v) => (v.key === key ? { ...v, ...patch } : v)));
  };

  const applyPromo = async () => {
    setPromoMsg(null);
    if (!promoInput.trim()) {
      setPromo(null);
      setPromoMsg("Enter a promo code first.");
      return;
    }
    setPromoLoading(true);
    try {
      const res = await fetch("/api/promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoInput, plan }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPromo(null);
        setPromoMsg(data.error || "Invalid promo code.");
      } else {
        setPromo({ code: data.code, price: data.price });
        setPromoMsg(`Code ${data.code} applied. You pay $${data.price}.`);
      }
    } catch {
      setPromo(null);
      setPromoMsg("Couldn't check the code. Try again.");
    }
    setPromoLoading(false);
  };

  const validatePaysafeVouchers = (): string | null => {
    for (let i = 0; i < vouchers.length; i++) {
      const v = vouchers[i];
      if (!v.amount || Number(v.amount) <= 0) {
        return `Voucher ${i + 1}: enter the voucher's value.`;
      }
      if (!/^\d{16}$/.test(v.pin)) {
        return `Voucher ${i + 1}: PIN must be 16 digits.`;
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name || !email || !password) {
      setError("Fill in your name, email, and password.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (promoInput.trim() && !promo) {
      setError("Tap Apply to use your promo code, or clear the box.");
      return;
    }
    if (paymentMethod === "paysafecard") {
      const voucherError = validatePaysafeVouchers();
      if (voucherError) {
        setError(voucherError);
        return;
      }
    }

    setLoading(true);
    const supabase = getSupabaseBrowser();
    try {
      // Step 1: create the Supabase Auth user (same for all payment methods).
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } },
      });

      // Supabase may start a session on sign-up. A new user must NEVER be
      // logged in until they've paid and an admin has approved them, so
      // always end any session right away.
      await supabase.auth.signOut();

      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      if (paymentMethod === "nowpayments") {
        // Step 2: create the NOWPayments invoice via our API route.
        const res = await fetch("/api/nowpayments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, plan, promo: promo?.code }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Couldn't start checkout. Try again.");
          setLoading(false);
          return;
        }

        // Step 3: send them to pay. They stay logged out.
        window.location.href = data.invoice_url;
        return;
      }

      if (paymentMethod === "paystack") {
        // Step 2: create the Paystack transaction via our API route.
        const res = await fetch("/api/paystack", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, plan, promo: promo?.code }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Couldn't start checkout. Try again.");
          setLoading(false);
          return;
        }

        // Step 3: send them to Paystack's hosted checkout. They stay logged out.
        window.location.href = data.authorization_url;
        return;
      }

      // PaysafeCard: submit the voucher(s) as multipart form data.
      const form = new FormData();
      form.set("name", name);
      form.set("email", email);
      form.set("plan", plan);
      if (promo?.code) form.set("promo", promo.code);
      form.set("voucher_count", String(vouchers.length));
      vouchers.forEach((v, i) => {
        form.set(`currency_${i}`, v.currency);
        form.set(`amount_${i}`, v.amount);
        form.set(`pin_${i}`, v.pin);
        if (v.voucherImage) form.set(`voucher_image_${i}`, v.voucherImage);
        if (v.receiptImage) form.set(`receipt_image_${i}`, v.receiptImage);
      });

      const res = await fetch("/api/paysafecard", { method: "POST", body: form });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Couldn't submit your voucher(s). Try again.");
        setLoading(false);
        return;
      }

      // No redirect — there's no external checkout page for a voucher.
      // The signup is now pending_approval, same as a finished NOWPayments
      // order, waiting on an admin to verify it.
      setSubmittedPaysafe(true);
      setLoading(false);
    } catch (err) {
      await supabase.auth.signOut();
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  if (submittedPaysafe) {
    return (
      <div className="min-h-screen bg-[#12151A] text-[#F1ECDF] font-body">
        <Nav />
        <main className="pt-32 pb-20 px-5 flex justify-center">
          <div className="w-full max-w-md text-center">
            <h1 className="font-display text-3xl mb-4">Voucher(s) received</h1>
            <p className="text-sm text-[#B8B2A2]">
              We&rsquo;ve received your PaysafeCard voucher details for <strong>{email}</strong>.
              A team member will verify them and approve your account — you&rsquo;ll get an email
              as soon as that&rsquo;s done, and you can log in from there.
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#12151A] text-[#F1ECDF] font-body">
      <Nav />
      <main className="pt-32 pb-20 px-5 flex justify-center">
        <div className="w-full max-w-md">
          <h1 className="font-display text-3xl mb-2">Join the Society</h1>
          <p className="text-sm text-[#B8B2A2] mb-6">
            Billed once a year. Cancel or don&rsquo;t renew anytime.
          </p>

          {/* --- Plan toggle --- */}
          <div className="grid grid-cols-2 gap-2 mb-6">
            <button
              type="button"
              onClick={() => selectPlan("basic")}
              className={`rounded-lg border-2 px-4 py-4 text-left transition ${
                plan === "basic"
                  ? "border-[#C9A227] bg-[#C9A227]/10"
                  : "border-white/10 hover:border-white/30"
              }`}
            >
              <div className="text-xs text-[#B8B2A2] mb-1">Standard</div>
              <div className="font-display text-2xl text-[#C9A227]">
                ${PLAN_PRICES.basic}
                <span className="text-xs font-body text-[#B8B2A2]"> / year</span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => selectPlan("premium")}
              className={`rounded-lg border-2 px-4 py-4 text-left transition ${
                plan === "premium"
                  ? "border-[#C9A227] bg-[#C9A227]/10"
                  : "border-white/10 hover:border-white/30"
              }`}
            >
              <div className="text-xs text-[#B8B2A2] mb-1">Premium</div>
              <div className="font-display text-2xl text-[#C9A227]">
                ${PLAN_PRICES.premium}
                <span className="text-xs font-body text-[#B8B2A2]"> / year</span>
              </div>
            </button>
          </div>

          <div className="rounded-lg border-2 border-[#C9A227] bg-[#C9A227]/10 p-5 mb-6 text-center">
            <div className="font-display text-3xl text-[#C9A227]">
              ${price}
              <span className="text-sm font-body text-[#B8B2A2]"> / year</span>
              {promo && (
                <span className="text-sm font-body line-through text-[#B8B2A2] ml-2">
                  ${basePrice}
                </span>
              )}
            </div>
            <p className="text-xs text-[#B8B2A2] mt-1">
              No monthly option — annual membership only.
            </p>
          </div>

          {plan === "basic" ? (
            <ul className="grid grid-cols-2 gap-2 text-xs text-[#B8B2A2] mb-6">
              <li>✓ All exclusive videos</li>
              <li>✓ Live session access</li>
              <li>✓ Community access</li>
              <li>✓ Fellowship application</li>
            </ul>
          ) : (
            <ul className="space-y-1.5 text-xs text-[#B8B2A2] mb-6">
              <li>✓ All exclusive videos</li>
              <li>✓ Live session access</li>
              <li>✓ Exclusive community access</li>
              <li>✓ Fellowship application</li>
              <li>
                ✓ VIP invitations to Michael B. Jordan&rsquo;s private &amp; public events
                (membership badge &amp; entry ticket included)
              </li>
              <li>✓ Direct call &amp; meeting requests with Michael or his team (subject to availability)</li>
              <li>✓ Business &amp; idea promotion within the MBJSociety community</li>
              <li>✓ Monthly exclusive MBJ merchandise delivered to your doorstep</li>
              <li>✓ Access to undisclosed premium-only experiences</li>
              <li className="text-[#C9A227] pt-1">
                Plus: additional exclusive privileges reserved for Premium members.
              </li>
            </ul>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-[#B8B2A2] mb-1.5">Full name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md bg-[#161A20] border border-white/10 px-4 py-3 text-sm"
                placeholder="Your full name"
              />
            </div>
            <div>
              <label className="block text-xs text-[#B8B2A2] mb-1.5">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md bg-[#161A20] border border-white/10 px-4 py-3 text-sm"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-xs text-[#B8B2A2] mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md bg-[#161A20] border border-white/10 px-4 py-3 text-sm"
                placeholder="At least 8 characters"
              />
            </div>

            <div>
              <label className="block text-xs text-[#B8B2A2] mb-1.5">
                Promo code (optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value);
                    if (promo) {
                      setPromo(null);
                      setPromoMsg(null);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void applyPromo();
                    }
                  }}
                  className="flex-1 rounded-md bg-[#161A20] border border-white/10 px-4 py-3 text-sm uppercase"
                  placeholder="Enter code"
                />
                <button
                  type="button"
                  onClick={applyPromo}
                  disabled={promoLoading}
                  className="rounded-md border border-white/20 px-4 text-sm hover:border-[#C9A227] transition disabled:opacity-60"
                >
                  {promoLoading ? "…" : "Apply"}
                </button>
              </div>
              {promoMsg && (
                <p
                  className={`text-xs mt-1.5 ${
                    promo ? "text-[#C9A227]" : "text-[#E0716B]"
                  }`}
                >
                  {promoMsg}
                </p>
              )}
            </div>

            {/* --- Payment method --- */}
            <div>
              <label className="block text-xs text-[#B8B2A2] mb-1.5">Payment method</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("nowpayments")}
                  className={`rounded-md border px-3 py-3 text-xs sm:text-sm transition ${
                    paymentMethod === "nowpayments"
                      ? "border-[#C9A227] text-[#C9A227] bg-[#C9A227]/10"
                      : "border-white/10 text-[#B8B2A2] hover:border-white/30"
                  }`}
                >
                  Crypto (NOWPayments)
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("paystack")}
                  className={`rounded-md border px-3 py-3 text-xs sm:text-sm transition ${
                    paymentMethod === "paystack"
                      ? "border-[#C9A227] text-[#C9A227] bg-[#C9A227]/10"
                      : "border-white/10 text-[#B8B2A2] hover:border-white/30"
                  }`}
                >
                  Card
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("paysafecard")}
                  className={`rounded-md border px-3 py-3 text-xs sm:text-sm transition ${
                    paymentMethod === "paysafecard"
                      ? "border-[#C9A227] text-[#C9A227] bg-[#C9A227]/10"
                      : "border-white/10 text-[#B8B2A2] hover:border-white/30"
                  }`}
                >
                  PaysafeCard
                </button>
              </div>
              <p className="text-[11px] text-[#B8B2A2] mt-2">
                Card payments are now processed through Paystack to better support
                members from Africa (South Africa, Nigeria, Kenya), the USA, and
                other countries — some members had previously reported payment
                declines.
              </p>
            </div>

            {paymentMethod === "paysafecard" && (
              <div className="space-y-4 rounded-lg border border-white/10 p-4">
                <p className="text-xs text-[#B8B2A2]">
                  Enter the details of each PaysafeCard voucher you&rsquo;re paying with. You can
                  add more than one, in different currencies, if needed.
                </p>

                {vouchers.map((v, i) => (
                  <div
                    key={v.key}
                    className="space-y-3 rounded-md bg-[#161A20] border border-white/10 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#F1ECDF]">
                        Voucher {i + 1}
                      </span>
                      {vouchers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeVoucher(v.key)}
                          className="text-[11px] text-[#E0716B] hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-[#B8B2A2] mb-1">Currency</label>
                        <select
                          value={v.currency}
                          onChange={(e) =>
                            updateVoucher(v.key, {
                              currency: e.target.value as VoucherCurrency,
                            })
                          }
                          className="w-full rounded-md bg-[#12151A] border border-white/10 px-3 py-2.5 text-sm"
                        >
                          <option value="USD">USD $</option>
                          <option value="EUR">EUR €</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#B8B2A2] mb-1">
                          Voucher value
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={v.amount}
                          onChange={(e) => updateVoucher(v.key, { amount: e.target.value })}
                          placeholder="25.00"
                          className="w-full rounded-md bg-[#12151A] border border-white/10 px-3 py-2.5 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#B8B2A2] mb-1">
                        16-digit PaysafeCard PIN
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={16}
                        value={v.pin}
                        onChange={(e) =>
                          updateVoucher(v.key, { pin: e.target.value.replace(/\D/g, "") })
                        }
                        placeholder="0000000000000000"
                        className="w-full rounded-md bg-[#12151A] border border-white/10 px-3 py-2.5 text-sm tracking-widest"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-[#B8B2A2] mb-1">
                          Voucher image
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            updateVoucher(v.key, {
                              voucherImage: e.target.files?.[0] ?? null,
                            })
                          }
                          className="w-full text-xs text-[#B8B2A2] file:mr-2 file:rounded file:border-0 file:bg-white/10 file:px-2 file:py-1.5 file:text-xs file:text-[#F1ECDF]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#B8B2A2] mb-1">
                          Purchase receipt
                        </label>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={(e) =>
                            updateVoucher(v.key, {
                              receiptImage: e.target.files?.[0] ?? null,
                            })
                          }
                          className="w-full text-xs text-[#B8B2A2] file:mr-2 file:rounded file:border-0 file:bg-white/10 file:px-2 file:py-1.5 file:text-xs file:text-[#F1ECDF]"
                        />
                      </div>
                    </div>
                  </div>
                ))}

                {vouchers.length < 10 && (
                  <button
                    type="button"
                    onClick={addVoucher}
                    className="w-full rounded-md border border-dashed border-white/20 py-2.5 text-xs text-[#B8B2A2] hover:border-[#C9A227] hover:text-[#C9A227] transition"
                  >
                    + Add Another Voucher
                  </button>
                )}
              </div>
            )}

            {error && <p className="text-sm text-[#E0716B]">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-[#C9A227] text-[#12151A] font-semibold py-3 text-sm hover:brightness-110 transition disabled:opacity-60"
            >
              {loading
                ? "Submitting…"
                : paymentMethod === "nowpayments"
                ? `Continue to Payment — $${price}/year`
                : paymentMethod === "paystack"
                ? `Continue to Payment — $${price}/year`
                : "Submit Voucher(s) for Review"}
            </button>
            <p className="text-[11px] text-[#B8B2A2] text-center">
              {paymentMethod === "nowpayments"
                ? "Paid via crypto through NOWPayments. You'll be redirected to complete payment securely."
                : paymentMethod === "paystack"
                ? "Paid by card through Paystack. You'll be redirected to complete payment securely."
                : "Your voucher(s) will be verified by our team before your account is approved."}
            </p>
          </form>

          <p className="text-sm text-[#B8B2A2] mt-6 text-center">
            Already a member?{" "}
            <Link href="/login" className="text-[#C9A227]">
              Sign in →
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}