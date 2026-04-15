import { Link } from 'react-router-dom';
import { Alert, Spin } from 'antd';

interface DetailPageShellProps {
  title: string;
  backPath: string;
  backLabel: string;
  loading: boolean;
  error: Error | null;
  /** 可选，标题右侧操作区（如「改到期」按钮） */
  extra?: React.ReactNode;
  children: React.ReactNode;
}

export function DetailPageShell({
  title,
  backPath,
  backLabel,
  loading,
  error,
  extra,
  children,
}: DetailPageShellProps) {
  if (loading) return <Spin size="large" style={{ padding: 48 }} />;
  if (error)
    return (
      <Alert
        type="error"
        message="加载失败"
        description={error.message}
        showIcon
        action={<Link to={backPath}>{backLabel}</Link>}
      />
    );
  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <Link to={backPath}>← {backLabel}</Link>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>{title}</h2>
        {extra}
      </div>
      {children}
    </>
  );
}

/** 将对象转为 Descriptions 展示（过滤掉复杂对象） */
export function objectToItems(
  obj: Record<string, unknown> | null | undefined
): { label: string; key: string; children: React.ReactNode }[] {
  if (!obj || typeof obj !== 'object') return [];
  return Object.entries(obj)
    .filter(([, v]) => v !== undefined && v !== null && typeof v !== 'object')
    .map(([k, v]) => ({
      label: k,
      key: k,
      children: String(v),
    }));
}

/** 将对象转为 DescriptionBlock 的 items（key-value 数组） */
export function objectToDescriptionBlockItems(
  obj: Record<string, unknown> | null | undefined
): { key: string; value: React.ReactNode }[] {
  return objectToItems(obj).map(({ label, children }) => ({
    key: label,
    value: children,
  }));
}
