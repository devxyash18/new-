import { createContext, useContext, useEffect, useRef, useState } from 'react'
import {
  ArrowDownLeft, ArrowUpRight, BriefcaseBusiness, Check, ChevronRight,
  CreditCard, Droplets, LogOut, Plus, ReceiptText, Send, ShoppingBasket, Smartphone, Wallet, X, Zap,
} from 'lucide-react'

export const BankContext = createContext(null)
export const useBank = () => useContext(BankContext)
export const appRoot = location.pathname.startsWith('/static/') ? '/static/' : '/'
export const registering = () => /\/register\/?$/.test(location.pathname)
export const onAuthPage = () => /\/(login|register)\/?$/.test(location.pathname)

export const pages = {
  overview: ['Overview', 'खाता सारांश'],
  activity: ['Activity', 'लेन-देन'],
  cards: ['My cards', 'मेरे कार्ड'],
  people: ['Saved people', 'सहेजे लोग'],
  help: ['Help centre', 'सहायता केंद्र'],
  settings: ['Settings', 'सेटिंग्स'],
}

export const actions = [
  { key: 'send', name: ['Send money', 'पैसे भेजें'], Icon: Send, tone: 'mint' },
  { key: 'bill', name: ['Pay a bill', 'बिल भरें'], Icon: ReceiptText, tone: 'peach' },
  { key: 'add', name: ['Add money', 'पैसे जोड़ें'], Icon: Wallet, tone: 'lilac' },
  { key: 'cards', name: pages.cards, Icon: CreditCard, tone: 'blue' },
]

export const kinds = {
  shop: [ShoppingBasket, 'peach', 'Shopping', 'खरीदारी'],
  salary: [BriefcaseBusiness, 'mint', 'Income', 'आमदनी'],
  send: [ArrowUpRight, 'lilac', 'Money sent', 'पैसे भेजे'],
  receive: [ArrowDownLeft, 'mint', 'Money received', 'पैसे मिले'],
  electricity: [Zap, 'butter', 'Bill payment', 'बिल भुगतान'],
  water: [Droplets, 'blue', 'Bill payment', 'बिल भुगतान'],
  mobile: [Smartphone, 'lilac', 'Mobile recharge', 'मोबाइल रिचार्ज'],
  add: [Plus, 'mint', 'Money added', 'पैसे जोड़े'],
}

const names = {
  'Fresh Basket': 'फ्रेश बास्केट', 'Village Market': 'गाँव का बाज़ार',
  'Salary credit': 'वेतन मिला', 'Electricity bill': 'बिजली का बिल', 'Water bill': 'पानी का बिल',
  'Mobile recharge': 'मोबाइल रिचार्ज', 'Practice deposit': 'अभ्यास जमा',
  'Ravi Kumar': 'रवि कुमार', 'Meera Shah': 'मीरा शाह', 'Arjun Patel': 'अर्जुन पटेल',
}
export const localName = (name, lang) => lang === 'hi' ? names[name] || name : name
export const billNames = { electricity: 'Electricity bill', water: 'Water bill', mobile: 'Mobile recharge' }
export const initials = name => name.trim().split(/\s+/).filter((_, i, words) => i === 0 || i === words.length - 1).map(s => s[0]).join('').toUpperCase()

export function formatMoney(paise, lang = 'en', digits = 2) {
  return new Intl.NumberFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    style: 'currency', currency: 'INR', minimumFractionDigits: digits, maximumFractionDigits: digits,
  }).format(paise / 100)
}

const zone = 'Asia/Kolkata'
export function entryDate(iso, lang, full = false) {
  const date = new Date(iso)
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN'
  if (full) return date.toLocaleString(locale, { dateStyle: 'long', timeStyle: 'short', timeZone: zone })
  const day = value => value.toLocaleDateString('en-CA', { timeZone: zone })
  const today = day(new Date())
  const yesterday = day(new Date(Date.now() - 86_400_000))
  const label = day(date) === today ? (lang === 'hi' ? 'आज' : 'Today')
    : day(date) === yesterday ? (lang === 'hi' ? 'कल' : 'Yesterday')
      : date.toLocaleDateString(locale, { day: 'numeric', month: 'short', timeZone: zone })
  return label + ', ' + date.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: zone })
}

const errors = {
  invalid_login: ['The username or password didn’t match. Check both and try again.', 'उपयोगकर्ता नाम या पासवर्ड सही नहीं है। दोनों जाँचें और फिर कोशिश करें।'],
  login_paused: ['Too many sign-in attempts. Try again in five minutes.', 'कई बार साइन इन करने की कोशिश हुई। पाँच मिनट बाद फिर कोशिश करें।'],
  invalid_username: ['Choose a username of up to 40 characters without spaces.', 'बिना खाली जगह के 40 अक्षरों तक का उपयोगकर्ता नाम चुनें।'],
  username_taken: ['That username is already in use. Choose another, or sign in to your account.', 'यह उपयोगकर्ता नाम पहले से लिया गया है। दूसरा चुनें या अपने खाते में साइन इन करें।'],
  invalid_password: ['Choose a password between 8 and 128 characters long.', '8 से 128 अक्षरों का पासवर्ड चुनें।'],
  password_too_short: ['Use at least eight characters for your password.', 'पासवर्ड में कम से कम आठ अक्षर रखें।'],
  password_too_common: ['That password is easy to guess. Try a longer phrase of your own.', 'इस पासवर्ड का अनुमान लगाना आसान है। अपनी कोई लंबी पंक्ति चुनें।'],
  password_entirely_numeric: ['Include a letter or symbol in your password.', 'पासवर्ड में कोई अक्षर या चिह्न जोड़ें।'],
  previous_unavailable: ['The previous practice account is unavailable. Reload the page to continue.', 'पिछला अभ्यास खाता उपलब्ध नहीं है। आगे बढ़ने के लिए पेज फिर खोलें।'],
  already_signed_in: ['This browser is already signed in. Reload to open the account.', 'इस ब्राउज़र में पहले से साइन इन है। खाता खोलने के लिए पेज दोबारा लोड करें।'],
  network: ['Couldn’t reach the bank. Check your connection and try again.', 'बैंक से संपर्क नहीं हुआ। इंटरनेट जाँचें और फिर कोशिश करें।'],
  session_changed: ['Your session has changed. Reload the page and try again.', 'आपका सत्र बदल गया है। पेज दोबारा खोलें।'],
  invalid_amount: ['Enter an amount from ₹1 to ₹1,00,000, with up to two decimal places.', '₹1 से ₹1,00,000 तक की रकम डालें। दो दशमलव अंक तक लिखें।'],
  insufficient_funds: ['Your balance is too low for this payment. Enter a smaller amount.', 'भुगतान के लिए पैसे कम हैं। छोटी रकम डालें।'],
  invalid_pin: ['Enter a four-digit PIN.', 'चार अंकों का पिन डालें।'],
  pin_mismatch: ['The two PINs don’t match. Enter the same four digits in both boxes.', 'दोनों पिन अलग हैं। दोनों जगह एक ही पिन डालें।'],
  wrong_pin: ['That PIN didn’t match. Try again.', 'पिन सही नहीं है। फिर कोशिश करें।'],
  too_many_attempts: ['Five incorrect attempts. Try your PIN again in five minutes.', 'पाँच बार गलत पिन डाला गया। पाँच मिनट बाद फिर कोशिश करें।'],
  invalid_name: ['Enter a name of up to 60 letters.', '60 अक्षरों तक का नाम डालें।'],
  invalid_handle: ['Enter a practice payment ID such as neha@practice.', 'neha@practice जैसी अभ्यास भुगतान आईडी डालें।'],
  person_exists: ['This payment ID is already in your saved people.', 'यह भुगतान आईडी पहले से सहेजी गई है।'],
  invalid_person: ['Choose a saved person to continue.', 'आगे बढ़ने के लिए किसी व्यक्ति को चुनें।'],
  bill_paid: ['This month’s bill has already been paid.', 'इस महीने का बिल पहले ही भरा जा चुका है।'],
  card_frozen: ['Your practice debit card is frozen. Open My cards to unfreeze it before paying a bill.', 'आपका अभ्यास डेबिट कार्ड बंद है। बिल भरने से पहले मेरे कार्ड में जाकर इसे चालू करें।'],
  bill_changed: ['The bill amount has changed. Open the bill again.', 'बिल की रकम बदल गई है। बिल फिर खोलें।'],
  request_changed: ['Open a new payment to change these details.', 'जानकारी बदलने के लिए नया भुगतान शुरू करें।'],
  invalid_input: ['Check the details and try again.', 'जानकारी जाँचें और फिर कोशिश करें।'],
}
export const errorText = (code, t) => t(...(errors[code] || errors.invalid_input))

export function IconTile({ Icon, tone = 'mint', size = 20 }) {
  return <span className={'icon-tile ' + tone} aria-hidden="true"><Icon size={size} strokeWidth={1.8} /></span>
}

export function Avatar({ person }) {
  return <span aria-hidden="true" className={'avatar ' + person.color}>{initials(person.name)}</span>
}

export function Brand() {
  const { t, data } = useBank()
  return <a className="brand" href={data?.authenticated ? '#overview' : appRoot + 'login/'} aria-label={t('Sahaj Bank home', 'सहज बैंक मुख्य पृष्ठ')}>
    <img src={import.meta.env.BASE_URL + 'mark.png'} alt="" width="42" height="42" />
    <span>Sahaj<span className="brand-bank">Bank</span></span>
  </a>
}

export function SignOutButton() {
  const { t, signOut } = useBank()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const leave = async () => {
    setBusy(true); setError('')
    try { await signOut() }
    catch (e) { setError(e.message); setBusy(false) }
  }
  return <div className="sign-out-control"><button className="lock-link" type="button" onClick={leave} disabled={busy}>
    <LogOut size={17} aria-hidden="true" />{busy ? t('Signing out…', 'साइन आउट हो रहा है…') : t('Sign out', 'साइन आउट करें')}</button>
    <FormError code={error} /></div>
}

export function Modal({ title, children, onClose, busy = false }) {
  const ref = useRef(null)
  const { t } = useBank()
  useEffect(() => {
    const dialog = ref.current
    const previous = document.activeElement
    dialog.showModal()
    dialog.querySelector('h2')?.focus()
    return () => { dialog.close(); if (previous?.isConnected) previous.focus() }
  }, [])
  return <dialog ref={ref} className="modal" aria-labelledby="dialog-title"
    onCancel={e => { e.preventDefault(); if (!busy) onClose() }}
    onClick={e => { if (e.target === ref.current && !busy) onClose() }}>
    <div className="modal-content">
      <div className="modal-heading">
        <h2 id="dialog-title" tabIndex="-1">{title}</h2>
        <button type="button" className="icon-button muted" disabled={busy} onClick={onClose} aria-label={t('Close', 'बंद करें')}><X size={20} /></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function FormError({ code }) {
  const { t } = useBank()
  return code ? <p className="form-error" role="alert">{errorText(code, t)}</p> : null
}

export function PinFields({ enroll, pin, setPin, confirm, setConfirm }) {
  const { t } = useBank()
  const input = (label, value, setValue, name) => <label className="field">{label}
    <input type="password" inputMode="numeric" pattern="[0-9]{4}" minLength="4" maxLength="4"
      autoComplete={enroll ? 'new-password' : 'current-password'} name={name} value={value}
      className="pin-input" onChange={e => setValue(e.target.value.replace(/[^0-9]/g, ''))} required />
  </label>
  return <div className="pin-fields">
    {enroll && <p className="guidance">{t('Choose a new four-digit PIN for this practice account. Use different digits from your real banking PIN.', 'इस अभ्यास खाते के लिए चार अंकों का नया पिन चुनें। अपने असली बैंक पिन से अलग अंक रखें।')}</p>}
    {input(enroll ? t('Create a practice PIN', 'अभ्यास पिन बनाएँ') : t('Your practice PIN', 'आपका अभ्यास पिन'), pin, setPin, 'pin')}
    {enroll && input(t('Enter it again', 'पिन दोबारा डालें'), confirm, setConfirm, 'confirm_pin')}
  </div>
}

export function ActivityRow({ item }) {
  const { t, lang, open } = useBank()
  const [Icon, tone, en, hi] = kinds[item.kind]
  return <button className="activity-row" onClick={() => open('receipt', { item })}>
    <IconTile Icon={Icon} tone={tone} />
    <span className="row-description"><strong>{localName(item.title, lang)}</strong><small>{t(en, hi)}</small></span>
    <span className="row-numbers"><strong className={item.amount > 0 ? 'positive' : ''}>{item.amount > 0 ? '+' : '−'}{formatMoney(Math.abs(item.amount), lang)}</strong><small>{entryDate(item.created, lang)}</small></span>
  </button>
}

export function Status({ children }) {
  return <span className="status-pill"><span className="status-dot" />{children}</span>
}

export function Selection({ Icon, tone, title, detail, active, onClick }) {
  return <button type="button" className={'selection' + (active ? ' selected' : '')} onClick={onClick} aria-pressed={active}>
    <IconTile Icon={Icon} tone={tone} />
    <span className="row-description"><strong>{title}</strong>{detail && <small>{detail}</small>}</span>
    {active ? <Check size={19} className="positive" aria-hidden="true" /> : <ChevronRight size={17} className="muted-text" aria-hidden="true" />}
  </button>
}
