import type { ReactNode } from 'react';
import { Tag } from 'antd';
import { CheckCircleOutlined, ClockCircleOutlined, CloseCircleOutlined, StopOutlined } from '@ant-design/icons';
import { BOOKING_STATUS, SERVICE_KINDS } from '../utils/phase7';

const STATUS_ICONS: Record<string, ReactNode> = {
  pending: <ClockCircleOutlined />,
  confirmed: <CheckCircleOutlined />,
  completed: <CheckCircleOutlined />,
  rejected: <CloseCircleOutlined />,
  cancelled: <StopOutlined />,
};

export function KindTag({ kind }: { kind: string }) {
  const k = SERVICE_KINDS[kind] || SERVICE_KINDS.essential;
  return (
    <Tag color={k.color}>
      {k.icon} {k.label}
    </Tag>
  );
}

export function BookingStatusTag({ status }: { status: string }) {
  const key = BOOKING_STATUS[status] ? status : 'pending';
  const s = BOOKING_STATUS[key];
  return (
    <Tag color={s.color} icon={STATUS_ICONS[key]}>
      {s.label}
    </Tag>
  );
}
