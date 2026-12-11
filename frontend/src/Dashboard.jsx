import { ArrowRight, ArrowUpRight, Eye, EyeOff, Plus, ShieldCheck, Sun, Wallet } from 'lucide-react'
import terraces from './assets/terraces.webp'
import shield from './assets/safety.webp'
import { actions, ActivityRow, Avatar, formatMoney, IconTile, localName, Status, useBank } from './bank'

export default function Dashboard() {
  const { t, lang, data, open, go, hidden, setHidden } = useBank()
  const date = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-GB',
    { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' }).format(new Date())
  return <>
    <div className="page-intro dashboard-intro">
      <div><p className="date-line"><Sun size={16} strokeWidth={1.9} aria-hidden="true" />{date}</p>
        <h1>{t('Hello, ', 'नमस्ते, ')}{data.name.split(' ')[0]}<span className="greeting-dot">.</span></h1></div>
      <button className="status-button" onClick={() => open('account')}><Status>{t('Practice account', 'अभ्यास खाता')}</Status></button>
    </div>
    <div className="dashboard-top">
      <section className="balance-card" aria-label={t('Account balance', 'खाते में पैसे')}>
        <img className="landscape" src={terraces} alt="" />
        <div className="balance-content">
          <div className="balance-label"><Wallet size={18} aria-hidden="true" />
            <span>{t('Available balance', 'उपलब्ध राशि')}</span>
            <button className="balance-eye" onClick={() => setHidden(!hidden)} aria-label={hidden ? t('Show balance', 'राशि दिखाएँ') : t('Hide balance', 'राशि छिपाएँ')} aria-pressed={hidden}>
              {hidden ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <p className="balance-value" aria-live="polite">{hidden ? <span aria-label={t('Balance hidden', 'राशि छिपी है')}>••••••</span> : formatMoney(data.balance, lang)}</p>
          <p className="account-digits">{t('Savings account', 'बचत खाता')}<span className="dot-divider">·</span><span>{'•••• 4821'}</span></p>
          <button className="balance-link" onClick={() => open('account')}>{t('Account details', 'खाते की जानकारी')}<ArrowUpRight size={15} /></button>
        </div>
      </section>
      <section className="quick-actions" aria-labelledby="actions-title">
        <h2 id="actions-title">{t('Quick actions', 'ज़रूरी काम')}</h2>
        <div className="actions-grid">{actions.map(({ key, name, Icon, tone }) =>
          <button key={key} className="action-card" onClick={() => key === 'cards' ? go('cards') : open('payment', { kind: key })}>
            <IconTile Icon={Icon} tone={tone} size={21} /><ArrowUpRight size={15} className="corner-arrow" aria-hidden="true" />
            <span>{t(...name)}</span>
          </button>)}</div>
      </section>
    </div>
    <div className="dashboard-bottom">
      <section className="panel recent">
        <div className="panel-heading"><h2>{t('Recent activity', 'हाल के लेन-देन')}</h2>
          <button className="text-button" onClick={() => go('activity')}>{t('View all', 'सभी देखें')} <ArrowRight size={15} /></button></div>
        <div>{data.activity.slice(0, 5).map(item => <ActivityRow key={item.id} item={item} />)}</div>
      </section>
      <div className="side-stack">
        <section className="panel quick-send">
          <div className="panel-heading"><h2>{t('Quick send', 'जल्दी भेजें')}</h2>
            <button className="text-button" onClick={() => go('people')}>{t('Manage', 'सूची देखें')} <ArrowRight size={14} /></button></div>
          <div className="people-strip">{data.people.slice(0, 3).map(person =>
            <button key={person.id} onClick={() => open('payment', { kind: 'send', person })} aria-label={t('Send money to ', 'इन्हें पैसे भेजें — ') + localName(person.name, lang)}>
              <Avatar person={person} /><span>{localName(person.name, lang).split(' ')[0]}</span>
            </button>)}
            <button onClick={() => open('person')}><span className="add-avatar"><Plus size={21} /></span><span>{t('Add new', 'नया जोड़ें')}</span></button>
          </div>
        </section>
        <section className="safety-note"><img src={shield} alt="" />
          <div><p className="note-label"><ShieldCheck size={14} aria-hidden="true" />{t('SAFETY TIP', 'सुरक्षा सुझाव')}</p>
            <h2>{t('Keep your PIN private', 'अपना पिन गुप्त रखें')}</h2>
            <p>{t('Even bank staff will never ask for your PIN.', 'बैंक कर्मचारी भी कभी आपका पिन नहीं माँगेंगे।')}</p>
            <button className="text-button" onClick={() => open('safety')}>{t('Safety guide', 'सुरक्षा गाइड')} <ArrowRight size={15} /></button></div>
        </section>
      </div>
    </div>
  </>
}
