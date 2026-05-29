<?php

namespace App\Http\Controllers;

use App\Models\LeaveRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class BulkRequestController extends Controller
{
    /**
     * Handle bulk actions on leave requests
     */
    public function bulkAction(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'action' => 'required|in:approve,reject,delete,cancel',
            'request_ids' => 'required|array|min:1',
            'request_ids.*' => 'exists:leave_requests,id',
            'comment' => 'nullable|string|max:255'
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator);
        }

        try {
            $requests = LeaveRequest::whereIn('id', $request->request_ids)->get();
            $successCount = 0;

            foreach ($requests as $leaveRequest) {
                switch ($request->action) {
                    case 'approve':
                        if ($leaveRequest->status === 'pending') {
                            $leaveRequest->update([
                                'status' => 'approved',
                                'approved_by' => auth()->id(),
                                'approved_at' => now(),
                                'comment' => $request->comment ?? 'Approuvé en masse par RH'
                            ]);
                            $successCount++;
                        }
                        break;
                        
                    case 'reject':
                        if ($leaveRequest->status === 'pending') {
                            $leaveRequest->update([
                                'status' => 'rejected',
                                'approved_by' => auth()->id(),
                                'approved_at' => now(),
                                'comment' => $request->comment ?? 'Rejeté en masse par RH'
                            ]);
                            $successCount++;
                        }
                        break;
                        
                    case 'delete':
                        $leaveRequest->delete();
                        $successCount++;
                        break;
                        
                    case 'cancel':
                        if ($leaveRequest->status === 'pending') {
                            $leaveRequest->update([
                                'status' => 'cancelled',
                                'comment' => $request->comment ?? 'Annulé en masse par RH'
                            ]);
                            $successCount++;
                        }
                        break;
                }
            }

            $actionText = [
                'approve' => 'approuvée(s)',
                'reject' => 'rejetée(s)',
                'delete' => 'supprimée(s)',
                'cancel' => 'annulée(s)'
            ];

            return back()->with('success', "{$successCount} demande(s) {$actionText[$request->action]}");
            
        } catch (\Exception $e) {
            \Log::error('Bulk request action failed', [
                'error' => $e->getMessage(),
                'action' => $request->action,
                'user_id' => auth()->id()
            ]);
            
            return back()->withErrors(['error' => 'Erreur lors de l\'action groupée']);
        }
    }
}
