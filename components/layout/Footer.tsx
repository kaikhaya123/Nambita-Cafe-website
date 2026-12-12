// Site footer shown at the bottom of every public page: logo, links, branch addresses, socials, contact phone and email,
// and the legal links (Privacy Policy, Terms & Refunds).

import Image from 'next/image'
import Link from 'next/link'
import { cafeLocations, contactEmail, contactPhone, contactPhoneHref, directionsHref } from '@/lib/cafe-locations'

const exploreLinks = [
  { name: 'Home', href: '/' },
  { name: 'Menu', href: '/menu' },
  { name: 'Our Story', href: '/about' },
  { name: 'Find Nambita Cafe', href: '/map' },
]

const socialLinks = [
  { name: 'Instagram', href: 'https://www.instagram.com/nambitacafe/', icon: '/Icons/instagram (3).png' },
  { name: 'Facebook', href: 'https://www.instagram.com/nambitacafe/', icon: '/Icons/facebook-app-symbol (2).png' },
  { name: 'TikTok', href: 'https://www.instagram.com/nambitacafe/', icon: '/Icons/tik-tok (1).webp' },
]

const contactLinks = [
  { text: contactPhone, href: contactPhoneHref, icon: '/Icons/telephone.png' },
  { text: contactEmail, href: `mailto:${contactEmail}`, icon: '/Icons/mail.png' },
]

const legalLinks = [
  { name: 'Privacy Policy', href: '/privacy' },
  { name: 'Terms & Refunds', href: '/terms' },
]

// Every column heading and list shares these styles, so the columns line up and look the same.
const headingClass = 'font-teko text-xl uppercase leading-none tracking-[0.08em] text-white'
const linkClass = 'font-dm-sans text-sm text-white/80 transition-colors duration-300 hover:text-brand-caramel'

// Modern outline map pin for the Locations list. Drawn in SVG with `currentColor`, so it's always crisp and
// takes the text colour: white normally, caramel when the address is hovered.
function MapPinIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="mt-[3px] h-[18px] w-[18px] shrink-0 text-white transition-colors duration-300 group-hover:text-brand-caramel"
    >
      <path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  )
}

export default function Footer() {
  return (
    <footer id="footer-contact" className="relative bg-black-900 text-white">
      {/* Layout: phone = one column, tablet = logo on its own row then 2 × 2 columns,
          small laptop = logo on its own row then 4 columns,
          desktop = logo + 4 columns in one row. The logo is kept small so the columns have room to breathe. */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-12 sm:grid-cols-2 sm:px-10 lg:grid-cols-4 lg:gap-12 xl:grid-cols-[auto_auto_auto_auto_auto] xl:justify-between xl:gap-10">
        <div className="sm:col-span-2 lg:col-span-4 xl:col-span-1">
          {/* NambitaL4-trim.webp is the logo with its empty border cut off, so its height is the real logo height. */}
          <Image
            src="/logo/NAMBITA Logo/NambitaL4-trim.webp"
            alt="Nambita Cafe logo"
            width={1665}
            height={735}
            sizes="(min-width: 1280px) 220px, 180px"
            className="h-16 w-auto object-contain sm:h-20 xl:h-24"
          />
        </div>

        <div>
          <p className={headingClass}>Explore</p>
          <ul className="mt-4 space-y-3">
            {exploreLinks.map((link) => (
              <li key={link.name}>
                <Link href={link.href} className={linkClass}>
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className={headingClass}>Locations</p>
          <ul className="mt-4 space-y-6">
            {cafeLocations.map((location) => (
              <li key={location.id}>
                {/* Pin icon, then the branch name on its own line and the address split over two short lines.
                    The address lines are indented to start under the name, not under the pin. */}
                <a href={directionsHref(location)} target="_blank" rel="noreferrer" className={`group flex gap-2 leading-relaxed ${linkClass}`}>
                  <MapPinIcon />
                  <span>
                    <span className="mb-1 block font-dm-sans-bold text-white group-hover:text-brand-caramel">{location.name}</span>
                    <span className="block">{location.addressLine1}</span>
                    <span className="block">{location.addressLine2}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className={headingClass}>Social Media</p>
          <ul className="mt-4 space-y-3">
            {socialLinks.map((social) => (
              <li key={social.name}>
                <a href={social.href} target="_blank" rel="noreferrer" className={`flex items-center gap-2 ${linkClass}`}>
                  <Image src={social.icon} alt="" width={16} height={16} aria-hidden="true" className="h-4 w-4 object-contain" />
                  {social.name}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className={headingClass}>Contact Us</p>
          {/* Same icon + text layout as Social Media. */}
          <ul className="mt-4 space-y-3">
            {contactLinks.map((contact) => (
              <li key={contact.href}>
                <a href={contact.href} className={`flex items-center gap-2 ${linkClass}`}>
                  {/* These icon images are black outlines. `brightness-0 invert` makes them pure white on the dark
                      footer, and they're a bit bigger than the social icons so the thin lines don't fade to grey. */}
                  <Image src={contact.icon} alt="" width={18} height={18} aria-hidden="true" className="h-[18px] w-[18px] object-contain brightness-0 invert" />
                  {contact.text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Copyright strip. Extra bottom padding below `lg` so the fixed yellow "Order Now" bar doesn't cover it. */}
      <div className="px-6 pb-24 pt-6 sm:px-10 lg:pb-6">
        {/* Phones: stacked and centred. From `sm` up: spread across the same width as the footer columns above,
            legal links on the left and the copyright on the right. */}
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-3 text-center text-xs tracking-[0.02em] text-white sm:flex-row sm:justify-between sm:text-sm">
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 sm:justify-start">
            {legalLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={linkClass}>
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
          <p>© 2026 Nambita Cafe. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
