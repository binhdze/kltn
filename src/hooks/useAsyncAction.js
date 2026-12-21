import { useState, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { showToast } from '../store/slices/toastSlice';

/**
 * useAsyncAction - helper hook cho CRUD actions
 *
 * Usage:
 *   const { execute, isLoading } = useAsyncAction();
 *   const handleDelete = () => execute({
 *     action: () => adminService.deleteUser(id),
 *     successMessage: 'Đã xóa người dùng',
 *     errorMessage: 'Xóa thất bại',
 *     onSuccess: () => refetch(),
 *   });
 */
export function useAsyncAction() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const dispatch = useDispatch();

  const execute = useCallback(
    async ({
      action,
      successMessage,
      errorMessage = 'Đã xảy ra lỗi',
      onSuccess,
      onError,
      showSuccessToast = true,
      showErrorToast = true,
    }) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await action();
        if (successMessage && showSuccessToast) {
          dispatch(
            showToast({
              type: 'success',
              title: 'Thành công',
              message: successMessage,
            }),
          );
        }
        if (onSuccess) onSuccess(result);
        return { success: true, data: result };
      } catch (err) {
        const message =
          err?.normalized?.message ||
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          errorMessage;
        const code = err?.normalized?.code || err?.response?.data?.code;
        setError(message);
        if (showErrorToast) {
          dispatch(
            showToast({
              type: 'error',
              title: 'Lỗi',
              message,
              code,
            }),
          );
        }
        if (onError) onError(err);
        return { success: false, error: message, code };
      } finally {
        setIsLoading(false);
      }
    },
    [dispatch],
  );

  return { execute, isLoading, error, setError };
}

export default useAsyncAction;
