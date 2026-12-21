import { useState, useEffect } from 'react';

/**
 * Stub hook — useSessionRestore không tồn tại trong project.
 * Trả về { bootstrapped: true } để fix build error.
 * Nếu bạn có session restore logic thật, hãy implement ở đây.
 */
export default function useSessionRestore() {
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    // Session restore logic có thể đặt ở đây
    setBootstrapped(true);
  }, []);

  return { bootstrapped };
}
