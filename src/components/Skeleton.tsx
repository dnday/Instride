/**
 * Komponen skeleton yang dapat dipakai ulang agar bentuk pemuatan mengikuti tata letak asli
 * (mencegah lompatan layout) dan mematikan animasi saat prefers-reduced-motion: reduce.
 */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-xl bg-brand-100/60 animate-pulse motion-reduce:animate-none ${className}`}
    />
  );
}

/** Skeleton untuk halaman Catatan Harian (/dashboard). */
export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat formulir catatan" className="space-y-4">
      <div className="card card-raised rounded-3xl space-y-4">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
        <div className="grid grid-cols-5 gap-2 pt-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <Skeleton className="h-12 w-12 sm:h-16 sm:w-16 rounded-full" />
              <Skeleton className="h-3 w-10" />
            </div>
          ))}
        </div>
      </div>
      <div className="card card-raised rounded-3xl space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <Skeleton className="h-4 w-64 max-w-full" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-14 w-full rounded-full" />
    </div>
  );
}

/** Skeleton untuk halaman Dashboard Saya (/ringkasan). */
export function SummarySkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat ringkasan" className="space-y-6">
      <div className="rounded-2xl border border-brand-100 bg-surface-raised p-6 sm:p-8 space-y-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Skeleton className="h-20 w-20 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-6 w-full max-w-md" />
            <Skeleton className="h-6 w-3/4 max-w-sm" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 w-36 rounded-full" />
          <Skeleton className="h-9 w-40 rounded-full" />
          <Skeleton className="h-9 w-36 rounded-full" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="card card-raised lg:col-span-3 space-y-4">
          <Skeleton className="h-7 w-40" />
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: 35 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square w-full" />
            ))}
          </div>
        </div>
        <div className="card card-raised lg:col-span-2 space-y-4">
          <Skeleton className="h-7 w-44" />
          <div className="space-y-4 pt-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-2">
                <div className="flex justify-between">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card card-raised space-y-4">
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

/** Skeleton untuk halaman Riwayat Jurnal (/riwayat). */
export function HistorySkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat riwayat" className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="card space-y-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-5 w-48 max-w-full" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <div className="rounded-xl bg-surface p-4 space-y-2">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Skeleton untuk halaman Campus Dashboard (/campus-dashboard). */
export function CampusSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat statistik kampus" className="space-y-6">
      <Skeleton className="h-4 w-44" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="bg-surface-raised rounded-2xl border border-brand-100 p-5 space-y-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-4 w-36" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-surface-raised rounded-2xl border border-brand-100 p-5 sm:p-6 space-y-4">
          <Skeleton className="h-5 w-52" />
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-56 w-full" />
        </div>
        <div className="bg-surface-raised rounded-2xl border border-brand-100 p-5 sm:p-6 space-y-4">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-full rounded-full mt-4" />
          <div className="space-y-3 pt-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex justify-between">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-12" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Skeleton untuk halaman Profil & Pengaturan (/profil). */
export function ProfileSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat profil" className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="card space-y-4 self-start">
        <Skeleton className="h-16 w-16 rounded-full" />
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
      <div className="lg:col-span-2 space-y-4">
        <div className="card space-y-4">
          <Skeleton className="h-6 w-36" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
          <Skeleton className="h-11 w-36 rounded-full" />
        </div>
        <div className="card space-y-4">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
}
