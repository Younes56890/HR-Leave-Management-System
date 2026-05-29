<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;

class NotificationController extends Controller
{
    /**
     * Send notification to single employee
     */
    public function send(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'employee_id' => 'required|exists:users,id',
            'type' => 'required|in:info,warning,reminder,update',
            'message' => 'required|string|max:500'
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator);
        }

        try {
            $employee = User::findOrFail($request->employee_id);
            
            // Send email notification (you'll need to create the mail class)
            // Mail::to($employee->email)->send(new \App\Mail\RhNotification($request->message, $request->type));

            // Log notification
            \Log::info('Notification sent', [
                'employee_id' => $request->employee_id,
                'type' => $request->type,
                'sent_by' => auth()->id()
            ]);

            return back()->with('success', 'Notification envoyée avec succès');
            
        } catch (\Exception $e) {
            \Log::error('Notification failed', [
                'error' => $e->getMessage(),
                'user_id' => auth()->id()
            ]);
            
            return back()->withErrors(['error' => 'Erreur lors de l\'envoi']);
        }
    }

    /**
     * Send bulk notifications
     */
    public function sendBulk(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'employee_ids' => 'required|array|min:1',
            'employee_ids.*' => 'exists:users,id',
            'type' => 'required|in:info,warning,reminder,update',
            'message' => 'required|string|max:500'
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator);
        }

        try {
            $employees = User::whereIn('id', $request->employee_ids)->get();
            $sentCount = 0;

            foreach ($employees as $employee) {
                // Send email notification
                // Mail::to($employee->email)->send(new \App\Mail\RhNotification($request->message, $request->type));
                $sentCount++;
            }

            return back()->with('success', "Notification envoyée à {$sentCount} employé(s)");
            
        } catch (\Exception $e) {
            \Log::error('Bulk notification failed', [
                'error' => $e->getMessage(),
                'user_id' => auth()->id()
            ]);
            
            return back()->withErrors(['error' => 'Erreur lors de l\'envoi groupé']);
        }
    }
}
