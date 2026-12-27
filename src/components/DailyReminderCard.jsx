import React, { useState } from 'react';
import { Bell, CalendarPlus, Check, MessageCircle } from 'lucide-react';
import {
  downloadDailyCalendarReminder,
  isIosNonStandalone,
  isPushSubscribedLocally,
  subscribeToDailyPush,
} from '../utils/reminders.js';
import { getDisplayDomain } from '../config/brand.js';

const REMINDER_HOURS = [
  { hour: 9, label: '09:00 Manhã' },
  { hour: 13, label: '13:00 Almoço' },
  { hour: 20, label: '20:00 Noite' },
];

function getNotificationPermissionSafe() {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'default';
  return Notification.permission || 'default';
}

function getDeviceReenableHint() {
  const domain = getDisplayDomain();
  if (typeof navigator === 'undefined') {
    return `Clique no ícone à esquerda de ${domain} na barra de endereço → Permissões → Notificações → Permitir.`;
  }
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return 'No iPhone: vá em Ajustes → Notificações → Voltinha Brasil e ative "Permitir Notificações" (ou use o botão Calendário em 1 toque acima).';
  }
  if (/Android/i.test(ua)) {
    return `No celular (Chrome): toque no ícone ⚙️ / 🔒 ao lado de ${domain} na barra superior → Permissões → Notificações → Permitir e recarregue a página.`;
  }
  return `No navegador: clique no ícone ⚙️ / 🔒 à esquerda de ${domain} na barra de endereço → ative Notificações e recarregue a página.`;
}

export default function DailyReminderCard({ appConfig = {}, compact = false }) {
  const [hour, setHour] = useState(20);
  const [pushSubscribed, setPushSubscribed] = useState(isPushSubscribedLocally);
  const [pushBusy, setPushBusy] = useState(false);
  const [permState, setPermState] = useState(getNotificationPermissionSafe);
  const [statusMsg, setStatusMsg] = useState('');
  const [calendarDone, setCalendarDone] = useState(false);

  const whatsappChannelUrl = appConfig?.whatsappChannelUrl || '';
  const vapidKey = appConfig?.fcmVapidKey || '';
  const showIosTip = isIosNonStandalone();
  const isDenied = permState === 'denied';

  async function handleEnablePush() {
    setPushBusy(true);
    setStatusMsg('');
    try {
      await subscribeToDailyPush({ vapidKey, preferredHour: hour });
      setPermState(getNotificationPermissionSafe());
      setPushSubscribed(true);
      setStatusMsg('✅ Lembrete diário por notificação push ativado! Avisaremos quando sair a próxima Voltinha.');
    } catch (err) {
      setPermState(getNotificationPermissionSafe());
      setStatusMsg(err.message || 'Não foi possível ativar as notificações.');
    } finally {
      setPushBusy(false);
    }
  }

  function handleDownloadCalendar() {
    downloadDailyCalendarReminder({ hour, minute: 0 });
    setCalendarDone(true);
    setStatusMsg(`📅 Lembrete diário às ${String(hour).padStart(2, '0')}:00 baixado! Abra o arquivo .ics para adicionar ao seu Calendário.`);
    setTimeout(() => setCalendarDone(false), 3500);
  }

  const canOneTapPush = !pushSubscribed && !isDenied && !showIosTip && Boolean(vapidKey);

  return (
    <div className="reminder-card-wrap">
      {canOneTapPush ? (
        <div className="push-optin-banner" role="region" aria-label="Ativar avisos diários">
          <div className="push-optin-icon" aria-hidden="true">
            <Bell size={20} />
          </div>
          <div className="push-optin-copy">
            <strong>Não perca sua sequência amanhã</strong>
            <span>Aviso diário às 09h e alerta às 21h se você ainda não jogou</span>
          </div>
          <button
            id="quick-enable-push-btn"
            type="button"
            className="btn push-optin-cta"
            onClick={handleEnablePush}
            disabled={pushBusy}
          >
            {pushBusy ? 'Ativando…' : 'Ativar'}
          </button>
        </div>
      ) : (
        <details className={`card voltinha-accordion voltinha-accordion-card reminder-accordion ${compact ? 'compact' : ''}`}>
          <summary className="voltinha-accordion-summary">
            <span>
              Me lembrar amanhã
              {pushSubscribed && (
                <span className="reminder-active-pill">Avisos ativos ✓</span>
              )}
            </span>
          </summary>
          <div className="voltinha-accordion-body stack-sm">
            <p style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', margin: 0 }}>
              Receba um aviso gratuito às 09h quando abrir a nova estrada e um lembrete às 21h se ainda não tiver jogado.
            </p>

            <div className="reminder-hour-row">
              <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', fontWeight: 700 }}>Horário no calendário:</span>
              <div className="subtabs reminder-hour-pills" style={{ width: 'auto' }}>
                {REMINDER_HOURS.map((opt) => (
                  <button
                    key={opt.hour}
                    type="button"
                    className={`subtab ${hour === opt.hour ? 'active' : ''}`}
                    onClick={() => setHour(opt.hour)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="reminder-actions-row">
              <button
                id="enable-push-reminder-btn"
                type="button"
                className={`btn ${pushSubscribed || isDenied || showIosTip ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                onClick={handleEnablePush}
                disabled={pushBusy}
              >
                {pushSubscribed ? <Check size={15} /> : <Bell size={15} />}
                {pushBusy
                  ? 'Ativando…'
                  : pushSubscribed
                    ? 'Push ativo ✓'
                    : isDenied
                      ? 'Tentar Push novamente'
                      : 'Ativar Notificação Push'}
              </button>

              <button
                id="calendar-reminder-btn"
                type="button"
                className={`btn ${isDenied || showIosTip ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                onClick={handleDownloadCalendar}
              >
                {calendarDone ? <Check size={15} /> : <CalendarPlus size={15} />}
                {calendarDone ? 'Calendário baixado!' : 'Lembrar no Calendário (.ics)'}
              </button>

              {whatsappChannelUrl && (
                <a
                  id="whatsapp-channel-btn"
                  className="btn btn-whatsapp btn-sm"
                  href={whatsappChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={15} />
                  Canal do WhatsApp
                </a>
              )}
            </div>

            {isDenied && (
              <div
                style={{
                  fontSize: '0.8rem',
                  lineHeight: 1.4,
                  color: 'var(--ink)',
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  padding: '0.55rem 0.7rem',
                }}
              >
                <strong>Notificações bloqueadas neste navegador.</strong>{' '}
                {getDeviceReenableHint()}{' '}
                <strong>Mais rápido:</strong> use o botão <em>Lembrar no Calendário (.ics)</em> acima (sem permissões).
              </div>
            )}

            {showIosTip && !isDenied && (
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
                <strong>iPhone:</strong> use o botão <strong>Calendário (.ics)</strong> em 1 toque, ou toque em <em>Compartilhar → Adicionar à Tela de Início</em> para ativar notificações push.
              </div>
            )}
          </div>
        </details>
      )}

      {statusMsg && !isDenied && (
        <div
          style={{
            fontSize: '0.84rem',
            fontWeight: 600,
            marginTop: '6px',
            color: statusMsg.includes('ativado') || statusMsg.includes('baixado') ? 'var(--olive)' : 'var(--terracotta)',
          }}
        >
          {statusMsg}
        </div>
      )}
    </div>
  );
}
