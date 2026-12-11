import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronDown, LockKeyhole, Plus, ReceiptText } from 'lucide-react'
import {
  billNames, entryDate, formatMoney, FormError, kinds, localName, Modal, PinFields, useBank,
} from './bank'

export function PersonForm({ onSave, onCancel, busy, setBusy }) {
  const { t, call, merge } = useBank()
  const [name, setName] = useState('')
  const [handle, setHandle] = useState('')
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const { person } = await call('people', { name, handle })
      merge(previous => ({ people: [...previous.people, person] }))
      onSave(person)
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  return <form className="form-stack" onSubmit={submit}>
    <p className="guidance">{t('Use a made-up name and payment ID for practice.', 'अभ्यास के लिए काल्पनिक नाम और भुगतान आईडी डालें।')}</p>
    <label className="field">{t('Name', 'नाम')}<input autoComplete="off" maxLength="60" required value={name} onChange={e => setName(e.target.value)} placeholder={t('e.g. Neha Singh', 'जैसे नेहा सिंह')} /></label>
    <label className="field">{t('Practice payment ID', 'अभ्यास भुगतान आईडी')}<input autoComplete="off" maxLength="64" spellCheck="false" required value={handle} onChange={e => setHandle(e.target.value)} placeholder="neha@practice" /></label>
    <FormError code={error} /><div className="form-actions"><button className="secondary" type="button" onClick={onCancel} disabled={busy}>{t('Cancel', 'रद्द करें')}</button>
      <button className="primary" disabled={busy}>{busy ? t('Saving…', 'सहेज रहे हैं…') : t('Save person', 'व्यक्ति सहेजें')}</button></div>
  </form>
}

function newReference() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
}

export function Payment({ kind, person: initialPerson, onClose }) {
  const { t, lang, data, call, merge, open, go } = useBank()
  const [step, setStep] = useState('details')
  const [personId, setPersonId] = useState(initialPerson?.id || '')
  const [billId, setBillId] = useState('')
  const [amount, setAmount] = useState('')
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [requestId, setRequestId] = useState(newReference)
  const initialStep = useRef(true)
  useEffect(() => {
    if (!initialStep.current) document.getElementById('dialog-title')?.focus()
    initialStep.current = false
  }, [step])

  const person = data.people.find(row => row.id === Number(personId))
  const bill = data.bills.find(row => row.id === billId)
  const isBill = kind === 'bill'
  const adding = kind === 'add'
  const paise = isBill ? bill?.amount : Math.round(Number(amount) * 100)
  const recipient = adding ? t('Your savings account', 'आपका बचत खाता')
    : isBill ? localName(billNames[billId], lang) : localName(person?.name, lang)
  const title = step === 'person' ? t('Add a person', 'व्यक्ति जोड़ें')
    : step === 'review' ? t('Review and confirm', 'जाँचें और पुष्टि करें')
    : adding ? t('Add money', 'पैसे जोड़ें') : isBill ? t('Pay a bill', 'बिल भरें') : t('Send money', 'पैसे भेजें')
  const moveTo = next => { setError(''); setStep(next) }

  function review(e) {
    e.preventDefault()
    if (kind === 'send' && !person) return setError('invalid_person')
    if (isBill && (!bill || bill.paid)) return setError('bill_paid')
    if ((!isBill && !/^\d+(\.\d{1,2})?$/.test(amount.trim())) || !Number.isSafeInteger(paise) || paise < 100 || paise > 10_000_000) return setError('invalid_amount')
    if (!adding && paise > data.balance) return setError('insufficient_funds')
    setRequestId(newReference())
    moveTo('review')
  }
  async function pay(e) {
    e.preventDefault()
    if (busy) return
    if (!data.has_pin && pin !== confirm) return setError('pin_mismatch')
    setBusy(true)
    setError('')
    try {
      const { receipt, ...next } = await call('payments', {
        kind: isBill ? bill.id : kind, amount: paise, person_id: person?.id, request_id: requestId,
        pin, confirm_pin: confirm,
      })
      merge(next)
      open('receipt', { item: receipt, completed: true })
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  const allPaid = isBill && data.bills.every(item => item.paid)
  return <Modal title={title} onClose={onClose} busy={busy}>
    {step === 'person' ? <PersonForm busy={busy} setBusy={setBusy} onCancel={() => moveTo('details')}
      onSave={person => { setPersonId(person.id); moveTo('details') }} /> : <>
      <ol className="step-indicator" aria-label={t('Payment steps', 'भुगतान के चरण')}>
        <li aria-current={step === 'details' ? 'step' : undefined} className="done"><span>{step === 'review' ? <Check size={13} /> : '1'}</span>{t('Details', 'जानकारी')}</li>
        <li aria-current={step === 'review' ? 'step' : undefined} className={step === 'review' ? 'done' : ''}><span>2</span>{t('Review', 'जाँच करें')}</li>
      </ol>
      {step === 'details' ? <form className="form-stack" onSubmit={review}>
        {kind === 'send' && <div className="field"><div className="field-top"><label htmlFor="recipient">{t('Send to', 'किसे भेजें')}</label>
          <button type="button" className="text-button" onClick={() => moveTo('person')}><Plus size={14} />{t('Add person', 'व्यक्ति जोड़ें')}</button></div>
          <div className="select-wrap"><select id="recipient" required value={personId} onChange={e => setPersonId(e.target.value)}>
            <option value="" disabled>{t('Choose a person', 'व्यक्ति चुनें')}</option>
            {data.people.map(row => <option value={row.id} key={row.id}>{localName(row.name, lang)} · {row.handle}</option>)}
          </select><ChevronDown size={16} /></div></div>}
        {isBill && <div className="field">{!allPaid && !data.card_frozen && <label htmlFor="bill">{t('Choose a bill', 'बिल चुनें')}</label>}
          {allPaid ? <p className="notice success" role="status">{t('All your practice bills are paid for this month.', 'इस महीने के सभी अभ्यास बिल भर दिए गए हैं।')}</p> : data.card_frozen ?
            <p className="notice">{t('Your practice debit card is frozen. Open My cards to unfreeze it before paying a bill.', 'आपका अभ्यास डेबिट कार्ड बंद है। बिल भरने से पहले मेरे कार्ड में जाकर इसे चालू करें।')}</p> :
            <div className="select-wrap"><select id="bill" required value={billId} onChange={e => setBillId(e.target.value)}>
              <option value="" disabled>{t('Select a bill', 'बिल चुनें')}</option>
              {data.bills.map(row => <option value={row.id} key={row.id} disabled={row.paid}>{localName(billNames[row.id], lang)} · {row.paid ? t('Paid', 'भरा गया') : formatMoney(row.amount, lang, 0)}</option>)}
            </select><ChevronDown size={16} /></div>}</div>}
        {adding && <p className="notice">{t('Add sample rupees to your savings account to practise making payments.', 'भुगतान का अभ्यास करने के लिए अपने बचत खाते में अभ्यास के रुपये जोड़ें।')}</p>}
        {isBill ? bill && <div className="amount-due"><span>{t('Amount due', 'देय राशि')}</span><strong>{formatMoney(paise, lang)}</strong></div> :
          <div className="field"><label htmlFor="amount">{t('Amount', 'रकम')}</label><div className="amount-input"><span>₹</span>
            <input id="amount" inputMode="decimal" autoComplete="off" placeholder="0.00" value={amount} maxLength="12" required onChange={e => setAmount(e.target.value)} /></div>
            <div className="amount-choices">{[500, 1000, 2000].map(value => <button type="button" key={value} onClick={() => setAmount(String(value))}>{formatMoney(value * 100, lang, 0)}</button>)}</div></div>}
        {!adding && !allPaid && !(isBill && data.card_frozen) && <p className="guidance small-guidance">{t('Available balance', 'उपलब्ध राशि')} <strong>{formatMoney(data.balance, lang)}</strong></p>}
        <FormError code={error} />
        {allPaid ? <button type="button" className="primary full" onClick={onClose}>{t('Done', 'हो गया')}</button> :
          isBill && data.card_frozen ? <button type="button" className="primary full" onClick={() => go('cards')}>{t('Open My cards', 'मेरे कार्ड खोलें')} <ArrowRight size={16} /></button> :
            <button className="primary full">{t('Review details', 'जानकारी जाँचें')} <ArrowRight size={16} /></button>}
      </form> : <form className="form-stack" onSubmit={pay}>
        <div className="review-box"><span>{adding ? t('You are adding', 'आप जोड़ रहे हैं') : t('You are paying', 'आप भुगतान कर रहे हैं')}</span>
          <strong className="review-amount">{formatMoney(paise, lang)}</strong>
          <dl className="detail-list"><div><dt>{t('To', 'किसे')}</dt><dd>{recipient}</dd></div>
            {person && <div><dt>{t('Payment ID', 'भुगतान आईडी')}</dt><dd>{person.handle}</dd></div>}
            <div><dt>{adding ? t('From', 'कहाँ से') : t('Pay from', 'भुगतान का माध्यम')}</dt><dd>{adding ? t('Practice funds', 'अभ्यास के पैसे') : isBill ? t('Debit card •••• 7042', 'डेबिट कार्ड •••• 7042') : t('Savings •••• 4821', 'बचत •••• 4821')}</dd></div>
          </dl></div>
        <PinFields enroll={!data.has_pin} pin={pin} setPin={setPin} confirm={confirm} setConfirm={setConfirm} />
        <FormError code={error} />
        <div className="form-actions"><button type="button" className="secondary" disabled={busy} onClick={() => { setPin(''); setConfirm(''); moveTo('details') }}><ArrowLeft size={15} />{t('Edit', 'बदलें')}</button>
          <button className="primary" disabled={busy}><LockKeyhole size={16} />{busy ? t('Confirming…', 'पुष्टि हो रही है…') : adding ? t('Confirm deposit', 'जमा की पुष्टि करें') : t('Confirm payment', 'भुगतान की पुष्टि करें')}</button></div>
      </form>}
    </>}
  </Modal>
}

export function Receipt({ item, completed, onClose }) {
  const { t, lang } = useBank()
  const [, , en, hi] = kinds[item.kind]
  const label = completed ? item.kind === 'add' ? t('Money added', 'पैसे जुड़ गए') : t('Payment complete', 'भुगतान पूरा हुआ') : t('Payment receipt', 'भुगतान की रसीद')
  return <Modal title={label} onClose={onClose}>
    <div className="receipt-hero"><span className="receipt-icon">{completed ? <Check size={28} /> : <ReceiptText size={26} />}</span>
      <strong>{formatMoney(Math.abs(item.amount), lang)}</strong>
      <span>{localName(item.title, lang)}</span></div>
    <dl className="detail-list receipt-details"><div><dt>{t('Type', 'प्रकार')}</dt><dd>{t(en, hi)}</dd></div>
      {item.detail && <div><dt>{t('Payment ID', 'भुगतान आईडी')}</dt><dd>{item.detail}</dd></div>}
      <div><dt>{t('Date and time', 'तारीख और समय')}</dt><dd>{entryDate(item.created, lang, true)}</dd></div>
      <div><dt>{t('Reference', 'संदर्भ नंबर')}</dt><dd className="reference">{item.id}</dd></div>
      <div><dt>{t('Status', 'स्थिति')}</dt><dd className="positive">{t('Completed', 'पूरा हुआ')}</dd></div></dl>
    <button className="primary full" onClick={onClose}>{t('Done', 'हो गया')}</button>
  </Modal>
}
