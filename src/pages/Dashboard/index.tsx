import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Spin } from 'antd';
import { useAuth } from '../../providers/AuthProvider';

export default function DashboardOverview() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.role?.name === 'Seller') {
      navigate('/my-dashboard', { replace: true });
    }
  }, [user, navigate]);

  if (user?.role?.name === 'Seller') {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><Spin /></div>;
  }

  return (
    <div>
      <h2 style={{ marginBottom: 4 }}>Chào mừng trở lại 👋</h2>
      <p style={{ color: '#888' }}>Hệ thống quản trị Hà Tĩnh Travel — {user?.role?.name}</p>
    </div>
  );
}
