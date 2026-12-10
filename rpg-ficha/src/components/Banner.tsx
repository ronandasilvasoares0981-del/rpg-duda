// Banner do site (public/banner.jpg): centralizado dentro do conteúdo, cantos arredondados e brilho roxo, sem cortes.
export default function Banner({ className = '' }: { className?: string }) {
  return (
    <div className={`mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-purple-500/30 shadow-[0_0_40px_rgba(124,58,237,0.25)] ${className}`}>
      <img src="/banner.jpg" alt="RPG da Duda" width={2000} height={667} decoding="async" className="block h-auto w-full" />
    </div>
  )
}
