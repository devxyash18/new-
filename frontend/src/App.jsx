import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowLeftRight, ArrowRight, Bell, ChevronDown, ChevronRight, CircleHelp,
  CreditCard, Globe2, Headphones, Landmark, LayoutGrid, LockKeyhole, Menu, Settings, UsersRound,
} from 'lucide-react'
import { appRoot, BankContext, Brand, FormError, initials, Modal, onAuthPage, pages, PinFields, registering, SignOutButton, useBank } from './bank'
import AuthPage from './AuthPage'
import Dashboard from './Dashboard'
import Dialogs from './Dialogs'
import { ActivityPage, CardsPage, HelpPage, PeoplePage, SettingsPage } from './Pages'

const navigation = [
  ['overview', LayoutGrid], ['activity', ArrowLeftRight], ['cards', CreditCard], ['people', UsersRound],
]
const content = { overview: Dashboard, activity: ActivityPage, cards: CardsPage, people: PeoplePage, help: HelpPage, settings: SettingsPage }
const pageFromUrl = () => Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'overview'

function usePreference(key, initial) {
  const [value, setValue] = useState(() => {
    try { const raw = localStorage.getItem('sahaj.' + key); return raw === null ? initial : JSON.parse(raw) }
    catch { return initial }
  })
  useEffect(() => { try { localStorage.setItem('sahaj.' + key, JSON.stringify(value)) } catch { /* Private browsing may disable storage. */ } }, [key, value])
  return [value, setValue]
}

function NavItems({ page, after }) {
  const { t } = useBank()
  const item = ([key, Icon]) => <a href={'#' + key} key={key} title={t(...pages[key])} aria-current={page === key ? 'page' : undefined} onClick={after} className={'nav-item' + (page === key ? ' current' : '')}>
    <Icon size={19} strokeWidth={1.8} aria-hidden="true" /><span>{t(...pages[key])}</span>
  </a>
  return <nav aria-label={t('Main navigation', 'मुख्य नेविगेशन')}>
    <div className="nav-group">{navigation.map(item)}</div>
    <div className="nav-group secondary-nav">{[['help', CircleHelp], ['settings', Settings]].map(item)}</div>
  </nav>
}

function Sidebar({ page }) {
  const { t, go, open } = useBank()
  return <aside className="sidebar"><div className="brand-area"><Brand /></div>
    <NavItems page={page} />
    <div className="side-foot"><div className="assist-box"><span className="assist-icon"><Headphones size={20} /></span>
      <strong>{t('Need a hand?', 'मदद चाहिए?')}</strong>
      <button className="text-button" onClick={() => go('help')}>{t('Visit help centre', 'सहायता केंद्र जाएँ')} <ArrowRight size={14} /></button></div>
      <button className="lock-link" onClick={() => open('lock')}><LockKeyhole size={17} />{t('Lock app', 'ऐप लॉक करें')}</button>
      <SignOutButton />
    </div></aside>
}

function Header({ page, showMenu, notify, unread }) {
  const { t, open, lang, data } = useBank()
  return <header className="topbar">
    <div className="breadcrumb"><Landmark size={17} aria-hidden="true" /><span>{t('Personal banking', 'व्यक्तिगत बैंकिंग')}</span><ChevronRight size={13} aria-hidden="true" /><strong>{t(...pages[page])}</strong></div>
    <div className="mobile-brand"><button className="icon-button" onClick={showMenu} aria-label={t('Open menu', 'मेन्यू खोलें')}><Menu size={22} /></button><Brand /></div>
    <div className="top-tools">
      <button className="language-control" onClick={() => open('language')} aria-label={t('Choose a language', 'भाषा चुनें')}><Globe2 size={17} /><span>{lang === 'hi' ? 'हिन्दी' : 'English'}</span><ChevronDown size={13} /></button>
      <button className="icon-button notify-button" aria-label={t('Notifications', 'सूचनाएँ')} onClick={notify}><Bell size={19} />{unread && <i />}</button>
      <span className="tool-separator" />
      <button className="profile-control" onClick={() => open('profile')} aria-label={t('Open my profile', 'मेरी प्रोफ़ाइल खोलें')}>
        <span className="profile-avatar">{initials(data.name)}</span><span className="profile-name">{data.name}</span><ChevronDown size={13} /></button>
    </div></header>
}

function MobileNav({ page }) {
  const { t } = useBank()
  return <nav className="mobile-nav" aria-label={t('Quick navigation', 'त्वरित नेविगेशन')}>{navigation.map(([key, Icon]) =>
    <a href={'#' + key} key={key} aria-current={page === key ? 'page' : undefined}><Icon size={20} aria-hidden="true" /><span>{key === 'people' ? t('People', 'लोग') : t(...pages[key])}</span></a>)}</nav>
}

function Locked({ initialError }) {
  const { t, lang, setLang, call, merge } = useBank()
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(initialError)
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setError(''); setBusy(true)
    try { merge(await call('unlock', { pin })) }
    catch (e) { setError(e.message); setPin('') }
    finally { setBusy(false) }
  }
  return <main className="welcome-screen"><div className="welcome-card panel"><Brand /><span className="lock-badge"><LockKeyhole size={26} /></span>
    <h1>{t('Your account is locked', 'आपका खाता लॉक है')}</h1><p className="guidance">{t('Enter your four-digit practice PIN to continue.', 'जारी रखने के लिए चार अंकों का अभ्यास पिन डालें।')}</p>
    <form className="form-stack" onSubmit={submit}><PinFields pin={pin} setPin={setPin} /><FormError code={error} />
      <button className="primary full" disabled={busy}>{busy ? t('Unlocking…', 'खुल रहा है…') : t('Unlock account', 'खाता खोलें')} <ArrowRight size={16} /></button></form>
    <button className="text-button" onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}><Globe2 size={16} />{lang === 'en' ? 'हिन्दी' : 'English'}</button>
    <SignOutButton />
  </div></main>
}

async function requestJson(url, options) {
  let response
  try { response = await fetch('/api/' + url, { credentials: 'same-origin', cache: 'no-store', ...options }) }
  catch { throw new Error('network') }
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'network')
  return result
}

export default function App() {
  const [data, setData] = useState(null)
  const [page, setPage] = useState(pageFromUrl)
  const [dialog, setDialog] = useState(null)
  const [menu, setMenu] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [lockError, setLockError] = useState('')
  const [lang, setLang] = usePreference('language', 'en')
  const [large, setLarge] = usePreference('large-text', false)
  const [hidden, setHidden] = usePreference('hide-balance', false)
  const [read, setRead] = usePreference('latest-notice', '')
  const csrf = useRef('')
  const main = useRef(null)
  const version = useRef(0)
  const t = (english, hindi) => lang === 'hi' ? hindi : english
  const merge = updates => setData(previous => ({ ...previous, ...(typeof updates === 'function' ? updates(previous) : updates) }))
  const lockScreen = useCallback((reason = '') => {
    setDialog(null); setMenu(false); setLockError(reason); setData({ authenticated: true, locked: true })
  }, [])
  const applySession = useCallback(result => {
    csrf.current = result.csrf
    setLoadError('')
    if (!result.authenticated) {
      setDialog(null); setMenu(false); setLockError('')
      if (!onAuthPage()) history.replaceState(null, '', appRoot + 'login/' + location.hash)
    } else if (onAuthPage()) {
      history.replaceState(null, '', appRoot + location.hash)
    }
    if (result.locked) lockScreen()
    else setData(result)
  }, [lockScreen])
  const refresh = useCallback(async () => {
    const current = ++version.current
    try {
      const result = await requestJson('session')
      if (version.current !== current) return
      applySession(result)
    } catch (e) { if (version.current === current) setLoadError(e.message) }
  }, [applySession])
  useEffect(() => { refresh() }, [refresh])
  useEffect(() => {
    const onChange = () => {
      setPage(pageFromUrl()); setDialog(null); setMenu(false); window.scrollTo(0, 0)
      main.current?.focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', onChange)
    const onVisible = () => { if (!document.hidden) refresh() }
    const recheck = () => { setData(null); setDialog(null); setMenu(false); refresh() }
    const onStorage = event => { if (event.key === 'sahaj.session-change') recheck() }
    const onShow = event => { if (event.persisted) recheck() }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('storage', onStorage)
    window.addEventListener('pageshow', onShow)
    return () => {
      window.removeEventListener('hashchange', onChange); document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('storage', onStorage); window.removeEventListener('pageshow', onShow)
    }
  }, [refresh])
  useEffect(() => {
    if (!data?.has_pin || data.locked) return
    const timer = setTimeout(() => lockScreen(), 15 * 60 * 1000)
    return () => clearTimeout(timer)
  }, [data, lockScreen])
  useEffect(() => {
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en'
    document.documentElement.classList.toggle('large-type', Boolean(large))
    const guestTitle = registering() ? t('Create an account', 'खाता बनाएँ') : t('Sign in', 'साइन इन करें')
    document.title = 'Sahaj Bank · ' + (!data?.authenticated ? guestTitle : data.locked ? t('Locked', 'लॉक है') : t(...pages[page]))
  }, [lang, large, page, data?.locked, data?.authenticated])
  useEffect(() => {
    if (!dialog && !menu) return
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow }
  }, [Boolean(dialog), menu])

  async function call(url, payload) {
    ++version.current
    try {
      return await requestJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf.current }, body: JSON.stringify(payload) })
    } catch (e) {
      if (e.message === 'sign_in_required' || (e.message === 'session_changed' && data?.authenticated)) {
        setData(null); setDialog(null); setMenu(false); await refresh()
      } else if (data?.authenticated && (e.message === 'locked' || e.message === 'too_many_attempts')) {
        lockScreen(e.message === 'too_many_attempts' ? e.message : '')
      }
      throw e
    }
  }
  async function enterAccount(url, fields) {
    const result = await call(url, fields)
    ++version.current
    setDialog(null); setMenu(false); setLockError('')
    if (url === 'logout') {
      history.replaceState(null, '', appRoot + 'login/')
      setPage('overview')
    }
    applySession(result)
    window.scrollTo(0, 0)
    try { localStorage.setItem('sahaj.session-change', String(Date.now())) } catch { /* Visibility checks also refresh the session. */ }
  }
  const open = (type, options = {}) => { setMenu(false); setDialog({ type, ...options }) }
  const go = key => { setMenu(false); setDialog(null); location.hash = key }
  const latestNotice = data?.activity?.find(item => item.amount > 0)?.id || ''
  const CurrentPage = content[page]
  return <BankContext.Provider value={{ t, lang, setLang, data, merge, call, open, go, large, setLarge, hidden, setHidden, lockScreen, enterAccount, signOut: () => enterAccount('logout', {}) }}>
    {!data ? <main className="welcome-screen"><div className="welcome-card panel"><Brand />
      {loadError ? <><h1>{t('Couldn’t open your account', 'खाता नहीं खुल सका')}</h1><FormError code={loadError} /><button className="primary" onClick={refresh}>{t('Try again', 'फिर कोशिश करें')}</button></>
        : <p role="status">{t('Opening your practice account…', 'आपका अभ्यास खाता खुल रहा है…')}</p>}</div></main> :
      !data.authenticated ? <AuthPage /> : data.locked ? <Locked initialError={lockError} /> :
        <div className="app-shell"><a className="skip-link" href="#main-content" onClick={e => { e.preventDefault(); main.current?.focus() }}>{t('Skip to content', 'मुख्य सामग्री पर जाएँ')}</a>
          <Sidebar page={page} /><div className="main-shell">
            <Header page={page} showMenu={() => setMenu(true)} unread={Boolean(latestNotice && read !== latestNotice)} notify={() => { setRead(latestNotice); open('notifications') }} />
            <main className="workspace" ref={main} tabIndex="-1" id="main-content">
              {loadError && <div className="connection-note" role="alert"><span>{t('Couldn’t refresh your account.', 'खाते की नवीनतम जानकारी नहीं मिली।')}</span><button className="text-button" onClick={refresh}>{t('Try again', 'फिर कोशिश करें')}</button></div>}
              <CurrentPage /></main>
          </div><MobileNav page={page} />
          {menu && <Modal title={t('Menu', 'मेन्यू')} onClose={() => setMenu(false)}><NavItems page={page} after={() => setMenu(false)} />
            <button className="lock-link" onClick={() => open('lock')}><LockKeyhole size={17} />{t('Lock app', 'ऐप लॉक करें')}</button><SignOutButton /></Modal>}
          {dialog && <Dialogs key={dialog.type} dialog={dialog} onClose={() => setDialog(null)} />}
        </div>}
  </BankContext.Provider>
}
