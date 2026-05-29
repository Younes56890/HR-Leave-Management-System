import React, { useEffect, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import toast from 'react-hot-toast';

export default function Rh({ requests, users, leaveBalances, analytics }) {
  const { flash } = usePage().props;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [dateRange, setDateRange] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedRequests, setSelectedRequests] = useState([]);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [activeSettingsTab, setActiveSettingsTab] = useState('policies');
  const [viewMode, setViewMode] = useState('grid');
  
  // Employee Management States
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [employeeDepartmentFilter, setEmployeeDepartmentFilter] = useState('all');
  const [employeeStatusFilter, setEmployeeStatusFilter] = useState('all');
  const [editingEmployee, setEditingEmployee] = useState(null);


  // Analytics States
  const [analyticsTimeframe, setAnalyticsTimeframe] = useState('month');
  const [analyticsDepartment, setAnalyticsDepartment] = useState('all');
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [realTimeMetrics, setRealTimeMetrics] = useState(null);

  // Settings States
  const [leaveQuotas, setLeaveQuotas] = useState({
    paid: 25,
    sick: 10,
    unpaid: 5
  });
  const [emailSettings, setEmailSettings] = useState({
    autoNotifications: true,
    managerReminders: true,
    weeklyReports: false,
    monthlyReports: true
  });
  const [hrPolicies, setHrPolicies] = useState({
    maxConsecutiveDays: 15,
    minAdvanceNotice: 14,
    maxTeamAbsence: 30,
    autoApprovalLimit: 3
  });

  useEffect(() => {
    if (flash?.success) toast.success(flash.success);
    if (flash?.error) toast.error(flash.error);
  }, [flash]);

  // Effect to update filtered employees when filters change
  useEffect(() => {
    const filtered = getFilteredEmployees();
    setFilteredEmployees(filtered);
  }, [users, employeeSearch, employeeDepartmentFilter, employeeStatusFilter]);

  // Effect to update analytics when data or filters change
  useEffect(() => {
    const analytics = getAnalyticsData();
    const metrics = calculateRealTimeMetrics();
    setAnalyticsData(analytics);
    setRealTimeMetrics(metrics);
  }, [requests, users, analyticsTimeframe, analyticsDepartment]);

  // ========================================
  // EMPLOYEE MANAGEMENT FUNCTIONS
  // ========================================

  // Employee Creation Function
  
  // Employee Update Function
  const handleUpdateEmployee = (employee) => {
    if (!employee.name || !employee.email) {
      toast.error('Nom et email sont obligatoires');
      return;
    }

    // Check for duplicate email (excluding current employee)
    if (checkDuplicateEmail(employee.email, employee.id)) {
      toast.error('Cet email existe déjà');
      return;
    }

    router.patch(`/rh/employees/${employee.id}`, employee, {
      preserveScroll: true,
      onSuccess: () => {
        toast.success('Employé mis à jour avec succès!');
        setEditingEmployee(null);
      },
      onError: (errors) => {
        console.log('Employee update errors:', errors);
        Object.keys(errors).forEach(key => {
          toast.error(`${key}: ${errors[key]}`);
        });
      }
    });
  };

  // Employee Deletion Function
  const handleDeleteEmployee = (id) => {
    const employee = users.find(u => u.id === id);
    
    if (!employee) {
      toast.error('Employé introuvable');
      return;
    }

    // Check if employee has pending requests
    const hasPendingRequests = requests.some(r => r.user_id === id && r.status === 'pending');
    
    if (hasPendingRequests) {
      if (!confirm('Cet employé a des demandes en attente. Continuer la suppression?')) {
        return;
      }
    }

    if (confirm(`Êtes-vous sûr de vouloir supprimer ${employee.name}? Cette action est irréversible.`)) {
      router.delete(`/rh/employees/${id}`, {
        preserveScroll: true,
        onSuccess: () => {
          toast.success('Employé supprimé avec succès');
          setSelectedEmployees(selectedEmployees.filter(empId => empId !== id));
        },
        onError: (error) => {
          console.log('Employee deletion error:', error);
          toast.error('Erreur lors de la suppression');
        }
      });
    }
  };

  // Bulk Employee Actions Function
  const handleBulkEmployeeAction = (action) => {
    if (selectedEmployees.length === 0) {
      toast.error('Veuillez sélectionner au moins un employé');
      return;
    }

    const actionMap = {
      'activate': 'activer',
      'deactivate': 'désactiver',
      'delete': 'supprimer',
      'promote': 'promouvoir',
      'export': 'exporter'
    };

    const actionText = actionMap[action] || action;
    const confirmMessage = `Êtes-vous sûr de vouloir ${actionText} ${selectedEmployees.length} employé(s)?`;
    
    if (action === 'delete') {
      const hasManagersSelected = selectedEmployees.some(id => {
        const emp = users.find(u => u.id === id);
        return emp && emp.role === 'manager';
      });
      
      if (hasManagersSelected) {
        if (!confirm('Attention: Vous allez supprimer des managers. Cela peut affecter la hiérarchie. Continuer?')) {
          return;
        }
      }
    }

    if (confirm(confirmMessage)) {
      router.post('/rh/bulk-employees', {
        action: action,
        employee_ids: selectedEmployees
      }, {
        preserveScroll: true,
        onSuccess: () => {
          toast.success(`Action "${actionText}" appliquée à ${selectedEmployees.length} employé(s)`);
          setSelectedEmployees([]);
        },
        onError: (error) => {
          console.log('Bulk action error:', error);
          toast.error('Erreur lors de l\'action groupée');
        }
      });
    }
  };

  // Employee Statistics Calculation
  const getEmployeeStats = () => {
    if (!users || users.length === 0) {
      return {
        total: 0,
        active: 0,
        inactive: 0,
        managers: 0,
        employees: 0,
        byDepartment: { IT: 0, RH: 0, VENTES: 0 },
        recentHires: 0,
        avgTenure: 0
      };
    }

    const activeEmployees = users.filter(u => u.status === 'active').length;
    const inactiveEmployees = users.filter(u => u.status === 'inactive').length;
    const managerCount = users.filter(u => u.role === 'manager').length;
    const rhCount = users.filter(u => u.role === 'rh').length;
    
    // Department breakdown
    const byDepartment = {
      IT: users.filter(u => u.departement === 'IT').length,
      RH: users.filter(u => u.departement === 'RH').length,
      VENTES: users.filter(u => u.departement === 'VENTES').length
    };

    // Recent hires (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentHires = users.filter(u => {
      if (!u.hire_date) return false;
      return new Date(u.hire_date) >= thirtyDaysAgo;
    }).length;

    // Average tenure calculation
    const currentDate = new Date();
    const totalTenure = users.reduce((sum, user) => {
      if (!user.hire_date) return sum;
      const hireDate = new Date(user.hire_date);
      const tenure = (currentDate - hireDate) / (1000 * 60 * 60 * 24 * 365); // years
      return sum + tenure;
    }, 0);
    
    const avgTenure = users.length > 0 ? (totalTenure / users.length) : 0;
    
    return {
      total: users.length,
      active: activeEmployees,
      inactive: inactiveEmployees,
      managers: managerCount,
      employees: users.length - managerCount - rhCount,
      rh: rhCount,
      byDepartment,
      recentHires,
      avgTenure: Math.round(avgTenure * 10) / 10
    };
  };

  // Employee Search and Filter Function
  const getFilteredEmployees = () => {
    if (!users) return [];

    return users.filter(employee => {
      const matchesSearch = employee.name.toLowerCase().includes(employeeSearch.toLowerCase()) ||
                           employee.email.toLowerCase().includes(employeeSearch.toLowerCase()) ||
                           (employee.phone && employee.phone.includes(employeeSearch));
      
      const matchesDepartment = employeeDepartmentFilter === 'all' || 
                               employee.departement === employeeDepartmentFilter;
      
      const matchesStatus = employeeStatusFilter === 'all' || 
                           employee.status === employeeStatusFilter;
      
      return matchesSearch && matchesDepartment && matchesStatus;
    }).sort((a, b) => a.name.localeCompare(b.name));
  };

  // ========================================
  // ANALYTICS FUNCTIONS
  // ========================================

  // Main Analytics Data Calculator
  const getAnalyticsData = () => {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();
    
    // Monthly data for the current year
    const monthlyData = Array.from({length: 12}, (_, i) => {
      const monthRequests = requests.filter(r => {
        const date = new Date(r.created_at);
        return date.getFullYear() === currentYear && date.getMonth() === i;
      });
      
      return {
        month: new Date(currentYear, i, 1).toLocaleDateString('fr-FR', { month: 'short' }),
        monthNumber: i + 1,
        requests: monthRequests.length,
        approved: monthRequests.filter(r => r.status === 'approved').length,
        rejected: monthRequests.filter(r => r.status === 'rejected').length,
        pending: monthRequests.filter(r => r.status === 'pending').length,
        totalDays: monthRequests
          .filter(r => r.status === 'approved')
          .reduce((total, r) => total + calculateLeaveDays(r.start_date, r.end_date), 0)
      };
    });

    // Department analytics
    const departmentData = ['IT', 'RH', 'VENTES'].map(dept => {
      const deptRequests = requests.filter(r => r.user?.departement === dept);
      const deptEmployees = users?.filter(u => u.departement === dept).length || 0;
      
      return {
        department: dept,
        requests: deptRequests.length,
        employees: deptEmployees,
        approved: deptRequests.filter(r => r.status === 'approved').length,
        rejected: deptRequests.filter(r => r.status === 'rejected').length,
        pending: deptRequests.filter(r => r.status === 'pending').length,
        averagePerEmployee: deptEmployees > 0 ? Math.round((deptRequests.length / deptEmployees) * 10) / 10 : 0,
        approvalRate: deptRequests.length > 0 ? 
          Math.round((deptRequests.filter(r => r.status === 'approved').length / deptRequests.length) * 100) : 0
      };
    });

    // Leave type analytics
    const leaveTypeData = ['paid', 'sick', 'unpaid'].map(type => {
      const typeRequests = requests.filter(r => r.leave_type === type);
      return {
        type: type,
        count: typeRequests.length,
        approved: typeRequests.filter(r => r.status === 'approved').length,
        totalDays: typeRequests
          .filter(r => r.status === 'approved')
          .reduce((total, r) => total + calculateLeaveDays(r.start_date, r.end_date), 0)
      };
    });

    // Quarterly data
    const quarterlyData = Array.from({length: 4}, (_, i) => {
      const quarterStart = i * 3;
      const quarterEnd = quarterStart + 2;
      const quarterRequests = requests.filter(r => {
        const date = new Date(r.created_at);
        return date.getFullYear() === currentYear && 
               date.getMonth() >= quarterStart && 
               date.getMonth() <= quarterEnd;
      });
      
      return {
        quarter: `Q${i + 1}`,
        requests: quarterRequests.length,
        approved: quarterRequests.filter(r => r.status === 'approved').length,
        totalDays: quarterRequests
          .filter(r => r.status === 'approved')
          .reduce((total, r) => total + calculateLeaveDays(r.start_date, r.end_date), 0)
      };
    });

    // Trend analysis
    const thisMonthRequests = requests.filter(r => {
      const date = new Date(r.created_at);
      return date.getFullYear() === currentYear && date.getMonth() === currentMonth;
    }).length;

    const lastMonthRequests = requests.filter(r => {
      const date = new Date(r.created_at);
      const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      return date.getFullYear() === lastMonthYear && date.getMonth() === lastMonth;
    }).length;

    const growthRate = lastMonthRequests > 0 ? 
      Math.round(((thisMonthRequests - lastMonthRequests) / lastMonthRequests) * 100) : 0;

    return {
      monthlyData,
      departmentData,
      leaveTypeData,
      quarterlyData,
      trends: {
        growthRate,
        thisMonth: thisMonthRequests,
        lastMonth: lastMonthRequests
      }
    };
  };

  // Advanced Report Generation
  const generateAdvancedReport = (type) => {
    const analyticsData = getAnalyticsData();
    const employeeStats = getEmployeeStats();
    
    const reportData = {
      type: type,
      timeframe: analyticsTimeframe,
      department: analyticsDepartment,
      generatedAt: new Date().toISOString(),
      data: {
        analytics: analyticsData,
        employees: employeeStats,
        summary: getCompanyStats()
      }
    };

    router.post('/rh/analytics/generate', reportData, {
      preserveScroll: true,
      onSuccess: (response) => {
        toast.success(`Rapport ${type} généré avec succès!`);
        console.log('Report generated:', response);
        
        if (response.props?.downloadUrl) {
          window.open(response.props.downloadUrl, '_blank');
        }
      },
      onError: (error) => {
        console.log('Report generation error:', error);
        toast.error('Erreur lors de la génération du rapport');
      }
    });
  };

  // Analytics Export Function
  const exportAnalytics = (format) => {
    const analyticsData = getAnalyticsData();
    
    if (format === 'csv') {
      exportToCSV(analyticsData);
    } else if (format === 'pdf') {
      generatePDFReport(analyticsData);
    } else {
      const params = new URLSearchParams({
        format: format,
        timeframe: analyticsTimeframe,
        department: analyticsDepartment,
        timestamp: Date.now()
      });
      
      window.location.href = `/rh/analytics/export?${params.toString()}`;
      toast.info(`Export ${format.toUpperCase()} en cours...`);
    }
  };

  // CSV Export Helper
  const exportToCSV = (data) => {
    try {
      const csvContent = [
        ['Mois', 'Demandes', 'Approuvées', 'Rejetées', 'En attente', 'Total jours'].join(','),
        ...data.monthlyData.map(row => [
          row.month,
          row.requests,
          row.approved,
          row.rejected,
          row.pending,
          row.totalDays
        ].join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `analytics_${Date.now()}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('Export CSV terminé!');
    } catch (error) {
      console.error('CSV export error:', error);
      toast.error('Erreur lors de l\'export CSV');
    }
  };

  // Real-time Analytics Calculator
  const calculateRealTimeMetrics = () => {
    const { filteredRequests } = getFilteredAnalytics();
    
    const totalRequests = filteredRequests.length;
    const approvedRequests = filteredRequests.filter(r => r.status === 'approved').length;
    const rejectedRequests = filteredRequests.filter(r => r.status === 'rejected').length;
    const pendingRequests = filteredRequests.filter(r => r.status === 'pending').length;

    const processedRequests = filteredRequests.filter(r => 
      r.status === 'approved' || r.status === 'rejected'
    );

    const avgProcessingTime = processedRequests.length > 0 ? 
      processedRequests.reduce((sum, r) => {
        const created = new Date(r.created_at);
        const updated = new Date(r.updated_at || r.created_at);
        return sum + (updated - created) / (1000 * 60 * 60 * 24);
      }, 0) / processedRequests.length : 0;

    return {
      totalRequests,
      approvedRequests,
      rejectedRequests,
      pendingRequests,
      approvalRate: totalRequests > 0 ? Math.round((approvedRequests / totalRequests) * 100) : 0,
      avgProcessingTime: Math.round(avgProcessingTime * 10) / 10,
      pendingRatio: totalRequests > 0 ? Math.round((pendingRequests / totalRequests) * 100) : 0
    };
  };

  // Analytics Filtering Function
  const getFilteredAnalytics = () => {
    let filteredRequests = requests;
    let filteredUsers = users || [];

    if (analyticsDepartment !== 'all') {
      filteredRequests = requests.filter(r => r.user?.departement === analyticsDepartment);
      filteredUsers = filteredUsers.filter(u => u.departement === analyticsDepartment);
    }

    const now = new Date();
    let startDate = new Date();

    switch (analyticsTimeframe) {
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'quarter':
        startDate.setMonth(now.getMonth() - 3);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        startDate.setMonth(now.getMonth() - 1);
    }

    filteredRequests = filteredRequests.filter(r => new Date(r.created_at) >= startDate);

    return { filteredRequests, filteredUsers };
  };

  // ========================================
  // HELPER FUNCTIONS
  // ========================================

  // Check for duplicate email
  const checkDuplicateEmail = (email, excludeId = null) => {
    if (!users) return false;
    
    return users.some(user => 
      user.email.toLowerCase() === email.toLowerCase() && 
      user.id !== excludeId
    );
  };

  // Employee Status Toggle
  // Updated Employee Status Toggle
const toggleEmployeeStatus = (employeeId) => {
  const employee = users.find(u => u.id === employeeId);
  
  if (!employee) {
    toast.error('Employé introuvable');
    return;
  }

  const newStatus = employee.status === 'active' ? 'inactive' : 'active';
  const statusText = newStatus === 'active' ? 'activer' : 'désactiver';
  
  if (confirm(`Êtes-vous sûr de vouloir ${statusText} ${employee.name}?`)) {
    router.patch(`/rh/employees/${employeeId}/toggle-status`, {}, {
      preserveScroll: true,
      onSuccess: () => {
        const message = newStatus === 'active' ? 'Employé activé' : 'Employé désactivé';
        toast.success(message);
      },
      onError: (error) => {
        console.log('Status toggle error:', error);
        toast.error('Erreur lors du changement de statut');
      }
    });
  }
};

// Update your newEmployee state to remove fields that don't exist in DB
const [newEmployee, setNewEmployee] = useState({
  name: '',
  email: '',
  departement: 'IT',
  role: 'employee',
  phone: '',
  adresse: ''
});

// Updated handleCreateEmployee function
const handleCreateEmployee = (e) => {
  e.preventDefault();
  
  // Validation
  if (!newEmployee.name || !newEmployee.email) {
    toast.error('Nom et email sont obligatoires');
    return;
  }

  if (!newEmployee.email.includes('@')) {
    toast.error('Email invalide');
    return;
  }

  // Check for duplicate email
  if (users && users.some(user => user.email.toLowerCase() === newEmployee.email.toLowerCase())) {
    toast.error('Cet email existe déjà');
    return;
  }

  router.post('/rh/employees', {
    name: newEmployee.name,
    email: newEmployee.email,
    departement: newEmployee.departement,
    role: newEmployee.role,
    phone: newEmployee.phone || '',
    adresse: newEmployee.adresse || ''
  }, {
    preserveScroll: true,
    onSuccess: () => {
      toast.success('Employé créé avec succès!');
      setShowEmployeeModal(false);
      setNewEmployee({
        name: '', 
        email: '', 
        departement: 'IT', 
        role: 'employee',
        phone: '', 
        adresse: ''
      });
    },
    onError: (errors) => {
      console.log('Employee creation errors:', errors);
      Object.keys(errors).forEach(key => {
        toast.error(`${key}: ${errors[key]}`);
      });
    }
  });
};

  // Export employees to CSV
  const exportEmployeesToCSV = () => {
    try {
      const headers = ['Nom', 'Email', 'Département', 'Rôle', 'Statut', 'Téléphone', 'Date d\'embauche'];
      const csvContent = [
        headers.join(','),
        ...filteredEmployees.map(emp => [
          `"${emp.name}"`,
          `"${emp.email}"`,
          `"${emp.departement}"`,
          `"${emp.role}"`,
          `"${emp.status}"`,
          `"${emp.phone || ''}"`,
          `"${emp.hire_date || ''}"`
        ].join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `employees_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('Export employés terminé!');
    } catch (error) {
      console.error('Employee CSV export error:', error);
      toast.error('Erreur lors de l\'export employés');
    }
  };

  // ========================================
  // LEAVE REQUEST MANAGEMENT FUNCTIONS
  // ========================================

  const handleOverrideDecision = (id, newStatus, comment = '') => {
    router.patch(`/leave-requests/${id}`, {
      status: newStatus,
      comment: comment || `Décision modifiée par RH`,
      override: true
    }, {
      preserveScroll: true,
      onSuccess: () => toast.success('Décision modifiée avec succès'),
      onError: () => toast.error('Erreur lors de la modification'),
    });
  };

  const handleBulkAction = (action) => {
    if (selectedRequests.length === 0) {
      toast.error('Veuillez sélectionner au moins une demande');
      return;
    }

    const confirmMessage = `${action === 'approve' ? 'Approuver' : 'Rejeter'} ${selectedRequests.length} demande(s) ?`;
    
    if (confirm(confirmMessage)) {
      router.post('/rh/bulk-requests', {
        action: action,
        request_ids: selectedRequests
      }, {
        preserveScroll: true,
        onSuccess: () => {
          toast.success(`${selectedRequests.length} demande(s) ${action === 'approve' ? 'approuvée(s)' : 'rejetée(s)'}`);
          setSelectedRequests([]);
        },
        onError: () => toast.error('Erreur lors de l\'action groupée'),
      });
    }
  };

  const handleLogout = () => {
    router.post('/logout', {}, {
      onSuccess: () => toast.success('Déconnexion réussie')
    });
  };

  // ========================================
  // SETTINGS FUNCTIONS
  // ========================================

  const saveSettings = () => {
    router.post('/settings/update', {
      leaveQuotas,
      emailSettings,
      hrPolicies
    }, {
      preserveScroll: true,
      onSuccess: () => {
        toast.success('Paramètres sauvegardés avec succès!');
        setShowSettingsModal(false);
      },
      onError: (errors) => {
        toast.error('Erreur lors de la sauvegarde');
        console.error('Settings save error:', errors);
      }
    });
  };

  const resetToDefaults = () => {
    setLeaveQuotas({ paid: 25, sick: 10, unpaid: 5 });
    setEmailSettings({
      autoNotifications: true,
      managerReminders: true,
      weeklyReports: false,
      monthlyReports: true
    });
    setHrPolicies({
      maxConsecutiveDays: 15,
      minAdvanceNotice: 14,
      maxTeamAbsence: 30,
      autoApprovalLimit: 3
    });
    toast.info('Paramètres remis par défaut');
  };

  // ========================================
  // UTILITY FUNCTIONS
  // ========================================

  const calculateLeaveDays = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const getCompanyStats = () => {
    const total = requests.length;
    const thisMonth = requests.filter(r => {
      const date = new Date(r.created_at);
      const now = new Date();
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    });

    return {
      total,
      pending: requests.filter(r => r.status === 'pending').length,
      approved: requests.filter(r => r.status === 'approved').length,
      rejected: requests.filter(r => r.status === 'rejected').length,
      thisMonth: thisMonth.length,
      averagePerEmployee: Math.round(total / (users?.length || 1) * 10) / 10,
      totalEmployees: users?.length || 0
    };
  };

  const getDepartmentStats = () => {
    const byDepartment = {
      IT: requests.filter(r => r.user?.departement === 'IT').length,
      RH: requests.filter(r => r.user?.departement === 'RH').length,
      VENTES: requests.filter(r => r.user?.departement === 'VENTES').length
    };
    return byDepartment;
  };

  // Enhanced PDF Report Generation
  const generatePDFReport = (analyticsData) => {
    try {
      const currentDate = new Date().toLocaleDateString('fr-FR');
      const currentTime = new Date().toLocaleTimeString('fr-FR');
      const stats = getCompanyStats();
      const employeeStats = getEmployeeStats();

      const reportHTML = `
        <!DOCTYPE html>
        <html lang="fr">
        <head>
          <meta charset="UTF-8">
          <title>Rapport Analytics RH - ${currentDate}</title>
          <style>
            body { font-family: 'Arial', sans-serif; margin: 20px; line-height: 1.6; color: #333; }
            .header { text-align: center; margin-bottom: 40px; border-bottom: 3px solid #4F46E5; padding-bottom: 20px; }
            .header h1 { color: #4F46E5; font-size: 2.5em; margin-bottom: 10px; }
            .header p { color: #666; font-size: 1.1em; }
            .section { margin: 40px 0; page-break-inside: avoid; }
            .section h2 { color: #4F46E5; margin-bottom: 20px; font-size: 1.8em; border-left: 4px solid #4F46E5; padding-left: 15px; }
            .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 20px 0; }
            .stat-card { background: #F8FAFC; padding: 20px; border-radius: 10px; text-align: center; border: 1px solid #E2E8F0; }
            .stat-card h3 { color: #4F46E5; font-size: 2em; margin: 0; }
            .stat-card p { color: #666; margin: 5px 0; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            th, td { border: 1px solid #E2E8F0; padding: 12px; text-align: left; }
            th { background-color: #4F46E5; color: white; font-weight: bold; }
            tr:nth-child(even) { background-color: #F8FAFC; }
            .highlight { background-color: #FEF3C7; padding: 15px; border-radius: 8px; border-left: 4px solid #F59E0B; }
            @media print { 
              body { margin: 0; } 
              .section { page-break-inside: avoid; }
              .header { page-break-after: avoid; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>📊 Rapport Analytics RH</h1>
            <p>Généré le ${currentDate} à ${currentTime}</p>
            <p>Période: ${analyticsTimeframe} | Département: ${analyticsDepartment === 'all' ? 'Tous' : analyticsDepartment}</p>
          </div>

          <div class="section">
            <h2>📈 Résumé Exécutif</h2>
            <div class="stats-grid">
              <div class="stat-card">
                <h3>${stats.total}</h3>
                <p>Total Demandes</p>
              </div>
              <div class="stat-card">
                <h3>${stats.pending}</h3>
                <p>En Attente</p>
              </div>
              <div class="stat-card">
                <h3>${Math.round((stats.approved / (stats.approved + stats.rejected || 1)) * 100)}%</h3>
                <p>Taux d'Approbation</p>
              </div>
              <div class="stat-card">
                <h3>${employeeStats.total}</h3>
                <p>Employés Totaux</p>
              </div>
            </div>
          </div>

          <div class="section">
            <h2>📊 Statistiques par Département</h2>
            <table>
              <thead>
                <tr>
                  <th>Département</th>
                  <th>Employés</th>
                  <th>Demandes</th>
                  <th>Approuvées</th>
                  <th>Taux d'Approbation</th>
                  <th>Moyenne/Employé</th>
                </tr>
              </thead>
              <tbody>
                ${analyticsData.departmentData.map(dept => `
                  <tr>
                    <td><strong>${dept.department}</strong></td>
                    <td>${dept.employees}</td>
                    <td>${dept.requests}</td>
                    <td>${dept.approved}</td>
                    <td>${dept.approvalRate}%</td>
                    <td>${dept.averagePerEmployee}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div class="section">
            <h2>📅 Évolution Mensuelle</h2>
            <table>
              <thead>
                <tr>
                  <th>Mois</th>
                  <th>Demandes</th>
                  <th>Approuvées</th>
                  <th>Rejetées</th>
                  <th>Total Jours</th>
                </tr>
              </thead>
              <tbody>
                ${analyticsData.monthlyData.map(month => `
                  <tr>
                    <td>${month.month}</td>
                    <td>${month.requests}</td>
                    <td>${month.approved}</td>
                    <td>${month.rejected}</td>
                    <td>${month.totalDays}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div class="section">
            <h2>🎯 Recommandations</h2>
            <div class="highlight">
              <h3>Actions Prioritaires:</h3>
              <ul>
                <li><strong>Demandes en attente:</strong> ${stats.pending} demandes nécessitent une action</li>
                <li><strong>Tendance:</strong> ${analyticsData.trends.growthRate >= 0 ? '+' : ''}${analyticsData.trends.growthRate}% par rapport au mois dernier</li>
                <li><strong>Performance:</strong> Taux d'approbation optimal maintenu à ${Math.round((stats.approved / (stats.approved + stats.rejected || 1)) * 100)}%</li>
                <li><strong>Ressources:</strong> ${employeeStats.active} employés actifs, ${employeeStats.inactive} inactifs</li>
              </ul>
            </div>
          </div>
        </body>
        </html>
      `;

      const reportWindow = window.open('', '_blank');
      reportWindow.document.write(reportHTML);
      reportWindow.document.close();
      
      setTimeout(() => {
        reportWindow.print();
      }, 1000);
      
      toast.success('📊 Rapport PDF généré et prêt à imprimer!');
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Erreur lors de la génération du PDF');
    }
  };

  // Filter functions
  const filteredRequests = requests
    .filter((r) => {
      const matchesSearch = r.user?.name.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      const matchesDepartment = departmentFilter === 'all' || r.user?.departement === departmentFilter;
      
      let matchesDate = true;
      if (dateRange !== 'all') {
        const requestDate = new Date(r.created_at);
        const now = new Date();
        switch (dateRange) {
          case 'today':
            matchesDate = requestDate.toDateString() === now.toDateString();
            break;
          case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            matchesDate = requestDate >= weekAgo;
            break;
          case 'month':
            matchesDate = requestDate.getMonth() === now.getMonth();
            break;
        }
      }
      
      return matchesSearch && matchesStatus && matchesDepartment && matchesDate;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.created_at) - new Date(a.created_at);
        case 'oldest':
          return new Date(a.created_at) - new Date(b.created_at);
        case 'name':
          return a.user?.name.localeCompare(b.user?.name);
        case 'department':
          return (a.user?.departement || '').localeCompare(b.user?.departement || '');
        default:
          return 0;
      }
    });

  const stats = getCompanyStats();
  const deptStats = getDepartmentStats();
  const employeeStats = getEmployeeStats();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Professional Header */}
      <div className="bg-white shadow-lg border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="bg-blue-600 p-3 rounded-xl">
                <div className="text-white text-xl font-bold">RH</div>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Centre de Contrôle RH</h1>
                <p className="text-gray-600 mt-1">Gestion complète des ressources humaines et congés</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowAnalyticsModal(true)}
                className="bg-green-600 text-white px-4 py-2 rounded-xl hover:bg-green-700 transition-all duration-200 shadow-md hover:shadow-lg"
              >
                📊 Analytics
              </button>
              <button
                onClick={() => setShowSettingsModal(true)}
                className="bg-gray-600 text-white px-4 py-2 rounded-xl hover:bg-gray-700 transition-all duration-200 shadow-md hover:shadow-lg"
              >
                ⚙️ Paramètres
              </button>
              <button
                onClick={handleLogout}
                className="bg-red-600 text-white px-4 py-2 rounded-xl hover:bg-red-700 transition-all duration-200 shadow-md hover:shadow-lg"
              >
                🚪 Déconnexion
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Professional Navigation Tabs */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6">
          <nav className="flex space-x-8">
            {[
              { id: 'dashboard', label: '📊 Dashboard', icon: '📊' },
              { id: 'requests', label: '📝 Demandes', icon: '📝' },
              { id: 'employees', label: '👥 Employés', icon: '👥' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-6 border-b-2 font-medium text-sm transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 bg-blue-50'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            {/* KPI Cards */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Vue d'ensemble</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Leave Stats */}
                <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Demandes</p>
                      <p className="text-3xl font-bold text-blue-600">{stats.total}</p>
                    </div>
                    <div className="bg-blue-100 p-3 rounded-xl">
                      <span className="text-2xl">📝</span>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center text-sm">
                    <span className="text-green-600 font-medium">+{stats.thisMonth}</span>
                    <span className="text-gray-500 ml-1">ce mois</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">En Attente</p>
                      <p className="text-3xl font-bold text-yellow-600">{stats.pending}</p>
                    </div>
                    <div className="bg-yellow-100 p-3 rounded-xl">
                      <span className="text-2xl">⏳</span>
                    </div>
                  </div>
                  <div className="mt-4">
                    <span className="text-xs text-gray-500">Nécessite une action</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Employés</p>
                      <p className="text-3xl font-bold text-purple-600">{employeeStats.total}</p>
                    </div>
                    <div className="bg-purple-100 p-3 rounded-xl">
                      <span className="text-2xl">👥</span>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center text-sm">
                    <span className="text-green-600 font-medium">{employeeStats.active}</span>
                    <span className="text-gray-500 ml-1">actifs</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Taux d'approbation</p>
                      <p className="text-3xl font-bold text-green-600">
                        {Math.round((stats.approved / (stats.approved + stats.rejected || 1)) * 100)}%
                      </p>
                    </div>
                    <div className="bg-green-100 p-3 rounded-xl">
                      <span className="text-2xl">✅</span>
                    </div>
                  </div>
                  <div className="mt-4">
                    <span className="text-xs text-gray-500">Approuvées/Total</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Department Breakdown */}
            <div className="bg-white rounded-2xl shadow-md border border-gray-100">
              <div className="p-6 border-b border-gray-100">
                <h3 className="text-xl font-semibold text-gray-900">Répartition par Département</h3>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {Object.entries(deptStats).map(([dept, count]) => (
                    <div key={dept} className="text-center p-4 bg-gray-50 rounded-xl">
                      <div className="text-2xl font-bold text-gray-900 mb-2">{count}</div>
                      <div className="text-sm text-gray-600">{dept}</div>
                      <div className="mt-2 bg-blue-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ width: `${(count / stats.total) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl shadow-md border border-gray-100">
              <div className="p-6 border-b border-gray-100">
                <h3 className="text-xl font-semibold text-gray-900">Actions Rapides</h3>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <button
                    onClick={() => setActiveTab('requests')}
                    className="p-4 bg-blue-50 hover:bg-blue-100 rounded-xl text-center transition-colors"
                  >
                    <div className="text-2xl mb-2">📝</div>
                    <div className="text-sm font-medium text-gray-900">Gérer Demandes</div>
                  </button>
                  <button
                    onClick={() => setActiveTab('employees')}
                    className="p-4 bg-green-50 hover:bg-green-100 rounded-xl text-center transition-colors"
                  >
                    <div className="text-2xl mb-2">👥</div>
                    <div className="text-sm font-medium text-gray-900">Gérer Employés</div>
                  </button>
                  <button
                    onClick={() => setShowAnalyticsModal(true)}
                    className="p-4 bg-purple-50 hover:bg-purple-100 rounded-xl text-center transition-colors"
                  >
                    <div className="text-2xl mb-2">📊</div>
                    <div className="text-sm font-medium text-gray-900">Analytics</div>
                  </button>
                  <button
                    onClick={() => setShowSettingsModal(true)}
                    className="p-4 bg-gray-50 hover:bg-gray-100 rounded-xl text-center transition-colors"
                  >
                    <div className="text-2xl mb-2">⚙️</div>
                    <div className="text-sm font-medium text-gray-900">Paramètres</div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Requests Tab */}
        {activeTab === 'requests' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Gestion des Demandes</h2>
              <div className="flex items-center gap-3">
                {selectedRequests.length > 0 && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleBulkAction('approve')}
                      className="bg-green-600 text-white px-4 py-2 rounded-xl hover:bg-green-700 transition-colors"
                    >
                      ✅ Approuver ({selectedRequests.length})
                    </button>
                    <button
                      onClick={() => handleBulkAction('reject')}
                      className="bg-red-600 text-white px-4 py-2 rounded-xl hover:bg-red-700 transition-colors"
                    >
                      ❌ Rejeter ({selectedRequests.length})
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Advanced Filters */}
            <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                <input
                  type="text"
                  placeholder="Rechercher par nom..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="pending">En attente</option>
                  <option value="approved">Approuvées</option>
                  <option value="rejected">Rejetées</option>
                </select>
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">Tous départements</option>
                  <option value="IT">IT</option>
                  <option value="RH">RH</option>
                  <option value="VENTES">VENTES</option>
                </select>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">Toutes les dates</option>
                  <option value="today">Aujourd'hui</option>
                  <option value="week">Cette semaine</option>
                  <option value="month">Ce mois</option>
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="newest">Plus récent</option>
                  <option value="oldest">Plus ancien</option>
                  <option value="name">Par nom</option>
                  <option value="department">Par département</option>
                </select>
              </div>
            </div>

            {/* Requests List */}
            <div className="bg-white rounded-2xl shadow-md border border-gray-100">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-semibold">Demandes ({filteredRequests.length})</h3>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedRequests.length === filteredRequests.length && filteredRequests.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedRequests(filteredRequests.map(r => r.id));
                      } else {
                        setSelectedRequests([]);
                      }
                    }}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-600">Tout sélectionner</span>
                </div>
              </div>
              
              <div className="divide-y divide-gray-100">
                {filteredRequests.length === 0 ? (
                  <div className="p-12 text-center text-gray-500">
                    <div className="text-4xl mb-4">📝</div>
                    <div>Aucune demande trouvée</div>
                  </div>
                ) : (
                  filteredRequests.map((request) => (
                    <div key={request.id} className="p-6 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <input
                            type="checkbox"
                            checked={selectedRequests.includes(request.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedRequests([...selectedRequests, request.id]);
                              } else {
                                setSelectedRequests(selectedRequests.filter(id => id !== request.id));
                              }
                            }}
                            className="rounded"
                          />
                          <div>
                            <h4 className="font-semibold text-gray-900">{request.user?.name}</h4>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-sm text-gray-600 capitalize">{request.leave_type}</span>
                              <span className="text-sm text-gray-600">
                                {request.start_date} → {request.end_date}
                              </span>
                              <span className="text-sm text-gray-600">
                                {calculateLeaveDays(request.start_date, request.end_date)} jour(s)
                              </span>
                              {request.user?.departement && (
                                <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                                  {request.user.departement}
                                </span>
                              )}
                            </div>
                            {request.reason && (
                              <p className="text-sm text-gray-500 mt-1">
                                <strong>Motif:</strong> {request.reason}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-3 py-1 text-xs rounded-full font-medium ${
                            request.status === 'approved' ? 'bg-green-100 text-green-800' :
                            request.status === 'rejected' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {request.status}
                          </span>
                          <div className="flex gap-2">
                            {request.status !== 'approved' && (
                              <button
                                onClick={() => handleOverrideDecision(request.id, 'approved')}
                                className="px-3 py-1 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                              >
                                ✅ Approuver
                              </button>
                            )}
                            {request.status !== 'rejected' && (
                              <button
                                onClick={() => handleOverrideDecision(request.id, 'rejected')}
                                className="px-3 py-1 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                              >
                                ❌ Rejeter
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Employees Tab */}
        {activeTab === 'employees' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Gestion des Employés</h2>
              <div className="flex items-center gap-3">
                {selectedEmployees.length > 0 && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleBulkEmployeeAction('activate')}
                      className="bg-green-600 text-white px-4 py-2 rounded-xl hover:bg-green-700 transition-colors"
                    >
                      ✅ Activer ({selectedEmployees.length})
                    </button>
                    <button
                      onClick={() => handleBulkEmployeeAction('deactivate')}
                      className="bg-orange-600 text-white px-4 py-2 rounded-xl hover:bg-orange-700 transition-colors"
                    >
                      ⏸️ Désactiver ({selectedEmployees.length})
                    </button>
                    <button
                      onClick={exportEmployeesToCSV}
                      className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors"
                    >
                      📊 Export CSV
                    </button>
                  </div>
                )}
                <button
                  onClick={() => setShowEmployeeModal(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors"
                >
                  ➕ Nouvel Employé
                </button>
              </div>
            </div>

            {/* Employee Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Employés</p>
                    <p className="text-2xl font-bold text-gray-900">{employeeStats.total}</p>
                  </div>
                  <span className="text-2xl">👥</span>
                </div>
              </div>
              <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Actifs</p>
                    <p className="text-2xl font-bold text-green-600">{employeeStats.active}</p>
                  </div>
                  <span className="text-2xl">✅</span>
                </div>
              </div>
              <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Managers</p>
                    <p className="text-2xl font-bold text-blue-600">{employeeStats.managers}</p>
                  </div>
                  <span className="text-2xl">👑</span>
                </div>
              </div>
              <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Inactifs</p>
                    <p className="text-2xl font-bold text-red-600">{employeeStats.inactive}</p>
                  </div>
                  <span className="text-2xl">⏸️</span>
                </div>
              </div>
            </div>

            {/* Employee Filters */}
            <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                <input
                  type="text"
                  placeholder="Rechercher par nom ou email..."
                  value={employeeSearch}
                  onChange={(e) => setEmployeeSearch(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <select
                  value={employeeDepartmentFilter}
                  onChange={(e) => setEmployeeDepartmentFilter(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">Tous départements</option>
                  <option value="IT">IT</option>
                  <option value="RH">RH</option>
                  <option value="VENTES">VENTES</option>
                </select>
                <select
                  value={employeeStatusFilter}
                  onChange={(e) => setEmployeeStatusFilter(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="active">Actif</option>
                  <option value="inactive">Inactif</option>
                </select>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedEmployees.length === filteredEmployees.length && filteredEmployees.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedEmployees(filteredEmployees.map(emp => emp.id));
                      } else {
                        setSelectedEmployees([]);
                      }
                    }}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-600">Sélectionner tout</span>
                </div>
              </div>
            </div>

            {/* Employees List */}
            <div className="bg-white rounded-2xl shadow-md border border-gray-100">
              <div className="px-6 py-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold">Employés ({filteredEmployees.length})</h3>
              </div>
              
              <div className="divide-y divide-gray-100">
                {filteredEmployees.length === 0 ? (
                  <div className="p-12 text-center text-gray-500">
                    <div className="text-4xl mb-4">👥</div>
                    <div>Aucun employé trouvé</div>
                  </div>
                ) : (
                  filteredEmployees.map((employee) => (
                    <div key={employee.id} className="p-6 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <input
                            type="checkbox"
                            checked={selectedEmployees.includes(employee.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedEmployees([...selectedEmployees, employee.id]);
                              } else {
                                setSelectedEmployees(selectedEmployees.filter(id => id !== employee.id));
                              }
                            }}
                            className="rounded"
                          />
                          <div className="bg-gray-200 w-12 h-12 rounded-full flex items-center justify-center">
                            <span className="text-xl">👤</span>
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900">{employee.name}</h4>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-sm text-gray-600">{employee.email}</span>
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                                {employee.departement}
                              </span>
                              <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full">
                                {employee.role}
                              </span>
                              <span className={`px-2 py-1 text-xs rounded-full ${
                                employee.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                              }`}>
                                {employee.status}
                              </span>
                            </div>
                            {employee.phone && (
                              <p className="text-sm text-gray-500 mt-1">📞 {employee.phone}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => toggleEmployeeStatus(employee.id)}
                            className={`px-3 py-1 rounded-lg transition-colors ${
                              employee.status === 'active' 
                                ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                                : 'bg-green-100 text-green-700 hover:bg-green-200'
                            }`}
                          >
                            {employee.status === 'active' ? '⏸️ Désactiver' : '▶️ Activer'}
                          </button>
                          <button
                            onClick={() => setEditingEmployee(employee)}
                            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                          >
                            ✏️ Modifier
                          </button>
                          <button
                            onClick={() => handleDeleteEmployee(employee.id)}
                            className="px-3 py-1 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                          >
                            🗑️ Supprimer
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Analytics & Rapports</h2>
              <div className="flex items-center gap-3">
                <select
                  value={analyticsTimeframe}
                  onChange={(e) => setAnalyticsTimeframe(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-2"
                >
                  <option value="week">Cette semaine</option>
                  <option value="month">Ce mois</option>
                  <option value="quarter">Ce trimestre</option>
                  <option value="year">Cette année</option>
                </select>
                <select
                  value={analyticsDepartment}
                  onChange={(e) => setAnalyticsDepartment(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-2"
                >
                  <option value="all">Tous départements</option>
                  <option value="IT">IT</option>
                  <option value="RH">RH</option>
                  <option value="VENTES">VENTES</option>
                </select>
                <button
                  onClick={() => exportAnalytics('pdf')}
                  className="bg-red-600 text-white px-4 py-2 rounded-xl hover:bg-red-700 transition-colors"
                >
                  📄 Export PDF
                </button>
                <button
                  onClick={() => exportAnalytics('csv')}
                  className="bg-green-600 text-white px-4 py-2 rounded-xl hover:bg-green-700 transition-colors"
                >
                  📊 Export CSV
                </button>
              </div>
            </div>

            {/* Real-time Metrics */}
            {realTimeMetrics && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Taux d'approbation</p>
                      <p className="text-2xl font-bold text-green-600">{realTimeMetrics.approvalRate}%</p>
                    </div>
                    <span className="text-2xl">✅</span>
                  </div>
                </div>
                <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Temps de traitement</p>
                      <p className="text-2xl font-bold text-blue-600">{realTimeMetrics.avgProcessingTime}j</p>
                    </div>
                    <span className="text-2xl">⏱️</span>
                  </div>
                </div>
                <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">En attente</p>
                      <p className="text-2xl font-bold text-yellow-600">{realTimeMetrics.pendingRequests}</p>
                    </div>
                    <span className="text-2xl">⏳</span>
                  </div>
                </div>
                <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total période</p>
                      <p className="text-2xl font-bold text-purple-600">{realTimeMetrics.totalRequests}</p>
                    </div>
                    <span className="text-2xl">📊</span>
                  </div>
                </div>
              </div>
            )}

            {/* Analytics Charts Placeholder */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
                <h3 className="text-lg font-semibold mb-4">Évolution des Demandes</h3>
                <div className="h-64 bg-gray-50 rounded-xl flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-4xl mb-2">📈</div>
                    <div className="text-gray-600">Graphique des tendances</div>
                    <div className="text-sm text-gray-500 mt-1">
                      {analyticsData && `${analyticsData.trends.growthRate >= 0 ? '+' : ''}${analyticsData.trends.growthRate}% ce mois`}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
                <h3 className="text-lg font-semibold mb-4">Répartition par Département</h3>
                <div className="h-64 bg-gray-50 rounded-xl flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-4xl mb-2">🥧</div>
                    <div className="text-gray-600">Graphique en secteurs</div>
                    <div className="text-sm text-gray-500 mt-1">
                      Données départementales
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Analytics KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
                <h4 className="font-semibold text-gray-900 mb-4">Métriques Clés</h4>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Taux d'approbation</span>
                    <span className="font-semibold">{Math.round((stats.approved / (stats.approved + stats.rejected || 1)) * 100)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Temps de traitement moyen</span>
                    <span className="font-semibold">{realTimeMetrics?.avgProcessingTime || 0} jours</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Demandes par employé</span>
                    <span className="font-semibold">{stats.averagePerEmployee}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
                <h4 className="font-semibold text-gray-900 mb-4">Tendances</h4>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Croissance mensuelle</span>
                    <span className={`font-semibold ${analyticsData?.trends.growthRate >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {analyticsData?.trends.growthRate >= 0 ? '+' : ''}{analyticsData?.trends.growthRate || 0}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Pic saisonnier</span>
                    <span className="font-semibold">Été</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Département le plus actif</span>
                    <span className="font-semibold">
                      {Object.entries(deptStats).reduce((a, b) => deptStats[a[0]] > deptStats[b[0]] ? a : b)[0]}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
                <h4 className="font-semibold text-gray-900 mb-4">Actions Recommandées</h4>
                <div className="space-y-2">
                  <div className="text-sm bg-yellow-50 text-yellow-800 p-2 rounded">
                    ⚠️ {stats.pending} demandes en attente
                  </div>
                  <div className="text-sm bg-blue-50 text-blue-800 p-2 rounded">
                    📊 Planifier revue trimestrielle
                  </div>
                  <div className="text-sm bg-green-50 text-green-800 p-2 rounded">
                    ✅ Politiques RH à jour
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Employee Creation Modal */}
        {showEmployeeModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-xl font-semibold">Nouvel Employé</h3>
              </div>
              
              <form onSubmit={handleCreateEmployee} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nom complet</label>
                    <input
                      type="text"
                      value={newEmployee.name}
                      onChange={(e) => setNewEmployee({...newEmployee, name: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <input
                      type="email"
                      value={newEmployee.email}
                      onChange={(e) => setNewEmployee({...newEmployee, email: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Département</label>
                    <select
                      value={newEmployee.departement}
                      onChange={(e) => setNewEmployee({...newEmployee, departement: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="IT">IT</option>
                      <option value="RH">RH</option>
                      <option value="VENTES">VENTES</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Rôle</label>
                    <select
                      value={newEmployee.role}
                      onChange={(e) => setNewEmployee({...newEmployee, role: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="employee">Employé</option>
                      <option value="manager">Manager</option>
                      <option value="rh">RH</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label>
                    <input
                      type="tel"
                      value={newEmployee.phone}
                      onChange={(e) => setNewEmployee({...newEmployee, phone: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                 
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowEmployeeModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700"
                  >
                    💾 Créer l'employé
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Employee Edit Modal */}
        {editingEmployee && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-xl font-semibold">Modifier Employé</h3>
              </div>
              
              <form onSubmit={(e) => {
                e.preventDefault();
                handleUpdateEmployee(editingEmployee);
              }} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nom complet</label>
                    <input
                      type="text"
                      value={editingEmployee.name}
                      onChange={(e) => setEditingEmployee({...editingEmployee, name: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <input
                      type="email"
                      value={editingEmployee.email}
                      onChange={(e) => setEditingEmployee({...editingEmployee, email: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Département</label>
                    <select
                      value={editingEmployee.departement}
                      onChange={(e) => setEditingEmployee({...editingEmployee, departement: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="IT">IT</option>
                      <option value="RH">RH</option>
                      <option value="VENTES">VENTES</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Rôle</label>
                    <select
                      value={editingEmployee.role}
                      onChange={(e) => setEditingEmployee({...editingEmployee, role: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="employee">Employé</option>
                      <option value="manager">Manager</option>
                      <option value="rh">RH</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Statut</label>
                    <select
                      value={editingEmployee.status}
                      onChange={(e) => setEditingEmployee({...editingEmployee, status: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="active">Actif</option>
                      <option value="inactive">Inactif</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label>
                    <input
                      type="tel"
                      value={editingEmployee.phone || ''}
                      onChange={(e) => setEditingEmployee({...editingEmployee, phone: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setEditingEmployee(null)}
                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700"
                  >
                    💾 Sauvegarder
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Enhanced Settings Modal */}
        {showSettingsModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
              <div className="bg-gray-50 px-6 py-4 border-b flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-800">⚙️ Paramètres RH Avancés</h3>
                <button
                  onClick={() => setShowSettingsModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-xl"
                >
                  ✕
                </button>
              </div>

              <div className="border-b">
                <nav className="flex">
                  {[
                    { id: 'policies', label: '📋 Politiques' },
                    { id: 'notifications', label: '📧 Notifications' },
                    { id: 'automation', label: '🤖 Automatisation' },
                    { id: 'security', label: '🔒 Sécurité' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveSettingsTab(tab.id)}
                      className={`px-6 py-3 text-sm font-medium border-b-2 ${
                        activeSettingsTab === tab.id
                          ? 'border-blue-500 text-blue-600 bg-blue-50'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="p-6 max-h-96 overflow-y-auto">
                {activeSettingsTab === 'policies' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-medium text-gray-900 mb-4">Quotas de Congés Annuels</h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                          <label className="block text-sm font-medium text-green-800 mb-2">
                            💰 Congés Payés (jours/an)
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="50"
                            value={leaveQuotas.paid}
                            onChange={(e) => setLeaveQuotas({...leaveQuotas, paid: parseInt(e.target.value)})}
                            className="w-full border border-green-300 rounded-lg px-3 py-2"
                          />
                        </div>
                        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                          <label className="block text-sm font-medium text-red-800 mb-2">
                            🏥 Congés Maladie (jours/an)
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="30"
                            value={leaveQuotas.sick}
                            onChange={(e) => setLeaveQuotas({...leaveQuotas, sick: parseInt(e.target.value)})}
                            className="w-full border border-red-300 rounded-lg px-3 py-2"
                          />
                        </div>
                        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                          <label className="block text-sm font-medium text-gray-800 mb-2">
                            📝 Congés Sans Solde (jours/an)
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="20"
                            value={leaveQuotas.unpaid}
                            onChange={(e) => setLeaveQuotas({...leaveQuotas, unpaid: parseInt(e.target.value)})}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-lg font-medium text-gray-900 mb-4">Politiques d'Entreprise</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Jours consécutifs maximum
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="30"
                            value={hrPolicies.maxConsecutiveDays}
                            onChange={(e) => setHrPolicies({...hrPolicies, maxConsecutiveDays: parseInt(e.target.value)})}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Préavis minimum (jours)
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="60"
                            value={hrPolicies.minAdvanceNotice}
                            onChange={(e) => setHrPolicies({...hrPolicies, minAdvanceNotice: parseInt(e.target.value)})}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'notifications' && (
                  <div className="space-y-4">
                    <h4 className="text-lg font-medium text-gray-900 mb-4">Configuration des Notifications</h4>
                    {Object.entries({
                      autoNotifications: 'Notifications automatiques',
                      managerReminders: 'Rappels aux managers',
                      weeklyReports: 'Rapports hebdomadaires',
                      monthlyReports: 'Rapports mensuels'
                    }).map(([key, label]) => (
                      <div key={key} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                        <div className="font-medium text-gray-900">{label}</div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={emailSettings[key]}
                            onChange={(e) => setEmailSettings({...emailSettings, [key]: e.target.checked})}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                        </label>
                      </div>
                    ))}
                  </div>
                )}

                {activeSettingsTab === 'automation' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-medium text-gray-900 mb-4">Règles d'Automatisation</h4>
                      <div className="space-y-4">
                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                          <h5 className="font-medium text-blue-900 mb-2">🤖 Approbation Automatique</h5>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-blue-800 mb-1">
                                Limite auto-approbation (jours)
                              </label>
                              <input
                                type="number"
                                min="0"
                                max="10"
                                value={hrPolicies.autoApprovalLimit}
                                onChange={(e) => setHrPolicies({...hrPolicies, autoApprovalLimit: parseInt(e.target.value)})}
                                className="w-full border border-blue-300 rounded px-3 py-2"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-blue-800 mb-1">
                                Pourcentage max équipe absente
                              </label>
                              <input
                                type="number"
                                min="0"
                                max="100"
                                value={hrPolicies.maxTeamAbsence}
                                onChange={(e) => setHrPolicies({...hrPolicies, maxTeamAbsence: parseInt(e.target.value)})}
                                className="w-full border border-blue-300 rounded px-3 py-2"
                              />
                            </div>
                          </div>
                        </div>
                        <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                          <h5 className="font-medium text-green-900 mb-2">📅 Rappels Automatiques</h5>
                          <div className="space-y-2">
                            <label className="flex items-center">
                              <input type="checkbox" className="mr-2" defaultChecked />
                              <span className="text-sm text-green-800">Rappeler aux employés 1 semaine avant congés</span>
                            </label>
                            <label className="flex items-center">
                              <input type="checkbox" className="mr-2" defaultChecked />
                              <span className="text-sm text-green-800">Notifier les managers des demandes en attente</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'security' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-medium text-gray-900 mb-4">Sécurité et Audit</h4>
                      <div className="space-y-4">
                        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
                          <h5 className="font-medium text-yellow-800 mb-2">🔍 Journal d'Audit</h5>
                          <div className="space-y-2 text-sm text-yellow-700">
                            <div>• Toutes les actions sont enregistrées</div>
                            <div>• Rétention des logs: 2 ans</div>
                            <div>• Accès restreint aux administrateurs</div>
                          </div>
                        </div>
                        <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                          <h5 className="font-medium text-red-800 mb-2">🔐 Contrôle d'Accès</h5>
                          <div className="space-y-2 text-sm text-red-700">
                            <div>• Authentification requise</div>
                            <div>• Rôles et permissions granulaires</div>
                            <div>• Session timeout: 2 heures</div>
                          </div>
                        </div>
                        <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                          <h5 className="font-medium text-green-800 mb-2">🛡️ Protection des Données</h5>
                          <div className="space-y-2 text-sm text-green-700">
                            <div>• Données chiffrées en base</div>
                            <div>• Connexions SSL/TLS</div>
                            <div>• Conformité RGPD</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-gray-50 px-6 py-4 border-t flex items-center justify-between">
                <button
                  onClick={resetToDefaults}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 text-sm"
                >
                  🔄 Réinitialiser
                </button>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowSettingsModal(false)}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={saveSettings}
                    className="px-6 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700"
                  >
                    💾 Sauvegarder
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Analytics Modal */}
        {showAnalyticsModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-6xl max-h-[90vh] overflow-hidden">
              <div className="bg-gray-50 px-6 py-4 border-b flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-800">📊 Analytics Avancées</h3>
                <button
                  onClick={() => setShowAnalyticsModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-xl"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Department Performance */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h4 className="text-lg font-semibold mb-4">Performance par Département</h4>
                    {analyticsData?.departmentData.map(dept => (
                      <div key={dept.department} className="mb-4 p-3 bg-gray-50 rounded-lg">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-medium">{dept.department}</span>
                          <span className="text-sm text-gray-600">{dept.approvalRate}% approuvé</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full" 
                            style={{ width: `${(dept.requests / stats.total) * 100}%` }}
                          ></div>
                        </div>
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>{dept.requests} demandes</span>
                          <span>{dept.employees} employés</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Monthly Trends */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h4 className="text-lg font-semibold mb-4">Tendances Mensuelles</h4>
                    <div className="space-y-3">
                      {analyticsData?.monthlyData.slice(-6).map(month => (
                        <div key={month.month} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
                          <span className="font-medium">{month.month}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-600">{month.requests}</span>
                            <div className="w-16 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-green-600 h-2 rounded-full" 
                                style={{ width: `${(month.approved / month.requests) * 100}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Real-time Metrics */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h4 className="text-lg font-semibold mb-4">Métriques en Temps Réel</h4>
                    {realTimeMetrics && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center p-3 bg-blue-50 rounded-lg">
                          <div className="text-2xl font-bold text-blue-600">{realTimeMetrics.approvalRate}%</div>
                          <div className="text-xs text-blue-700">Taux d'approbation</div>
                        </div>
                        <div className="text-center p-3 bg-green-50 rounded-lg">
                          <div className="text-2xl font-bold text-green-600">{realTimeMetrics.avgProcessingTime}j</div>
                          <div className="text-xs text-green-700">Temps moyen</div>
                        </div>
                        <div className="text-center p-3 bg-yellow-50 rounded-lg">
                          <div className="text-2xl font-bold text-yellow-600">{realTimeMetrics.pendingRequests}</div>
                          <div className="text-xs text-yellow-700">En attente</div>
                        </div>
                        <div className="text-center p-3 bg-purple-50 rounded-lg">
                          <div className="text-2xl font-bold text-purple-600">{realTimeMetrics.totalRequests}</div>
                          <div className="text-xs text-purple-700">Total période</div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h4 className="text-lg font-semibold mb-4">Actions Rapides</h4>
                    <div className="space-y-3">
                      <button
                        onClick={() => generateAdvancedReport('summary')}
                        className="w-full p-3 bg-blue-50 hover:bg-blue-100 rounded-lg text-left transition-colors"
                      >
                        <div className="font-medium text-blue-900">📋 Rapport de Synthèse</div>
                        <div className="text-sm text-blue-700">Générer un rapport exécutif</div>
                      </button>
                      <button
                        onClick={() => generateAdvancedReport('detailed')}
                        className="w-full p-3 bg-green-50 hover:bg-green-100 rounded-lg text-left transition-colors"
                      >
                        <div className="font-medium text-green-900">📊 Rapport Détaillé</div>
                        <div className="text-sm text-green-700">Analyse complète avec graphiques</div>
                      </button>
                      <button
                        onClick={() => exportAnalytics('pdf')}
                        className="w-full p-3 bg-red-50 hover:bg-red-100 rounded-lg text-left transition-colors"
                      >
                        <div className="font-medium text-red-900">📄 Export PDF</div>
                        <div className="text-sm text-red-700">Télécharger en format PDF</div>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 px-6 py-4 border-t flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <select
                    value={analyticsTimeframe}
                    onChange={(e) => setAnalyticsTimeframe(e.target.value)}
                    className="border border-gray-300 rounded px-3 py-1 text-sm"
                  >
                    <option value="week">Cette semaine</option>
                    <option value="month">Ce mois</option>
                    <option value="quarter">Ce trimestre</option>
                    <option value="year">Cette année</option>
                  </select>
                  <select
                    value={analyticsDepartment}
                    onChange={(e) => setAnalyticsDepartment(e.target.value)}
                    className="border border-gray-300 rounded px-3 py-1 text-sm"
                  >
                    <option value="all">Tous départements</option>
                    <option value="IT">IT</option>
                    <option value="RH">RH</option>
                    <option value="VENTES">VENTES</option>
                  </select>
                </div>
                <button
                  onClick={() => setShowAnalyticsModal(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}