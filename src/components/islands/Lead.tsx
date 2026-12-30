import { useEffect, useRef, useState } from 'preact/hooks';
import Consent from './Consent';
import Honeypot from './Honeypot';
import PhoneInput from './PhoneInput';
import { focusFirst, phoneOk, PHONE_ERR, useLead } from './useLead';

const DIRS: [string, string][] = [['Строительный контроль', 'Стройконтроль'], ['Контроль прочности монолитных конструкций', 'Прочность монолита'], ['Лабораторные испытания', 'Испытания материалов'], ['Электролаборатория', 'Электроизмерения'], ['Обследование здания', 'Обследование здания'], ['Комплекс работ', 'Нужно всё сразу']];
const HINT: Record<string, string> = { 'Строительный контроль': 'Москва, ремонт дороги, весна', 'Контроль прочности монолитных конструкций': 'Химки, жилой дом, 9 этажей', 'Лабораторные испытания': 'Кубики бетона, 6 серий', 'Электролаборатория': 'Офис 400 м², новый щит', 'Обследование здания': 'Склад 1 200 м², трещины в стене' };
interface Props { title: string; direction?: string; phone: string; chats: [string, string][]; photo?: string; back?: string; cut?: string; alt?: string }

export default function Lead({ title, direction, phone, chats, photo, back, cut = 'specialist', alt = '' }: Props) {
  const [f, setF] = useState({ name: '', phone: '', email: '', direction: direction || DIRS[0][0], comment: '' });
  const [consent, setConsent] = useState(false), [tried, setTried] = useState(false), [step, setStep] = useState(direction ? 1 : 0);
  const { status, submit, reset, setHp } = useLead('callback');
  const root = useRef<HTMLDivElement>(null), moved = useRef(false);
  const set = (k: keyof typeof f) => (e: Event) => setF({ ...f, [k]: (e.currentTarget as HTMLInputElement).value });
  const id = (s: string) => 'lead-' + s, bad = tried && !phoneOk(f.phone), tel = 'tel:+' + phone.replace(/\D/g, ''), sent = status === 'sent';
  useEffect(() => { if (moved.current) root.current?.querySelector<HTMLElement>('.tk__a input, .tk__a button')?.focus({ preventScroll: true }); }, [step]);

  async function send(e: Event) {
    e.preventDefault(); setTried(true);
    if (!phoneOk(f.phone) || !consent) return focusFirst([!phoneOk(f.phone) && id('phone'), !consent && id('consent')]);
    await submit(f);
  }
  const again = () => { setTried(false); setStep(direction ? 1 : 0); reset(); };
  const go = (n: number) => { moved.current = true; setStep(n); };

  const phoneField = <PhoneInput id={id('phone')} value={f.phone} onValue={(x) => setF({ ...f, phone: x })} invalid={bad} describedBy={bad ? id('err') : undefined} required />;
  const errors = (
    <>
      {bad && <div class="err" id={id('err')} role="alert">{PHONE_ERR}</div>}
      {status === 'error' && <div class="form-error" role="alert">Не отправилось. Позвоните <a href={tel}>{phone}</a>. Введённые данные сохранены, можно попробовать ещё раз.</div>}
    </>
  );
  const agree = <Consent id={id('consent')} checked={consent} onChange={setConsent} invalid={tried && !consent} />;
  const button = <button type="submit" class="btn btn--dark ld__go" disabled={status === 'sending'} aria-busy={status === 'sending'}>{status === 'sending' ? 'Отправляем…' : 'Перезвоните мне'}</button>;
  const links = <p class="ld__or">Быстрее самому: <a href={tel}>{phone}</a>{chats.map(([n, h]) => <a href={h} rel="noopener">{n}</a>)}</p>;
  const ok = (
    <div class="ld__ok" role="status"><b>Заявка принята</b><span>Перезвоним в рабочее время в течение 30 минут.</span><button type="button" class="ld__re" onClick={again}>Отправить ещё одну</button></div>
  );

  return (
    <div class="ld ld--talk" ref={root}>
        <div class="ld__in tk">
          <div class={'tk__i tk__i--' + cut}>
            {back && <div class="tk__bg" aria-hidden="true"><img src={back} alt="" loading="lazy" decoding="async" /></div>}
            <img class="tk__f" src={photo} alt={alt} loading="lazy" decoding="async" />
          </div>
          <div class="tk__m">
          <h2 id="zayavka-h">{title}</h2>
          {sent ? ok : (
            <form class="tk__b" onSubmit={send} noValidate>
              <Honeypot onValue={setHp} />
              <ol class="tk__p" aria-label={`Шаг ${step + 1} из 3`}>{[0, 1, 2].map((i) => <li class={i <= step ? 'on' : ''} />)}</ol>
              {step > 0 && <div class="tk__d"><span>Что нужно</span><b>{DIRS.find((d) => d[0] === f.direction)?.[1]}</b><button type="button" onClick={() => go(0)}>Изменить</button></div>}
              {step > 1 && <div class="tk__d"><span>Объект</span><b>{f.comment || 'расскажу по телефону'}</b><button type="button" onClick={() => go(1)}>Изменить</button></div>}
              <div class="tk__a" key={step}>
                {step === 0 && <><h3>Что нужно проверить?</h3><div class="tk__c">{DIRS.map(([d, n]) => <button type="button" onClick={() => { setF({ ...f, direction: d }); go(1); }}>{n}</button>)}</div></>}
                {step === 1 && <><h3><label for={id('msg')}>Где объект и что за работы?</label></h3><div class="tk__r"><input id={id('msg')} class="input" type="text" placeholder={HINT[f.direction] || 'Москва, школа, строительство'} value={f.comment} onInput={set('comment')} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); go(2); } }} /><button type="button" class="btn btn--dark ld__go" onClick={() => go(2)}>Дальше</button></div><button type="button" class="ld__re" onClick={() => { setF({ ...f, comment: '' }); go(2); }}>Расскажу по телефону</button></>}
                {step === 2 && <><h3><label for={id('phone')}>Куда перезвонить?</label></h3><div class="tk__r">{phoneField}{button}</div>{errors}{agree}</>}
              </div>
            </form>
          )}
          {links}
          </div>
        </div>
    </div>
  );
}
