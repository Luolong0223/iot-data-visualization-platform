import request from './request'

export const getCollectors = (params) => request.get('/collectors', { params })
export const getSlaves = (params) => request.get('/slaves', { params })
export const getRecords = (params) => request.get('/records', { params })
export const uploadFile = (data) => request.post('/upload', data, {
  headers: { 'Content-Type': 'multipart/form-data' }
})
export const exportData = (params) => request.get('/records/export', { params, responseType: 'blob' })
export const getDashboard = () => request.get('/dashboard')
export const updateCollectorLocation = (id, data) => request.put(`/collectors/${id}/location`, data)
