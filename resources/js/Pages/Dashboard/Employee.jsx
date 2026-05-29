import React, { useEffect, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import toast from 'react-hot-toast';

export default function Employee({ requests, auth }) {
  const { flash } = usePage().props;
  const user = auth.user;
  
  // Form states
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [activeSettingsTab, setActiveSettingsTab] = useState('profile');
  
  // New request form
  const [newRequest, setNewRequest] = useState({
    type: 'paid',
    start_date: '',
    end_date: '',
    reason: ''
  });

  // Settings states
  const [profileSettings, setProfileSettings] = useState({
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    emergency_contact: user.emergency_contact || '',
    address: user.address || ''
  });

  const [leavePreferences, setLeavePreferences] = useState({
    defaultLeaveType: 'paid',
    autoFillReason: false,
    preferredNotificationTime: '09:00',
    reminderDays: 3
  });

  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    statusUpdates: true,
    reminderEmails: true,
    weeklyDigest: false,
    mobileNotifications: true
  });

  const [dashboardSettings, setDashboardSettings] = useState({
    showUpcomingLeaves: true,
    showTeamCalendar: false,
    defaultView: 'list',
    itemsPerPage: 10,
    showStatistics: true
  });

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });

  // Filters and search
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [viewMode, setViewMode] = useState('list');

  useEffect(() => {
    if (flash?.success) toast.success(flash.success);
    if (flash?.error) toast.error(flash.error);
  }, [flash]);

  // Request Management Functions
  const handleCreateRequest = (e) => {
    e.preventDefault();
    
    if (!newRequest.start_date || !newRequest.end_date) {
      toast.error('Veuillez sélectionner les dates');
      return;
    }

    router.post('/leave-requests', newRequest, {
      preserveScroll: true,
      onSuccess: () => {
        toast.success('Demande créée avec succès!');
        setShowRequestModal(false);
        setNewRequest({ type: 'paid', start_date: '', end_date: '', reason: '' });
      },
      onError: (errors) => {
        console.log('Validation errors:', errors);
        if (errors.start_date) toast.error(errors.start_date);
        if (errors.end_date) toast.error(errors.end_date);
        if (errors.type) toast.error(errors.type);
      }
    });
  };

  const handleDeleteRequest = (id) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette demande?')) {
      router.delete(`/employee/requests/${id}`, {
        preserveScroll: true,
        onSuccess: () => toast.success('Demande supprimée avec succès'),
        onError: () => toast.error('Erreur lors de la suppression')
      });
    }
  };

  const handleLogout = () => {
    router.post('/logout', {}, {
      onSuccess: () => toast.success('Déconnexion réussie')
    });
  };

  // Settings Functions
  const saveProfileSettings = () => {
    router.patch('/employee/profile', profileSettings, {
      preserveScroll: true,
      onSuccess: () => toast.success('Profil mis à jour avec succès!'),
      onError: (errors) => {
        toast.error('Erreur lors de la mise à jour');
        console.error('Profile update errors:', errors);
      }
    });
  };

  const saveLeavePreferences = () => {
    router.post('/employee/preferences', { leavePreferences }, {
      preserveScroll: true,
      onSuccess: () => toast.success('Préférences sauvegardées!'),
      onError: () => toast.error('Erreur lors de la sauvegarde')
    });
  };

  const saveNotificationSettings = () => {
    router.post('/employee/notifications', { notificationSettings }, {
      preserveScroll: true,
      onSuccess: () => toast.success('Notifications mises à jour!'),
      onError: () => toast.error('Erreur lors de la mise à jour')
    });
  };

  const saveDashboardSettings = () => {
    router.post('/employee/dashboard-settings', { dashboardSettings }, {
      preserveScroll: true,
      onSuccess: () => {
        toast.success('Paramètres du tableau de bord sauvegardés!');
        // Apply dashboard settings immediately
        setViewMode(dashboardSettings.defaultView);
      },
      onError: () => toast.error('Erreur lors de la sauvegarde')
    });
  };

  const changePassword = (e) => {
    e.preventDefault();
    
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error('Les mots de passe ne correspondent pas');
      return;
    }

    router.post('/employee/change-password', passwordForm, {
      preserveScroll: true,
      onSuccess: () => {
        toast.success('Mot de passe changé avec succès!');
        setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
      },
      onError: (errors) => {
        if (errors.current_password) toast.error('Mot de passe actuel incorrect');
        if (errors.new_password) toast.error(errors.new_password);
      }
    });
  };

  const resetAllSettings = () => {
    if (confirm('Remettre tous les paramètres par défaut?')) {
      setLeavePreferences({
        defaultLeaveType: 'paid',
        autoFillReason: false,
        preferredNotificationTime: '09:00',
        reminderDays: 3
      });
      setNotificationSettings({
        emailNotifications: true,
        statusUpdates: true,
        reminderEmails: true,
        weeklyDigest: false,
        mobileNotifications: true
      });
      setDashboardSettings({
        showUpcomingLeaves: true,
        showTeamCalendar: false,
        defaultView: 'list',
        itemsPerPage: 10,
        showStatistics: true
      });
      toast.info('Paramètres remis par défaut');
    }
  };

  const exportMyData = () => {
    window.location.href = '/employee/export-data';
    toast.info('Export des données en cours...');
  };

  // Helper Functions
  const calculateLeaveDays = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getPersonalStats = () => {
    const currentYear = new Date().getFullYear();
    const thisYearRequests = requests.filter(r => 
      new Date(r.start_date).getFullYear() === currentYear
    );

    return {
      total: requests.length,
      thisYear: thisYearRequests.length,
      pending: requests.filter(r => r.status === 'pending').length,
      approved: requests.filter(r => r.status === 'approved').length,
      rejected: requests.filter(r => r.status === 'rejected').length,
      totalDays: thisYearRequests
        .filter(r => r.status === 'approved')
        .reduce((total, r) => total + calculateLeaveDays(r.start_date, r.end_date), 0)
    };
  };

  // Filter requests
  const filteredRequests = requests
    .filter(r => {
      const matchesSearch = r.reason?.toLowerCase().includes(search.toLowerCase()) || 
                          r.leave_type.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      
      let matchesDate = true;
      if (dateFilter !== 'all') {
        const requestDate = new Date(r.start_date);
        const now = new Date();
        switch (dateFilter) {
          case 'thisMonth':
            matchesDate = requestDate.getMonth() === now.getMonth() && 
                         requestDate.getFullYear() === now.getFullYear();
            break;
          case 'thisYear':
            matchesDate = requestDate.getFullYear() === now.getFullYear();
            break;
          case 'upcoming':
            matchesDate = requestDate >= now && r.status === 'approved';
            break;
        }
      }
      
      return matchesSearch && matchesStatus && matchesDate;
    })
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const stats = getPersonalStats();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Mon Espace Congés</h1>
              <p className="text-sm text-gray-600 mt-1">
                Bienvenue {user.name} • {user.departement || 'Département non défini'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowRequestModal(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
              >
                ➕ Nouvelle Demande
              </button>
              <button
                onClick={() => setShowSettingsModal(true)}
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition"
              >
                ⚙️ Paramètres
              </button>
              <button
                onClick={handleLogout}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
              >
                🚪 Déconnexion
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Personal Stats */}
        {dashboardSettings.showStatistics && (
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow-sm p-4 border text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
              <div className="text-sm text-gray-600">Total demandes</div>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-4 border text-center">
              <div className="text-2xl font-bold text-green-600">{stats.thisYear}</div>
              <div className="text-sm text-gray-600">Cette année</div>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-4 border text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
              <div className="text-sm text-gray-600">En attente</div>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-4 border text-center">
              <div className="text-2xl font-bold text-green-600">{stats.approved}</div>
              <div className="text-sm text-gray-600">Approuvées</div>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-4 border text-center">
              <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
              <div className="text-sm text-gray-600">Rejetées</div>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-4 border text-center">
              <div className="text-2xl font-bold text-purple-600">{stats.totalDays}</div>
              <div className="text-sm text-gray-600">Jours pris</div>
            </div>
          </div>
        )}

        {/* My Requests */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="px-6 py-4 border-b flex items-center justify-between">
            <h3 className="text-lg font-medium">Mes Demandes de Congé ({filteredRequests.length})</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1 rounded ${viewMode === 'list' ? 'bg-blue-100 text-blue-800' : 'text-gray-600'}`}
              >
                📋 Liste
              </button>
              <button
                onClick={() => setViewMode('cards')}
                className={`px-3 py-1 rounded ${viewMode === 'cards' ? 'bg-blue-100 text-blue-800' : 'text-gray-600'}`}
              >
                🃏 Cartes
              </button>
            </div>
          </div>
          
          {/* Filters */}
          <div className="p-6 border-b">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              <input
                type="text"
                placeholder="Rechercher..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="border rounded-lg px-3 py-2"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border rounded-lg px-3 py-2"
              >
                <option value="all">Tous les statuts</option>
                <option value="pending">En attente</option>
                <option value="approved">Approuvées</option>
                <option value="rejected">Rejetées</option>
              </select>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="border rounded-lg px-3 py-2"
              >
                <option value="all">Toutes les dates</option>
                <option value="thisMonth">Ce mois</option>
                <option value="thisYear">Cette année</option>
                <option value="upcoming">À venir</option>
              </select>
              <button
                onClick={() => setShowRequestModal(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                ➕ Nouvelle Demande
              </button>
            </div>
          </div>

          {/* Requests Display */}
          <div className={viewMode === 'cards' ? 'p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'divide-y'}>
            {filteredRequests.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                <div className="text-4xl mb-4">📝</div>
                <div>Aucune demande trouvée</div>
                <button
                  onClick={() => setShowRequestModal(true)}
                  className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  Créer ma première demande
                </button>
              </div>
            ) : (
              filteredRequests.map((request) => (
                viewMode === 'cards' ? (
                  // Card View
                  <div key={request.id} className="bg-gray-50 rounded-lg p-4 border">
                    <div className="flex justify-between items-start mb-3">
                      <div className="text-sm text-gray-500">
                        {new Date(request.created_at).toLocaleDateString('fr-FR')}
                      </div>
                      <span className={`px-2 py-1 text-xs rounded ${getStatusColor(request.status)}`}>
                        {request.status}
                      </span>
                    </div>
                    <div className="mb-3">
                      <div className="font-medium text-gray-900 capitalize">{request.leave_type}</div>
                      <div className="text-sm text-gray-600">
                        {request.start_date} → {request.end_date}
                      </div>
                      <div className="text-sm text-gray-600">
                        {calculateLeaveDays(request.start_date, request.end_date)} jour(s)
                      </div>
                    </div>
                    {request.reason && (
                      <div className="text-sm text-gray-600 mb-3">
                        <strong>Motif:</strong> {request.reason}
                      </div>
                    )}
                    <div className="flex gap-2">
                      {request.status === 'pending' && (
                        <button
                          onClick={() => handleDeleteRequest(request.id)}
                          className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded hover:bg-red-200"
                        >
                          🗑️ Supprimer
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  // List View
                  <div key={request.id} className="p-6 hover:bg-gray-50">
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="font-medium capitalize">{request.leave_type}</h4>
                          <span className={`px-2 py-1 text-xs rounded ${getStatusColor(request.status)}`}>
                            {request.status}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">
                          {request.start_date} → {request.end_date} • {calculateLeaveDays(request.start_date, request.end_date)} jour(s)
                        </p>
                        {request.reason && (
                          <p className="text-sm text-gray-500 mt-1">
                            <strong>Motif:</strong> {request.reason}
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-1">
                          Créée le {new Date(request.created_at).toLocaleDateString('fr-FR')}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {request.status === 'pending' && (
                          <button
                            onClick={() => handleDeleteRequest(request.id)}
                            className="px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
                          >
                            🗑️ Supprimer
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              ))
            )}
          </div>
        </div>

        {/* New Request Modal */}
        {showRequestModal && (
          <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
              <div className="px-6 py-4 border-b">
                <h3 className="text-xl font-semibold">Nouvelle Demande de Congé</h3>
              </div>
              
              <form onSubmit={handleCreateRequest} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Type de congé</label>
                  <select
                    value={newRequest.type}
                    onChange={(e) => setNewRequest({...newRequest, type: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="paid">Congés payés</option>
                    <option value="sick">Congés maladie</option>
                    <option value="unpaid">Congés sans solde</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Date de début</label>
                    <input
                      type="date"
                      value={newRequest.start_date}
                      onChange={(e) => setNewRequest({...newRequest, start_date: e.target.value})}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Date de fin</label>
                    <input
                      type="date"
                      value={newRequest.end_date}
                      onChange={(e) => setNewRequest({...newRequest, end_date: e.target.value})}
                      min={newRequest.start_date || new Date().toISOString().split('T')[0]}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Motif (optionnel)</label>
                  <textarea
                    value={newRequest.reason}
                    onChange={(e) => setNewRequest({...newRequest, reason: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    rows="3"
                    maxLength="255"
                    placeholder="Décrivez brièvement le motif de votre demande..."
                  />
                  <div className="text-xs text-gray-500 mt-1">
                    {newRequest.reason.length}/255 caractères
                  </div>
                </div>

                {newRequest.start_date && newRequest.end_date && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="text-sm text-blue-800">
                      📅 Durée: {calculateLeaveDays(newRequest.start_date, newRequest.end_date)} jour(s)
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowRequestModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    📤 Envoyer la demande
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Settings Modal */}
        {showSettingsModal && (
          <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
              {/* Modal Header */}
              <div className="bg-gray-50 px-6 py-4 border-b flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-800">⚙️ Mes Paramètres</h3>
                <button
                  onClick={() => setShowSettingsModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-xl"
                >
                  ✕
                </button>
              </div>

              {/* Settings Tabs */}
              <div className="border-b">
                <nav className="flex">
                  <button
                    onClick={() => setActiveSettingsTab('profile')}
                    className={`px-6 py-3 text-sm font-medium border-b-2 ${
                      activeSettingsTab === 'profile'
                        ? 'border-blue-500 text-blue-600 bg-blue-50'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    👤 Profil
                  </button>
                  <button
                    onClick={() => setActiveSettingsTab('preferences')}
                    className={`px-6 py-3 text-sm font-medium border-b-2 ${
                      activeSettingsTab === 'preferences'
                        ? 'border-blue-500 text-blue-600 bg-blue-50'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    🎯 Préférences
                  </button>
                  <button
                    onClick={() => setActiveSettingsTab('notifications')}
                    className={`px-6 py-3 text-sm font-medium border-b-2 ${
                      activeSettingsTab === 'notifications'
                        ? 'border-blue-500 text-blue-600 bg-blue-50'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    🔔 Notifications
                  </button>
                  <button
                    onClick={() => setActiveSettingsTab('dashboard')}
                    className={`px-6 py-3 text-sm font-medium border-b-2 ${
                      activeSettingsTab === 'dashboard'
                        ? 'border-blue-500 text-blue-600 bg-blue-50'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    📊 Tableau de bord
                  </button>
                  <button
                    onClick={() => setActiveSettingsTab('security')}
                    className={`px-6 py-3 text-sm font-medium border-b-2 ${
                      activeSettingsTab === 'security'
                        ? 'border-blue-500 text-blue-600 bg-blue-50'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    🔒 Sécurité
                  </button>
                </nav>
              </div>

              {/* Modal Content */}
              <div className="p-6 max-h-96 overflow-y-auto">
                {/* Profile Tab */}
                {activeSettingsTab === 'profile' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-medium text-gray-900 mb-4">Informations Personnelles</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Nom complet</label>
                          <input
                            type="text"
                            value={profileSettings.name}
                            onChange={(e) => setProfileSettings({...profileSettings, name: e.target.value})}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                          <input
                            type="email"
                            value={profileSettings.email}
                            onChange={(e) => setProfileSettings({...profileSettings, email: e.target.value})}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label>
                          <input
                            type="tel"
                            value={profileSettings.phone}
                            onChange={(e) => setProfileSettings({...profileSettings, phone: e.target.value})}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Contact d'urgence</label>
                          <input
                            type="text"
                            value={profileSettings.emergency_contact}
                            onChange={(e) => setProfileSettings({...profileSettings, emergency_contact: e.target.value})}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Adresse</label>
                          <textarea
                            value={profileSettings.address}
                            onChange={(e) => setProfileSettings({...profileSettings, address: e.target.value})}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                            rows="2"
                          />
                        </div>
                      </div>
                      <button
                        onClick={saveProfileSettings}
                        className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                      >
                        💾 Sauvegarder le profil
                      </button>
                    </div>
                  </div>
                )}

                {/* Preferences Tab */}
                {activeSettingsTab === 'preferences' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-medium text-gray-900 mb-4">Préférences de Congés</h4>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Type de congé par défaut</label>
                          <select
                            value={leavePreferences.defaultLeaveType}
                            onChange={(e) => setLeavePreferences({...leavePreferences, defaultLeaveType: e.target.value})}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2"
                          >
                            <option value="paid">Congés payés</option>
                            <option value="sick">Congés maladie</option>
                            <option value="unpaid">Congés sans solde</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Heure de notification préférée</label>
                          <input
                            type="time"
                            value={leavePreferences.preferredNotificationTime}
                            onChange={(e) => setLeavePreferences({...leavePreferences, preferredNotificationTime: e.target.value})}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Rappel avant congé (jours)</label>
                          <input
                            type="number"
                            min="1"
                            max="30"
                            value={leavePreferences.reminderDays}
                            onChange={(e) => setLeavePreferences({...leavePreferences, reminderDays: parseInt(e.target.value)})}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2"
                          />
                        </div>
                        <div className="flex items-center">
                          <input
                            type="checkbox"
                            checked={leavePreferences.autoFillReason}
                            onChange={(e) => setLeavePreferences({...leavePreferences, autoFillReason: e.target.checked})}
                            className="mr-2"
                          />
                          <label className="text-sm text-gray-700">Remplir automatiquement le motif par défaut</label>
                        </div>
                      </div>
                      <button
                        onClick={saveLeavePreferences}
                        className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                      >
                        💾 Sauvegarder les préférences
                      </button>
                    </div>
                  </div>
                )}

                {/* Notifications Tab */}
                {activeSettingsTab === 'notifications' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-medium text-gray-900 mb-4">Paramètres de Notification</h4>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                          <div>
                            <div className="font-medium text-gray-900">Notifications par email</div>
                            <div className="text-sm text-gray-600">Recevoir les mises à jour par email</div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationSettings.emailNotifications}
                              onChange={(e) => setNotificationSettings({...notificationSettings, emailNotifications: e.target.checked})}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                          <div>
                            <div className="font-medium text-gray-900">Mises à jour de statut</div>
                            <div className="text-sm text-gray-600">Notifications lors d'approbation/rejet</div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationSettings.statusUpdates}
                              onChange={(e) => setNotificationSettings({...notificationSettings, statusUpdates: e.target.checked})}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                          <div>
                            <div className="font-medium text-gray-900">Rappels</div>
                            <div className="text-sm text-gray-600">Rappels avant les congés</div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationSettings.reminderEmails}
                              onChange={(e) => setNotificationSettings({...notificationSettings, reminderEmails: e.target.checked})}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                          <div>
                            <div className="font-medium text-gray-900">Résumé hebdomadaire</div>
                            <div className="text-sm text-gray-600">Récapitulatif de vos congés</div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationSettings.weeklyDigest}
                              onChange={(e) => setNotificationSettings({...notificationSettings, weeklyDigest: e.target.checked})}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                          <div>
                            <div className="font-medium text-gray-900">Notifications mobiles</div>
                            <div className="text-sm text-gray-600">Push notifications sur mobile</div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationSettings.mobileNotifications}
                              onChange={(e) => setNotificationSettings({...notificationSettings, mobileNotifications: e.target.checked})}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                          </label>
                        </div>
                      </div>
                      <button
                        onClick={saveNotificationSettings}
                        className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                      >
                        💾 Sauvegarder les notifications
                      </button>
                    </div>
                  </div>
                )}

                {/* Dashboard Tab */}
                {activeSettingsTab === 'dashboard' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-medium text-gray-900 mb-4">Personnalisation du Tableau de Bord</h4>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Vue par défaut</label>
                          <select
                            value={dashboardSettings.defaultView}
                            onChange={(e) => setDashboardSettings({...dashboardSettings, defaultView: e.target.value})}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2"
                          >
                            <option value="list">Liste</option>
                            <option value="cards">Cartes</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Éléments par page</label>
                          <select
                            value={dashboardSettings.itemsPerPage}
                            onChange={(e) => setDashboardSettings({...dashboardSettings, itemsPerPage: parseInt(e.target.value)})}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2"
                          >
                            <option value="5">5</option>
                            <option value="10">10</option>
                            <option value="20">20</option>
                            <option value="50">50</option>
                          </select>
                        </div>
                        <div className="space-y-3">
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              checked={dashboardSettings.showStatistics}
                              onChange={(e) => setDashboardSettings({...dashboardSettings, showStatistics: e.target.checked})}
                              className="mr-2"
                            />
                            <label className="text-sm text-gray-700">Afficher les statistiques</label>
                          </div>
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              checked={dashboardSettings.showUpcomingLeaves}
                              onChange={(e) => setDashboardSettings({...dashboardSettings, showUpcomingLeaves: e.target.checked})}
                              className="mr-2"
                            />
                            <label className="text-sm text-gray-700">Afficher les prochains congés</label>
                          </div>
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              checked={dashboardSettings.showTeamCalendar}
                              onChange={(e) => setDashboardSettings({...dashboardSettings, showTeamCalendar: e.target.checked})}
                              className="mr-2"
                            />
                            <label className="text-sm text-gray-700">Afficher le calendrier d'équipe</label>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={saveDashboardSettings}
                        className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                      >
                        💾 Sauvegarder les paramètres
                      </button>
                    </div>
                  </div>
                )}

                {/* Security Tab */}
                {activeSettingsTab === 'security' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-medium text-gray-900 mb-4">Sécurité et Données</h4>
                      
                      {/* Password Change */}
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
                        <h5 className="font-medium text-gray-900 mb-3">🔒 Changer le mot de passe</h5>
                        <form onSubmit={changePassword} className="space-y-3">
                          <input
                            type="password"
                            placeholder="Mot de passe actuel"
                            value={passwordForm.current_password}
                            onChange={(e) => setPasswordForm({...passwordForm, current_password: e.target.value})}
                            className="w-full border border-gray-300 rounded px-3 py-2"
                            required
                          />
                          <input
                            type="password"
                            placeholder="Nouveau mot de passe"
                            value={passwordForm.new_password}
                            onChange={(e) => setPasswordForm({...passwordForm, new_password: e.target.value})}
                            className="w-full border border-gray-300 rounded px-3 py-2"
                            required
                          />
                          <input
                            type="password"
                            placeholder="Confirmer le nouveau mot de passe"
                            value={passwordForm.confirm_password}
                            onChange={(e) => setPasswordForm({...passwordForm, confirm_password: e.target.value})}
                            className="w-full border border-gray-300 rounded px-3 py-2"
                            required
                          />
                          <button
                            type="submit"
                            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                          >
                            🔄 Changer le mot de passe
                          </button>
                        </form>
                      </div>

                      {/* Data Export */}
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <h5 className="font-medium text-blue-800 mb-2">📤 Export des données</h5>
                        <p className="text-sm text-blue-700 mb-3">
                          Télécharger toutes vos données personnelles
                        </p>
                        <button 
                          onClick={exportMyData}
                          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 text-sm"
                        >
                          Exporter mes données
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="bg-gray-50 px-6 py-4 border-t flex items-center justify-between">
                <button
                  onClick={resetAllSettings}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 text-sm"
                >
                  🔄 Réinitialiser tout
                </button>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowSettingsModal(false)}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}