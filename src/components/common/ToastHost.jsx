import { useSelector, useDispatch } from 'react-redux';
import { removeToast } from '../../store/slices/toastSlice';
import { ToastContainer } from './Toast';

export default function ToastHost() {
  const toasts = useSelector((s) => s.toast.toasts);
  const dispatch = useDispatch();

  if (!toasts.length) return null;

  return (
    <ToastContainer
      toasts={toasts}
      removeToast={(id) => dispatch(removeToast(id))}
    />
  );
}