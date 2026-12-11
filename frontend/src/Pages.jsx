import { useState } from 'react'
import {
  ArrowRight, ChevronDown, CreditCard, EyeOff, Globe2, KeyRound, Landmark, LockKeyhole,
  MessageSquareText, Plus, Search, Send, ShieldCheck, Snowflake, Type, Wallet,
} from 'lucide-react'
import terraces from './assets/terraces.webp'
import { ActivityRow, Avatar, IconTile, kinds, localName, Selection, Status, useBank } from './bank'

export function PageTitle({ title, intro, action }) {
  return <div className="page-intro inner-intro"><div><h1>{title}</h1>{intro && <p>{intro}</p>}</div>{action}</div>
}

export function ActivityPage() {
  const { t, data, lang } = useBank()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const entries = data.activity.filter(item => {
    const group = kinds[item.kind]
    const text = [item.title, localName(item.title, lang), t(group[2], group[3])].join(' ').toLocaleLowerCase()
    return text.includes(query.trim().toLocaleLowerCase()) &&
      (filter === 'all' || (filter === 'in' ? item.amount > 0 : item.amount < 0))
  })
  return <><PageTitle title={t('Activity', 'लेन-देन')} intro={t('Find a payment or open its receipt.', 'भुगतान खोजें या उसकी रसीद खोलें।')} />
    <div className="panel page-panel"><div className="activity-tools">
      <label className="search-field"><Search size={18} aria-hidden="true" /><input type="search" aria-label={t('Search activity', 'लेन-देन खोजें')} placeholder={t('Search activity', 'लेन-देन खोजें')} value={query} onChange={e => setQuery(e.target.value)} /></label>
      <div className="segment" role="group" aria-label={t('Filter activity', 'लेन-देन फ़िल्टर करें')}>
        {[['all', 'All', 'सभी'], ['in', 'Money in', 'पैसे आए'], ['out', 'Money out', 'पैसे गए']].map(([key, en, hi]) => <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{t(en, hi)}</button>)}
      </div></div>
      {entries.map(item => <ActivityRow key={item.id} item={item} />)}
      {!entries.length && <p className="empty-state">{t('No matching payments. Try a different name or filter.', 'कोई भुगतान नहीं मिला। दूसरा नाम या फ़िल्टर आज़माएँ।')}</p>}
    </div></>
}

export function PeoplePage() {
  const { t, lang, data, open } = useBank()
  return <><PageTitle title={t('Saved people', 'सहेजे लोग')} intro={t('Choose someone to send them practice money.', 'अभ्यास के पैसे भेजने के लिए किसी को चुनें।')}
    action={<button className="primary" onClick={() => open('person')}><Plus size={17} />{t('Add a person', 'व्यक्ति जोड़ें')}</button>} />
    <div className="directory-grid">{data.people.map(person => <article className="panel person-card" key={person.id}>
      <Avatar person={person} /><h2>{localName(person.name, lang)}</h2><p>{person.handle}</p>
      <button className="secondary" onClick={() => open('payment', { kind: 'send', person })}><Send size={16} />{t('Send money', 'पैसे भेजें')}</button>
    </article>)}</div></>
}

export function CardsPage() {
  const { t, data, open } = useBank()
  return <><PageTitle title={t('My cards', 'मेरे कार्ड')} intro={t('See and manage your practice debit card.', 'अपना अभ्यास डेबिट कार्ड देखें और उसका इस्तेमाल नियंत्रित करें।')} />
    <div className="inner-grid"><section className={'debit-card' + (data.card_frozen ? ' frozen' : '')} aria-label={t('Practice debit card ending in 7042', 'अभ्यास डेबिट कार्ड जिसका अंतिम नंबर 7042 है')}>
      <img src={terraces} alt="" /><div className="debit-content">
        <div className="debit-top"><strong>Sahaj Bank</strong><span>{t('DEBIT', 'डेबिट')}</span></div>
        <CreditCard size={30} strokeWidth={1.35} /><div className="card-number">•••• &nbsp; •••• &nbsp; •••• &nbsp; 7042</div>
        <div className="debit-bottom"><span>{data.name}</span><span>{data.card_frozen ? t('Frozen', 'बंद है') : t('Practice card', 'अभ्यास कार्ड')}</span></div>
      </div></section>
      <section className="panel control-panel"><h2>{t('Card controls', 'कार्ड नियंत्रण')}</h2>
        <Status>{data.card_frozen ? t('Card frozen', 'कार्ड बंद है') : t('Card active', 'कार्ड चालू है')}</Status>
        <p>{data.card_frozen ? t('Unfreeze your practice debit card to use it for bill payments again.', 'बिल भरने के लिए अपना अभ्यास डेबिट कार्ड फिर चालू करें।')
          : t('This debit card pays your practice bills. If you misplace it, freeze it here.', 'इस डेबिट कार्ड से अभ्यास बिल भरे जाते हैं। कार्ड गुम जाए तो इसे यहाँ बंद करें।')}</p>
        <button className="secondary" onClick={() => open('card')}><Snowflake size={17} />{data.card_frozen ? t('Unfreeze card', 'कार्ड चालू करें') : t('Freeze card', 'कार्ड बंद करें')}</button>
      </section></div></>
}

export function HelpPage() {
  const { t, open } = useBank()
  const questions = [
    [Send, 'mint', t('How do I send money?', 'पैसे कैसे भेजूँ?'), t('Choose Send money on the overview, select a person and enter an amount. Check their name and the amount before you confirm with your practice PIN.', 'खाता सारांश पर पैसे भेजें चुनें। व्यक्ति और रकम चुनें। नाम और रकम जाँचें, फिर अभ्यास पिन से भुगतान की पुष्टि करें।')],
    [Wallet, 'peach', t('Did my payment go through?', 'क्या मेरा भुगतान हो गया?'), t('Open Activity and choose the payment. Its receipt shows the amount, date and reference number. Check here before trying a payment again.', 'लेन-देन खोलें और भुगतान चुनें। रसीद पर रकम, तारीख और संदर्भ नंबर मिलेगा। फिर से भुगतान करने से पहले यहाँ जाँचें।')],
    [KeyRound, 'lilac', t('When do I need a PIN?', 'पिन कब चाहिए?'), t('Choose a four-digit practice PIN the first time you approve a payment or lock the app. Use the same PIN to unlock it and approve future payments. Five wrong tries pause PIN entry for five minutes.', 'पहले भुगतान या ऐप लॉक करते समय चार अंकों का अभ्यास पिन चुनें। इसी पिन से ऐप खोलें और अगले भुगतान करें। पाँच बार गलत पिन पर पाँच मिनट रुकना होगा।')],
    [Landmark, 'blue', t('Am I using real money?', 'क्या यह असली पैसा है?'), t('This account uses sample rupees, people and bills. You can try each task and see how your practice balance changes.', 'इस खाते में अभ्यास के रुपये, लोग और बिल हैं। आप हर काम करके देख सकते हैं कि खाते की रकम कैसे बदलती है।')],
  ]
  return <><PageTitle title={t('Help centre', 'सहायता केंद्र')} intro={t('Get help with everyday banking.', 'रोज़मर्रा के बैंकिंग कामों में मदद पाएँ।')} />
    <div className="help-grid"><section className="panel faq"><h2>{t('Common questions', 'अक्सर पूछे जाने वाले सवाल')}</h2>
      {questions.map(([Icon, tone, question, answer]) => <details key={question}><summary><IconTile Icon={Icon} tone={tone} size={18} /><strong>{question}</strong><ChevronDown size={17} /></summary><p>{answer}</p></details>)}
    </section><div className="side-stack"><section className="panel help-block"><IconTile Icon={MessageSquareText} tone="mint" /><h2>{t('Share feedback', 'अपनी राय दें')}</h2>
      <p>{t('Tell us which task felt easy or where you needed a hand.', 'बताएँ कौन-सा काम आसान लगा या कहाँ मदद चाहिए थी।')}</p>
      <button className="text-button" onClick={() => open('feedback')}>{t('Give feedback', 'राय दें')} <ArrowRight size={16} /></button></section>
      <section className="panel help-block"><IconTile Icon={ShieldCheck} tone="butter" /><h2>{t('Banking safely', 'सुरक्षित बैंकिंग')}</h2>
        <button className="text-button" onClick={() => open('safety')}>{t('Open safety guide', 'सुरक्षा गाइड खोलें')} <ArrowRight size={16} /></button></section>
    </div></div></>
}

function Toggle({ Icon, label, detail, on, toggle }) {
  return <button type="button" className="setting-row" role="switch" aria-checked={on} onClick={toggle}>
    <IconTile Icon={Icon} tone="neutral" size={19} /><span className="row-description"><strong>{label}</strong><small>{detail}</small></span>
    <span className={'switch' + (on ? ' on' : '')} aria-hidden="true"><i /></span>
  </button>
}

export function SettingsPage() {
  const { t, lang, open, large, setLarge, hidden, setHidden } = useBank()
  return <><PageTitle title={t('Settings', 'सेटिंग्स')} />
    <div className="panel settings-panel"><h2>{t('Display and language', 'स्क्रीन और भाषा')}</h2>
      <Toggle Icon={Type} label={t('Larger text', 'बड़े अक्षर')} detail={t('Increase text size throughout the app.', 'पूरे ऐप में अक्षरों का आकार बढ़ाएँ।')} on={large} toggle={() => setLarge(!large)} />
      <Selection Icon={Globe2} tone="neutral" title={t('Language', 'भाषा')} detail={lang === 'hi' ? 'हिन्दी' : 'English'} onClick={() => open('language')} />
      <h2>{t('Privacy and security', 'गोपनीयता और सुरक्षा')}</h2>
      <Toggle Icon={EyeOff} label={t('Hide balance', 'राशि छिपाएँ')} detail={t('Cover the amount on your overview.', 'खाता सारांश में रकम छिपाएँ।')} on={hidden} toggle={() => setHidden(!hidden)} />
      <Selection Icon={LockKeyhole} tone="neutral" title={t('Lock app', 'ऐप लॉक करें')} detail={t('Open it again with your practice PIN.', 'अभ्यास पिन से दोबारा खोलें।')} onClick={() => open('lock')} />
    </div></>
}
