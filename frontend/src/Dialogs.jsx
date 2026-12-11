import { useState } from 'react'
import {
  ArrowRight, Check, Eye, Landmark, Languages, LockKeyhole, Settings, Smartphone,
} from 'lucide-react'
import shield from './assets/safety.webp'
import {
  entryDate, formatMoney, FormError, IconTile, initials, kinds, localName, Modal, PinFields, Selection, SignOutButton, useBank,
} from './bank'
import { Payment, PersonForm, Receipt } from './Payment'

function Feedback({ onClose }) {
  const { t, call } = useBank()
  const [rating, setRating] = useState('')
  const [comment, setComment] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setError(''); setBusy(true)
    try { await call('feedback', { rating, comment }); setSaved(true) }
    catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  return <Modal title={t('Share feedback', 'अपनी राय दें')} onClose={onClose} busy={busy}>
    {saved ? <div className="result-state"><IconTile Icon={Check} /><div role="status"><h3>{t('Your feedback was saved', 'आपकी राय सहेज ली गई')}</h3></div>
      <button className="primary full" onClick={onClose}>{t('Done', 'हो गया')}</button></div> :
      <form className="form-stack" onSubmit={submit}>
        <fieldset className="rating"><legend>{t('How did your last task feel?', 'आपको पिछला काम कैसा लगा?')}</legend>
          <div>{[['easy', 'Easy', 'आसान'], ['okay', 'Okay', 'ठीक'], ['difficult', 'Difficult', 'कठिन']].map(([key, en, hi]) => <label key={key}>
            <input type="radio" name="rating" value={key} checked={rating === key} onChange={() => setRating(key)} required />{t(en, hi)}</label>)}</div></fieldset>
        <label className="field">{t('What were you trying to do? Where did you need help?', 'आप क्या करने की कोशिश कर रहे थे? कहाँ मदद चाहिए थी?')}
          <textarea maxLength="600" rows="4" value={comment} onChange={e => setComment(e.target.value)} placeholder={t('Optional. Leave out names, account numbers and PINs.', 'वैकल्पिक। नाम, खाता संख्या और पिन न लिखें।')} /></label>
        <FormError code={error} /><button className="primary full" disabled={busy}>{busy ? t('Saving…', 'सहेज रहे हैं…') : t('Save feedback', 'राय सहेजें')}</button>
      </form>}
  </Modal>
}

function LockDialog({ onClose }) {
  const { t, data, call, lockScreen } = useBank()
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    if (!data.has_pin && pin !== confirm) return setError('pin_mismatch')
    setBusy(true); setError('')
    try { await call('lock', { pin, confirm_pin: confirm }); lockScreen() }
    catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  return <Modal title={t('Lock app', 'ऐप लॉक करें')} onClose={onClose} busy={busy}>
    <form className="form-stack" onSubmit={submit}>
      {data.has_pin ? <p className="guidance">{t('You’ll need your practice PIN to open this account again.', 'यह खाता फिर खोलने के लिए अभ्यास पिन चाहिए होगा।')}</p>
        : <PinFields enroll pin={pin} setPin={setPin} confirm={confirm} setConfirm={setConfirm} />}
      <FormError code={error} /><button className="primary full" disabled={busy}><LockKeyhole size={16} />{busy ? t('Locking…', 'लॉक हो रहा है…') : t('Lock my account', 'मेरा खाता लॉक करें')}</button>
    </form></Modal>
}

function CardDialog({ onClose }) {
  const { t, data, call, merge } = useBank()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const title = data.card_frozen ? t('Unfreeze card', 'कार्ड चालू करें') : t('Freeze card', 'कार्ड बंद करें')
  async function change() {
    if (busy) return
    setBusy(true); setError('')
    try { merge(await call('card', { frozen: !data.card_frozen })); onClose() }
    catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  return <Modal title={title} onClose={onClose} busy={busy}>
    <p className="guidance">{data.card_frozen ? t('Turn your practice debit card ending in 7042 back on?', '7042 पर समाप्त होने वाला अभ्यास डेबिट कार्ड फिर चालू करें?') : t('Pause your practice debit card ending in 7042? You can unfreeze it from My cards.', '7042 पर समाप्त होने वाला अभ्यास डेबिट कार्ड बंद करें? आप इसे मेरे कार्ड में फिर चालू कर सकते हैं।')}</p>
    <FormError code={error} /><div className="form-actions"><button className="secondary" disabled={busy} onClick={onClose}>{t('Cancel', 'रद्द करें')}</button>
      <button className="primary" disabled={busy} onClick={change}>{busy ? t('Saving…', 'सहेज रहे हैं…') : title}</button></div>
  </Modal>
}

export default function Dialogs({ dialog, onClose }) {
  const { t, lang, setLang, data, open, go } = useBank()
  const [busy, setBusy] = useState(false)
  switch (dialog.type) {
    case 'payment': return <Payment {...dialog} onClose={onClose} />
    case 'receipt': return <Receipt {...dialog} onClose={onClose} />
    case 'lock': return <LockDialog onClose={onClose} />
    case 'card': return <CardDialog onClose={onClose} />
    case 'feedback': return <Feedback onClose={onClose} />
    case 'person': return <Modal title={t('Add a person', 'व्यक्ति जोड़ें')} onClose={onClose} busy={busy}>
      <PersonForm busy={busy} setBusy={setBusy} onCancel={onClose} onSave={person => open('saved', { person })} /></Modal>
    case 'saved': return <Modal title={t('Person saved', 'व्यक्ति सहेजा गया')} onClose={onClose}>
      <div className="result-state"><IconTile Icon={Check} /><h3>{localName(dialog.person.name, lang)}</h3><p>{dialog.person.handle}</p></div>
      <div className="form-actions"><button className="secondary" onClick={onClose}>{t('Done', 'हो गया')}</button>
        <button className="primary" onClick={() => open('payment', { kind: 'send', person: dialog.person })}>{t('Send money', 'पैसे भेजें')} <ArrowRight size={16} /></button></div></Modal>
    case 'language': return <Modal title={t('Choose a language', 'भाषा चुनें')} onClose={onClose}>
      <div className="choice-list">{[['en', 'English', 'अंग्रेज़ी'], ['hi', 'हिन्दी', 'Hindi']].map(([value, title, detail]) =>
        <Selection key={value} Icon={Languages} tone="mint" title={title} detail={detail} active={lang === value} onClick={() => { setLang(value); onClose() }} />)}</div></Modal>
    case 'account': return <Modal title={t('Account details', 'खाते की जानकारी')} onClose={onClose}>
      <div className="account-owner"><span className="avatar peach">{initials(data.name)}</span><div><strong>{data.name}</strong><small>{t('Practice account holder', 'अभ्यास खाताधारक')}</small></div></div>
      <dl className="detail-list receipt-details"><div><dt>{t('Account type', 'खाता प्रकार')}</dt><dd>{t('Savings account', 'बचत खाता')}</dd></div>
        <div><dt>{t('Account number', 'खाता संख्या')}</dt><dd>•••• •••• 4821</dd></div>
        <div><dt>{t('Currency', 'मुद्रा')}</dt><dd>{t('Indian rupee (₹)', 'भारतीय रुपया (₹)')}</dd></div></dl>
      <p className="notice">{t('This account uses sample money. You can practise sending money, paying bills and checking receipts.', 'यह खाता अभ्यास के पैसों का उपयोग करता है। आप पैसे भेजने, बिल भरने और रसीद जाँचने का अभ्यास कर सकते हैं।')}</p>
      <button className="primary full" onClick={onClose}>{t('Done', 'हो गया')}</button></Modal>
    case 'profile': return <Modal title={t('My profile', 'मेरी प्रोफ़ाइल')} onClose={onClose}>
      <div className="account-owner"><span className="avatar peach">{initials(data.name)}</span><div><strong>{data.name}</strong><small>{t('Personal banking', 'व्यक्तिगत बैंकिंग')}</small></div></div>
      <div className="choice-list"><Selection Icon={Landmark} title={t('Account details', 'खाते की जानकारी')} onClick={() => open('account')} />
        <Selection Icon={Settings} title={t('Settings', 'सेटिंग्स')} onClick={() => go('settings')} /><Selection Icon={LockKeyhole} title={t('Lock app', 'ऐप लॉक करें')} onClick={() => open('lock')} /></div><SignOutButton /></Modal>
    case 'notifications': return <Modal title={t('Notifications', 'सूचनाएँ')} onClose={onClose}>
      <p className="guidance">{t('Recent deposits into your account.', 'आपके खाते में हाल ही में जमा हुई रकम।')}</p>
      <div className="choice-list">{data.activity.filter(item => item.amount > 0).slice(0, 5).map(item => <Selection key={item.id} Icon={kinds[item.kind][0]} tone="mint"
        title={localName(item.title, lang) + ' · ' + formatMoney(item.amount, lang)} detail={entryDate(item.created, lang)} onClick={() => open('receipt', { item })} />)}</div></Modal>
    case 'safety': return <Modal title={t('Banking safely', 'सुरक्षित बैंकिंग')} onClose={onClose}>
      <div className="guide-art"><img src={shield} alt="" /></div>
      <div className="guide-items">{[
        [LockKeyhole, t('Keep your PIN private', 'अपना पिन गुप्त रखें'), t('Never share a PIN or a one-time code on a call, in a message or with someone offering to help.', 'कॉल, संदेश या मदद करने वाले व्यक्ति के साथ पिन या एक बार का कोड साझा न करें।')],
        [Eye, t('Check before you pay', 'भुगतान से पहले जाँचें'), t('Read the person’s name and amount on the review screen. Choose Edit if anything looks wrong.', 'जाँच स्क्रीन पर व्यक्ति का नाम और रकम पढ़ें। गलती हो तो बदलें चुनें।')],
        [Smartphone, t('Lock your app', 'अपना ऐप लॉक करें'), t('Use Lock app before handing your phone to someone else.', 'अपना फ़ोन किसी को देने से पहले ऐप लॉक करें।')],
      ].map(([Icon, title, body]) => <div key={title}><Icon size={19} aria-hidden="true" /><div><h3>{title}</h3><p>{body}</p></div></div>)}</div>
      <button className="primary full" onClick={onClose}>{t('Done', 'हो गया')}</button></Modal>
    default: return null
  }
}
