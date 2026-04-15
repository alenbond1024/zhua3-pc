import { Link } from 'react-router-dom';
import { Tooltip, Button } from 'antd';
import { CopyOutlined } from '@ant-design/icons';
import { message } from 'antd';
import { dogSnapshotImageUrl, orderSnapshotPetImageUrl } from '../utils/orderSnapshotImage';

const COL_WIDTH = 160;

export const TABLE_COL_WIDTH = COL_WIDTH;

/** 表格内 ID 类单元格：固定宽度、省略号、hover 显示全文、右侧复制图标 */
export function TableIdCell({ value }: { value?: unknown }) {
  const str = value != null ? String(value) : '';

  const copy = () => {
    if (!str) return;
    navigator.clipboard.writeText(str).then(
      () => message.success('已复制'),
      () => message.error('复制失败'),
    );
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', width: '100%', maxWidth: COL_WIDTH, gap: 4 }}>
      <Tooltip title={str}>
        <span
          style={{
            flex: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {str || '—'}
        </span>
      </Tooltip>
      {str ? (
        <Button
          type="text"
          size="small"
          icon={<CopyOutlined />}
          onClick={(e) => {
            e.stopPropagation();
            copy();
          }}
          style={{ flexShrink: 0 }}
        />
      ) : null}
    </div>
  );
}

const linkColorStyle = { color: 'var(--ant-color-link, #1677ff)' } as const;

/** 通用：ID 使用主题链接色跳转详情 + 复制（与 OrderIdLinkCell 一致，显式链接色） */
export function DetailIdLinkCell({ value, to }: { value?: unknown; to: string }) {
  const str = value != null ? String(value) : '';
  const copy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!str) return;
    navigator.clipboard.writeText(str).then(
      () => message.success('已复制'),
      () => message.error('复制失败'),
    );
  };
  return (
    <div style={{ display: 'flex', alignItems: 'center', width: '100%', maxWidth: COL_WIDTH, gap: 4 }}>
      <Tooltip title={str}>
        <Link
          to={to}
          style={{
            ...linkColorStyle,
            flex: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            display: 'block',
          }}
        >
          {str || '—'}
        </Link>
      </Tooltip>
      {str ? (
        <Button type="text" size="small" icon={<CopyOutlined />} onClick={copy} style={{ flexShrink: 0 }} />
      ) : null}
    </div>
  );
}

/** 订单 ID 超链接到详情 + 复制按钮，用于列表「订单ID」列 */
export function OrderIdLinkCell({ value, detailPath }: { value?: unknown; detailPath: string }) {
  return <DetailIdLinkCell value={value} to={detailPath} />;
}

/** snapshot 中 icon、title 或 dog_info（name、main_image），用于列表「狗狗信息」列 */
export function DogInfoCell({ snapshot }: { snapshot?: Record<string, unknown> | null }) {
  const dogInfo = snapshot?.dog_info as Record<string, unknown> | undefined;
  const title = (dogInfo?.name as string | undefined) ?? (snapshot?.title as string | undefined);
  const name = title ?? '';
  const imageUrl = orderSnapshotPetImageUrl(snapshot ?? undefined);
  if (!name && !imageUrl) return <>—</>;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span
        style={{
          display: 'block',
          width: 24,
          height: 24,
          borderRadius: '50%',
          overflow: 'hidden',
          flexShrink: 0,
          background: 'var(--ant-color-fill-quaternary, #f0f0f0)',
        }}
      >
        {imageUrl ? (
          <img src={imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <span style={{ display: 'block', width: '100%', height: '100%', lineHeight: '24px', textAlign: 'center', fontSize: 10 }}>狗</span>
        )}
      </span>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name || '—'}</span>
    </div>
  );
}

/** 接送日历等接口的 dog_snapshot：头像、名称、品种、体重 */
export function DogSnapshotCell({ snapshot }: { snapshot?: Record<string, unknown> | null }) {
  if (!snapshot || typeof snapshot !== 'object') return <>—</>;
  const name = snapshot.name as string | undefined;
  const imageUrl = dogSnapshotImageUrl(snapshot) || undefined;
  const breed = snapshot.breed as string | undefined;
  const weight = snapshot.current_weight as number | undefined;
  if (!name && !imageUrl) return <>—</>;
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, minWidth: 0, maxWidth: 200 }}>
      <span
        style={{
          display: 'block',
          width: 28,
          height: 28,
          borderRadius: '50%',
          overflow: 'hidden',
          flexShrink: 0,
          background: 'var(--ant-color-fill-quaternary, #f0f0f0)',
        }}
      >
        {imageUrl ? (
          <img src={imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <span style={{ display: 'block', width: '100%', height: '100%', lineHeight: '28px', textAlign: 'center', fontSize: 10 }}>狗</span>
        )}
      </span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }}>{name || '—'}</div>
        {breed != null && String(breed).trim() !== '' ? (
          <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{breed}</div>
        ) : null}
        {weight != null && !Number.isNaN(Number(weight)) ? (
          <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>体重 {weight} kg</div>
        ) : null}
      </div>
    </div>
  );
}
