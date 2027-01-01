import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download } from "lucide-react";
import type { ShortUrl } from "../types/api";
import { Button } from "./ui/Button";
import { Modal } from "./ui/Modal";

interface QrCodeModalProps {
  url: ShortUrl | null;
  onClose: () => void;
}

export function QrCodeModal({ url, onClose }: QrCodeModalProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!url) {
      setDataUrl(null);
      return;
    }

    let cancelled = false;
    QRCode.toDataURL(url.shortUrl, {
      width: 320,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((generated) => {
        if (!cancelled) setDataUrl(generated);
      })
      .catch(() => {
        if (!cancelled) setDataUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [url]);

  const handleDownload = () => {
    if (!dataUrl || !url) return;
    const anchor = document.createElement("a");
    anchor.href = dataUrl;
    anchor.download = `snaplink-${url.shortCode}.png`;
    anchor.click();
  };

  return (
    <Modal
      isOpen={Boolean(url)}
      onClose={onClose}
      title="QR Code"
      subtitle={url?.shortUrl}
      maxWidthClass="max-w-sm"
    >
      <div className="flex flex-col items-center gap-5">
        <div className="flex h-64 w-64 items-center justify-center rounded-xl border border-slate-200 bg-white p-3">
          {dataUrl ? (
            <img src={dataUrl} alt={`QR code for ${url?.shortUrl}`} className="h-full w-full" />
          ) : (
            <p className="text-sm text-slate-400">Generating QR code…</p>
          )}
        </div>
        <Button onClick={handleDownload} disabled={!dataUrl} className="w-full">
          <Download className="h-4 w-4" />
          Download PNG
        </Button>
      </div>
    </Modal>
  );
}
