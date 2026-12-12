import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  PenTool,
  X,
  Download,
  Printer,
  Info,
  Globe,
} from 'lucide-react';
import { SupportedLanguage } from '../types';
import { getLocalizedAgreementModalTexts } from '../data/agreementCardLocalization';
import { AGREEMENT_SECTIONS, getLocalizedClauseText } from '../data/agreementDocumentClauses';

export interface SignedAgreementPayload {
  tutorId: string;
  jobId: string;
  agreementNo: 'Agreement 1 (23% Monthly)' | 'Agreement 2 (60% Advance)';
  choiceKey: '23_percent_monthly' | '60_percent_first_month';
  fullName: string;
  email: string;
  phone: string;
  cbeAccountNo: string;
  cbeAccountHolderName: string;
  telebirrPhone?: string;
  abyssiniaAccount?: string;
  signedDate: string;
  signatureDataUrl: string;
  signedTimestamp: number;
}

interface TutorEmploymentAgreementModalProps {
  isOpen: boolean;
  onClose: () => void;
  tutorName: string;
  tutorEmail: string;
  tutorPhone: string;
  tutorId: string;
  jobId: string;
  monthlySalary?: number;
  chosenOption: '60_percent_first_month' | '23_percent_monthly';
  onSignedSuccess: (signedPayload: SignedAgreementPayload) => void;
  existingSignedData?: SignedAgreementPayload | null;
  readOnly?: boolean;
  language?: SupportedLanguage;
}

const TOTAL_CONTRACT_PAGES = 6;

const escapeHtml = (raw: string): string =>
  String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const TutorEmploymentAgreementModal: React.FC<TutorEmploymentAgreementModalProps> = ({
  isOpen,
  onClose,
  tutorName,
  tutorEmail,
  tutorPhone,
  tutorId,
  jobId,
  chosenOption,
  onSignedSuccess,
  existingSignedData = null,
  readOnly = false,
  language = 'en',
}) => {
  const [activeLang, setActiveLang] = useState<SupportedLanguage>(language);
  useEffect(() => {
    setActiveLang(language);
  }, [language]);

  const modalTexts = getLocalizedAgreementModalTexts(activeLang);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'paginated' | 'scroll'>('paginated');
  const [viewFormat, setViewFormat] = useState<'clean' | 'bilingual'>('bilingual');

  const agreementNoString =
    chosenOption === '60_percent_first_month'
      ? modalTexts.agreement2Label
      : modalTexts.agreement1Label;

  // Article 6.3 Form Fields (Recent Information & Signature)
  const [fullName, setFullName] = useState(existingSignedData?.fullName || tutorName || '');
  const [email, setEmail] = useState(existingSignedData?.email || tutorEmail || '');
  const [phone, setPhone] = useState(existingSignedData?.phone || tutorPhone || '');
  const [cbeAccountNo, setCbeAccountNo] = useState(existingSignedData?.cbeAccountNo || '');
  const [cbeAccountHolderName, setCbeAccountHolderName] = useState(
    existingSignedData?.cbeAccountHolderName || tutorName || ''
  );
  const [telebirrPhone, setTelebirrPhone] = useState(existingSignedData?.telebirrPhone || '');
  const [abyssiniaAccount, setAbyssiniaAccount] = useState(existingSignedData?.abyssiniaAccount || '');
  const [date, setDate] = useState(
    existingSignedData?.signedDate || new Date().toISOString().split('T')[0]
  );
  const [agreedCheck, setAgreedCheck] = useState(!!existingSignedData);
  const [signatureMode, setSignatureMode] = useState<'draw' | 'type'>('draw');
  const [typedSignature, setTypedSignature] = useState(existingSignedData?.fullName || tutorName || '');
  const [signatureDataUrl, setSignatureDataUrl] = useState(existingSignedData?.signatureDataUrl || '');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(!!existingSignedData?.signatureDataUrl);
  const [formError, setFormError] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const documentContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCurrentPage(1);
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      if (documentContainerRef.current) {
        documentContainerRef.current.scrollTop = 0;
      }
      if (existingSignedData) {
        setFullName(existingSignedData.fullName);
        setEmail(existingSignedData.email);
        setPhone(existingSignedData.phone);
        setCbeAccountNo(existingSignedData.cbeAccountNo);
        setCbeAccountHolderName(existingSignedData.cbeAccountHolderName);
        setTelebirrPhone(existingSignedData.telebirrPhone || '');
        setAbyssiniaAccount(existingSignedData.abyssiniaAccount || '');
        setDate(existingSignedData.signedDate);
        setAgreedCheck(true);
        setSignatureDataUrl(existingSignedData.signatureDataUrl);
        setHasDrawn(true);
      } else {
        setFullName(tutorName || '');
        setEmail(tutorEmail || '');
        setPhone(tutorPhone || '');
        setCbeAccountHolderName(tutorName || '');
        setTypedSignature(tutorName || '');
        setDate(new Date().toISOString().split('T')[0]);
      }
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [isOpen, existingSignedData, tutorName, tutorEmail, tutorPhone]);

  useEffect(() => {
    if (signatureMode === 'draw' && signatureDataUrl && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        img.src = signatureDataUrl;
      }
    }
  }, [signatureMode, signatureDataUrl]);

  useEffect(() => {
    if (documentContainerRef.current) {
      documentContainerRef.current.scrollTop = 0;
    }
  }, [currentPage, viewMode]);

  if (!isOpen) return null;

  const getCanvasCoords = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / (rect.width || 1);
    const scaleY = canvas.height / (rect.height || 1);
    const clientX =
      'touches' in e && e.touches.length > 0
        ? e.touches[0].clientX
        : (e as React.MouseEvent).clientX;
    const clientY =
      'touches' in e && e.touches.length > 0
        ? e.touches[0].clientY
        : (e as React.MouseEvent).clientY;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (readOnly) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasCoords(e);
    setIsDrawing(true);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing || readOnly) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasCoords(e);
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#004AAD';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    setHasDrawn(true);
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      setSignatureDataUrl(canvas.toDataURL());
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    setHasDrawn(false);
    setSignatureDataUrl('');
  };

  const generateTypedSignatureDataUrl = (text: string): string => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 140;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = 'italic bold 36px "Caveat", "Brush Script MT", cursive, sans-serif';
    ctx.fillStyle = '#004AAD';
    ctx.fillText(text || 'Signed', 40, 85);
    return canvas.toDataURL();
  };

  const handleCompleteSign = () => {
    setFormError('');

    if (!agreedCheck) {
      setFormError(modalTexts.errorConsent);
      return;
    }
    if (!cbeAccountNo.trim()) {
      setFormError(modalTexts.errorCbeAccount);
      return;
    }
    if (!cbeAccountHolderName.trim()) {
      setFormError(modalTexts.errorCbeHolder);
      return;
    }

    let finalSignatureUrl = signatureDataUrl;
    if (signatureMode === 'type') {
      if (!typedSignature.trim()) {
        setFormError(modalTexts.errorTypeSignature);
        return;
      }
      finalSignatureUrl = generateTypedSignatureDataUrl(typedSignature.trim());
    } else {
      if (!hasDrawn && !signatureDataUrl) {
        setFormError(modalTexts.errorDrawSignature);
        return;
      }
      if (canvasRef.current && hasDrawn) {
        finalSignatureUrl = canvasRef.current.toDataURL();
      }
    }

    const payload: SignedAgreementPayload = {
      tutorId,
      jobId,
      agreementNo:
        chosenOption === '60_percent_first_month'
          ? 'Agreement 2 (60% Advance)'
          : 'Agreement 1 (23% Monthly)',
      choiceKey: chosenOption,
      fullName: fullName.trim() || tutorName,
      email: email.trim() || tutorEmail,
      phone: phone.trim() || tutorPhone,
      cbeAccountNo: cbeAccountNo.trim(),
      cbeAccountHolderName: cbeAccountHolderName.trim(),
      telebirrPhone: telebirrPhone.trim(),
      abyssiniaAccount: abyssiniaAccount.trim(),
      signedDate: date,
      signatureDataUrl: finalSignatureUrl,
      signedTimestamp: Date.now(),
    };

    try {
      localStorage.setItem(
        `ador_signed_agreement_${tutorId}_${jobId}`,
        JSON.stringify(payload)
      );
    } catch (e) {
      console.warn('Storage save error', e);
    }

    onSignedSuccess(payload);
    onClose();
  };

  const buildPrintableContractHtml = (): string => {
    const renderClauseHtml = (
      clauses: typeof AGREEMENT_SECTIONS.section2.clauses
    ) =>
      clauses
        .map((c) => {
          const loc = getLocalizedClauseText(c, activeLang);
          const sec =
            viewFormat === 'bilingual' && loc.secondary
              ? `<p class="sec">${escapeHtml(loc.secondary)}</p>`
              : '';
          return `<div class="clause"><p class="prim"><strong>${escapeHtml(
            c.number || ''
          )}</strong> ${escapeHtml(loc.primary)}</p>${sec}</div>`;
        })
        .join('');

    const effectiveSigUrl =
      existingSignedData?.signatureDataUrl ||
      signatureDataUrl ||
      (signatureMode === 'type' && typedSignature.trim()
        ? generateTypedSignatureDataUrl(typedSignature.trim())
        : '');

    const pageHeader = `
      <div class="doc-hdr">
        <div class="brand">${escapeHtml(modalTexts.docAcademyBrand)}</div>
        <div class="sub">${escapeHtml(modalTexts.docAcademyBrandSub)}</div>
        <div class="meta">+251912629431 &bull; Info@adortutorial.com &bull; www.adortutorial.com &bull; @ADORTUTORS (t.me/ADORTUTOR)</div>
      </div>
    `;
    const pageFooter = (pg: number) => `
      <div class="doc-ftr">
        <span>Ador Tutorial Center | Addis Ababa | Adama | Bishoftu | Hawassa | Bahir Dar | Gonder</span>
        <span>${escapeHtml(modalTexts.pageIndicator(pg, TOTAL_CONTRACT_PAGES))}</span>
      </div>
    `;

    return `<!DOCTYPE html>
<html lang="${escapeHtml(activeLang)}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(modalTexts.docHeaderTitle)}</title>
  <style>
    body { font-family: Georgia, serif; color: #004AAD; background: #FFFFFF; margin: 0; padding: 20px; }
    .page { max-width: 820px; margin: 0 auto 24px auto; border: 2px solid #004AAD; border-radius: 12px; padding: 24px; background: #FFFFFF; page-break-after: always; }
    .page:last-child { page-break-after: auto; }
    .doc-hdr { text-align: center; border-bottom: 2px solid #004AAD; padding-bottom: 10px; margin-bottom: 14px; }
    .brand { font-weight: 900; font-size: 16px; }
    .sub { font-weight: 800; font-size: 13px; margin-top: 2px; }
    .meta { font-size: 10px; font-weight: 700; margin-top: 6px; }
    .sec-badge { display: inline-block; background: #004AAD; color: #FFFFFF; padding: 6px 12px; border-radius: 6px; font-weight: 800; font-size: 12px; margin: 10px 0; }
    .clause { border-top: 1px solid #004AAD; padding-top: 8px; margin-top: 8px; }
    .clause:first-child { border-top: 0; margin-top: 0; }
    .prim { margin: 0; font-size: 12px; font-weight: 700; line-height: 1.5; }
    .sec { margin: 4px 0 0 0; font-size: 11px; font-style: italic; line-height: 1.4; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 12px; margin-top: 12px; }
    .box { border: 1.5px solid #004AAD; border-radius: 8px; padding: 8px 10px; }
    .lbl { font-size: 10px; font-weight: 800; text-transform: uppercase; }
    .val { font-size: 12px; font-weight: 700; margin-top: 2px; }
    .doc-ftr { border-top: 2px solid #004AAD; margin-top: 18px; padding-top: 8px; display: flex; justify-content: space-between; font-size: 10px; font-weight: 700; }
    @media print { body { padding: 0; } .page { border: 2px solid #004AAD; margin: 0 auto 12px auto; } }
  </style>
</head>
<body>
  <section class="page">
    ${pageHeader}
    <div style="text-align:center;margin:10px 0;">
      <div class="sec-badge">${escapeHtml(modalTexts.docHeaderTitle)}</div>
      <div style="font-size:12px;font-weight:800;">${escapeHtml(modalTexts.docWarningNotice)}</div>
    </div>
    ${renderClauseHtml(AGREEMENT_SECTIONS.section1.clauses)}
    <div class="sec-badge">${escapeHtml(modalTexts.sec2Title)}</div>
    ${renderClauseHtml(AGREEMENT_SECTIONS.section2.clauses.slice(0, 8))}
    ${pageFooter(1)}
  </section>

  <section class="page">
    ${pageHeader}
    <div class="sec-badge">${escapeHtml(modalTexts.sec2Title)}</div>
    ${renderClauseHtml(AGREEMENT_SECTIONS.section2.clauses.slice(8, 16))}
    ${pageFooter(2)}
  </section>

  <section class="page">
    ${pageHeader}
    ${renderClauseHtml(AGREEMENT_SECTIONS.section2.clauses.slice(16, 17))}
    <div class="sec-badge">${escapeHtml(modalTexts.sec3Title)}</div>
    ${renderClauseHtml(AGREEMENT_SECTIONS.section3.clauses)}
    ${pageFooter(3)}
  </section>

  <section class="page">
    ${pageHeader}
    <div class="sec-badge">${escapeHtml(modalTexts.sec4Title)}</div>
    ${renderClauseHtml(AGREEMENT_SECTIONS.section4.clauses)}
    ${pageFooter(4)}
  </section>

  <section class="page">
    ${pageHeader}
    <div class="sec-badge">${escapeHtml(modalTexts.sec5Title)}</div>
    ${renderClauseHtml(AGREEMENT_SECTIONS.section5.clauses)}
    ${pageFooter(5)}
  </section>

  <section class="page">
    ${pageHeader}
    <div class="sec-badge">${escapeHtml(modalTexts.sec6Title)}</div>
    ${renderClauseHtml(AGREEMENT_SECTIONS.section6.clauses)}
    <div class="sec-badge">${escapeHtml(modalTexts.signatureSectionTitle)} ${escapeHtml(
      modalTexts.eachInfoRecent
    )}</div>
    <div class="grid">
      <div class="box"><div class="lbl">${escapeHtml(modalTexts.fieldFullName)}</div><div class="val">${escapeHtml(fullName || tutorName)}</div></div>
      <div class="box"><div class="lbl">${escapeHtml(modalTexts.fieldPaymentAgreementNo)}</div><div class="val">${escapeHtml(agreementNoString)}</div></div>
      <div class="box"><div class="lbl">${escapeHtml(modalTexts.fieldDateOfSigning)}</div><div class="val">${escapeHtml(date)}</div></div>
      <div class="box"><div class="lbl">${escapeHtml(modalTexts.fieldPhone)}</div><div class="val">${escapeHtml(phone || tutorPhone)}</div></div>
      <div class="box"><div class="lbl">${escapeHtml(modalTexts.fieldEmail)}</div><div class="val">${escapeHtml(email || tutorEmail)}</div></div>
      <div class="box"><div class="lbl">${escapeHtml(modalTexts.fieldCbeAccountNo)}</div><div class="val">${escapeHtml(cbeAccountNo || '—')}</div></div>
      <div class="box"><div class="lbl">${escapeHtml(modalTexts.fieldCbeHolderName)}</div><div class="val">${escapeHtml(cbeAccountHolderName || '—')}</div></div>
      <div class="box"><div class="lbl">${escapeHtml(modalTexts.signatureLabel)}</div><div class="val">${
        effectiveSigUrl
          ? `<img src="${escapeHtml(effectiveSigUrl)}" alt="Signature" style="max-height:48px;" />`
          : '—'
      }</div></div>
    </div>
    ${pageFooter(6)}
  </section>
</body>
</html>`;
  };

  const handleDownloadContract = () => {
    try {
      const htmlContent = buildPrintableContractHtml();
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Ador_Tutor_Contract_6_Pages_${activeLang}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.warn('Contract download failed', err);
    }
  };

  const handlePrintContract = () => {
    try {
      const htmlContent = buildPrintableContractHtml();
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.srcdoc = htmlContent;
      document.body.appendChild(iframe);
      iframe.onload = () => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } finally {
          setTimeout(() => {
            if (iframe.parentNode) {
              iframe.parentNode.removeChild(iframe);
            }
          }, 1500);
        }
      };
    } catch (err) {
      console.warn('Contract print failed', err);
    }
  };

  const renderDocHeader = () => (
    <div className="border-b-2 border-[#004AAD] pb-3.5 mb-4">
      <div className="flex flex-col items-center justify-center text-center gap-2 w-full">
        <div className="ador-logo-white-box inline-flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg max-w-full overflow-hidden border-2 border-[#004AAD] shadow-2xs mx-auto text-[#004AAD]">
          <img
            src="/ador-logo.svg"
            alt="Ador Logo"
            className="ador-logo-icon-wrap w-6 h-6 object-contain shrink-0 bg-white rounded-xs text-[#004AAD]"
            onError={(e) => {
              if (e.currentTarget.src.includes('ador-logo.svg')) {
                e.currentTarget.src = '/ador-logo.png';
              } else {
                e.currentTarget.style.display = 'none';
              }
            }}
          />
          <span className="text-[#004AAD] font-bold text-xs whitespace-nowrap">
            Ador Tutorial Center
          </span>
        </div>

        <div className="w-full max-w-2xl mx-auto space-y-1">
          <h1
            className="text-sm sm:text-base font-black tracking-wider text-[#004AAD] leading-snug break-words"
            data-i18n="docAcademyBrand"
          >
            {modalTexts.docAcademyBrand}
          </h1>
          <p
            className="text-[11px] sm:text-xs font-bold text-[#004AAD] leading-snug break-words"
            data-i18n="docAcademyBrandSub"
          >
            {modalTexts.docAcademyBrandSub}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] font-bold text-[#004AAD] pt-1 border-t border-[#004AAD] w-full max-w-xl mx-auto">
          <span className="font-mono">www.adortutorial.com</span>
          <span className="text-[#004AAD] font-bold">&bull;</span>
          <span className="font-mono font-bold">Info@adortutorial.com</span>
          <span className="text-[#004AAD] font-bold">&bull;</span>
          <span className="font-mono font-bold">+251912629431</span>
          <span className="text-[#004AAD] font-bold">&bull;</span>
          <span className="font-black">@ADORTUTORS / t.me/ADORTUTOR</span>
        </div>
      </div>
    </div>
  );

  const renderDocFooter = (pageNum: number) => (
    <div className="border-t-2 border-[#004AAD] pt-2.5 mt-8 flex flex-wrap items-center justify-between gap-2 text-[9px] text-[#004AAD] font-bold">
      <span>Ador Tutorial Center | Addis Ababa | Adama | Bishoftu | Hawassa | Bahir Dar | Gonder</span>
      <span className="font-bold text-[#004AAD] font-mono" data-i18n="docPageFooter">
        {modalTexts.pageIndicator(pageNum, TOTAL_CONTRACT_PAGES)}
      </span>
    </div>
  );

  const renderClauseItem = (clause: (typeof AGREEMENT_SECTIONS.section2.clauses)[number]) => {
    const localized = getLocalizedClauseText(clause, activeLang);
    return (
      <div key={clause.id} className="pt-2.5 first:pt-0">
        <p className="font-bold text-[#004AAD]" data-i18n={clause.id}>
          {clause.number} {localized.primary}
        </p>
        {viewFormat === 'bilingual' && localized.secondary && (
          <p className="italic text-[#004AAD] text-xs mt-1" data-i18n={`${clause.id}_sec`}>
            {localized.secondary}
          </p>
        )}
      </div>
    );
  };

  const modalContent = (
    <div className="fixed inset-0 z-[10000] flex flex-col items-center justify-start sm:justify-center p-0 sm:p-4 bg-[#004AAD]/80 backdrop-blur-xs overflow-hidden animate-fade-in">
      <div className="flex flex-col w-full max-w-xl sm:max-w-3xl md:max-w-4xl h-[100dvh] sm:h-[92vh] max-h-[100dvh] sm:max-h-[92vh] bg-[#004AAD] border-0 sm:border-2 border-white rounded-none sm:rounded-2xl overflow-hidden shadow-2xl text-white">
        {/* 1. STICKY TOP HEADER */}
        <div className="flex flex-col gap-2 p-2.5 sm:p-3 bg-[#004AAD] border-b border-white shrink-0 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="ador-lang-select flex items-center gap-1.5 bg-white text-[#004AAD] text-xs font-bold px-2.5 py-1 rounded-md border-2 border-[#004AAD] shadow-2xs focus-within:ring-2 focus-within:ring-white">
              <Globe className="w-3.5 h-3.5 text-[#004AAD] shrink-0" />
              <select
                value={activeLang}
                onChange={(e) => setActiveLang(e.target.value as SupportedLanguage)}
                className="ador-lang-select bg-white text-[#004AAD] text-xs font-bold focus:outline-none cursor-pointer pr-1"
                data-i18n="agreementLanguageSelect"
                aria-label="Select Agreement Language"
              >
                <option value="en" className="text-[#004AAD] bg-white font-bold">English</option>
                <option value="am" className="text-[#004AAD] bg-white font-bold">አማርኛ</option>
                <option value="om" className="text-[#004AAD] bg-white font-bold">Afaan Oromoo</option>
                <option value="ti" className="text-[#004AAD] bg-white font-bold">ትግርኛ</option>
                <option value="so" className="text-[#004AAD] bg-white font-bold">Soomaali</option>
                <option value="ar" className="text-[#004AAD] bg-white font-bold">العربية</option>
                <option value="fr" className="text-[#004AAD] bg-white font-bold">Français</option>
                <option value="es" className="text-[#004AAD] bg-white font-bold">Español</option>
                <option value="de" className="text-[#004AAD] bg-white font-bold">Deutsch</option>
                <option value="zh" className="text-[#004AAD] bg-white font-bold">中文</option>
                <option value="sw" className="text-[#004AAD] bg-white font-bold">Kiswahili</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setViewMode((prev) => (prev === 'paginated' ? 'scroll' : 'paginated'))
                }
                className="hidden sm:inline-flex text-[11px] font-bold px-2.5 py-1 rounded-md border border-white bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] transition-colors cursor-pointer"
              >
                {viewMode === 'paginated'
                  ? modalTexts.viewModeScroll
                  : modalTexts.viewModePaginated}
              </button>

              <button
                type="button"
                onClick={() =>
                  setViewFormat((prev) => (prev === 'clean' ? 'bilingual' : 'clean'))
                }
                className={`inline-flex text-[11px] font-bold px-2.5 py-1 rounded-md border border-white transition-colors cursor-pointer ${
                  viewFormat === 'bilingual'
                    ? 'bg-white text-[#004AAD]'
                    : 'bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD]'
                }`}
                title="Toggle Dual Language Reference"
                data-i18n="viewFormatToggle"
              >
                {viewFormat === 'clean'
                  ? modalTexts.dualLangToggleDual
                  : modalTexts.dualLangToggleClean}
              </button>

              <button
                type="button"
                onClick={handlePrintContract}
                className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-md border border-white bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] transition-colors cursor-pointer"
                title={modalTexts.printContractBtn}
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{modalTexts.printContractBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadContract}
                className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-md border border-white bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] transition-colors cursor-pointer"
                title={modalTexts.downloadContractBtn}
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{modalTexts.downloadContractBtn}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-[#004AAD] hover:bg-white text-white hover:text-[#004AAD] border border-white flex items-center justify-center transition shrink-0 cursor-pointer"
                title={modalTexts.closeBtn}
                aria-label={modalTexts.closeBtn}
              >
                <X className="w-4 h-4 text-current shrink-0" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2">
            <div className="inline-flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-lg shadow-sm border border-[#004AAD] text-[#004AAD]">
              <img
                src="/ador-logo.svg"
                alt="Ador Tutorial Center"
                className="h-6 w-auto object-contain shrink-0"
                onError={(e) => {
                  if (e.currentTarget.src.includes('ador-logo.svg')) {
                    e.currentTarget.src = '/ador-logo.png';
                  } else {
                    e.currentTarget.style.display = 'none';
                  }
                }}
              />
              <span className="font-bold text-xs text-[#004AAD] tracking-wide whitespace-nowrap">
                Ador Tutorial Center
              </span>
            </div>
          </div>

          <div className="text-center px-2">
            <h3 className="text-white text-xs sm:text-sm font-black tracking-wide uppercase">
              {modalTexts.modalHeaderTitle}
            </h3>
            <p className="text-white text-[10px] tracking-wider uppercase mt-0.5 font-bold">
              {modalTexts.modalHeaderSubtitle}
            </p>
          </div>
        </div>

        {/* 2. PAGE NAVIGATION STRIP (Pages 1 - 6) */}
        <div className="w-full flex items-center justify-between px-3 py-2 bg-[#004AAD] border-b border-white shrink-0 text-white">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {[1, 2, 3, 4, 5, 6].map((pg) => (
              <button
                key={pg}
                type="button"
                onClick={() => {
                  setViewMode('paginated');
                  setCurrentPage(pg);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer shrink-0 ${
                  viewMode === 'paginated' && currentPage === pg
                    ? 'bg-white text-[#004AAD] font-bold border border-[#004AAD] shadow-xs'
                    : 'bg-[#004AAD] text-white border border-white hover:bg-white hover:text-[#004AAD]'
                }`}
              >
                {modalTexts.navPageLabel(pg)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 pl-2 shrink-0">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => {
                setViewMode('paginated');
                setCurrentPage((prev) => Math.max(1, prev - 1));
              }}
              className="p-1 px-2.5 rounded text-xs font-bold bg-[#004AAD] text-white border border-white hover:bg-white hover:text-[#004AAD] disabled:opacity-40 transition cursor-pointer flex items-center gap-0.5"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{modalTexts.navPrev}</span>
            </button>
            <span className="text-white text-xs font-bold pl-1 pr-1 shrink-0">
              {modalTexts.pageIndicator(currentPage, TOTAL_CONTRACT_PAGES)}
            </span>
            <button
              type="button"
              disabled={currentPage >= TOTAL_CONTRACT_PAGES}
              onClick={() => {
                setViewMode('paginated');
                setCurrentPage((prev) => Math.min(TOTAL_CONTRACT_PAGES, prev + 1));
              }}
              className="p-1 px-2.5 rounded text-xs font-bold bg-[#004AAD] text-white border border-white hover:bg-white hover:text-[#004AAD] disabled:opacity-40 transition cursor-pointer flex items-center gap-0.5"
            >
              <span className="hidden sm:inline">{modalTexts.navNext}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3. DOCUMENT BODY CANVAS (Pages 1 of 6 through 6 of 6) */}
        <div
          ref={documentContainerRef}
          className="flex-1 min-h-0 w-full overflow-y-auto p-3 sm:p-5 bg-white space-y-4 custom-scrollbar text-[#004AAD]"
        >
          {/* ================= PAGE 1 OF 6 ================= */}
          {(viewMode === 'scroll' || currentPage === 1) && (
            <div className="w-full max-w-3xl mx-auto bg-white rounded-xl shadow-lg p-5 sm:p-7 text-[#004AAD] space-y-4 border-2 border-[#004AAD] font-serif">
              {renderDocHeader()}

              <div className="text-center py-2.5 space-y-2">
                <div
                  className="inline-block px-5 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs sm:text-sm font-black tracking-wide shadow-xs"
                  data-i18n="legalAgreementBadge"
                >
                  {modalTexts.legalAgreementBadge}
                </div>
                <p
                  className="text-xs sm:text-sm font-black text-[#004AAD] tracking-wide uppercase"
                  data-i18n="docWarningNotice"
                >
                  {modalTexts.docWarningNotice}
                </p>
              </div>

              <div className="space-y-3 text-xs sm:text-sm leading-relaxed">
                <div className="p-4 rounded-xl bg-[#004AAD] text-white border border-white space-y-2 shadow-xs">
                  <p className="font-bold text-white" data-i18n="clause_1_1">
                    {getLocalizedClauseText(AGREEMENT_SECTIONS.section1.clauses[0], activeLang).primary}
                  </p>
                  {viewFormat === 'bilingual' && (
                    <p className="italic text-white text-xs" data-i18n="clause_1_1_sec">
                      {getLocalizedClauseText(AGREEMENT_SECTIONS.section1.clauses[0], activeLang).secondary}
                    </p>
                  )}
                  <p className="text-xs font-bold text-white pt-1 border-t border-white">
                    {modalTexts.selectedLabel}: <span className="underline">{agreementNoString}</span>
                  </p>
                </div>

                <div className="pt-2">
                  <div
                    className="inline-block px-4 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs sm:text-sm font-black mb-3"
                    data-i18n="sec2Title"
                  >
                    {modalTexts.sec2Title}
                  </div>
                  <div className="space-y-3 divide-y divide-[#004AAD]">
                    {AGREEMENT_SECTIONS.section2.clauses.slice(0, 8).map(renderClauseItem)}
                  </div>
                </div>
              </div>

              {renderDocFooter(1)}
            </div>
          )}

          {/* ================= PAGE 2 OF 6 ================= */}
          {(viewMode === 'scroll' || currentPage === 2) && (
            <div className="w-full max-w-3xl mx-auto bg-white rounded-xl shadow-lg p-5 sm:p-7 text-[#004AAD] space-y-4 border-2 border-[#004AAD] font-serif">
              {renderDocHeader()}

              <div className="mb-3">
                <div
                  className="inline-block px-4 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs sm:text-sm font-black"
                  data-i18n="sec2Title"
                >
                  {modalTexts.sec2Title} (2.9 – 2.16)
                </div>
              </div>

              <div className="space-y-3.5 text-xs sm:text-sm leading-relaxed text-[#004AAD] divide-y divide-[#004AAD]">
                {AGREEMENT_SECTIONS.section2.clauses.slice(8, 16).map(renderClauseItem)}
              </div>

              {renderDocFooter(2)}
            </div>
          )}

          {/* ================= PAGE 3 OF 6 ================= */}
          {(viewMode === 'scroll' || currentPage === 3) && (
            <div className="w-full max-w-3xl mx-auto bg-white rounded-xl shadow-lg p-5 sm:p-7 text-[#004AAD] space-y-4 border-2 border-[#004AAD] font-serif">
              {renderDocHeader()}

              <div className="space-y-4 text-xs sm:text-sm leading-relaxed text-[#004AAD]">
                <div className="p-4 rounded-xl bg-white border-2 border-[#004AAD] space-y-1">
                  {AGREEMENT_SECTIONS.section2.clauses.slice(16, 17).map(renderClauseItem)}
                </div>

                <div className="pt-2">
                  <div
                    className="inline-block px-4 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs sm:text-sm font-black mb-3"
                    data-i18n="sec3Title"
                  >
                    {modalTexts.sec3Title}
                  </div>
                  <div className="space-y-3.5 divide-y divide-[#004AAD]">
                    {AGREEMENT_SECTIONS.section3.clauses.map(renderClauseItem)}
                  </div>
                </div>
              </div>

              {renderDocFooter(3)}
            </div>
          )}

          {/* ================= PAGE 4 OF 6 ================= */}
          {(viewMode === 'scroll' || currentPage === 4) && (
            <div className="w-full max-w-3xl mx-auto bg-white rounded-xl shadow-lg p-5 sm:p-7 text-[#004AAD] space-y-4 border-2 border-[#004AAD] font-serif">
              {renderDocHeader()}

              <div className="mb-3">
                <div
                  className="inline-block px-4 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs sm:text-sm font-black"
                  data-i18n="sec4Title"
                >
                  {modalTexts.sec4Title}
                </div>
              </div>

              {/* 4.1 New Membership Fee */}
              <div className="p-4 rounded-xl bg-[#004AAD] text-white border border-white space-y-1.5 text-xs sm:text-sm shadow-xs">
                <p className="font-bold text-white" data-i18n="clause_4_1">
                  {AGREEMENT_SECTIONS.section4.clauses[0].number}{' '}
                  {getLocalizedClauseText(AGREEMENT_SECTIONS.section4.clauses[0], activeLang).primary}
                </p>
                {viewFormat === 'bilingual' && (
                  <p className="italic text-white text-xs" data-i18n="clause_4_1_sec">
                    {getLocalizedClauseText(AGREEMENT_SECTIONS.section4.clauses[0], activeLang).secondary}
                  </p>
                )}
              </div>

              {/* 4.2 & 4.3 Trusted Payment Agreements */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm leading-relaxed">
                <div
                  className={`p-4 rounded-xl border-2 transition-all ${
                    chosenOption === '23_percent_monthly'
                      ? 'border-white bg-[#004AAD] text-white shadow-xs'
                      : 'border-[#004AAD] bg-white text-[#004AAD]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3
                      className={`font-black text-sm ${
                        chosenOption === '23_percent_monthly' ? 'text-white' : 'text-[#004AAD]'
                      }`}
                      data-i18n="plan1Header"
                    >
                      {modalTexts.plan1Header}
                    </h3>
                    {chosenOption === '23_percent_monthly' && (
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-white text-[#004AAD] uppercase"
                        data-i18n="selectedPlanBadge"
                      >
                        {modalTexts.selectedLabel}
                      </span>
                    )}
                  </div>
                  <p
                    className={`font-bold text-xs ${
                      chosenOption === '23_percent_monthly' ? 'text-white' : 'text-[#004AAD]'
                    }`}
                    data-i18n="clause_4_2"
                  >
                    {getLocalizedClauseText(AGREEMENT_SECTIONS.section4.clauses[1], activeLang).primary}
                  </p>
                  {viewFormat === 'bilingual' && (
                    <p
                      className={`italic text-[11px] mt-1 ${
                        chosenOption === '23_percent_monthly' ? 'text-white' : 'text-[#004AAD]'
                      }`}
                      data-i18n="clause_4_2_sec"
                    >
                      {getLocalizedClauseText(AGREEMENT_SECTIONS.section4.clauses[1], activeLang).secondary}
                    </p>
                  )}

                  <div className="mt-3 p-2.5 rounded-lg bg-white border border-[#004AAD] text-xs space-y-1 text-[#004AAD]">
                    <p className="font-bold text-[#004AAD]" data-i18n="plan1ExampleLabel">
                      {modalTexts.plan1ExampleLabel}
                    </p>
                    <p className="text-[#004AAD] font-semibold" data-i18n="plan1ExampleText">
                      {modalTexts.plan1ExampleText}
                    </p>
                  </div>
                </div>

                <div
                  className={`p-4 rounded-xl border-2 transition-all ${
                    chosenOption === '60_percent_first_month'
                      ? 'border-white bg-[#004AAD] text-white shadow-xs'
                      : 'border-[#004AAD] bg-white text-[#004AAD]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3
                      className={`font-black text-sm ${
                        chosenOption === '60_percent_first_month' ? 'text-white' : 'text-[#004AAD]'
                      }`}
                      data-i18n="plan2Header"
                    >
                      {modalTexts.plan2Header}
                    </h3>
                    {chosenOption === '60_percent_first_month' && (
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-white text-[#004AAD] uppercase"
                        data-i18n="selectedPlanBadge"
                      >
                        {modalTexts.selectedLabel}
                      </span>
                    )}
                  </div>
                  <p
                    className={`font-bold text-xs ${
                      chosenOption === '60_percent_first_month' ? 'text-white' : 'text-[#004AAD]'
                    }`}
                    data-i18n="clause_4_3"
                  >
                    {getLocalizedClauseText(AGREEMENT_SECTIONS.section4.clauses[2], activeLang).primary}
                  </p>
                  {viewFormat === 'bilingual' && (
                    <p
                      className={`italic text-[11px] mt-1 ${
                        chosenOption === '60_percent_first_month' ? 'text-white' : 'text-[#004AAD]'
                      }`}
                      data-i18n="clause_4_3_sec"
                    >
                      {getLocalizedClauseText(AGREEMENT_SECTIONS.section4.clauses[2], activeLang).secondary}
                    </p>
                  )}

                  <div className="mt-3 p-2.5 rounded-lg bg-white border border-[#004AAD] text-xs space-y-1 text-[#004AAD]">
                    <p className="font-bold text-[#004AAD]" data-i18n="plan2ExampleLabel">
                      {modalTexts.plan2ExampleLabel}
                    </p>
                    <p className="text-[#004AAD] font-semibold" data-i18n="plan2ExampleText">
                      {modalTexts.plan2ExampleText}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4.4 & 4.5 CBE Monthly Payment & Attendance Verification */}
              <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-[#004AAD] border-t border-[#004AAD] pt-4 divide-y divide-[#004AAD]">
                {AGREEMENT_SECTIONS.section4.clauses.slice(3).map(renderClauseItem)}

                <div
                  className="p-3 bg-[#004AAD] text-white rounded-xl border border-white text-xs font-sans shadow-xs"
                  data-i18n="paymentNoticeBanner"
                >
                  &check; <strong>{modalTexts.paymentNoticeBanner}</strong>
                </div>
              </div>

              {renderDocFooter(4)}
            </div>
          )}

          {/* ================= PAGE 5 OF 6 ================= */}
          {(viewMode === 'scroll' || currentPage === 5) && (
            <div className="w-full max-w-3xl mx-auto bg-white rounded-xl shadow-lg p-5 sm:p-7 text-[#004AAD] space-y-4 border-2 border-[#004AAD] font-serif">
              {renderDocHeader()}

              <div className="mb-3">
                <div
                  className="inline-block px-4 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs sm:text-sm font-black"
                  data-i18n="sec5Title"
                >
                  {modalTexts.sec5Title}
                </div>
              </div>

              <div className="space-y-3.5 text-xs sm:text-sm leading-relaxed text-[#004AAD] divide-y divide-[#004AAD]">
                {AGREEMENT_SECTIONS.section5.clauses.map(renderClauseItem)}
              </div>

              {renderDocFooter(5)}
            </div>
          )}

          {/* ================= PAGE 6 OF 6: ACKNOWLEDGMENT & ARTICLE 6.3 SIGNATURES ================= */}
          {(viewMode === 'scroll' || currentPage === 6) && (
            <div className="w-full max-w-3xl mx-auto bg-white rounded-xl shadow-lg p-5 sm:p-7 text-[#004AAD] space-y-4 border-2 border-[#004AAD] font-serif">
              {renderDocHeader()}

              <div className="mb-3">
                <div
                  className="inline-block px-4 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs sm:text-sm font-black"
                  data-i18n="sec6Title"
                >
                  {modalTexts.sec6Title}
                </div>
              </div>

              <div className="space-y-3.5 text-xs sm:text-sm leading-relaxed text-[#004AAD] mb-4 font-sans">
                <div className="p-4 rounded-xl bg-[#004AAD] text-white border border-white font-serif space-y-1 shadow-xs">
                  <p className="font-bold text-white" data-i18n="clause_6_1">
                    {AGREEMENT_SECTIONS.section6.clauses[0].number}{' '}
                    {getLocalizedClauseText(AGREEMENT_SECTIONS.section6.clauses[0], activeLang).primary}
                  </p>
                  {viewFormat === 'bilingual' && (
                    <p className="italic text-xs text-white mt-1" data-i18n="clause_6_1_sec">
                      {getLocalizedClauseText(AGREEMENT_SECTIONS.section6.clauses[0], activeLang).secondary}
                    </p>
                  )}
                </div>

                <div className="text-xs text-[#004AAD] space-y-1">
                  <p className="font-semibold text-[#004AAD]" data-i18n="clause_6_2">
                    {AGREEMENT_SECTIONS.section6.clauses[1].number}{' '}
                    {getLocalizedClauseText(AGREEMENT_SECTIONS.section6.clauses[1], activeLang).primary}
                  </p>
                  {viewFormat === 'bilingual' && (
                    <p className="italic text-[#004AAD]" data-i18n="clause_6_2_sec">
                      {getLocalizedClauseText(AGREEMENT_SECTIONS.section6.clauses[1], activeLang).secondary}
                    </p>
                  )}
                </div>
              </div>

              {/* ARTICLE 6.3 SIGNATURES FORM */}
              <div className="p-5 rounded-2xl bg-[#004AAD] text-white border-2 border-white font-sans space-y-4 shadow-md">
                <div className="border-b border-white pb-2">
                  <h3
                    className="text-sm font-black text-white flex flex-wrap items-center gap-1.5"
                    data-i18n="signatureSectionTitle"
                  >
                    <span>{modalTexts.signatureSectionTitle}</span>
                    <span className="text-xs text-white font-normal">
                      {modalTexts.eachInfoRecent}
                    </span>
                  </h3>
                  <p className="text-xs text-white font-bold mt-0.5" data-i18n="signatureLabel">
                    {modalTexts.signatureLabel}
                  </p>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-white border-2 border-[#004AAD] text-[#004AAD] text-xs font-black flex items-center gap-2">
                    <Info className="w-4 h-4 shrink-0 text-[#004AAD]" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div>
                    <label className="block text-white font-bold mb-1">
                      {modalTexts.fieldFullName} <span className="text-white">*</span>
                    </label>
                    <input
                      type="text"
                      disabled={readOnly}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] font-bold focus:ring-2 focus:ring-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-white font-bold mb-1">
                      {modalTexts.fieldPaymentAgreementNo} <span className="text-white">*</span>
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={agreementNoString}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] font-bold cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-white font-bold mb-1">
                      {modalTexts.fieldEmail} <span className="text-white">*</span>
                    </label>
                    <input
                      type="email"
                      disabled={readOnly}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] font-bold focus:ring-2 focus:ring-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-white font-bold mb-1">
                      {modalTexts.fieldPhone} <span className="text-white">*</span>
                    </label>
                    <input
                      type="text"
                      disabled={readOnly}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] font-bold focus:ring-2 focus:ring-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-white font-bold mb-1">
                      {modalTexts.fieldCbeAccountNo} <span className="text-white">*</span>
                    </label>
                    <input
                      type="text"
                      disabled={readOnly}
                      placeholder="e.g. 1000..."
                      value={cbeAccountNo}
                      onChange={(e) => setCbeAccountNo(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] font-bold focus:ring-2 focus:ring-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-white font-bold mb-1">
                      {modalTexts.fieldCbeHolderName} <span className="text-white">*</span>
                    </label>
                    <input
                      type="text"
                      disabled={readOnly}
                      placeholder="Name as registered on CBE account"
                      value={cbeAccountHolderName}
                      onChange={(e) => setCbeAccountHolderName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] font-bold focus:ring-2 focus:ring-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-white font-bold mb-1">
                      {modalTexts.fieldTelebirrOptional}{' '}
                      <span className="text-white/80 font-normal">{modalTexts.optionalTag}</span>
                    </label>
                    <input
                      type="tel"
                      disabled={readOnly}
                      placeholder="e.g. 09..."
                      value={telebirrPhone}
                      onChange={(e) => setTelebirrPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] font-bold focus:ring-2 focus:ring-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-white font-bold mb-1">
                      {modalTexts.fieldAbyssiniaOptional}{' '}
                      <span className="text-white/80 font-normal">{modalTexts.optionalTag}</span>
                    </label>
                    <input
                      type="text"
                      disabled={readOnly}
                      placeholder="Optional account number"
                      value={abyssiniaAccount}
                      onChange={(e) => setAbyssiniaAccount(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] font-bold focus:ring-2 focus:ring-white focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-white font-bold mb-1">
                      {modalTexts.fieldDateOfSigning} <span className="text-white">*</span>
                    </label>
                    <input
                      type="date"
                      disabled={readOnly}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] font-bold focus:ring-2 focus:ring-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* DIGITAL SIGNATURE AREA */}
                <div className="pt-3 w-full max-w-full overflow-hidden">
                  <div className="flex flex-col items-center justify-center text-center gap-2 mb-3">
                    <label className="block text-white font-black text-xs sm:text-sm uppercase tracking-wider">
                      {modalTexts.signatureLabel} <span className="text-white">*</span>
                    </label>
                    {!readOnly && (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSignatureMode('draw')}
                          className={`text-xs font-bold px-3.5 py-1.5 rounded-xl border-2 border-white transition-all cursor-pointer ${
                            signatureMode === 'draw'
                              ? 'bg-white text-[#004AAD] shadow-xs'
                              : 'bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD]'
                          }`}
                        >
                          {modalTexts.modeDraw}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSignatureMode('type')}
                          className={`text-xs font-bold px-3.5 py-1.5 rounded-xl border-2 border-white transition-all cursor-pointer ${
                            signatureMode === 'type'
                              ? 'bg-white text-[#004AAD] shadow-xs'
                              : 'bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD]'
                          }`}
                        >
                          {modalTexts.modeType}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (signatureMode === 'draw') {
                              clearCanvas();
                            } else {
                              setTypedSignature('');
                            }
                          }}
                          className="text-xs font-bold px-3.5 py-1.5 rounded-xl border-2 border-white bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] transition-all cursor-pointer"
                        >
                          {modalTexts.clearBtn}
                        </button>
                      </div>
                    )}
                  </div>

                  {readOnly ? (
                    existingSignedData?.signatureDataUrl || signatureDataUrl ? (
                      <div className="p-3 bg-white rounded-xl border-2 border-[#004AAD] flex items-center justify-center w-full max-w-full overflow-hidden text-[#004AAD]">
                        <img
                          src={existingSignedData?.signatureDataUrl || signatureDataUrl}
                          alt="Signed Signature"
                          className="max-h-20 max-w-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="p-3 bg-white rounded-xl border-2 border-dashed border-[#004AAD] text-center text-xs text-[#004AAD] font-bold">
                        No signature image recorded
                      </div>
                    )
                  ) : signatureMode === 'draw' ? (
                    <div className="relative w-full max-w-full border-2 border-dashed border-[#004AAD] bg-white rounded-xl overflow-hidden cursor-crosshair box-border text-[#004AAD]">
                      <canvas
                        ref={canvasRef}
                        width={600}
                        height={120}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing}
                        onTouchMove={draw}
                        onTouchEnd={stopDrawing}
                        className="w-full max-w-full h-28 touch-none block"
                      />
                      {!hasDrawn && (
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-[#004AAD] text-xs font-bold gap-1.5 select-none px-2 text-center">
                          <PenTool className="w-4 h-4 text-[#004AAD]" />
                          <span>{modalTexts.drawPlaceholder}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={typedSignature}
                        onChange={(e) => setTypedSignature(e.target.value)}
                        placeholder={modalTexts.typePlaceholder}
                        className="w-full px-3 py-2.5 rounded-xl border-2 border-[#004AAD] bg-white text-[#004AAD] text-base font-serif italic focus:ring-2 focus:ring-white focus:outline-none shadow-xs"
                      />
                      {typedSignature.trim() && (
                        <div className="p-2.5 bg-white text-[#004AAD] rounded-xl border-2 border-[#004AAD] flex items-center justify-between">
                          <span className="text-[11px] text-[#004AAD] font-sans font-bold">
                            Live Script Preview:
                          </span>
                          <span className="font-serif italic text-lg text-[#004AAD] font-bold tracking-wide">
                            {typedSignature.trim()}
                          </span>
                        </div>
                      )}
                      <p className="text-[10px] text-white font-semibold">{modalTexts.typeNote}</p>
                    </div>
                  )}
                </div>

                {/* CONSENT CHECKBOX */}
                <div className="pt-2">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={readOnly}
                      checked={agreedCheck}
                      onChange={(e) => setAgreedCheck(e.target.checked)}
                      className="mt-0.5 rounded border-2 border-[#004AAD] text-[#004AAD] focus:ring-white accent-[#004AAD] w-4 h-4 shrink-0 bg-white"
                    />
                    <span className="text-xs text-white leading-relaxed font-bold">
                      {modalTexts.consentCheckbox}
                    </span>
                  </label>
                </div>
              </div>

              {/* Share & Telegram Footer */}
              <div className="mt-6 p-4 rounded-xl bg-white text-[#004AAD] text-[11px] font-sans text-center space-y-1 border-2 border-[#004AAD] shadow-sm">
                <p className="font-bold text-[#004AAD]">
                  Ador Tutorial Center — አዶር ቲዩቶሪያል ሴንተር | www.adortutorial.com | Info@adortutorial.com | +251912629431
                </p>
                <p className="text-[#004AAD] font-semibold">{modalTexts.shareBannerText}</p>
                <p className="text-[#004AAD] font-mono text-[10px] font-bold">
                  Telegram: @ADORTUTORS | https://t.me/ADORTUTOR | www.adortutorial.com
                </p>
              </div>

              {renderDocFooter(6)}
            </div>
          )}
        </div>

        {/* 4. PINNED BOTTOM ACTION BAR */}
        <div className="w-full p-3 bg-[#004AAD] border-t border-white shrink-0 flex items-center justify-between gap-2 text-white">
          <span className="text-white text-xs font-semibold hidden sm:inline">
            {existingSignedData || readOnly ? (
              <span className="text-white font-bold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4 text-white" />{' '}
                {modalTexts.signedOnLabel(existingSignedData?.signedDate || date)}
              </span>
            ) : (
              <span>{modalTexts.reviewPrompt}</span>
            )}
          </span>
          <div className="flex items-center gap-2 ml-auto w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold border border-white text-white hover:bg-white hover:text-[#004AAD] transition cursor-pointer"
            >
              {readOnly ? modalTexts.closeBtn : modalTexts.cancelBtn}
            </button>
            {!readOnly && (
              <button
                type="button"
                onClick={() => {
                  if (currentPage !== TOTAL_CONTRACT_PAGES) {
                    setViewMode('paginated');
                    setCurrentPage(TOTAL_CONTRACT_PAGES);
                  } else {
                    handleCompleteSign();
                  }
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-white text-[#004AAD] border border-[#004AAD] hover:bg-white transition cursor-pointer flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#004AAD]" />
                <span>
                  {currentPage === TOTAL_CONTRACT_PAGES
                    ? modalTexts.submitSignBtn
                    : modalTexts.goToSignPageBtn}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
