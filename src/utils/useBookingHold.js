import { useEffect, useState } from 'react';

export default function useBookingHold(value) {
  const [now, setNow] = useState(Date.now);
  const deadline = value ? Date.parse(value) : NaN;
  const seconds = Number.isFinite(deadline) ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;
  const expired = seconds === 0;

  useEffect(() => {
    if (!Number.isFinite(deadline) || expired) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [deadline, expired]);

  return {
    expired,
    remaining: seconds === null ? '' : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`,
  };
}
