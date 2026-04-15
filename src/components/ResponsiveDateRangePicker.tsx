import { DatePicker } from 'antd';
import type { Dayjs } from 'dayjs';
import { useIsMobile } from '../hooks/useIsMobile';

type RangeValue = [Dayjs | null, Dayjs | null] | null;

export interface ResponsiveDateRangePickerProps {
  value?: RangeValue;
  onChange?: (dates: RangeValue, dateStrings: [string, string]) => void;
  allowClear?: boolean;
  format?: string;
  style?: React.CSSProperties;
  /** 移动端起始日期输入框 placeholder，默认"开始日期" */
  startPlaceholder?: string;
  /** 移动端结束日期输入框 placeholder，默认"结束日期" */
  endPlaceholder?: string;
}

/**
 * 响应式日期范围选择器。
 * - 桌面端（≥ 768px）：渲染标准 DatePicker.RangePicker。
 * - 移动端（< 768px）：拆为两个独立 DatePicker（单月日历面板），避免双月面板横向溢出。
 * 接口与 RangePicker 完全兼容，可直接作为 Form.Item 受控组件使用（name="dateRange"）。
 */
export function ResponsiveDateRangePicker({
  value,
  onChange,
  allowClear = false,
  format = 'YYYY-MM-DD',
  style,
  startPlaceholder = '开始日期',
  endPlaceholder = '结束日期',
}: ResponsiveDateRangePickerProps) {
  const isMobile = useIsMobile();

  const startValue = value?.[0] ?? null;
  const endValue = value?.[1] ?? null;

  const emitChange = (start: Dayjs | null, end: Dayjs | null) => {
    const next: RangeValue = [start, end];
    onChange?.(next, [
      start?.format(format as string) ?? '',
      end?.format(format as string) ?? '',
    ]);
  };

  if (isMobile) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
        <DatePicker
          placeholder={startPlaceholder}
          value={startValue}
          onChange={(date) => emitChange(date, endValue)}
          format={format}
          allowClear={allowClear}
          style={{ width: '100%' }}
          disabledDate={(date) => (endValue ? date.isAfter(endValue, 'day') : false)}
        />
        <DatePicker
          placeholder={endPlaceholder}
          value={endValue}
          onChange={(date) => emitChange(startValue, date)}
          format={format}
          allowClear={allowClear}
          style={{ width: '100%' }}
          disabledDate={(date) => (startValue ? date.isBefore(startValue, 'day') : false)}
        />
      </div>
    );
  }

  return (
    <DatePicker.RangePicker
      value={value ?? undefined}
      onChange={(dates, dateStrings) =>
        onChange?.(
          dates as RangeValue,
          dateStrings as [string, string]
        )
      }
      allowClear={allowClear}
      format={format}
      style={style}
    />
  );
}
