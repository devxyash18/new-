import { useState } from 'react'
import { ArrowRight, ChevronDown, Earth, Eye, EyeOff, KeyRound, LockKeyhole, Sprout, Type, UserRound } from 'lucide-react'
import { appRoot, Brand, FormError, registering, useBank } from './bank'
import terraces from './assets/terraces.webp'
import './auth.css'

export default function AuthPage() {
  const { t, lang, setLang, large, setLarge, data, enterAccount } = useBank()
  const create = registering()
  const previous = data.previous_account
  const [keep, setKeep] = useState(Boolean(previous))
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    setError(''); setBusy(true)
    try { await enterAccount(create ? 'register' : 'login', { ...fields, keep_previous: create && keep }) }
    catch (e) { setError(e.message); setBusy(false) }
  }

  return <div className="auth-shell">
    <header className="auth-header"><div className="auth-header-inner"><Brand />
      <div className="auth-tools">
        <button type="button" className="auth-text-size" aria-pressed={large} onClick={() => setLarge(!large)} aria-label={t('Larger text', 'बड़े अक्षर')} title={t('Larger text', 'बड़े अक्षर')}><Type size={19} /></button>
        <label className="auth-language"><Earth size={16} aria-hidden="true" /><select aria-label={t('Language', 'भाषा')} value={lang} onChange={e => setLang(e.target.value)}>
          <option value="en">English</option><option value="hi">हिन्दी</option></select><ChevronDown size={13} aria-hidden="true" /></label>
      </div>
    </div></header>
    <main className="auth-main"><div className="auth-panel">
      <aside className="auth-poster">
        <img src={terraces} className="auth-landscape" alt="" />
        <div className="auth-poster-copy"><span className="auth-sprout" aria-hidden="true"><Sprout size={25} strokeWidth={1.7} /></span>
          <h2>{t('Your practice account', 'आपका अभ्यास खाता')}</h2>
          <p>{t('Use sample money to try transfers, pay a bill and find your receipt.', 'अभ्यास के पैसों से पैसे भेजना, बिल भरना और अपनी रसीद ढूँढना सीखें।')}</p>
        </div>
      </aside>
      <section className="auth-form-side" aria-labelledby="auth-title">
        <span className="auth-key" aria-hidden="true">{create ? <UserRound size={21} /> : <KeyRound size={21} />}</span>
        <h1 id="auth-title">{create ? t('Create an account', 'खाता बनाएँ') : t('Sign in', 'साइन इन करें')}</h1>
        <p className="auth-intro">{create ? t('Choose a name for your practice account and a login you can use again.', 'अपने अभ्यास खाते के लिए नाम और दोबारा साइन इन करने की जानकारी चुनें।')
          : t('Enter your username and password to open your account.', 'खाता खोलने के लिए अपना उपयोगकर्ता नाम और पासवर्ड डालें।')}</p>
        <form className="auth-form" onSubmit={submit}>
          {create && <label className="field">{t('Your name', 'आपका नाम')}<input name="name" autoComplete="nickname" required maxLength="60" placeholder={t('e.g. Asha Mehta', 'जैसे आशा मेहता')} /></label>}
          <div className="field"><label htmlFor="username">{t('Username', 'उपयोगकर्ता नाम')}</label>
            <div className="auth-input"><UserRound size={17} aria-hidden="true" /><input id="username" name="username" autoComplete="username" autoCapitalize="none" spellCheck="false" required maxLength={create ? 40 : 150}
              placeholder={create ? t('e.g. asha27', 'जैसे asha27') : t('Enter your username', 'अपना उपयोगकर्ता नाम डालें')} /></div></div>
          <div className="field"><label htmlFor="password">{t('Password', 'पासवर्ड')}</label>
            <div className="auth-input with-toggle"><LockKeyhole size={17} aria-hidden="true" /><input id="password" name="password" type={showPassword ? 'text' : 'password'}
              autoComplete={create ? 'new-password' : 'current-password'} required minLength={create ? 8 : undefined} maxLength="128" aria-describedby={create ? 'password-hint' : undefined}
              placeholder={create ? t('Choose a password', 'पासवर्ड चुनें') : t('Enter your password', 'अपना पासवर्ड डालें')} />
              <button className="reveal-password" type="button" aria-label={showPassword ? t('Hide password', 'पासवर्ड छिपाएँ') : t('Show password', 'पासवर्ड दिखाएँ')} onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
            {create && <small id="password-hint">{t('Use at least 8 characters.', 'कम से कम 8 अक्षर रखें।')}</small>}</div>
          {create && previous && <div className="previous-account"><label className="carry-choice"><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} />
            <span>{t('Keep my practice balance and activity from this browser', 'इस ब्राउज़र की अभ्यास राशि और लेन-देन साथ रखें')}</span></label>
            {keep && previous.has_pin && <label className="field">{t('Previous practice PIN', 'पिछला अभ्यास पिन')}<input name="pin" type="password" inputMode="numeric" pattern="[0-9]{4}" maxLength="4" required autoComplete="off" /></label>}</div>}
          <FormError code={error} />
          <button className="primary full auth-submit" disabled={busy}>{busy ? t('Please wait…', 'कृपया रुकें…') : create ? t('Create account', 'खाता बनाएँ') : t('Sign in', 'साइन इन करें')}<ArrowRight size={18} /></button>
        </form>
        <div className="auth-alternate"><span>{create ? t('Already have a login?', 'पहले से खाता है?') : t('New to Sahaj Bank?', 'सहज बैंक पर नए हैं?')}</span>
          <a href={appRoot + (create ? 'login/' : 'register/') + location.hash}>{create ? t('Sign in', 'साइन इन करें') : t('Create an account', 'खाता बनाएँ')}</a></div>
        {!create && previous && <p className="auth-previous-note">{t('Used the earlier practice app? Create an account to keep the activity on this browser.', 'पहले अभ्यास ऐप इस्तेमाल किया था? इस ब्राउज़र के लेन-देन रखने के लिए खाता बनाएँ।')}</p>}
      </section>
    </div></main>
  </div>
}
