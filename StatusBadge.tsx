
import React from 'react';
import { PVStatus } from '../types';

interface StatusBadgeProps {
  status: PVStatus;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const styles = {
    [PVStatus.DRAFT]: 'bg-slate-100 text-slate-700',
    [PVStatus.SIGNED]: 'bg-blue-100 text-blue-700',
    [PVStatus.FINAL]: 'bg-green-100 text-green-700',
    [PVStatus.ARCHIVED]: 'bg-amber-100 text-amber-700',
  };

  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider ${styles[status]}`}>
      {status}
    </span>
  );
};

export default StatusBadge;
