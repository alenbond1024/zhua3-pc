import { Link } from 'react-router-dom';
import { Alert, Button, Card, Spin, Typography } from 'antd';
import dayjs from 'dayjs';

const { Text } = Typography;

const DEFAULT_COLUMN_WIDTH = 136;
const DEFAULT_ROW_HEIGHT = 280;

export interface HorizontalCalendarItemContext {
  date: string;
  isFirstDayOfRange?: boolean;
  isContinuation?: boolean;
  /** 多天连续时用于色块，由 getBlockColor 提供 */
  blockColor?: string;
}

export interface HorizontalCalendarProps<T = Record<string, unknown>> {
  dates: string[];
  byDate: Record<string, T[]>;
  /** (item, context) 当多天连续时，仅首日 isFirstDayOfRange=true，后续天 isContinuation=true；blockColor 为同一预约的色块颜色 */
  renderItem: (item: T, context: HorizontalCalendarItemContext) => React.ReactNode;
  getDetailPath?: (item: T) => string | undefined;
  /** 为每个预约生成一致亮色（多天连续同色），用首日等做种子 */
  getBlockColor?: (item: T) => string;
  /**
   * 点击整条预约卡片（无 getDetailPath 时生效；与 getDetailPath 同时存在时仍以 Link 导航为准）
   */
  onItemClick?: (item: T, context: HorizontalCalendarItemContext) => void;
  /** 每列最小宽度（px），默认 136；列数随容器宽度自适应 */
  columnWidth?: number;
  /** 每行高度（px），默认 280，列内超出可滚动 */
  rowHeight?: number;
  /** 卡片 body 样式覆盖，如 { padding: 0 } 做纯色块 */
  cardBodyStyle?: React.CSSProperties;
  loading?: boolean;
  error?: Error | null;
  emptyText?: string;
  /** 无数据时点击单元格（如新增某日规则）；与 emptyText 同时展示 */
  onEmptyCellClick?: (date: string) => void;
  /** 返回 false 时空单元格不可点，展示 `nonInteractiveEmptyText` */
  canInteractEmptyCell?: (date: string) => boolean;
  /** 空单元格不可点时的提示，默认「仅可维护今日及以后」 */
  nonInteractiveEmptyText?: string;
  /** 返回 false 时该项不响应 onItemClick（仍渲染内容） */
  canInteractItem?: (item: T, context: HorizontalCalendarItemContext) => boolean;
  /**
   * 为 true 时不触发 onItemClick（用于 Popconfirm 关闭后的穿透 click 等）
   */
  shouldSuppressItemClick?: () => boolean;
  /**
   * 列头日期右侧常驻「编辑」等操作；提供后空单元格内不再展示 emptyText 链接，避免有数据后入口消失
   */
  onDateHeaderEdit?: (dateStr: string) => void;
  /** 列头编辑按钮文案，默认「编辑」 */
  dateHeaderEditText?: string;
  /** 列头编辑是否可点；返回 false 时按钮禁用（仍展示） */
  isDateHeaderEditEnabled?: (dateStr: string) => boolean;
}

export function HorizontalCalendar<T extends Record<string, unknown>>({
  dates,
  byDate,
  renderItem,
  getDetailPath,
  getBlockColor,
  onItemClick,
  columnWidth = DEFAULT_COLUMN_WIDTH,
  rowHeight = DEFAULT_ROW_HEIGHT,
  cardBodyStyle,
  loading = false,
  error = null,
  emptyText = '暂无订单',
  onEmptyCellClick,
  canInteractEmptyCell,
  nonInteractiveEmptyText = '仅可维护今日及以后',
  canInteractItem,
  shouldSuppressItemClick,
  onDateHeaderEdit,
  dateHeaderEditText = '编辑',
  isDateHeaderEditEnabled,
}: HorizontalCalendarProps<T>) {
  if (error) {
    return <Alert type="error" message="加载失败" description={error.message} showIcon />;
  }

  if (loading) {
    return <Spin size="large" style={{ display: 'block', margin: '48px auto' }} />;
  }

  const effectiveColumnWidth = dates.length <= 2 ? Math.max(columnWidth, 280) : columnWidth;
  const relaxRowHeight = dates.length <= 3;
  const gridTemplateColumns =
    dates.length <= 2
      ? `repeat(${Math.max(dates.length, 1)}, minmax(${effectiveColumnWidth}px, 1fr))`
      : `repeat(auto-fit, minmax(${effectiveColumnWidth}px, 1fr))`;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns,
        gridAutoRows: relaxRowHeight ? 'auto' : rowHeight,
      }}
    >
      {dates.map((dateStr) => {
        const items = byDate[dateStr] ?? [];
        const label = dayjs(dateStr).format('M月D日');

        return (
          <div
            key={dateStr}
            style={{
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              borderRight: '1px solid #f0f0f0',
              borderBottom: '1px solid #f0f0f0',
              minWidth: 0,
            }}
          >
            <div
              style={{
                flex: '0 0 auto',
                padding: '8px 6px',
                fontWeight: 600,
                borderBottom: '1px solid #f0f0f0',
                background: '#fafafa',
                fontSize: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                minWidth: 0,
              }}
            >
              <Text strong style={{ minWidth: 0, flex: 1 }}>
                {label}
              </Text>
              {onDateHeaderEdit ? (
                <Button
                  type="link"
                  size="small"
                  disabled={isDateHeaderEditEnabled ? !isDateHeaderEditEnabled(dateStr) : false}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDateHeaderEdit(dateStr);
                  }}
                  style={{ padding: '0 4px', height: 'auto', fontSize: 12, flexShrink: 0 }}
                >
                  {dateHeaderEditText}
                </Button>
              ) : null}
            </div>
            <div
              style={{
                flex: 1,
                minHeight: relaxRowHeight ? 'auto' : 0,
                overflowY: relaxRowHeight ? 'visible' : 'auto',
                padding: '6px 4px',
                wordBreak: 'break-all',
              }}
            >
              {items.length === 0 ? (
                onDateHeaderEdit ? (
                  !(canInteractEmptyCell?.(dateStr) ?? true) ? (
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      {nonInteractiveEmptyText}
                    </Text>
                  ) : (
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      暂无日历
                    </Text>
                  )
                ) : onEmptyCellClick &&
                  (canInteractEmptyCell?.(dateStr) ?? true) ? (
                  <Button
                    type="link"
                    size="small"
                    onClick={() => onEmptyCellClick(dateStr)}
                    style={{ padding: 0, height: 'auto', fontSize: 11, whiteSpace: 'normal', textAlign: 'left' }}
                  >
                    {emptyText}
                  </Button>
                ) : onEmptyCellClick ? (
                  <Text type="secondary" style={{ fontSize: 11 }}>
                    {nonInteractiveEmptyText}
                  </Text>
                ) : (
                  <Text type="secondary" style={{ fontSize: 11 }}>
                    {emptyText}
                  </Text>
                )
              ) : (
                items.map((item, idx) => {
                  const key = (item._id ?? idx) as string;
                  const datesInRange = (item.dates_in_range as string[] | undefined) ?? [];
                  const isFirstDay = datesInRange.length > 0 && dateStr === datesInRange[0];
                  const isContinuation = datesInRange.length > 1 && datesInRange.includes(dateStr) && !isFirstDay;
                  const blockColor = getBlockColor?.(item);
                  const context: HorizontalCalendarItemContext = {
                    date: dateStr,
                    isFirstDayOfRange: isFirstDay,
                    isContinuation,
                    blockColor,
                  };
                  const content = renderItem(item, context);
                  const path = getDetailPath?.(item);
                  const itemClickable =
                    !path &&
                    onItemClick &&
                    (canInteractItem?.(item, context) ?? true);
                  const handleCardClick = itemClickable
                    ? () => {
                        if (shouldSuppressItemClick?.()) return;
                        onItemClick!(item, context);
                      }
                    : undefined;

                  const cardBody = cardBodyStyle ?? { padding: '6px 8px' };
                  const isCompact = cardBodyStyle !== undefined;
                  const cardStyle = isCompact
                    ? { marginBottom: path || handleCardClick ? 0 : 6, border: 'none', background: 'transparent' }
                    : { marginBottom: path || handleCardClick ? 0 : 6 };
                  if (path) {
                    return (
                      <Link
                        key={`${key}-${dateStr}`}
                        to={path}
                        style={{ display: 'block', textDecoration: 'none', color: 'inherit', marginBottom: 6 }}
                      >
                        <Card size="small" style={cardStyle} bodyStyle={cardBody}>
                          {content}
                        </Card>
                      </Link>
                    );
                  }
                  const card = (
                    <Card size="small" style={cardStyle} bodyStyle={cardBody}>
                      {content}
                    </Card>
                  );
                  if (handleCardClick) {
                    return (
                      <div
                        key={`${key}-${dateStr}`}
                        role="button"
                        tabIndex={0}
                        onClick={handleCardClick}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleCardClick();
                          }
                        }}
                        style={{ marginBottom: 6, cursor: 'pointer' }}
                      >
                        {card}
                      </div>
                    );
                  }
                  return (
                    <Card key={`${key}-${dateStr}`} size="small" style={cardStyle} bodyStyle={cardBody}>
                      {content}
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
