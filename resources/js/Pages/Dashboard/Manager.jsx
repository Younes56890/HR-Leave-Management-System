import React, { useEffect, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import toast from 'react-hot-toast';

export default function Manager({ requests }) {
  const { flash } = usePage().props;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedRequests, setSelectedRequests] = useState([]);
  const [bulkAction, setBulkAction] = useState('');
  const [selectionMode, setSelectionMode] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [rejectionForm, setRejectionForm] = useState({
    visible: false,
    id: null,
    comment: ''
  });

  useEffect(() => {
    if (flash?.success) toast.success(flash.success);
    if (flash?.error) toast.error(flash.error);
  }, [flash]);

  const handleApprove = (id) => {
    router.patch(`/leave-requests/${id}`, {
      status: 'approved'
    }, {
      preserveScroll: true,
      onError: () => toast.error('Erreur lors de l\'approbation.'),
    });
  };

  const handleReject = (id) => {
    setRejectionForm({ visible: true, id, comment: '' });
  };

  const submitRejection = () => {
    if (!rejectionForm.comment.trim()) {
      toast.error("Veuillez saisir une justification.");
      return;
    }

    router.patch(`/leave-requests/${rejectionForm.id}`, {
      status: 'rejected',
      comment: rejectionForm.comment,
    }, {
      preserveScroll: true,
      onSuccess: () => {
        setRejectionForm({ visible: false, id: null, comment: '' });
        toast.success("Demande rejetée avec succès.");
      },
      onError: () => toast.error('Erreur lors du rejet.'),
    });
  };

  const handleLogout = () => {
    router.post('/logout', {}, {
      onSuccess: () => {
        toast.success('Déconnexion réussie');
      }
    });
  };

  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode);
    setSelectedRequests([]);
    setBulkAction('');
  };

  const toggleRequestSelection = (requestId) => {
    if (selectedRequests.includes(requestId)) {
      setSelectedRequests(selectedRequests.filter((id) => id !== requestId));
    } else {
      setSelectedRequests([...selectedRequests, requestId]);
    }
  };

  const selectAllPending = () => {
    const pendingRequests = filteredRequests.filter((r) => r.status === 'pending');
    setSelectedRequests(pendingRequests.map((r) => r.id));
  };

  const clearSelection = () => {
    setSelectedRequests([]);
  };

  const handleBulkAction = () => {
    if (!bulkAction || selectedRequests.length === 0) return;
    
    if (bulkAction === 'approve') {
      selectedRequests.forEach((id) => {
        handleApprove(id);
      });
    } else if (bulkAction === 'reject') {
      selectedRequests.forEach((id) => {
        router.patch(`/leave-requests/${id}`, {
          status: 'rejected',
          comment: 'Rejet groupé par le manager'
        }, { preserveScroll: true });
      });
    }
    
    setSelectedRequests([]);
    setBulkAction('');
    setSelectionMode(false);
    toast.success(`${selectedRequests.length} demandes traitées`);
  };

  const exportToExcel = () => {
    const data = filteredRequests.map(request => ({
      'Nom': request.user.name,
      'Type': request.leave_type,
      'Début': request.start_date,
      'Fin': request.end_date,
      'Statut': request.status,
      'Validé par': request.validator?.name || '—'
    }));

    const csv = [
      Object.keys(data[0]).join(','),
      ...data.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `demandes-conges-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    
    setShowExportModal(false);
    toast.success('Export réussi!');
  };

  const exportToPDF = () => {
    window.print();
    setShowExportModal(false);
    toast.success('Export PDF lancé!');
  };

  const generateMonthlyReport = () => {
    const currentMonth = new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    const monthlyData = requests.filter(request => {
      const requestDate = new Date(request.created_at);
      const currentDate = new Date();
      return requestDate.getMonth() === currentDate.getMonth();
    });

    toast.success(`Rapport de ${currentMonth} généré (${monthlyData.length} demandes)`);
  };

  const filteredRequests = requests
    .filter((r) => {
      const matchesSearch = r.user.name.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.created_at) - new Date(a.created_at);
        case 'oldest':
          return new Date(a.created_at) - new Date(b.created_at);
        case 'name':
          return a.user.name.localeCompare(b.user.name);
        case 'date':
          return new Date(a.start_date) - new Date(b.start_date);
        default:
          return 0;
      }
    });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Gestion des Congés</h1>
              <p className="text-sm text-gray-600 mt-1">Tableau de bord Manager</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-blue-50 px-3 py-2 rounded-lg">
                <span className="text-sm font-medium text-blue-700">
                  {filteredRequests.filter((r) => r.status === 'pending').length} en attente
                </span>
              </div>
              <button 
                onClick={generateMonthlyReport}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
              >
                📊 Rapport mensuel
              </button>
              <button
                onClick={handleLogout}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition flex items-center gap-2"
              >
                🚪 Déconnexion
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-sm p-6 border">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <span className="text-blue-600">📊</span>
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Total</p>
                <p className="text-2xl font-bold">{requests.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 border">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                <span className="text-yellow-600">⏳</span>
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">En attente</p>
                <p className="text-2xl font-bold text-yellow-600">{requests.filter((r) => r.status === 'pending').length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 border">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                <span className="text-green-600">✅</span>
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Approuvées</p>
                <p className="text-2xl font-bold text-green-600">{requests.filter((r) => r.status === 'approved').length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 border">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                <span className="text-red-600">❌</span>
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Rejetées</p>
                <p className="text-2xl font-bold text-red-600">{requests.filter((r) => r.status === 'rejected').length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border mb-6">
          <div className="px-6 py-4 border-b">
            <h3 className="text-lg font-medium">Filtres et Actions</h3>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Rechercher</label>
                <input
                  type="text"
                  placeholder="Nom de l'employé..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Statut</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Tous</option>
                  <option value="pending">En attente</option>
                  <option value="approved">Approuvées</option>
                  <option value="rejected">Rejetées</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tri</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                >
                  <option value="newest">Plus récent</option>
                  <option value="oldest">Plus ancien</option>
                  <option value="name">Par nom</option>
                  <option value="date">Par date</option>
                </select>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-600">
                {filteredRequests.length} demande(s)
              </div>
              <div className="flex gap-3">
                {filteredRequests.filter((r) => r.status === 'pending').length > 0 && (
                  <button
                    onClick={toggleSelectionMode}
                    className={`px-4 py-2 rounded-lg font-medium ${
                      selectionMode 
                        ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                        : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                    }`}
                  >
                    {selectionMode ? 'Annuler' : 'Sélection groupée'}
                  </button>
                )}
                <button 
                  onClick={() => setShowExportModal(true)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                >
                  📤 Exporter
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectionMode && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="font-medium text-blue-900">
                  {selectedRequests.length} sélectionnée(s)
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={selectAllPending}
                    className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 text-sm"
                  >
                    Tout sélectionner
                  </button>
                  <button
                    onClick={clearSelection}
                    className="px-3 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm"
                  >
                    Effacer
                  </button>
                </div>
              </div>
              
              {selectedRequests.length > 0 && (
                <div className="flex items-center gap-3">
                  <select
                    value={bulkAction}
                    onChange={(e) => setBulkAction(e.target.value)}
                    className="border rounded px-3 py-1 text-sm"
                  >
                    <option value="">Action</option>
                    <option value="approve">✅ Approuver</option>
                    <option value="reject">❌ Rejeter</option>
                  </select>
                  
                  <button
                    onClick={handleBulkAction}
                    disabled={!bulkAction}
                    className="px-4 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                  >
                    Exécuter
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Requests List */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="px-6 py-4 border-b">
            <h3 className="text-lg font-medium">Demandes ({filteredRequests.length})</h3>
          </div>

          {filteredRequests.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="w-12 h-12 mx-auto bg-gray-100 rounded-lg flex items-center justify-center mb-4">
                <span className="text-gray-400 text-xl">📋</span>
              </div>
              <p className="text-gray-500">Aucune demande trouvée</p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredRequests.map((request) => (
                <div key={request.id} className="px-6 py-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                        <span className="text-gray-600 font-medium text-sm">
                          {request.user.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h4 className="text-sm font-medium">{request.user.name}</h4>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            request.status === 'approved'
                              ? 'bg-green-100 text-green-800'
                              : request.status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {request.status === 'pending' ? 'En attente' : 
                             request.status === 'approved' ? 'Approuvée' : 'Rejetée'}
                          </span>
                        </div>
                        
                        <div className="mt-1 text-sm text-gray-500">
                          <span className="capitalize">{request.leave_type}</span>
                          <span className="mx-2">•</span>
                          <span>{request.start_date} - {request.end_date}</span>
                        </div>
                        
                        {request.comment && (
                          <p className="mt-2 text-sm text-gray-600 italic">"{request.comment}"</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      {request.status === 'pending' && !selectionMode && (
                        <>
                          <button
                            onClick={() => handleApprove(request.id)}
                            className="px-3 py-2 text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                          >
                            ✅ Approuver
                          </button>
                          <button
                            onClick={() => handleReject(request.id)}
                            className="px-3 py-2 text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
                          >
                            ❌ Rejeter
                          </button>
                        </>
                      )}

                      {request.status === 'pending' && selectionMode && (
                        <button
                          onClick={() => toggleRequestSelection(request.id)}
                          className={`px-3 py-2 border text-sm font-medium rounded-md ${
                            selectedRequests.includes(request.id)
                              ? 'border-blue-300 text-blue-700 bg-blue-50'
                              : 'border-gray-300 text-gray-700 bg-white'
                          }`}
                        >
                          {selectedRequests.includes(request.id) ? '✅ Sélectionné' : '📋 Sélectionner'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Export Modal */}
        {showExportModal && (
          <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
              <h3 className="text-xl font-semibold mb-4">📤 Exporter</h3>
              <div className="space-y-3">
                <button
                  onClick={exportToExcel}
                  className="w-full p-4 border rounded-lg hover:bg-gray-50 text-left"
                >
                  <div className="font-medium">📊 Excel/CSV</div>
                  <div className="text-sm text-gray-500">Pour analyse des données</div>
                </button>
                <button
                  onClick={exportToPDF}
                  className="w-full p-4 border rounded-lg hover:bg-gray-50 text-left"
                >
                  <div className="font-medium">📄 PDF</div>
                  <div className="text-sm text-gray-500">Pour impression</div>
                </button>
              </div>
              <div className="flex justify-end mt-4">
                <button
                  onClick={() => setShowExportModal(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Rejection Modal */}
        {rejectionForm.visible && (
          <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
              <h3 className="text-xl font-semibold mb-4">Justification du rejet</h3>
              <textarea
                className="w-full border rounded-lg p-3 resize-none focus:ring-2 focus:ring-red-400"
                rows={4}
                value={rejectionForm.comment}
                onChange={(e) => setRejectionForm({ ...rejectionForm, comment: e.target.value })}
                placeholder="Raison du rejet..."
              />
              <div className="flex justify-end gap-2 mt-4">
                <button
                  onClick={() => setRejectionForm({ visible: false, id: null, comment: '' })}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
                >
                  Annuler
                </button>
                <button
                  onClick={submitRejection}
                  className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                >
                  Rejeter
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}