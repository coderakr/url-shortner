import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download } from "lucide-react";
import type { ShortUrl } from "../types/api";
import { Button } from "./ui/Button";
import { Modal } from "./ui/Modal";
import { useToast } from "./ui/Toast";

interface QrCodeModalProps {
  url: ShortUrl | null;
  onClose: () => void;
}

export function QrCodeModal({ url, onClose }: QrCodeModalProps) {
  const { showToast } = useToast();
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    if (!url) {
      setDataUrl(null);
      return;
    }

    let cancelled = false;
    QRCode.toDataURL(url.shortUrl, {
      width: 320,
      margin: 2,
      color: { dark: "#102a2b", light: "#ffffff" },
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
    showToast(`Downloaded QR code for /${url.shortCode}`);
  };

  const handleCopy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url.shortUrl);
      setCopied(true);
      showToast(`Copied /${url.shortCode}`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast("Copy failed. Please copy the link manually.", "error");
    }
  };

  return (
    <Modal
      isOpen={Boolean(url)}
      onClose={onClose}
      title="QR code"
      subtitle={url?.shortUrl}
      monoSubtitle
      maxWidthClass="max-w-sm"
    >
      <div className="flex flex-col items-center gap-5">
        <div className="flex h-64 w-64 items-center justify-center rounded-xl border border-border bg-white p-3">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={`QR code pointing to ${url?.shortUrl}`}
              width={256}
              height={256}
              className="h-full w-full"
            />
          ) : (
            <p className="text-sm text-ink-subtle">Generating QR code…</p>
          )}
        </div>

        <div className="grid w-full grid-cols-2 gap-2.5">
          <Button variant="secondary" onClick={handleCopy} disabled={!url}>
            {copied ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {copied ? "Copied" : "Copy link"}
          </Button>
          <Button onClick={handleDownload} disabled={!dataUrl}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Save PNG
          </Button>
        </div>
      </div>
    </Modal>
  );
}
