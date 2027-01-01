/** Optional "Good to know" notes block. Hidden when there is no text. */
export default function PermitNotes({ text }: { text: string | null }) {
  if (!text) return null;

  return (
    <section aria-labelledby="permit-notes" className="mt-5 max-w-4xl">
      <h2
        id="permit-notes"
        className="text-[11px] font-black uppercase tracking-widest text-slate-500"
      >
        Good to know
      </h2>
      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">
        {text}
      </p>
    </section>
  );
}
