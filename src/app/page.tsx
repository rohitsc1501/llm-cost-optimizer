import { Calculator } from "@/components/Calculator";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4">
      <section className="py-10 text-center sm:py-14">
        <h1 className="mx-auto max-w-3xl text-balance text-3xl font-extrabold tracking-tight sm:text-5xl">
          You&apos;re probably overpaying for your LLM API
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-pretty text-base text-slate-600 sm:text-lg">
          Describe your workload. In seconds, see which cheaper models meet your quality bar, the caching and batch
          discounts you&apos;re missing, and what it adds up to per year.
        </p>
      </section>
      <Calculator />
    </div>
  );
}
