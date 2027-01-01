export default function SectionEmpty({ label = "Yet to be added" }: { label?: string }) {
  return <p className="text-sm text-slate-400">{label}</p>;
}
