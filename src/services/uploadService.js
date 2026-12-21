// =====================================================
// Upload Service - VinTravel
// =====================================================

import httpClient, { getData } from './httpClient.js';

export const uploadService = {
  upload: (file, folder = 'general') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    return httpClient
      .post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => getData(r));
  },

  uploadMultiple: (files, folder = 'general') => {
    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));
    formData.append('folder', folder);
    return httpClient
      .post('/upload/multiple', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => getData(r));
  },
};
