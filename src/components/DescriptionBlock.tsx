import type { ReactNode } from 'react';
import { Descriptions } from 'antd';

export interface DescriptionBlockItem {
  key: string;
  value: ReactNode;
}

export interface DescriptionBlockProps {
  /** 区块标题，不传或空字符串时不显示标题 */
  title?: string;
  /** 按顺序渲染的 key-value 数组 */
  items: DescriptionBlockItem[];
  /**
   * 每行展示几列，默认 2。
   * 传入数字时自动转为响应式配置（xs/sm: 1，md+: 传入值），确保移动端单列展示。
   */
  column?: number | { xs?: number; sm?: number; md?: number; lg?: number; xl?: number; xxl?: number };
  /** 尺寸 */
  size?: 'small' | 'middle' | 'default';
  style?: React.CSSProperties;
}

/**
 * 封装带标题的 Descriptions 区块，参数为 title 和 key-value 数组，按顺序渲染。
 * column 为数字时自动适配移动端（xs/sm=1，md+=原值）。
 */
export function DescriptionBlock({
  title,
  items,
  column = 2,
  size,
  style,
}: DescriptionBlockProps) {
  const descItems = items.map(({ key, value }, index) => ({
    key: `desc-${index}`,
    label: key,
    children: value,
  }));

  const responsiveColumn =
    typeof column === 'number'
      ? { xs: 1, sm: 1, md: column, lg: column, xl: column }
      : column;

  return (
    <Descriptions
      title={title || undefined}
      column={responsiveColumn}
      bordered
      size={size}
      items={descItems}
      style={style}
    />
  );
}
