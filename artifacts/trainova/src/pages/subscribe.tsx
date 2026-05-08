import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle } from "lucide-react";

const COUNTRY_CODES = [
  { label: "Saudi Arabia (+966)", value: "+966" },
  { label: "UAE (+971)", value: "+971" },
  { label: "Kuwait (+965)", value: "+965" },
  { label: "Bahrain (+973)", value: "+973" },
  { label: "Qatar (+974)", value: "+974" },
  { label: "Oman (+968)", value: "+968" },
  { label: "Egypt (+20)", value: "+20" },
  { label: "Jordan (+962)", value: "+962" },
  { label: "UK (+44)", value: "+44" },
  { label: "USA (+1)", value: "+1" },
];

const PACKAGES = [
  { label: "Basic Plan — $149/month", value: "Basic Plan|149" },
  { label: "Premium Coaching — $299/month", value: "Premium Coaching|299" },
  { label: "Elite Performance — $399/month", value: "Elite Performance|399" },
  { label: "3-Month Bundle — $749 (save 16%)", value: "3-Month Bundle|749" },
  { label: "6-Month Bundle — $1,299 (save 27%)", value: "6-Month Bundle|1299" },
];

const PAYMENT_METHODS = [
  { label: "Bank Transfer", value: "bank_transfer" },
  { label: "Credit / Debit Card", value: "card" },
  { label: "Cash", value: "cash" },
  { label: "PayPal", value: "paypal" },
  { label: "Crypto", value: "crypto" },
];

const schema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Enter a valid email"),
  countryCode: z.string().min(1, "Select country"),
  phone: z.string().min(5, "Enter phone number"),
  package: z.string().min(1, "Select a package"),
  paymentMethod: z.string().min(1, "Select payment method"),
});

export default function Subscribe() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", countryCode: "+966", phone: "", package: "", paymentMethod: "" },
  });

  async function onSubmit(values: z.infer<typeof schema>) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/public/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          phone: `${values.countryCode}${values.phone}`,
          countryCode: values.countryCode,
          package: values.package,
          paymentMethod: values.paymentMethod,
          coachId: 1,
        }),
      });
      if (!res.ok) throw new Error("Submission failed");
      setSubmitted(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <CheckCircle className="h-16 w-16 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-bold tracking-tight mb-2">Request Submitted!</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Your subscription request has been received. The coach will review your details and contact you shortly to confirm everything.
          </p>
          <p className="text-xs text-muted-foreground mt-4 uppercase tracking-widest">TRAINOVA</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tighter text-primary">TRAINOVA</h1>
          <p className="text-muted-foreground mt-1 text-sm uppercase tracking-widest">Start Your Transformation</p>
        </div>

        <div className="border border-border bg-card">
          {/* Top accent bar */}
          <div className="h-1 bg-primary w-full" />

          <div className="p-8">
            <h2 className="text-xl font-bold mb-1 tracking-tight">Subscribe to Coaching</h2>
            <p className="text-sm text-muted-foreground mb-6">
              Fill out the form below and the coach will contact you to confirm your plan and get started.
            </p>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">

                {/* Full Name */}
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-wider font-semibold">
                      Full Name <span className="text-primary">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Your full name"
                        className="h-11 bg-background"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                {/* Email */}
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-wider font-semibold">
                      Email <span className="text-primary">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="your@email.com"
                        className="h-11 bg-background"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                {/* WhatsApp Phone */}
                <div>
                  <p className="text-xs uppercase tracking-wider font-semibold mb-2">
                    WhatsApp Number <span className="text-primary">*</span>
                  </p>
                  <div className="flex gap-2">
                    <FormField control={form.control} name="countryCode" render={({ field }) => (
                      <FormItem className="w-52 shrink-0">
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-11 bg-background">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {COUNTRY_CODES.map(c => (
                              <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormControl>
                          <Input
                            placeholder="5xxxxxxxx"
                            className="h-11 bg-background"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </div>

                {/* Package */}
                <FormField control={form.control} name="package" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-wider font-semibold">
                      Choose Package <span className="text-primary">*</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-11 bg-background">
                          <SelectValue placeholder="Select a coaching package" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PACKAGES.map(p => (
                          <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                {/* Payment Method */}
                <FormField control={form.control} name="paymentMethod" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-wider font-semibold">
                      Payment Method <span className="text-primary">*</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-11 bg-background">
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PAYMENT_METHODS.map(p => (
                          <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                <p className="text-xs text-muted-foreground border-l-2 border-primary pl-3 py-1">
                  * After receiving your request, the coach will get in touch to confirm all the details about your current condition and goals.
                </p>

                {error && (
                  <p className="text-sm text-destructive bg-destructive/10 px-3 py-2">{error}</p>
                )}

                <Button
                  type="submit"
                  className="w-full h-12 text-base font-semibold tracking-wide"
                  disabled={loading}
                >
                  {loading ? "Submitting..." : "Send Request"}
                </Button>
              </form>
            </Form>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Already a member?{" "}
          <a href="/login" className="text-primary hover:underline">Sign in to your account</a>
        </p>
      </div>
    </div>
  );
}
