import { MoodFace } from "@/components/MoodFace";

export type IllustrationName = "empty-journal" | "empty-filter" | "empty-summary" | "header-calm" | "auth-hero";

/**
 * Grafik dekoratif dari karakter mood Instride, supaya seluruh aplikasi memakai satu bahasa visual
 * (sebelumnya ilustrasi garis yang gayanya berbeda). Ukuran ikut `className` pembungkus.
 */
const CAST: Record<IllustrationName, number[]> = {
  "empty-journal": [3],
  "empty-filter": [2, 3],
  "empty-summary": [3, 4, 5],
  "header-calm": [4, 5],
  "auth-hero": [1, 2, 3, 4, 5],
};

export function Illustration({ name, className = "" }: { name: IllustrationName; className?: string }) {
  const faces = CAST[name];
  return (
    <div aria-hidden="true" className={`flex items-end justify-center gap-2 ${className}`}>
      {faces.map((v, i) => (
        // Karakter tengah sedikit lebih besar dan lebih tinggi
        <MoodFace key={v} value={v} className={faces.length > 1 && i === Math.floor(faces.length / 2) ? "h-full w-auto" : "h-3/4 w-auto"} />
      ))}
    </div>
  );
}
