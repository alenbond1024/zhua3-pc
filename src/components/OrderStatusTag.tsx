import { Tag } from 'antd';

/** 订单状态、支付状态等用颜色区分：已支付绿，其他红/橙 */
export function OrderStatusTag({ text }: { text?: string | null }) {
  if (text == null || text === '') return <>—</>;
  const lower = text.toLowerCase();
  const isPaid = lower.includes('已支付');
  const isPending = lower.includes('待') || lower.includes('未支付') || lower.includes('退款中');
  const color = isPaid ? 'green' : isPending ? 'orange' : 'red';
  return <Tag color={color}>{text}</Tag>;
}
