import { Navigate } from 'react-router-dom';

/** 日历已合并至园区列表页的「日历」分段，保留路由以兼容旧链接。 */
export default function CampusCalendarRedirect() {
  return <Navigate to="/campus" replace />;
}
