import apiClient from '@/services/axios';

export const reportsService = {
  getProjects: (params?: Record<string, any>) => apiClient.get('/reports/projects', { params }).then(res => res.data),
  getProduction: (params?: Record<string, any>) => apiClient.get('/reports/production', { params }).then(res => res.data),
  getWorkers: (params?: Record<string, any>) => apiClient.get('/reports/workers', { params }).then(res => res.data),
  getMachines: (params?: Record<string, any>) => apiClient.get('/reports/machines', { params }).then(res => res.data),
  getQC: (params?: Record<string, any>) => apiClient.get('/reports/qc', { params }).then(res => res.data),
  getQCBreakdown: (params?: Record<string, any>) => apiClient.get('/reports/qc', { params }).then(res => res.data?.data || res.data || []),
  getBundles: (params?: Record<string, any>) => apiClient.get('/reports/bundles', { params }).then(res => res.data),
  getAttendance: (params?: Record<string, any>) => apiClient.get('/reports/attendance', { params }).then(res => res.data),
  getDashboard: () => apiClient.get('/dashboard').then(res => res.data),
  exportReport: (type: string, format: 'excel' | 'pdf' | 'csv' = 'excel', params?: Record<string, any>) => {
    const query = new URLSearchParams({ type, format, ...params }).toString();
    window.open(`${apiClient.defaults.baseURL || '/api/v1'}/reports/export?${query}`, '_blank');
  }
};
