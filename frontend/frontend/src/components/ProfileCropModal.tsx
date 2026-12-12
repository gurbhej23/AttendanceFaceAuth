import type { RefObject, SyntheticEvent } from "react";
import ReactCrop, { type Crop, type PixelCrop } from "react-image-crop";
import { Check, Crop as CropIcon, X } from "lucide-react";

interface ProfileCropModalProps {
  imageSrc: string;
  crop?: Crop;
  onCropChange: (percentCrop: Crop) => void;
  onCropComplete: (pixelCrop: PixelCrop) => void;
  imageRef: RefObject<HTMLImageElement | null>;
  onImageLoad: (e: SyntheticEvent<HTMLImageElement>) => void;
  onCancel: () => void;
  onSave: () => void;
}

/**
 * Glassmorphic modal for circular profile photo cropping without native scrollbars.
 */
export default function ProfileCropModal({
  imageSrc,
  crop,
  onCropChange,
  onCropComplete,
  imageRef,
  onImageLoad,
  onCancel,
  onSave,
}: ProfileCropModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-lg overflow-hidden rounded-4xl border border-white/15 bg-linear-to-br from-slate-900/95 via-slate-900/90 to-cyan-950/60 p-6 shadow-2xl shadow-black/60 backdrop-blur-2xl">
        <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-blue-500 via-cyan-400 to-indigo-500 opacity-80" />

        {/* Header */}
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/20 text-cyan-300 shadow-lg shadow-cyan-500/10">
              <CropIcon size={18} />
            </span>
            <div>
              <h3 className="text-lg font-bold text-white">
                Adjust Profile Photo
              </h3>
              <p className="text-xs text-slate-400">
                Drag or resize the circle to frame your photo
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close crop modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Crop Viewport */}
        <div className="flex items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-slate-950/90 p-3 shadow-inner">
          <ReactCrop
            crop={crop}
            aspect={1}
            circularCrop
            keepSelection
            onChange={(_, percentCrop) => onCropChange(percentCrop)}
            onComplete={(pixelCrop) => onCropComplete(pixelCrop)}
            className="max-h-[58vh]"
          >
            <img
              ref={imageRef}
              src={imageSrc}
              alt="Crop profile"
              onLoad={onImageLoad}
              className="max-h-[56vh] w-auto max-w-full object-contain"
            />
          </ReactCrop>
        </div>

        {/* Actions */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X size={16} />
            <span>Cancel</span>
          </button>

          <button
            type="button"
            onClick={onSave}
            className="flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-blue-600 to-cyan-500 py-3 text-sm font-bold text-white shadow-lg shadow-cyan-500/25 transition hover:from-blue-500 hover:to-cyan-400 cursor-pointer"
          >
            <Check size={16} />
            <span>Crop & Save</span>
          </button>
        </div>
      </div>
    </div>
  );
}
