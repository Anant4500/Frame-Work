import { Link } from 'react-router-dom'

/** Shared page shell for the password reset screens, matching the login page. */
export default function AuthCard({ title, subtitle, children, linkLogo = true }) {
  const Logo = linkLogo ? Link : 'div'
  return (
    <div className="min-h-screen flex items-center justify-center relative px-4 py-28">
      <div className="fixed inset-0 -z-10">
        <img src="/images/auth-bg.png" alt="" className="w-full h-full object-cover blur-sm opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/90 to-black" />
      </div>

      <div className="w-full max-w-md bg-[#111111] rounded-2xl p-6 sm:p-10 border border-white/5 shadow-[0_8px_40px_rgba(0,0,0,0.5)]">
        <div className="text-center mb-8">
          <Logo
            to={linkLogo ? '/' : undefined}
            className="inline-flex items-center gap-2.5 mb-6 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6239BF]"
          >
            <img src="/images/framework-logo.png" alt="" aria-hidden="true" className="h-9 sm:h-10 w-auto object-contain" />
            <span className="font-['Bebas_Neue',_sans-serif] text-2xl tracking-wider">
              Frame<span className="text-purple">Work</span>
            </span>
          </Logo>
          <h1 className="font-['Bebas_Neue',_sans-serif] text-3xl sm:text-4xl font-normal tracking-wide leading-none mb-2">{title}</h1>
          <p className="text-white/60 text-sm">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  )
}
