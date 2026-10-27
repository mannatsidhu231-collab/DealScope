import React from 'react';
import clsx from 'clsx';

interface BadgeProps {
  severity?: string;
  status?: string;
  children: React.ReactNode;
  className?: string;
}

export const SeverityBadge: React.FC<BadgeProps> = ({ severity, children, className }) => {
  const cls = clsx('badge', {
    'badge-critical': severity === 'critical',
    'badge-high': severity === 'high',
    'badge-medium': severity === 'medium',
    'badge-low': severity === 'low',
  }, className);
  return <span className={cls}>{children}</span>;
};

export const StatusBadge: React.FC<BadgeProps> = ({ status, children, className }) => {
  const cls = clsx('badge', {
    'badge-open': status === 'open',
    'badge-investigating': status === 'investigating',
    'badge-resolved': status === 'resolved',
    'badge-dismissed': status === 'dismissed',
    'badge-neutral': status === 'accepted' || status === 'closed',
    'badge-info': status === 'active',
    'badge-high': status === 'on_hold',
  }, className);
  return <span className={cls}>{children}</span>;
};

export const DealStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const labels: Record<string, string> = {
    active: 'Active', on_hold: 'On Hold', completed: 'Completed',
    terminated: 'Terminated', archived: 'Archived',
  };
  const clsMap: Record<string, string> = {
    active: 'badge-info', on_hold: 'badge-medium', completed: 'badge-neutral',
    terminated: 'badge-high', archived: 'badge-neutral',
  };
  return <span className={`badge ${clsMap[status] ?? 'badge-neutral'}`}>{labels[status] ?? status}</span>;
};
