<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\LeaveRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Flasher\Laravel\Facade\Flasher;
use App\Mail\LeaveRequestRejected;

class LeaveRequestController extends Controller
{
    // Employee functions
    public function store(Request $request)
    {
        $validated = $request->validate([
            'type' => 'required|in:paid,sick,unpaid',
            'start_date' => 'required|date|after_or_equal:today',
            'end_date' => 'required|date|after_or_equal:start_date',
            'reason' => 'nullable|string|max:255',
        ]);

        LeaveRequest::create([
            'user_id' => auth()->id(),
            'leave_type' => $validated['type'],
            'start_date' => $validated['start_date'],
            'end_date' => $validated['end_date'],
            'reason' => $validated['reason'],
            'status' => 'pending',
        ]);

        return redirect()->route('dashboard')->with('success', "Demande envoyée avec succès !");
    }

    public function destroy($id)
    {
        $request = LeaveRequest::findOrFail($id);

        if ($request->user_id !== Auth::id()) {
            abort(403, 'Unauthorized');
        }

        if ($request->status !== 'pending') {
            return back()->withErrors(['error' => 'Seules les demandes en attente peuvent être supprimées.']);
        }

        $request->delete();
        return back()->with('success', 'Demande supprimée avec succès.');
    }
    

  public function updateStatus(Request $request, $id)
{
    Log::info("🚀 React request started for request ID: " . $id);

    $validated = $request->validate([
        'status' => 'required|in:approved,rejected',
        'comment' => 'nullable|string|max:1000',
    ]);

    $leave = LeaveRequest::with(['user', 'validator'])->findOrFail($id);
    $leave->status = $validated['status'];
    $leave->validated_by = Auth::id();

    if ($validated['status'] === 'rejected') {
        $leave->comment = $validated['comment'];
        
        Log::info("📧 SENDING REJECTION EMAIL", [
            'to' => $leave->user->email,
            'reason' => $validated['comment']
        ]);

        try {
            Mail::to($leave->user->email)->send(
                new LeaveRequestRejected($leave, $validated['comment'])
            );
            
            Log::info("✅ REJECTION EMAIL SENT SUCCESSFULLY");
            
        } catch (\Exception $e) {
            Log::error("❌ REJECTION EMAIL FAILED: " . $e->getMessage());
        }
        
    } elseif ($validated['status'] === 'approved') {
        
        Log::info("📧 SENDING APPROVAL EMAIL", [
            'to' => $leave->user->email
        ]);

        try {
            Mail::to($leave->user->email)->send(
                new \App\Mail\LeaveRequestApproved($leave)
            );
            
            Log::info("✅ APPROVAL EMAIL SENT SUCCESSFULLY");
            
        } catch (\Exception $e) {
            Log::error("❌ APPROVAL EMAIL FAILED: " . $e->getMessage());
        }
    }

    $leave->save();
    return redirect()->back()->with('success', 'Demande mise à jour et notification envoyée.');
}
}