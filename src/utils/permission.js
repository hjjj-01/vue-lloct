import axios from 'axios'

// 权限控制：前端只负责菜单和按钮展示，后端 @PreAuthorize 才是最终安全边界。
export function getPermissions() {
  try {
    return JSON.parse(localStorage.getItem('permissions') || '[]')
  } catch {
    return []
  }
}

export function hasPermission(permission) {
  const permissions = getPermissions()
  return permissions.includes(permission) || permissions.includes('*')
}

// 权限控制：system 页面权限统一使用 system:page:<路由名> 编码。
export function getPagePermission(path) {
  const routeName = path.replace(/^\/system\/?/, '').replace(/\//g, ':')
  return `system:page:${routeName || 'home'}`
}

export function hasPagePermission(path) {
  return hasPermission(getPagePermission(path))
}

export async function loadCurrentUser() {
  if (!localStorage.getItem('token')) {
    return null
  }

  const response = await axios.get('/api/auth/me')
  const data = response.data?.data || {}
  localStorage.setItem('permissions', JSON.stringify(data.permissions || []))

  if (data.nickName) {
    localStorage.setItem('nickname', data.nickName)
  }

  return data
}

export function clearPermissions() {
  localStorage.removeItem('permissions')
}
