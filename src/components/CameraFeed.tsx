import { forwardRef } from 'react';

interface CameraFeedProps {
  className?: string;
}

export const CameraFeed = forwardRef<HTMLVideoElement, CameraFeedProps>(function CameraFeed(
  { className },
  ref,
) {
  return (
    <video
      ref={ref}
      className={`w-full h-full object-cover rounded-xl transform scale-x-[-1] ${className || ''}`}
      playsInline
      muted
      autoPlay
    />
  );
});
