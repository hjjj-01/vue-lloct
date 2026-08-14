import request from '@/js/request'
export const timingApi = {
  projects: () => request.post('/api/timing/project/list'),
  addProject: data => request.post('/api/timing/project/add', data),
  updateProject: data => request.post('/api/timing/project/update', data),
  deleteProject: id => request.post('/api/timing/project/delete', { id }),
  addReport: data => request.post('/api/timing/report/add', data),
  voidReport: id => request.post('/api/timing/report/void', { id }),
  summary: data => request.post('/api/timing/summary', data),
  reports: data => request.post('/api/timing/report/list', data)
  ,people: () => request.post('/api/timing/person/list')
  ,updatePerson: data => request.post('/api/timing/person/update', data)
}
