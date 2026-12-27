import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, Download, Share2, Sparkles, Trash2, X } from 'lucide-react';
import { apiFetch } from '../firebase.js';
import { getPersistentGuestId } from '../utils/guestStorage.js';
import {
  generateLynxCard,
  loadImageFromDataUrl,
  prepareSelfieBase64,
  shareOrDownloadPostal,
} from '../utils/shareCard.js';
import { trackEvent } from '../utils/analytics.js';
import { getPublicOrigin } from '../config/brand.js';
import { getWhatsAppHref } from './ViralShareAndDuel.jsx';

const DAILY_AVATAR_CACHE_KEY = 'voltinha_lynx_ai_avatar_v1';

function getSaoPauloDayKey() {
  try {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function loadCachedDailyAvatar() {
  try {
    const raw = localStorage.getItem(DAILY_AVATAR_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.date === getSaoPauloDayKey() && typeof parsed?.dataUrl === 'string') {
      return parsed.dataUrl;
    }
  } catch {}
  return null;
}

function saveCachedDailyAvatar(dataUrl) {
  try {
    localStorage.setItem(
      DAILY_AVATAR_CACHE_KEY,
      JSON.stringify({ date: getSaoPauloDayKey(), dataUrl })
    );
  } catch {}
}

export default function LynxCelebrationModal({
  open,
  journey,
  category = '',
  playerName = '',
  avatarId = 'vespa',
  onClose,
}) {
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generatingAvatar, setGeneratingAvatar] = useState(false);
  const [aiAvatarImg, setAiAvatarImg] = useState(null);
  const [usedToday, setUsedToday] = useState(() => Boolean(loadCachedDailyAvatar()));
  const [selfieError, setSelfieError] = useState('');
  const [shareStatus, setShareStatus] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const cachedUrl = loadCachedDailyAvatar();
    if (cachedUrl) {
      setUsedToday(true);
      if (!aiAvatarImg) {
        loadImageFromDataUrl(cachedUrl)
          .then((img) => setAiAvatarImg(img))
          .catch(() => {});
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    setLoading(true);
    setShareStatus('');
    generateLynxCard({
      journey,
      category,
      playerName,
      avatarId,
      aiAvatarImg,
    })
      .then((res) => {
        if (active) setCard(res);
      })
      .catch((err) => {
        console.error('[LynxCelebrationModal] card error:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, journey?.id, journey?.number, category, playerName, avatarId, aiAvatarImg]);

  if (!open) return null;

  const numStr = String(journey?.number || 1).padStart(3, '0');
  const shareText = `🐆 Acertei +100 km na Voltinha Brasil #${numStr}!\nCategoria: ${category || 'Resposta raríssima'}\nVocê consegue fazer melhor? 👇\n${getPublicOrigin()}`;

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file || usedToday) return;
    setSelfieError('');
    setGeneratingAvatar(true);
    try {
      const { imageBase64, mimeType } = await prepareSelfieBase64(file, 512);
      const res = await apiFetch('/api/lynx-avatar', {
        method: 'POST',
        body: JSON.stringify({
          imageBase64,
          mimeType,
          guestId: getPersistentGuestId(),
        }),
      });
      if (!res?.dataUrl) {
        throw new Error('Sem resposta de imagem.');
      }
      saveCachedDailyAvatar(res.dataUrl);
      setUsedToday(true);
      const img = await loadImageFromDataUrl(res.dataUrl);
      setAiAvatarImg(img);
      trackEvent('lynx_card_ai_avatar_created', { journey_id: journey?.id });
    } catch (err) {
      const msg = err?.message || 'Não foi possível criar o boneco agora. Tente outra foto.';
      if (msg.includes('Já criaste') || msg.includes('Já criou')) setUsedToday(true);
      setSelfieError(msg);
    } finally {
      setGeneratingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleShare() {
    if (!card?.blob) return;
    trackEvent('lynx_card_shared', {
      journey_id: journey?.id,
      has_ai_avatar: Boolean(aiAvatarImg),
    });
    const outcome = await shareOrDownloadPostal({
      blob: card.blob,
      fileName: card.fileName,
      shareText,
      shareUrl: getPublicOrigin(),
    });
    if (outcome === 'shared') {
      setShareStatus('Compartilhado!');
    } else if (outcome === 'downloaded') {
      setShareStatus('Cartão salvo! Abrindo WhatsApp…');
      window.open(getWhatsAppHref(shareText), '_blank', 'noopener,noreferrer');
    }
  }

  function handleDownload() {
    if (!card?.blob) return;
    const url = URL.createObjectURL(card.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = card.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setShareStatus('Salvo na galeria!');
  }

  return (
    <div
      className="modal-backdrop lynx-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lynx-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="modal-card lynx-modal-card">
        <button
          type="button"
          className="modal-close-x"
          onClick={onClose}
          aria-label="Fechar cartão de 100 km"
        >
          <X size={20} />
        </button>

        <div className="lynx-modal-head">
          <span className="lynx-kicker">+100 KM · PRIMEIRO ACERTO RARÍSSIMO DO DIA</span>
          <h2 id="lynx-modal-title" className="lynx-modal-title">
            Resposta raríssima (+100 km)!
          </h2>
          <p className="lynx-modal-sub">
            Sem spoilers da resposta — compartilhe no WhatsApp ou crie seu boneco 16-bit (1 por dia).
          </p>
        </div>

        <div className="lynx-card-preview-wrap">
          {card?.dataUrl ? (
            <img
              src={card.dataUrl}
              alt="Cartão Colecionador 100 km"
              className="lynx-card-preview-img"
            />
          ) : (
            <div className="lynx-card-placeholder">
              Desenhando seu cartão de 100 km…
            </div>
          )}
          {(generatingAvatar || (loading && card?.dataUrl)) && (
            <div className="lynx-card-updating">
              {generatingAvatar ? 'Desenhando seu boneco 16-bit…' : 'Atualizando cartão…'}
            </div>
          )}
        </div>

        <div className="lynx-selfie-row">
          <input
            ref={fileInputRef}
            id="lynx-selfie-input"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            className="btn btn-secondary lynx-selfie-btn"
            onClick={() => !usedToday && fileInputRef.current?.click()}
            disabled={generatingAvatar || usedToday}
          >
            {generatingAvatar ? (
              <Sparkles size={17} />
            ) : usedToday ? (
              <Check size={17} />
            ) : (
              <Camera size={17} />
            )}
            {generatingAvatar
              ? 'Criando seu boneco…'
              : usedToday
                ? 'Boneco 16-bit de hoje criado ✓ (1/dia)'
                : 'Criar meu boneco 16-bit (1/dia)'}
          </button>
          {aiAvatarImg && !generatingAvatar && (
            <button
              type="button"
              className="lynx-remove-photo-btn"
              onClick={() => setAiAvatarImg(null)}
              title="Mostrar veículo em vez do boneco"
              aria-label="Mostrar veículo em vez do boneco"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
        <p className="lynx-privacy-note">
          1 boneco por dia no primeiro +100 km · a foto nunca é salva no servidor.
        </p>
        {selfieError && <p className="lynx-error-note">{selfieError}</p>}

        <div className="lynx-actions-stack">
          <button
            type="button"
            className="btn btn-terracotta lynx-share-cta"
            onClick={handleShare}
            disabled={!card?.blob || generatingAvatar}
          >
            <Share2 size={17} />
            Compartilhar no WhatsApp
          </button>

          <div className="lynx-secondary-links">
            <button
              type="button"
              className="text-link-btn"
              onClick={handleDownload}
              disabled={!card?.blob || generatingAvatar}
            >
              <Download size={15} />
              Salvar PNG
            </button>
            <button
              type="button"
              className="text-link-btn"
              onClick={onClose}
            >
              Continuar →
            </button>
          </div>
          {shareStatus && <div className="lynx-status-msg">{shareStatus}</div>}
        </div>
      </div>
    </div>
  );
}
