import { Result } from 'antd';
import { LockOutlined } from '@ant-design/icons';

/** 接口未返回任何 routes 时的说明页（侧栏为空，仅可退出） */
export default function NoPermission() {
  return (
    <Result
      icon={<LockOutlined style={{ color: '#faad14' }} />}
      title="暂无可用菜单"
      subTitle="当前账号未配置可访问页面，请联系管理员在后台为您分配路由权限。"
    />
  );
}
