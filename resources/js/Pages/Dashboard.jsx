// resources/js/Pages/Dashboard.jsx

import { usePage } from '@inertiajs/react';
import Manager from './Dashboard/Manager';
import EmployeeDashboard from './Dashboard/Employee';
import RH from './Dashboard/Rh';

export default function Dashboard() {
  const { auth } = usePage().props;
  const user = auth?.user;
  const role = user?.role;

  const renderContent = () => {
    switch (role) {
      case 'manager':
        return <Manager user={user} />;
      case 'RH':
        return <RH user={user} />;
      case 'employee':
        return <EmployeeDashboard user={user} />;
      default:
        return <div className="text-red-600">Unknown role: {role}</div>;
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Welcome, {user.name}</h1>
      {renderContent()}
    </div>
  );
}
