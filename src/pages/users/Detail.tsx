import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Button, Card, InputNumber, Space, Table, Typography, message } from 'antd';
import { usersApi } from '../../services/adminApi';
import { DetailPageShell, objectToDescriptionBlockItems } from '../../components/DetailPageShell';
import { DescriptionBlock } from '../../components/DescriptionBlock';
import { PreviewableImage } from '../../components/PreviewableImage';
import type { CampusDistanceRow, UserAddressWithCampusRows } from '../../types/userAddress';

const userLabelMap: Record<string, string> = {
  _id: '用户ID',
  openid: 'OpenID',
  phone: '手机号',
  nickname: '昵称',
  avatar: '头像',
  role: '角色',
  createdAt: '创建时间',
  updatedAt: '更新时间',
};

const addressLabelMap: Record<string, string> = {
  contact_name: '联系人',
  contact_phone: '联系电话',
  detail_address: '详细地址',
  remark: '备注',
  is_default: '默认地址',
  created_at: '创建时间',
  updated_at: '更新时间',
};

function mapUserItems(user: Record<string, unknown>): { key: string; value: ReactNode }[] {
  return objectToDescriptionBlockItems(user)
    .filter((item) => item.key !== 'addresses')
    .map((item) => {
      const label = userLabelMap[item.key] ?? item.key;
      if (item.key === 'avatar' && typeof item.value === 'string' && /^https?:\/\//.test(item.value)) {
        return { key: label, value: <PreviewableImage src={item.value} width={64} height={64} alt="" /> };
      }
      return {
        ...item,
        key: label,
      };
    });
}

function mapAddressItems(address: Record<string, unknown>): { key: string; value: ReactNode }[] {
  return objectToDescriptionBlockItems(address)
    .filter((item) => item.key in addressLabelMap)
    .map((item) => ({
      key: addressLabelMap[item.key] ?? item.key,
      value:
        item.key === 'is_default'
          ? (item.value === 'true' ? '是' : '否')
          : item.value,
    }));
}

function buildDistancePayload(
  address: UserAddressWithCampusRows,
  draft: Record<string, string | undefined>,
  initialDraft: Record<string, string>
): Array<{
  kindergarten_id: string;
  kindergarten_name: string;
  distance_km: number;
  calculated_at: Date;
}> {
  const rows = address.campus_distance_rows;
  const existing = Array.isArray(address.distance) ? address.distance : [];
  const existingByCampus = new Map(
    existing.map((d) => [String(d.kindergarten_id), d])
  );
  const out: Array<{
    kindergarten_id: string;
    kindergarten_name: string;
    distance_km: number;
    calculated_at: Date;
  }> = [];
  if (!rows || !rows.length) return out;

  for (const row of rows) {
    const key = String(row.kindergarten_id);
    const d = draft[key] ?? '';
    const init = initialDraft[key] ?? '';
    const ex = existingByCampus.get(key);
    if (d !== '' && Number.isFinite(Number(d)) && Number(d) >= 0) {
      const prevCal = ex?.calculated_at;
      out.push({
        kindergarten_id: key,
        kindergarten_name: row.kindergarten_name,
        distance_km: Number(d),
        calculated_at:
          prevCal != null ? new Date(prevCal as string | number | Date) : new Date(),
      });
    } else if (d === '' && init !== '') {
      continue;
    } else if (ex && ex.distance_km != null) {
      out.push({
        kindergarten_id: key,
        kindergarten_name: String(ex.kindergarten_name || row.kindergarten_name),
        distance_km: Number(ex.distance_km),
        calculated_at: new Date(ex.calculated_at as string | number | Date),
      });
    }
  }
  return out;
}

function AddressCampusDistances({
  userId,
  address,
}: {
  userId: string;
  address: UserAddressWithCampusRows;
}) {
  const addressId = String(address.id ?? '');
  const rows = address.campus_distance_rows ?? [];
  const queryClient = useQueryClient();

  const initialDraft = useMemo(() => {
    const d: Record<string, string> = {};
    for (const r of rows) {
      const km = r.distance_km;
      d[String(r.kindergarten_id)] =
        km != null && Number.isFinite(Number(km)) ? String(km) : '';
    }
    return d;
  }, [rows]);

  const [draft, setDraft] = useState<Record<string, string>>(initialDraft);

  useEffect(() => {
    setDraft(initialDraft);
  }, [initialDraft]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const distance = buildDistancePayload(address, draft, initialDraft);
      return usersApi.editUser({
        user_id: userId,
        address_updates: [{ id: addressId, distance }],
      });
    },
    onSuccess: () => {
      message.success('距离已保存');
      queryClient.invalidateQueries({ queryKey: ['users', 'detail', userId] });
    },
    onError: (e: Error) => message.error(e.message || '保存失败'),
  });

  if (!rows.length) return null;

  return (
    <Card size="small" title="到各园区距离（km）" style={{ marginTop: 8 }}>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 8, fontSize: 12 }}>
        无记录时不填默认值；仅填写需保存的园区距离。
      </Typography.Paragraph>
      <Table<CampusDistanceRow & { key: string }>
        size="small"
        pagination={false}
        rowKey={(r) => r.kindergarten_id}
        dataSource={rows.map((r) => ({ ...r, key: r.kindergarten_id }))}
        columns={[
          { title: '园区', dataIndex: 'kindergarten_name', width: '40%' },
          {
            title: '距离 (km)',
            render: (_, r) => (
              <InputNumber
                min={0}
                step={0.001}
                style={{ width: '100%' }}
                placeholder="未设置"
                value={
                  draft[String(r.kindergarten_id)] === ''
                    ? null
                    : Number(draft[String(r.kindergarten_id)])
                }
                onChange={(v) =>
                  setDraft((prev) => ({
                    ...prev,
                    [String(r.kindergarten_id)]:
                      v == null || Number.isNaN(Number(v)) ? '' : String(v),
                  }))
                }
              />
            ),
          },
        ]}
      />
      <Space style={{ marginTop: 8 }}>
        <Button type="primary" size="small" loading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
          保存该地址距离
        </Button>
      </Space>
    </Card>
  );
}

export default function UsersDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error } = useQuery({
    queryKey: ['users', 'detail', id],
    queryFn: () => usersApi.getDetail({ user_id: id! }),
    enabled: !!id,
  });

  return (
    <DetailPageShell
      title="用户详情（C 端）"
      backPath="/users"
      backLabel="用户列表"
      loading={isLoading}
      error={error instanceof Error ? error : null}
    >
      {data?.user ? (
        <>
          <DescriptionBlock title="用户" items={mapUserItems(data.user as Record<string, unknown>)} column={1} />
          {Array.isArray((data.user as Record<string, unknown>).addresses)
            ? ((data.user as Record<string, unknown>).addresses as UserAddressWithCampusRows[])
                .filter((address) => address && typeof address === 'object')
                .map((address, index) => (
                  <div key={String(address.id ?? index)} style={{ marginTop: 12 }}>
                    <DescriptionBlock
                      title={`地址 ${index + 1}`}
                      items={mapAddressItems(address as Record<string, unknown>)}
                      column={1}
                    />
                    {id ? (
                      <AddressCampusDistances userId={id} address={address} />
                    ) : null}
                  </div>
                ))
            : null}
        </>
      ) : null}
    </DetailPageShell>
  );
}
