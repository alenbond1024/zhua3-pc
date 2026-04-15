import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Form, Input, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { adminAuthStore, getDefaultNavigatePath } from '../../stores/adminAuth';
import mainBanner from '../../assets/main.jpg';
import styles from './Login.module.css';

export default function Login() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (adminAuthStore.isLoggedIn) {
      navigate(getDefaultNavigatePath(), { replace: true });
    }
  }, [navigate]);

  if (adminAuthStore.isLoggedIn) {
    return null;
  }

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true);
    try {
      await adminAuthStore.login({ username: values.username, password: values.password });
      message.success('登录成功');
      navigate(getDefaultNavigatePath(), { replace: true });
    } catch (e) {
      message.error(e instanceof Error ? e.message : '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={styles.layout}
      style={{ backgroundImage: `url(${mainBanner})` }}
    >
      <div className={styles.formWrap}>
        <header className={styles.brand}>
          <h1 className={styles.brandTitle}>爪3 · 后台管理</h1>
          <p className={styles.brandSub}>狗狗幼稚园 · DOG CARE</p>
          <p className={styles.brandHint}>请使用管理员账号登录</p>
        </header>
        <div className={styles.formCard}>
          <Form
            name="login"
            size="large"
            onFinish={onFinish}
            autoComplete="off"
            layout="vertical"
            requiredMark={false}
          >
            <Form.Item
              label="用户名"
              name="username"
              rules={[{ required: true, message: '请输入用户名' }]}
            >
              <Input prefix={<UserOutlined style={{ color: '#bfbfbf' }} />} placeholder="请输入用户名" />
            </Form.Item>
            <Form.Item
              label="密码"
              name="password"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password prefix={<LockOutlined style={{ color: '#bfbfbf' }} />} placeholder="请输入密码" />
            </Form.Item>
            <Form.Item style={{ marginBottom: 0, marginTop: 8 }}>
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                block
                className={styles.submitBtn}
              >
                登录
              </Button>
            </Form.Item>
          </Form>
        </div>
      </div>
    </div>
  );
}
