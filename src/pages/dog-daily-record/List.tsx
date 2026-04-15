import { Children, isValidElement, useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckOutlined } from '@ant-design/icons';
import { Button, Form, Input, Space, DatePicker } from 'antd';
import dayjs from 'dayjs';
import type { ColumnsType } from 'antd/es/table';
import { ListPageShell } from '../../components/ListPageShell';
import { FilterBar } from '../../components/FilterBar';
import { dogDailyRecordService } from '../../services/dogDailyRecordService';
import EditDrawer from './EditDrawer';

const CHECKBOX_SIZE = 18;
const SUCCESS = 'var(--ant-color-success, #52c41a)';
const BORDER_SUBTLE = 'var(--ant-color-border-secondary, #d9d9d9)';

/** 列表/卡片共用：未完成空方框，已完成绿色对勾 */
function ModuleCheckCell({ done }: { done: boolean }) {
  return (
    <span
      role="img"
      aria-label={done ? '已完成' : '未完成'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: CHECKBOX_SIZE,
        height: CHECKBOX_SIZE,
        flexShrink: 0,
        borderRadius: 4,
        border: done ? `1px solid ${SUCCESS}` : `1px solid ${BORDER_SUBTLE}`,
        background: done ? 'rgba(82, 196, 26, 0.06)' : 'transparent',
        color: SUCCESS,
        lineHeight: 1,
      }}
    >
      {done ? <CheckOutlined style={{ fontSize: 12 }} /> : null}
    </span>
  );
}

function ModuleCheckWithLabel({
  label,
  done,
  checkFirst = false,
}: {
  label: string;
  done: boolean;
  /** 移动端：勾在文案前，类似「✅早饭」 */
  checkFirst?: boolean;
}) {
  const text = (
    <span
      style={{
        fontSize: 13,
        minWidth: 0,
        flex: '1 1 auto',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  );
  const check = <ModuleCheckCell done={done} />;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, maxWidth: '100%', minWidth: 0 }}>
      {checkFirst ? (
        <>
          {check}
          {text}
        </>
      ) : (
        <>
          {text}
          {check}
        </>
      )}
    </span>
  );
}

const MOBILE_MODULE_ITEM_WIDTH = 90;

/** 移动端卡片：每项固定宽度，超出自动换行 */
function MobileModuleFixedWidthWrap({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 10px' }}>
      {items.map((child, i) => (
        <div
          key={isValidElement(child) ? (child.key ?? `cell-${i}`) : `cell-${i}`}
          style={{ width: MOBILE_MODULE_ITEM_WIDTH, flex: '0 0 auto', minWidth: 0 }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}

export default function DogDailyRecordList() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [dogNameKeyword, setDogNameKeyword] = useState<string>();
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [viewing, setViewing] = useState<Record<string, unknown> | null>(null);
  const [searchTrigger, setSearchTrigger] = useState(0);

  const { data, isLoading, error } = useQuery({
    queryKey: ['dog-daily-record', date, dogNameKeyword, page, pageSize, searchTrigger],
    queryFn: () => dogDailyRecordService.getList({ date, dogNameKeyword, page, pageSize }),
  });

  const renderModuleStatus = (record: Record<string, unknown>, moduleName: string) => {
    const modules =
      (record.modules as Array<{ module_name?: string; checked?: boolean; module_type?: string }>) || [];
    const target = modules.find((m) => m?.module_type === 'default' && m?.module_name === moduleName);
    return <ModuleCheckCell done={!!target?.checked} />;
  };

  const columns: ColumnsType<Record<string, unknown>> = [
    {
      title: '狗狗',
      key: 'dog',
      width: 110,
      render: (_, r) => (
        <span
          title={String(r.dog_name || r.manual_dog_name || '—')}
          style={{
            display: 'inline-block',
            maxWidth: 96,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            verticalAlign: 'bottom',
          }}
        >
          {String(r.dog_name || r.manual_dog_name || '—')}
        </span>
      ),
    },
    {
      title: '犬种',
      key: 'dog_breed',
      width: 110,
      render: (_, r) => <span>{String(r.dog_breed || '—')}</span>,
    },
    { title: '早饭', key: 'breakfast', width: 100, render: (_, r) => renderModuleStatus(r, '早饭') },
    { title: '午饭', key: 'lunch', width: 100, render: (_, r) => renderModuleStatus(r, '午饭') },
    { title: '下午茶', key: 'tea', width: 100, render: (_, r) => renderModuleStatus(r, '下午茶') },
    { title: '晚饭', key: 'dinner', width: 100, render: (_, r) => renderModuleStatus(r, '晚饭') },
    {
      title: '自定义模块',
      key: 'customModules',
      width: 260,
      render: (_, r) => {
        const modules =
          (r.modules as Array<{ module_name?: string; checked?: boolean; module_type?: string }>) || [];
        const custom = modules.filter((m) => m?.module_type === 'custom');
        if (custom.length === 0) return <span style={{ color: 'var(--ant-color-text-quaternary, rgba(0,0,0,0.45))' }}>—</span>;
        return (
          <Space size={[8, 8]} wrap>
            {custom.map((m, idx) => (
              <ModuleCheckWithLabel
                key={`${m.module_name || 'custom'}-${idx}`}
                label={m.module_name || '未命名'}
                done={!!m.checked}
              />
            ))}
          </Space>
        );
      },
    },
  ];

  const renderMobileCard = (record: Record<string, unknown>, actions?: ReactNode) => {
    const modules =
      (record.modules as Array<{ module_name?: string; checked?: boolean; module_type?: string }>) || [];
    const defaults = {
      breakfast: modules.find((m) => m?.module_type === 'default' && m?.module_name === '早饭'),
      lunch: modules.find((m) => m?.module_type === 'default' && m?.module_name === '午饭'),
      tea: modules.find((m) => m?.module_type === 'default' && m?.module_name === '下午茶'),
      dinner: modules.find((m) => m?.module_type === 'default' && m?.module_name === '晚饭'),
    };
    const custom = modules.filter((m) => m?.module_type === 'custom');
    return (
      <div
        style={{
          border: '1px solid #d9d9d9',
          borderRadius: 10,
          padding: 12,
          background: '#fff',
          boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: 8 }}>
          {String(record.dog_name || record.manual_dog_name || '—')}
        </div>
        <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)', marginBottom: 8 }}>
          犬种：{String(record.dog_breed || '—')}
        </div>
        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 12, color: 'var(--ant-color-text-secondary)', marginBottom: 6 }}>默认模块</div>
          <MobileModuleFixedWidthWrap>
            <ModuleCheckWithLabel checkFirst label="早饭" done={!!defaults.breakfast?.checked} />
            <ModuleCheckWithLabel checkFirst label="午饭" done={!!defaults.lunch?.checked} />
            <ModuleCheckWithLabel checkFirst label="下午茶" done={!!defaults.tea?.checked} />
            <ModuleCheckWithLabel checkFirst label="晚饭" done={!!defaults.dinner?.checked} />
          </MobileModuleFixedWidthWrap>
        </div>
        <div style={{ marginTop: 2 }}>
          <div style={{ fontSize: 12, color: 'var(--ant-color-text-secondary)', marginBottom: 6 }}>自定义模块</div>
          {custom.length === 0 ? (
            <span style={{ fontSize: 13, color: 'var(--ant-color-text-quaternary)' }}>无</span>
          ) : (
            <MobileModuleFixedWidthWrap>
              {custom.map((m, idx) => (
                <ModuleCheckWithLabel
                  key={`${m.module_name || 'custom'}-${idx}`}
                  checkFirst
                  label={m.module_name || '未命名'}
                  done={!!m.checked}
                />
              ))}
            </MobileModuleFixedWidthWrap>
          )}
        </div>
        {actions ? <div style={{ marginTop: 10, borderTop: '1px solid #f0f0f0', paddingTop: 8 }}>{actions}</div> : null}
      </div>
    );
  };

  return (
    <>
      <ListPageShell
        title="狗狗每日记录"
        loading={isLoading}
        error={error instanceof Error ? error : null}
        data={data}
        page={page}
        pageSize={pageSize}
        onPageChange={(p, ps) => {
          setPage(p);
          setPageSize(ps ?? 20);
        }}
        columns={columns}
        actionColumnWidth={120}
        renderActions={(record) => (
          <Space size="small">
            <Button
              type="link"
              size="small"
              onClick={() => setEditing(record)}
              style={{ padding: 0 }}
            >
              编辑
            </Button>
            <Button type="link" size="small" onClick={() => setViewing(record)} style={{ padding: 0 }}>
              查看
            </Button>
          </Space>
        )}
        extraFilters={
          <FilterBar
            initialValues={{ date: dayjs(date), dogNameKeyword: dogNameKeyword ?? '' }}
            resetValues={{ date: dayjs(), dogNameKeyword: '' }}
            loading={isLoading}
            onSearch={(values) => {
              setDate((values.date as dayjs.Dayjs).format('YYYY-MM-DD'));
              setDogNameKeyword((values.dogNameKeyword as string) || undefined);
              setPage(1);
              setSearchTrigger((v) => v + 1);
            }}
            onReset={() => {
              setDate(dayjs().format('YYYY-MM-DD'));
              setDogNameKeyword(undefined);
              setPage(1);
              setSearchTrigger((v) => v + 1);
            }}
          >
            <Form.Item name="date" label="日期">
              <DatePicker allowClear={false} />
            </Form.Item>
            <Form.Item name="dogNameKeyword" label="狗狗名">
              <Input allowClear placeholder="支持模糊搜索" />
            </Form.Item>
          </FilterBar>
        }
        headerActions={<Space />}
        renderMobileCard={renderMobileCard}
      />
      <EditDrawer open={!!viewing} record={viewing} mode="view" onClose={() => setViewing(null)} />
      <EditDrawer open={!!editing} record={editing} mode="edit" onClose={() => setEditing(null)} />
    </>
  );
}

