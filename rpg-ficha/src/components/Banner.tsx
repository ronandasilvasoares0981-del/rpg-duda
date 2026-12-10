// Banner do site (public/banner.jpg). Ocupa a largura toda; em telas grandes corta as laterais e mantém o título no centro.
export default function Banner() {
  return (
    <img src="/banner.jpg" alt="RPG da Duda" width={2000} height={667} decoding="async"
      className="block h-auto max-h-48 w-full object-cover object-center sm:max-h-64 lg:max-h-72" />
  )
}
