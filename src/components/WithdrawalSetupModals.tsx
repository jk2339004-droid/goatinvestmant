import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  Eye,
  EyeOff,
  Lock,
  Search,
  ShieldCheck,
  X
} from 'lucide-react';
import { AppLang, tr } from '../utils/i18n';
import { MALAYSIA_BANKS_AND_EWALLETS, MalaysiaBankOption } from '../utils/banks';

interface WithdrawTipModalProps {
  lang: AppLang;
  kind: 'no_fund_password' | 'no_bank_card';
  onCancel: () => void;
  onConfirm: () => void;
}

export const WithdrawTipModal: React.FC<WithdrawTipModalProps> = ({
  lang,
  kind,
  onCancel,
  onConfirm
}) => {
  const isFundPass = kind === 'no_fund_password';
  return (
    <div className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-[330px] bg-white rounded-3xl shadow-2xl border border-[#cde0d1] overflow-hidden animate-pop-in">
        <div className="p-5 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#fef3c7] text-[#b45309] flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-[16px] font-extrabold text-[#132a1c]">
            {tr(lang, 'Tips', 'Petua')}
          </h3>
          <p className="text-[12.5px] text-[#4b6355] leading-relaxed font-semibold">
            {isFundPass
              ? tr(
                  lang,
                  'You have not set a fund password yet, please set one first.',
                  'Anda belum menetapkan kata laluan dana lagi, sila tetapkan dahulu.'
                )
              : tr(
                  lang,
                  "You haven't linked your bank card yet, please link it first.",
                  'Anda belum memautkan kad bank anda lagi, sila pautkan dahulu.'
                )}
          </p>
        </div>
        <div className="grid grid-cols-2 border-t border-[#e4ece6] text-[13px] font-extrabold">
          <button
            type="button"
            onClick={onCancel}
            className="py-3.5 text-[#5c7264] hover:bg-[#f4faf5] border-r border-[#e4ece6] transition"
          >
            {tr(lang, 'Cancel', 'Batal')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="py-3.5 text-[#15803d] hover:bg-[#ecfdf5] transition"
          >
            {tr(lang, 'Confirm', 'Sahkan')}
          </button>
        </div>
      </div>
    </div>
  );
};

interface SetFundPasswordModalProps {
  lang: AppLang;
  hasExisting: boolean;
  onClose: () => void;
  onSave: (currentPass: string, newPass: string, confirmPass: string) => boolean;
}

export const SetFundPasswordModal: React.FC<SetFundPasswordModalProps> = ({
  lang,
  hasExisting,
  onClose,
  onSave
}) => {
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onSave(currentPass, newPass, confirmPass);
    if (ok) {
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[72] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-[365px] bg-white rounded-3xl shadow-2xl border border-[#cde0d1] overflow-hidden animate-pop-in">
        <div className="bg-gradient-to-r from-[#14532d] to-[#16a34a] px-4 py-3.5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#fef08a]" />
            <h3 className="text-[14.5px] font-extrabold">
              {hasExisting
                ? tr(lang, 'Change Fund Password', 'Tukar Kata Laluan Dana')
                : tr(lang, 'Set Fund Password', 'Tetapkan Kata Laluan Dana')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowPass((prev) => !prev)}
              className="text-[11px] font-bold text-[#15803d] inline-flex items-center gap-1"
            >
              {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPass ? tr(lang, 'Hide', 'Sorok') : tr(lang, 'Show', 'Papar')}</span>
            </button>
          </div>

          {hasExisting && (
            <div className="space-y-1">
              <label className="font-bold text-[#3f5949] block">
                {tr(lang, 'Current Fund Password', 'Kata Laluan Dana Semasa')}
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                value={currentPass}
                onChange={(e) => setCurrentPass(e.target.value)}
                placeholder={tr(lang, 'Enter current fund password', 'Masukkan kata laluan semasa')}
                className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold outline-none"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="font-bold text-[#3f5949] block">
              {tr(lang, 'New Money Code / Fund Password', 'Kod Wang / Kata Laluan Dana Baru')}
            </label>
            <input
              type={showPass ? 'text' : 'password'}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder={tr(lang, 'Please enter new fund password (min 4 chars)', 'Masukkan kata laluan dana baru (min 4 aksara)')}
              className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold outline-none"
              autoFocus
            />
          </div>

          <div className="space-y-1">
            <label className="font-bold text-[#3f5949] block">
              {tr(lang, 'Confirm Password', 'Sahkan Kata Laluan')}
            </label>
            <input
              type={showPass ? 'text' : 'password'}
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder={tr(lang, 'Please re-enter fund password', 'Sila masukkan semula kata laluan dana')}
              className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold outline-none"
            />
          </div>

          <p className="text-[11px] text-[#5c7264] bg-[#f4faf5] border border-[#dce6de] rounded-xl p-2.5 leading-snug">
            {tr(
              lang,
              'The fund password can be set with numbers only, letters only, or a combination of numbers and letters.',
              'Kata laluan dana boleh ditetapkan dengan nombor sahaja, huruf sahaja, atau gabungan nombor dan huruf.'
            )}
          </p>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#16a34a] hover:bg-[#15803d] border-b-[3px] border-[#14532d] text-white text-[13px] font-extrabold transition"
          >
            {tr(lang, 'Submit', 'Hantar')}
          </button>
        </form>
      </div>
    </div>
  );
};

interface RealNameAuthModalProps {
  lang: AppLang;
  initialName?: string;
  onClose: () => void;
  onSaveRealName: (realName: string) => void;
}

export const RealNameAuthModal: React.FC<RealNameAuthModalProps> = ({
  lang,
  initialName = '',
  onClose,
  onSaveRealName
}) => {
  const [nameInput, setNameInput] = useState(initialName);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setNameInput(initialName);
    setErrorMsg('');
  }, [initialName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (cleaned.length < 2) {
      setErrorMsg(
        tr(
          lang,
          'Please enter your real full name (at least 2 characters).',
          'Sila masukkan nama penuh sebenar anda (sekurang-kurangnya 2 aksara).'
        )
      );
      return;
    }
    setErrorMsg('');
    onSaveRealName(cleaned);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[72] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] bg-white rounded-3xl shadow-2xl border border-[#cde0d1] overflow-hidden animate-pop-in">
        <div className="bg-gradient-to-r from-[#0c356a] to-[#1d4ed8] px-4 py-3.5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#fef08a]" />
            <h3 className="text-[14.5px] font-extrabold">
              {tr(lang, 'Real-Name Authentication', 'Pengesahan Nama Sebenar')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs">
          <div className="bg-[#eff6ff] border border-[#bfdbfe] rounded-xl p-2.5 text-[11px] text-[#1e3a8a] leading-snug font-semibold">
            {tr(
              lang,
              'Please complete real-name authentication before adding a bank card. Your bank account name must match this real name.',
              'Sila lengkapkan pengesahan nama sebenar sebelum menambah kad bank. Nama akaun bank anda mesti sepadan dengan nama sebenar ini.'
            )}
          </div>

          <div className="space-y-1">
            <label className="font-bold text-[#3f5949] block">
              {tr(lang, 'Real Name (as on IC / Bank)', 'Nama Sebenar (seperti IC / Bank)')}
            </label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder={tr(lang, 'e.g. Ahmad Bin Abdullah', 'cth. Ahmad Bin Abdullah')}
              className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#1d4ed8] bg-[#f8fafc] font-bold outline-none"
              autoFocus
            />
            {errorMsg && (
              <p className="text-[11px] font-bold text-red-600">{errorMsg}</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] hover:from-[#1d4ed8] hover:to-[#1e40af] border-b-[3px] border-[#1e3a8a] active:translate-y-[1px] text-white text-[13px] font-extrabold transition"
          >
            {tr(lang, 'Submit & Verify', 'Hantar & Sahkan')}
          </button>
        </form>
      </div>
    </div>
  );
};

interface BankPickerModalProps {
  lang: AppLang;
  selectedBankName: string;
  onSelect: (bank: MalaysiaBankOption) => void;
  onClose: () => void;
}

export const BankPickerModal: React.FC<BankPickerModalProps> = ({
  lang,
  selectedBankName,
  onSelect,
  onClose
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MALAYSIA_BANKS_AND_EWALLETS;
    return MALAYSIA_BANKS_AND_EWALLETS.filter(
      (b) => b.name.toLowerCase().includes(q) || b.shortCode.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="fixed inset-0 z-[75] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-[440px] max-h-[82vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#cde0d1] flex flex-col overflow-hidden animate-pop-in">
        <div className="px-4 py-3.5 border-b border-[#e4ece6] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#16a34a]" />
            <h3 className="text-[14.5px] font-extrabold text-[#132a1c]">
              {tr(lang, 'Select Bank / eWallet', 'Pilih Bank / eWallet')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#5c7264]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-[#e4ece6] shrink-0">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#f4faf5] border border-[#cde0d1]">
            <Search className="w-4 h-4 text-[#5c7264] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr(lang, 'Search Maybank, CIMB, TNG, GXBank...', 'Cari Maybank, CIMB, TNG, GXBank...')}
              className="w-full bg-transparent text-xs font-bold text-[#132a1c] outline-none"
            />
          </div>
        </div>

        <div className="overflow-y-auto divide-y divide-[#edf3ee] flex-1">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#64796c]">
              {tr(lang, 'No matching bank found.', 'Tiada bank yang sepadan dijumpai.')}
            </div>
          ) : (
            filtered.map((bank) => {
              const isSelected =
                selectedBankName.trim().toLowerCase() === bank.name.toLowerCase();
              return (
                <button
                  key={bank.id}
                  type="button"
                  onClick={() => {
                    onSelect(bank);
                    onClose();
                  }}
                  className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition ${
                    isSelected ? 'bg-[#ecfdf5]' : 'hover:bg-[#f7faf7]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 shadow-2xs"
                      style={{ backgroundColor: bank.bgColor, color: bank.textColor }}
                    >
                      {bank.shortCode.slice(0, 4)}
                    </span>
                    <div className="min-w-0">
                      <span className="text-[12.5px] font-extrabold text-[#132a1c] block truncate">
                        {bank.name}
                      </span>
                      <span className="text-[10px] text-[#64796c] font-semibold">
                        {bank.type === 'ewallet'
                          ? tr(lang, 'Malaysia eWallet', 'eWallet Malaysia')
                          : tr(lang, 'Malaysia Bank', 'Bank Malaysia')}
                      </span>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-6 h-6 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
