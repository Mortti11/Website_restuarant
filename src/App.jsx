import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Clock, UtensilsCrossed, MapPin, Phone, Navigation, ReceiptText, Copy, Check, ListChecks, Printer, Share2, Sparkles, CalendarDays } from 'lucide-react'
import Logo from './components/Logo'
import {
  AFTER_LUNCH_PRICE,
  CONTACT,
  HOURS,
  PRICES,
  RESTAURANT_NAME,
} from './config/site'
import {
  formatBusinessTime,
  getBusinessTimeParts,
  getMinutesSinceMidnight,
} from './utils/time'


/* ────────────────────────────────
   InfoRow — icon | label | value
──────────────────────────────── */
function InfoRow({ icon: Icon, label, children, className = '' }) {
  return (
    <div className={`infoRow${className ? ' ' + className : ''}`}>
      <span className="infoRow__icon" aria-hidden="true">
        <Icon size={18} strokeWidth={2} />
      </span>
      <span className="infoRow__label">{label}</span>
      <span className="infoRow__value">{children}</span>
    </div>
  )
}

/* ────────────────────────────────
   Header (brand lockup + nav + scrollspy)
──────────────────────────────── */
function Header() {
  const headerRef = useRef(null)
  const linksRef = useRef([])
  const lastScrollYRef = useRef(0)
  const rafRef = useRef(null)
  const { t, i18n } = useTranslation()

  // Keep <html lang="…"> in sync for accessibility / SEO
  useEffect(() => {
    document.documentElement.lang = i18n.language
  }, [i18n.language])

  useEffect(() => {
    const header = headerRef.current
    if (!header) return

    // Publish actual header height for scroll-padding-top
    function syncHeaderH() {
      document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`)
    }
    syncHeaderH()

    /* ── scroll shadow + progress + hide-on-scroll (mobile) ── */
    lastScrollYRef.current = window.scrollY

    function onScroll() {
      if (rafRef.current) return
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null
        const y = window.scrollY
        const docH = document.documentElement.scrollHeight
        const vpH = window.innerHeight

        // scroll shadow
        header.classList.toggle('is-scrolled', y > 8)

        // scroll progress (0–1)
        const progress = docH > vpH ? Math.min(1, y / (docH - vpH)) : 0
        document.documentElement.style.setProperty('--scroll-progress', progress.toFixed(4))

        // hide on scroll down, show on scroll up — mobile only (<640px)
        if (window.innerWidth < 640) {
          const delta = y - lastScrollYRef.current
          if (Math.abs(delta) > 8) {
            if (delta > 0 && y > 80 && !header.contains(document.activeElement)) {
              header.classList.add('header--hidden')
            } else if (delta < 0) {
              header.classList.remove('header--hidden')
            }
            lastScrollYRef.current = y
          }
        } else {
          header.classList.remove('header--hidden')
        }
      })
    }

    // Always reveal when focus moves inside header
    function onFocusIn() {
      header.classList.remove('header--hidden')
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    header.addEventListener('focusin', onFocusIn)
    onScroll()

    /* ── scrollspy ── */
    const sections = Array.from(document.querySelectorAll('section[id]'))
    const links = linksRef.current

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          links.forEach((link) => {
            if (!link) return
            link.classList.toggle(
              'is-active',
              link.getAttribute('href') === `#${entry.target.id}`
            )
          })
        })
      },
      { rootMargin: '-10% 0px -80% 0px', threshold: 0 }
    )
    sections.forEach((s) => observer.observe(s))

    return () => {
      window.removeEventListener('scroll', onScroll)
      header.removeEventListener('focusin', onFocusIn)
      observer.disconnect()
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const navItems = [
    { href: '#etusivu', label: t('nav.home') },
    { href: '#lounas', label: t('nav.lunch') },
    { href: '#yhteystiedot', label: t('nav.contact') },
  ]

  function handleLang(lng) {
    i18n.changeLanguage(lng)
    localStorage.setItem('lang', lng)
  }

  return (
    <header className="header" ref={headerRef}>
      <nav className="nav container" aria-label={t('nav.ariaLabel')}>
        <a className="nav__brand" href="#etusivu" aria-label={RESTAURANT_NAME}>
          <Logo />
        </a>
        <ul className="nav__links" role="list">
          {navItems.map((item, i) => (
            <li key={item.href}>
              <a
                href={item.href}
                ref={(el) => { linksRef.current[i] = el }}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="langToggle" aria-label={t('nav.languageLabel')}>
          <button
            className={`langBtn${i18n.language === 'fi' ? ' is-active' : ''}`}
            onClick={() => handleLang('fi')}
            aria-pressed={i18n.language === 'fi'}
          >FI</button>
          <button
            className={`langBtn${i18n.language === 'en' ? ' is-active' : ''}`}
            onClick={() => handleLang('en')}
            aria-pressed={i18n.language === 'en'}
          >EN</button>
        </div>
      </nav>
    </header>
  )
}

/* ────────────────────────────────
   QuickInfoCard (replaces hero__visual)
──────────────────────────────── */
function QuickInfoCard() {
  const { t, i18n } = useTranslation()
  const [now, setNow] = useState(() => new Date())
  const [phoneCopied, setPhoneCopied] = useState(false)
  const timeParts = getBusinessTimeParts(now)
  const minutes = getMinutesSinceMidnight(timeParts)
  const openValue = t('schedule.hoursRange', {
    start: formatBusinessTime(HOURS.open.startMinutes, i18n.language),
    end: formatBusinessTime(HOURS.open.endMinutes, i18n.language),
  })
  const nextOpenTime = formatBusinessTime(HOURS.open.startMinutes, i18n.language)
  const lunchValue = t('schedule.hoursRange', {
    start: formatBusinessTime(HOURS.lunch.startMinutes, i18n.language),
    end: formatBusinessTime(HOURS.lunch.endMinutes, i18n.language),
  })

  // Keep `now` in sync — re-check open status every minute
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  // Open Mon–Fri, 07:00–15:00
  const isOpen = (() => {
    return (
      HOURS.open.weekdays.includes(timeParts.weekday) &&
      minutes >= HOURS.open.startMinutes &&
      minutes < HOURS.open.endMinutes
    )
  })()

  const openLabel = t(isOpen ? 'quickInfo.statusOpen' : 'quickInfo.statusClosed')

  // Forward-looking message when closed (Zeigarnik Effect — anticipation)
  const nextOpenInfo = (() => {
    if (isOpen) return null
    const day = timeParts.weekday
    const mins = minutes
    // Weekday before opening
    if (HOURS.open.weekdays.includes(day) && mins < HOURS.open.startMinutes) {
      return t('quickInfo.opensToday', { time: nextOpenTime })
    }
    // Friday after closing, Saturday, Sunday
    if ((day === 5 && mins >= HOURS.open.endMinutes) || day === 6 || day === 0) {
      return t('quickInfo.opensMonday', { time: nextOpenTime })
    }
    // Mon–Thu after closing
    return t('quickInfo.opensTomorrow', { time: nextOpenTime })
  })()

  function handlePhoneCopy() {
    navigator.clipboard.writeText(CONTACT.phoneDisplay).then(() => {
      setPhoneCopied(true)
      setTimeout(() => setPhoneCopied(false), 1800)
    })
  }

  return (
    <div className={`card card--elevated quickInfoCard ${isOpen ? 'quickInfoCard--open' : 'quickInfoCard--closed'}`}>
      <div className="quickInfoCard__header">
        <span className="card__badge" aria-hidden="true">
          <ListChecks size={14} strokeWidth={2} />
        </span>
        <h3 className="card__title">{t('quickInfo.title')}</h3>
        <span
          className={`statusPill statusPill--${isOpen ? 'open' : 'closed'}`}
          aria-label={openLabel}
        >
          {openLabel}
        </span>
      </div>
      {!isOpen && nextOpenInfo && (
        <div className="quickInfoCard__nextOpen">
          <Clock size={14} strokeWidth={2} aria-hidden="true" />
          <span>{nextOpenInfo}</span>
        </div>
      )}
      <div className="infoRow__list">
        <InfoRow icon={Clock} label={t('quickInfo.openLabel')} className="infoRow--quick">
          {openValue}
        </InfoRow>
        <InfoRow icon={UtensilsCrossed} label={t('quickInfo.lunchLabel')} className="infoRow--quick">
          {lunchValue}
        </InfoRow>
        <InfoRow icon={MapPin} label={t('quickInfo.locationLabel')} className="infoRow--quick">
          <a
            href={CONTACT.mapsSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="infoRow__link infoRow__link--location"
          >
            {t('quickInfo.locationValue')}
          </a>
        </InfoRow>
        <InfoRow icon={Phone} label={t('quickInfo.phoneLabel')} className="infoRow--quick">
          <span className="valueWrap">
            <a href={`tel:${CONTACT.phoneHref}`} className="infoRow__link">{CONTACT.phoneDisplay}</a>
            <button
              className="iconBtn iconBtn--sm"
              type="button"
              onClick={handlePhoneCopy}
              aria-label={t('quickInfo.copyPhoneAria')}
            >
              {phoneCopied
                ? <Check size={14} strokeWidth={2.5} />
                : <Copy size={14} strokeWidth={2} />}
            </button>
          </span>
        </InfoRow>
      </div>
      <a href={`tel:${CONTACT.phoneHref}`} className="btn btn--primary quickInfoCard__cta">
        {t('cta.call', 'Soita')}
      </a>
    </div>
  )
}

/* ────────────────────────────────
   Hero
──────────────────────────────── */
function Hero() {
  const { t } = useTranslation()
  return (
    <section id="etusivu" className="section hero">
      <div className="container">
          <div className="heroGrid">
          <div className="hero__content">
            <h1>{RESTAURANT_NAME}</h1>
            <p className="hero__tagline">{t('hero.tagline')}</p>
            <div className="hero__trust" aria-label={`${t('hero.trustYears', '28+ vuotta')} ${t('hero.trustLabel', 'palvelua')}`}>
              <Sparkles size={16} strokeWidth={2} aria-hidden="true" />
              <span>{t('hero.trustYears', '28+ vuotta')} {t('hero.trustLabel', 'palvelua')}</span>
            </div>
            <p className="hero__supporting">{t('hero.supporting')}</p>
            <div className="hero__actions">
              <a href="#lounas" className="btn btn--primary">{t('hero.ctaLunch')}</a>
              <a href="#yhteystiedot" className="btn btn--secondary">{t('hero.ctaDirections')}</a>
            </div>
          </div>
          <QuickInfoCard />
        </div>
      </div>
    </section>
  )
}

/* ────────────────────────────────
   Lunch section
──────────────────────────────── */
const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri']

function renderDish(line, t) {
  const match = line.match(/\s*\(([^)]+)\)\s*$/)
  if (!match) return (
    <span className="dishRow">
      <span className="dishRow__text">{line}</span>
    </span>
  )
  const text = line.slice(0, line.length - match[0].length)
  const codes = match[1].split(',').map(c => c.trim()).filter(Boolean)
  return (
    <span className="dishRow">
      <span className="dishRow__text">{text}</span>
      <span className="dishRow__badges">
        {codes.map(code => (
          <span
            key={code}
            className="badge"
            aria-label={t ? t(`badge.${code}`, code) : code}
          >{code}</span>
        ))}
      </span>
    </span>
  )
}
function LunchSection() {
  const { t } = useTranslation()
  const [copyStatus, setCopyStatus] = useState('')
  const [priceCopied, setPriceCopied] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const timeParts = getBusinessTimeParts(now)
  const minutes = getMinutesSinceMidnight(timeParts)

  // Live clock for countdown timer
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  // Compute today's day key from live clock (reactive overnight)
  const todayKey = (() => {
    return DAY_KEYS[timeParts.weekday - 1] ?? null
  })()

  const isWeekend = !todayKey

  // Lunch time status: active countdown or upcoming
  const lunchStatus = (() => {
    if (!HOURS.lunch.weekdays.includes(timeParts.weekday)) return null
    if (minutes >= HOURS.lunch.startMinutes && minutes < HOURS.lunch.endMinutes) {
      const rem = HOURS.lunch.endMinutes - minutes
      return { type: 'active', h: Math.floor(rem / 60), m: rem % 60 }
    }
    if (minutes >= HOURS.open.startMinutes && minutes < HOURS.lunch.startMinutes) {
      const until = HOURS.lunch.startMinutes - minutes
      return { type: 'upcoming', h: Math.floor(until / 60), m: until % 60 }
    }
    return null
  })()

  // Auto-scroll mobile carousel to today’s card
  useEffect(() => {
    if (!todayKey) return
    const timer = setTimeout(() => {
      const card = document.getElementById(`day-${todayKey}`)
      const grid = document.getElementById('weekMenuGrid')
      if (!card || !grid) return
      if (grid.scrollWidth > grid.clientWidth) {
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
        const pos = card.offsetLeft - grid.offsetLeft - (grid.clientWidth - card.clientWidth) / 2
        grid.scrollTo({ left: Math.max(0, pos), behavior: reduceMotion ? 'auto' : 'smooth' })
      }
    }, 600)
    return () => clearTimeout(timer)
  }, [todayKey])

  const weekMenu = DAY_KEYS.map(key => ({
    key,
    day: t(`days.${key}`),
    dishes: t(`dishes.${key}`, { returnObjects: true }),
  }))

  function handleCopy() {
    const text = weekMenu
      .map(d => `${d.day}\n${d.dishes.map(x => `• ${x}`).join('\n')}`)
      .join('\n\n')
    navigator.clipboard.writeText(text).then(() => {
      setCopyStatus(t('menu.copied'))
      setTimeout(() => setCopyStatus(''), 2000)
    })
  }

  function handlePrint() {
    window.print()
  }

  async function handleShare() {
    const text = weekMenu
      .map(d => `${d.day}\n${d.dishes.map(x => `\u2022 ${x}`).join('\n')}`)
      .join('\n\n')
    const shareText = `${RESTAURANT_NAME}\n${t('lunch.menuTitle', 'Viikon lounaslista')}\n\n${text}`
    if (navigator.share) {
      try { await navigator.share({ title: t('lunch.menuTitle', 'Viikon lounaslista'), text: shareText }) }
      catch { /* user cancelled */ }
    } else {
      handleCopy()
    }
  }

  const prices = PRICES.map((price) => ({
    ...price,
    name: t(`prices.${price.key}`),
  }))

  function handlePriceCopy() {
    const noteLabel = t('lunch.priceAfterNote')
    const lines = [
      ...prices.map(p => `${p.name}: ${p.price}`),
      `${noteLabel}: ${AFTER_LUNCH_PRICE}`,
    ].join('\n')
    navigator.clipboard.writeText(lines).then(() => {
      setPriceCopied(true)
      setTimeout(() => setPriceCopied(false), 1800)
    })
  }

  function scrollToDay(key) {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    document.getElementById(`day-${key}`)?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }
  return (
    <section id="lounas" className="section section--alt">
      <div className="container">
        <div className="lunch__grid">
          {/* Left column */}
          <div className="lunch__info">
            <h2>{t('lunch.title')}</h2>
            <p>{t('lunch.intro2')}</p>

            <p className="lunch__included icon-label">
              <svg className="icon icon--accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: '0.1em' }}>
                <circle cx="12" cy="12" r="10" />
                <path d="M12 16v-4" />
                <path d="M12 8h.01" />
              </svg>
              <strong>{t('lunch.included')}</strong>
            </p>

            {/* Weekday cards */}
            <div className="lunch__menu">
              {/* Menu tools: title + copy/print + day jump */}
              <div className="menuTools">
                <div className="menuTools__header">
                  <span className="menuTools__title">{t('lunch.menuTitle', 'Viikon lounaslista')}</span>
                  <div className="menuTools__actions">
                    <button
                      className="menuActionBtn"
                      onClick={handleCopy}
                      type="button"
                      aria-label={t('menu.copyAria')}
                    >
                      {copyStatus
                        ? copyStatus
                        : <><Copy size={15} strokeWidth={2} aria-hidden="true" />{t('menu.copy', 'Kopioi')}</>}
                    </button>
                    <button
                      className="menuActionBtn"
                      onClick={handlePrint}
                      type="button"
                      aria-label={t('menu.printAria')}
                    >
                      <Printer size={15} strokeWidth={2} aria-hidden="true" />{t('menu.print', 'Tulosta')}
                    </button>
                    <button
                      className="menuActionBtn"
                      onClick={handleShare}
                      type="button"
                      aria-label={t('menu.shareAria')}
                    >
                      <Share2 size={15} strokeWidth={2} aria-hidden="true" />{t('menu.share', 'Jaa')}
                    </button>
                  </div>
                </div>

                <div className="dayChips" role="group" aria-label={t('lunch.dayChipsAria')}>
                  {weekMenu.map(d => (
                    <button
                      key={d.key}
                      className={`chip${d.key === todayKey ? ' chip--today' : ''}`}
                      onClick={() => scrollToDay(d.key)}
                      type="button"
                      aria-current={d.key === todayKey ? 'date' : undefined}
                    >
                      {d.day}
                    </button>
                  ))}
                </div>
              </div>
                {lunchStatus && (
                  <div className={`lunchTimer lunchTimer--${lunchStatus.type}`}>
                    <Clock size={15} strokeWidth={2} aria-hidden="true" />
                    <span className="lunchTimer__text">
                      {lunchStatus.type === 'active'
                        ? `${t('lunch.lunchEndsIn', 'Lounas viel\u00e4')} ${lunchStatus.h > 0 ? `${lunchStatus.h} h ` : ''}${lunchStatus.m} min`
                        : `${t('lunch.lunchStartsIn', 'Lounas alkaa')} ${lunchStatus.h > 0 ? `${lunchStatus.h} h ` : ''}${lunchStatus.m} min`}
                    </span>
                  </div>
                )}

                {isWeekend && (
                  <div className="weekendNote">
                    <CalendarDays size={18} strokeWidth={2} aria-hidden="true" />
                    <span>{t('lunch.weekendNote', 'Ensi viikon ruokalista julkaistaan maanantaina')}</span>
                  </div>
                )}
              <div id="weekMenuGrid" className="weekMenu" aria-label={t('lunch.menuAriaLabel')}>
                {weekMenu.map((day) => (
                  <section
                    key={day.key}
                    id={`day-${day.key}`}
                    className={`dayCard${day.key === todayKey ? ' dayCard--today' : ''}`}
                    data-day={day.key}
                    data-today={day.key === todayKey ? 'true' : undefined}
                  >
                    <div className="dayCard__header">
                      <h4 className="dayCard__title">{day.day}</h4>
                      {day.key === todayKey && <span className="todayChip dayTag dayTag--today">{t('today', 'Tänään')}</span>}
                    </div>
                    <ul className="dayCard__list">
                      {day.dishes.map((d, i) => (
                        <li key={i}>{renderDish(d, t)}</li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
              <p className="lunch-legend">
                <strong>L</strong> = {t('lunch.legendL')} &nbsp;·&nbsp; <strong>G</strong> = {t('lunch.legendG')}
              </p>
            </div>
          </div>

          {/* Right column — price card */}
          <div className="card card--elevated price-card">
            <div className="priceCard__header">
              <span className="card__badge" aria-hidden="true">
                <ReceiptText size={14} strokeWidth={2} />
              </span>
              <h3 className="card__title">{t('lunch.priceTitle')}</h3>
              <button
                className="iconBtn"
                type="button"
                onClick={handlePriceCopy}
                aria-label={t('menu.priceCopyAria')}
              >
                {priceCopied
                  ? <Check size={15} strokeWidth={2.5} />
                  : <Copy size={15} strokeWidth={2} />}
              </button>
            </div>
            <dl className="priceList">
              {prices.map((p) => (
                <div key={p.key} className={`priceRow${p.tag ? ` priceRow--${p.tag}` : ''}`}>
                  <dt className="priceTerm">
                    {p.name}
                    {p.tag && <span className={`priceTag priceTag--${p.tag}`}>{t(`prices.${p.tag}`)}</span>}
                  </dt>
                  <dd className="priceValue"><span className="pricePill">{p.price}</span></dd>
                </div>
              ))}
              <div className="priceRow priceRow--note">
                <dt className="priceTerm">{t('lunch.priceAfterNote')}</dt>
                <dd className="priceValue"><span className="pricePill">{AFTER_LUNCH_PRICE}</span></dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ────────────────────────────────
   Contact Section
──────────────────────────────── */
function ContactSection() {
  const { t, i18n } = useTranslation()
  const hoursValue = t('schedule.weekdayHoursRange', {
    days: t('schedule.weekdaysShort'),
    start: formatBusinessTime(HOURS.open.startMinutes, i18n.language),
    end: formatBusinessTime(HOURS.open.endMinutes, i18n.language),
  })
  const lunchTimeValue = t('schedule.weekdayHoursRange', {
    days: t('schedule.weekdaysShort'),
    start: formatBusinessTime(HOURS.lunch.startMinutes, i18n.language),
    end: formatBusinessTime(HOURS.lunch.endMinutes, i18n.language),
  })
  return (
    <section id="yhteystiedot" className="section contact">
      <div className="container">
        <h2>{t('contact.title')}</h2>
        <div className="contact__grid">
          <div className="contact__info card card--outlined">
            <div className="infoRow__list">
              <InfoRow icon={MapPin} label={t('contact.addressLabel')}>
                <a
                  href={CONTACT.mapsSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="infoRow__link"
                >
                  {CONTACT.address}
                </a>
              </InfoRow>
              <InfoRow icon={Navigation} label={t('contact.areaLabel')}>{t('contact.areaValue')}</InfoRow>
              <InfoRow icon={Phone} label={t('contact.phoneLabel')}>
                <a href={`tel:${CONTACT.phoneHref}`} className="infoRow__link">{CONTACT.phoneDisplay}</a>
              </InfoRow>
              <InfoRow icon={Clock} label={t('contact.hoursLabel')}>{hoursValue}</InfoRow>
              <InfoRow icon={UtensilsCrossed} label={t('contact.lunchTimeLabel')}>{lunchTimeValue}</InfoRow>
            </div>
          </div>
          <div className="contact__map card card--outlined">
            <iframe
              title={t('contact.mapTitle')}
              src={CONTACT.mapEmbedUrl}
              width="100%"
              height="280"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

/* ────────────────────────────────
   Footer (Peak-End Rule — warm closure)
──────────────────────────────── */
function Footer() {
  const { t } = useTranslation()
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__inner">
          <a className="footer__brand" href="#etusivu" aria-label={RESTAURANT_NAME}>
            <Logo />
          </a>
          <p className="footer__tagline">{t('footer.tagline', 'Kotiruokaa Tuusulan Hyryl\u00e4ss\u00e4 jo vuodesta 1997.')}</p>
          <p className="footer__cta">{t('footer.seeYou', 'N\u00e4hd\u00e4\u00e4n lounaalla!')}</p>
        </div>
      </div>
    </footer>
  )
}

/* ────────────────────────────────
   App (compose all sections)
──────────────────────────────── */
export default function App() {
  return (
    <>
      <Header />
      <main id="main">
        <Hero />
        <LunchSection />
        <ContactSection />
      </main>
      <Footer />
    </>
  )
}
