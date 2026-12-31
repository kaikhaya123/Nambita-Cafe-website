'use client'

// About page: two photo/video cards with short story captions. Edit `storyHighlights` to change them.

import Image from 'next/image'
import { motion } from 'framer-motion'
import { pageEase } from '@/lib/motion'

const storyHighlights = [
  {
    image: '/Images/slaqa_salon_1771754613830.webp',
    alt: 'Barista preparing coffee at Nambita Cafe',
    copy:
      'From the first pour to the final cup, Nambita Cafe is built around simple quality, warm service, and a relaxed atmosphere that makes every visit feel easy and familiar.',
  },
  {
    // Web-compressed copy (2.8 MB, was 11.3 MB) sized for this card. The poster is its first frame, shown while it loads.
    video: '/Video/our-story.mp4',
    poster: '/Video/our-story-poster.webp',
    alt: 'Guest enjoying refreshments at Nambita Cafe',
    copy:
      'Whether you stop in for coffee, smoothies, or a quick bite, our space is designed to bring people together for casual moments, fresh flavours, and an inviting cafe experience.',
  },
]

// Clip-path wipe reveal on each highlight's media. The whole card (`article`) decides when it's on screen and passes
// "hidden"/"visible" down to the media. The media can't check for itself: it starts fully clipped, so the browser
// would never count it as on screen and it would stay hidden.
export default function StoryHighlights() {
  return (
    <section className="bg-brand-offwhite px-5 pb-16 sm:px-8 md:px-10 md:pb-24">
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 md:grid-cols-2 md:gap-10">
        {storyHighlights.map((item, index) => (
          <motion.article
            key={item.alt}
            variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, ease: 'easeOut', delay: index * 0.1 }}
            className="space-y-5"
          >
            <div className="relative aspect-[4/5] sm:aspect-[3/4] md:aspect-[2/3] overflow-hidden rounded-lg bg-brand-green">
              <motion.div
                className="absolute inset-0"
                variants={{ hidden: { clipPath: 'inset(0 0 100% 0)' }, visible: { clipPath: 'inset(0 0 0% 0)' } }}
                transition={{ duration: 0.9, ease: pageEase, delay: 0.05 + index * 0.12 }}
              >
                {item.image ? (
                  <Image
                    src={item.image}
                    alt={item.alt}
                    fill
                    // How wide the card really is: full width on phones, half the page (max ~490px) from `md` up.
                    sizes="(min-width: 1024px) 490px, (min-width: 768px) 50vw, 100vw"
                    className="object-cover"
                  />
                ) : (
                  <video
                    src={item.video}
                    poster={item.poster}
                    aria-label={item.alt}
                    preload="metadata"
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-black/30" />
              </motion.div>
            </div>
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.55, ease: 'easeOut', delay: 0.2 + index * 0.1 }}
              className="max-w-[62ch] text-[0.95rem] leading-7 text-black-900 sm:text-base sm:leading-8"
            >
              {item.copy}
            </motion.p>
          </motion.article>
        ))}
      </div>
    </section>
  )
}
