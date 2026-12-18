import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from './Modal';

interface WhatsappShareModalProps {
  open: boolean;
  onClose: () => void;
  texto: string;
  loading: boolean;
  eventoTitulo: string;
}

export function WhatsappShareModal({
  open,
  onClose,
  texto,
  loading,
  eventoTitulo,
}: WhatsappShareModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!texto) return;
    try {
      await navigator.clipboard.writeText(texto);
      setCopied(true);
      toast.success('Texto da escala copiado para a área de transferência.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Não foi possível copiar automaticamente. Selecione e copie o texto abaixo.');
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(texto)}`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Resumo para WhatsApp"
      subtitle={eventoTitulo}
      maxWidthClass="max-w-xl"
    >
      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">Gerando resumo da escala...</div>
      ) : (
        <div className="space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800 leading-relaxed select-all">
              {texto}
            </pre>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Fechar
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copiado' : 'Copiar Texto'}</span>
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Abrir no WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </Modal>
  );
}
