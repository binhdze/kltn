import httpClient, { getData } from './httpClient';

export const tripService = {
  list: () => httpClient.get('/trips').then(getData),
  orders: () => httpClient.get('/orders/me').then(getData),
  get: (id) => httpClient.get(`/trips/${id}`).then(getData),
  create: (body) => httpClient.post('/trips', body).then(getData),
  rename: (id, title) => httpClient.put(`/trips/${id}`, { title }).then(getData),
  add: (id, body) => httpClient.post(`/trips/${id}/stops`, body).then(getData),
  removeStop: (id, key) => httpClient.delete(`/trips/${id}/stops/${key}`).then(getData),
  remove: (id) => httpClient.delete(`/trips/${id}`).then(getData),
};
